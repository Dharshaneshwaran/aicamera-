"""Thread-safe singleton model lifecycle with OOM fallback."""
import gc
import logging
from threading import RLock
from typing import Any
import torch
from transformers import AutoModel, AutoProcessor, AutoTokenizer
from app.core.settings import Settings, get_settings
from app.models.cache import ModelCache
from app.models.offload import LoadPlan, create_load_plan
from app.models.processor import LocateProcessor
from app.utils.gpu_utils import detect_device

LOGGER = logging.getLogger(__name__)

class ModelLoader:
    _instance: "ModelLoader | None" = None
    _instance_lock = RLock()

    def __new__(cls, settings: Settings | None = None) -> "ModelLoader":
        with cls._instance_lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
                cls._instance._initialized = False
            return cls._instance

    def __init__(self, settings: Settings | None = None) -> None:
        if self._initialized:
            return
        self.settings = settings or get_settings()
        self.model: Any = None
        self.processor: LocateProcessor | None = None
        self.plan: LoadPlan | None = None
        self.lock = RLock()
        self._initialized = True

    def load_model(self, force_cpu: bool = False) -> tuple[Any, LocateProcessor]:
        with self.lock:
            if self.model is not None and self.processor is not None:
                return self.model, self.processor
            info = detect_device(self.settings.min_gpu_only_gib)
            plan = create_load_plan(info, self.settings, force_cpu)
            try:
                return self._load(plan)
            except (torch.cuda.OutOfMemoryError, RuntimeError) as exc:
                if plan.mode.value == "CPU Only" or "out of memory" not in str(exc).lower():
                    raise
                LOGGER.warning("CUDA OOM while loading; retrying entirely on CPU")
                self.unload_model()
                return self._load(create_load_plan(info, self.settings, True))

    def _load(self, plan: LoadPlan) -> tuple[Any, LocateProcessor]:
        local_path = ModelCache(self.settings).ensure_model()
        dtype = torch.float16 if plan.torch_dtype == "float16" else torch.float32
        LOGGER.info("Loading %s in %s with max_memory=%s", self.settings.model_id, plan.mode.value, plan.max_memory)
        tokenizer = AutoTokenizer.from_pretrained(local_path, trust_remote_code=True)
        raw_processor = AutoProcessor.from_pretrained(local_path, trust_remote_code=True)
        self.model = AutoModel.from_pretrained(
            local_path, trust_remote_code=True, torch_dtype=dtype,
            low_cpu_mem_usage=True, device_map=plan.device_map,
            max_memory=plan.max_memory, offload_folder=str(self.settings.offload_dir),
            offload_state_dict=True, offload_buffers=True,
        ).eval()
        self.processor, self.plan = LocateProcessor(raw_processor, tokenizer), plan
        return self.model, self.processor

    def get_model(self) -> tuple[Any, LocateProcessor]:
        return self.load_model()

    def reload_model(self) -> tuple[Any, LocateProcessor]:
        self.unload_model()
        return self.load_model()

    def unload_model(self) -> None:
        with self.lock:
            self.model = self.processor = self.plan = None
            gc.collect()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()

    def warmup_model(self) -> None:
        self.load_model()

    def get_device_info(self) -> dict:
        data = detect_device(self.settings.min_gpu_only_gib).to_dict()
        if self.plan:
            data["running_mode"] = self.plan.mode.value
        return data

    @property
    def is_loaded(self) -> bool:
        return self.model is not None
