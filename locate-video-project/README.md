# LocateAnything Inference Service

Production-oriented, standalone REST inference service for `nvidia/LocateAnything-3B`. It accepts images, videos, USB/web cameras, IP cameras, and RTSP streams and writes annotated media plus machine-readable JSON results.

## Hardware behavior

At runtime the service measures CUDA availability, free VRAM, and available system RAM. It selects GPU-only mode when at least `MIN_GPU_ONLY_GIB` is free, Accelerate GPU/CPU/disk offloading on smaller GPUs (including the 4 GB RTX 3050 Laptop GPU), and CPU-only mode when CUDA is unavailable. CUDA OOM during loading or inference triggers a clean CPU reload instead of terminating the server.

The model is lazy-loaded on the first inference request by default. Only one worker should be used because each worker owns a separate model process.

## Windows 11 installation

Install Python 3.11, an up-to-date NVIDIA driver, and Git. From PowerShell:

```powershell
cd "D:\projects\ai Camera\locate-video-project"
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python start.py
```

If the PyTorch wheel selected by pip does not expose CUDA, install the appropriate CUDA wheel from the official PyTorch package index, then rerun `pip install -r requirements.txt`. The local CUDA toolkit is not required by PyTorch wheels; the NVIDIA driver must be compatible.

## Linux installation

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python start.py
```

## Docker with NVIDIA GPU

Install Docker, the NVIDIA driver, and NVIDIA Container Toolkit, then run:

```bash
docker compose up --build
```

The Compose definition persists model cache, uploads, outputs, logs, and offload data. Verify GPU container support with `docker run --rm --gpus all nvidia/cuda:12.4.1-base-ubuntu22.04 nvidia-smi`.

## Running and documentation

Start with `python start.py`. The server listens on `http://localhost:8000`; interactive OpenAPI documentation is at `/docs` and the schema is at `/openapi.json`.

For eager model loading, set `LOAD_MODEL_ON_STARTUP=true`. The first model load downloads the repository snapshot into `model/`; subsequent loads use Hugging Face's cache and do not download unchanged files again. Set `MODEL_LOCAL_FILES_ONLY=true` after the cache is populated for an offline deployment.

## API

| Method | Path | Input | Purpose |
|---|---|---|---|
| GET | `/health` | none | Liveness and model state |
| GET | `/gpu` | none | GPU, CUDA, VRAM, RAM, and selected mode |
| GET | `/model` | none | Model identifier and load state |
| POST | `/locate/image` | multipart `file`, `prompt` | Locate objects in an image |
| POST | `/locate/video` | multipart `file`, `prompt` | Sample, annotate, and rebuild a video |
| POST | `/locate/images` | multipart repeated `files`, `prompt` | Process an image batch |
| POST | `/locate/videos` | multipart repeated `files`, `prompt` | Process a video batch |
| POST | `/locate/live` | JSON `source`, `prompt` | Process webcam/USB/RTSP/IP frames |

Live sources accept a numeric OpenCV camera index such as `"0"`, an `rtsp://` URL, or an HTTP camera stream. Processing ends after `MAX_LIVE_FRAMES`; this bounds request duration and output size.

### curl examples

```bash
curl http://localhost:8000/gpu
curl -X POST http://localhost:8000/locate/image -F "file=@photo.jpg" -F "prompt=person wearing safety vest"
curl -X POST http://localhost:8000/locate/video -F "file=@input.mp4" -F "prompt=blue car"
curl -X POST http://localhost:8000/locate/images -F "files=@one.jpg" -F "files=@two.jpg" -F "prompt=helmet"
curl -X POST http://localhost:8000/locate/live -H "Content-Type: application/json" -d '{"source":"0","prompt":"mobile phone"}'
curl -X POST http://localhost:8000/locate/live -H "Content-Type: application/json" -d '{"source":"rtsp://user:password@camera/stream","prompt":"fire extinguisher"}'
```

### Python examples

```python
import requests

with open("photo.jpg", "rb") as image:
    response = requests.post(
        "http://localhost:8000/locate/image",
        files={"file": ("photo.jpg", image, "image/jpeg")},
        data={"prompt": "person holding knife"},
        timeout=600,
    )
response.raise_for_status()
print(response.json())
```

```python
import requests

response = requests.post(
    "http://localhost:8000/locate/live",
    json={"source": "0", "prompt": "backpack"},
    timeout=1200,
)
response.raise_for_status()
print(response.json()["data"]["annotated_video_path"])
```

## Environment variables

| Variable | Default | Meaning |
|---|---:|---|
| `HOST` / `PORT` | `0.0.0.0` / `8000` | Listen address |
| `LOG_LEVEL` | `INFO` | Python log level |
| `MODEL_ID` | `nvidia/LocateAnything-3B` | Hugging Face repository |
| `MODEL_REVISION` | `main` | Repository revision |
| `MODEL_LOCAL_FILES_ONLY` | `false` | Prohibit network model access |
| `LOAD_MODEL_ON_STARTUP` | `false` | Warm model during startup |
| `GPU_RESERVE_GIB` | `0.5` | VRAM retained outside model allocation |
| `CPU_RESERVE_GIB` | `2.0` | RAM retained for OS and API |
| `MIN_GPU_ONLY_GIB` | `8.0` | Free VRAM threshold for GPU-only mode |
| `VIDEO_SAMPLE_FPS` | `2.0` | Frames per second sent to the model |
| `VIDEO_BATCH_SIZE` | `1` | Reserved batch setting for memory tuning |
| `MAX_UPLOAD_MIB` | `1024` | Per-upload size limit |
| `MAX_LIVE_FRAMES` | `300` | Maximum frames per live request |

`HF_HOME`, `HF_HUB_CACHE`, and `TRANSFORMERS_CACHE` are initialized to the absolute `model/` directory unless already supplied by the environment. `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True` reduces allocator fragmentation.

## Folder structure

```text
app/api/          REST routes, schemas, dependency injection
app/core/         settings, environment, logging, constants
app/models/       cache, device/offload planning, processor, singleton loader
app/services/     image, video, live, and inference workflows
app/utils/        hardware, files, bounding boxes, image/video helpers
model/            persistent Hugging Face cache
offload/          Accelerate disk-offloaded weights
outputs/images/   annotated JPEG images
outputs/videos/   annotated MP4 videos
outputs/json/     inference metadata and detections
uploads/          transient request uploads
logs/             rotating application logs
temp/             temporary workspace
tests/            API and media unit tests
```

## Testing

Tests do not download or initialize the model:

```powershell
python -m pytest -q
```

## Troubleshooting

- **CUDA unavailable:** Check `python -c "import torch; print(torch.cuda.is_available(), torch.version.cuda)"`, update the NVIDIA driver, and install a CUDA-enabled PyTorch wheel.
- **Very slow first request:** The 3B model must be downloaded and loaded. Watch `logs/locateanything.log`; later starts reuse `model/`.
- **Hugging Face access failure:** Confirm network/proxy settings and authenticate with `huggingface-cli login` if the repository requires accepting terms. For air-gapped use, populate `model/` first and enable local-only mode.
- **Out of memory:** Keep one Uvicorn worker, close GPU-heavy applications, lower `VIDEO_SAMPLE_FPS`, and retain hybrid mode. The loader automatically falls back to CPU after CUDA OOM.
- **Corrupted image/video:** The API returns HTTP 422 for invalid files or unsupported extensions. Confirm OpenCV/FFmpeg can decode the source codec.
- **RTSP failure:** Validate the URL in VLC or FFmpeg, ensure firewall access, and use URL-encoded credentials.
- **Output MP4 has no audio:** The service rebuilds an annotated visual stream; audio is intentionally not copied because OpenCV does not mux audio.

## Operational notes

Run behind an authenticated reverse proxy before exposing camera URLs or uploads outside a trusted network. Restrict filesystem access to model and output volumes, rotate logs, monitor disk use in `model/` and `offload/`, and never embed RTSP credentials in logs or source control.
