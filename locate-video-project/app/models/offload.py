"""Accelerate memory and device-map planning."""
import logging
import math
from dataclasses import dataclass
from app.core.constants import RunningMode
from app.core.settings import Settings
from app.utils.gpu_utils import DeviceInfo

LOGGER = logging.getLogger(__name__)

@dataclass(frozen=True)
class LoadPlan:
    mode: RunningMode
    device_map: str | dict
    max_memory: dict
    torch_dtype: str

MIN_HYBRID_VRAM_GIB = 6.0

def create_load_plan(info: DeviceInfo, settings: Settings, force_cpu: bool = False) -> LoadPlan:
    cpu_gib = max(4, int(info.ram_total_gib - settings.cpu_reserve_gib))
    if force_cpu or not info.cuda_available or info.gpu_total_gib < MIN_HYBRID_VRAM_GIB:
        if info.cuda_available and info.gpu_total_gib < MIN_HYBRID_VRAM_GIB:
            LOGGER.info("GPU has %.1f GiB VRAM (< %.1f); using CPU-only mode with float16", info.gpu_total_gib, MIN_HYBRID_VRAM_GIB)
        plan = LoadPlan(RunningMode.CPU, {"": "cpu"}, {"cpu": f"{cpu_gib}GiB"}, "float16")
        return plan
    usable_gpu = min(info.gpu_total_gib - 0.35, info.gpu_available_gib - settings.gpu_reserve_gib)
    gpu_gib = max(1.0, math.floor(usable_gpu * 10) / 10)
    max_memory = {0: f"{gpu_gib}GiB", "cpu": f"{cpu_gib}GiB"}
    mode = RunningMode.GPU if info.running_mode == RunningMode.GPU else RunningMode.HYBRID
    return LoadPlan(mode, "auto", max_memory, "float16")
