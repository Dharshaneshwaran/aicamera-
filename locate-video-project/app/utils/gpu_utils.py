"""Hardware discovery without assuming CUDA availability."""
from dataclasses import asdict, dataclass
import psutil
import torch
from app.core.constants import RunningMode

GIB = 1024 ** 3

@dataclass(frozen=True)
class DeviceInfo:
    cuda_available: bool
    gpu_name: str | None
    cuda_version: str | None
    gpu_total_gib: float
    gpu_available_gib: float
    ram_total_gib: float
    ram_available_gib: float
    running_mode: RunningMode

    def to_dict(self) -> dict:
        data = asdict(self)
        data["running_mode"] = self.running_mode.value
        return data

def detect_device(min_gpu_only_gib: float = 8.0) -> DeviceInfo:
    ram = psutil.virtual_memory()
    available = bool(torch.cuda.is_available() and torch.cuda.device_count())
    total = free = 0.0
    name = None
    if available:
        name = torch.cuda.get_device_name(0)
        free_bytes, total_bytes = torch.cuda.mem_get_info(0)
        total, free = total_bytes / GIB, free_bytes / GIB
    mode = RunningMode.CPU if not available else (RunningMode.GPU if free >= min_gpu_only_gib else RunningMode.HYBRID)
    return DeviceInfo(available, name, torch.version.cuda, round(total, 2), round(free, 2),
                      round(ram.total / GIB, 2), round(ram.available / GIB, 2), mode)
