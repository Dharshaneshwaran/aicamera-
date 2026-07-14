# Safeguard AI Backend

AI-powered Student Safety Monitoring System backend built with FastAPI.

## Features

- **AI Pipeline**: YOLOv8 person detection + MediaPipe Pose estimation for real-time gait analysis
- **Risk Assessment**: Walking speed, body sway, arm swing, step length, balance, movement stability
- **Real-time WebSocket**: Live detection broadcasts, alerts, risk scores, camera status
- **JWT Authentication**: Role-based access (admin, teacher, staff) with refresh tokens
- **Camera Management**: RTSP, USB, IP camera support with status monitoring
- **Alert System**: Configurable alerts with severity levels and resolution workflow
- **Auto Reports**: Daily/weekly AI-generated reports from detection data
- **Scalable**: Async SQLAlchemy, connection pooling, rate limiting, structured logging

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Framework | FastAPI (Python 3.12) |
| Database | PostgreSQL 16 + SQLAlchemy (async) |
| AI/ML | YOLOv8, MediaPipe Pose, OpenCV, PyTorch |
| Auth | JWT (python-jose), bcrypt |
| Real-time | WebSockets |
| Infra | Docker, Docker Compose, Alembic |

## Quick Start

### Prerequisites

- Python 3.12+
- PostgreSQL 16
- Docker (optional)

### Local Development

```bash
# Clone and enter directory
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
venv\Scripts\activate     # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env
# Edit .env with your database credentials

# Run database migrations
alembic upgrade head

# Start development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Docker Deployment

```bash
docker-compose up -d
```

### API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- WebSocket: ws://localhost:8000/ws

## Project Structure

```
backend/
├── app/
│   ├── api/           # Route handlers
│   │   ├── auth.py        # Authentication endpoints
│   │   ├── students.py    # Student CRUD
│   │   ├── cameras.py     # Camera management
│   │   ├── alerts.py      # Alert system
│   │   ├── reports.py     # AI reports
│   │   ├── detections.py  # Detection logs
│   │   └── settings.py    # System settings
│   ├── core/          # Core configuration
│   │   ├── config.py       # Settings (env vars)
│   │   ├── security.py     # JWT, passwords
│   │   ├── dependencies.py # Auth dependencies
│   │   ├── exceptions.py   # Custom exceptions
│   │   └── logging.py      # Logging setup
│   ├── database/      # Database setup
│   │   └── session.py      # Async SQLAlchemy
│   ├── models/        # SQLAlchemy ORM models
│   │   ├── user.py
│   │   ├── student.py
│   │   ├── camera.py
│   │   ├── alert.py
│   │   ├── detection.py
│   │   └── report.py
│   ├── schemas/       # Pydantic schemas
│   ├── services/      # Business logic
│   │   ├── auth_service.py
│   │   ├── student_service.py
│   │   ├── camera_service.py
│   │   ├── alert_service.py
│   │   ├── detection_service.py
│   │   └── report_service.py
│   ├── ai/            # AI/ML pipeline
│   │   ├── detector.py        # YOLOv8 + MediaPipe
│   │   ├── feature_extractor.py # Gait analysis
│   │   └── pipeline.py        # Processing pipeline
│   ├── websocket/     # WebSocket management
│   │   ├── manager.py
│   │   └── handlers.py
│   ├── middleware/     # FastAPI middleware
│   │   ├── rate_limit.py
│   │   └── logging_middleware.py
│   ├── utils/         # Utilities
│   ├── tests/         # Test suite
│   └── main.py        # Application entry
├── alembic/           # Database migrations
├── uploads/           # File uploads
├── .env               # Environment variables
├── Dockerfile
├── docker-compose.yml
└── requirements.txt
```

## API Endpoints

### Authentication (`/api/v1/auth`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/register` | Register new user |
| POST | `/login` | Login |
| POST | `/refresh` | Refresh token |
| POST | `/logout` | Logout |
| GET | `/me` | Current user |
| PUT | `/me` | Update profile |
| POST | `/change-password` | Change password |

### Students (`/api/v1/students`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List students (paginated, filterable) |
| POST | `/` | Create student |
| GET | `/{id}` | Get student |
| PUT | `/{id}` | Update student |
| DELETE | `/{id}` | Delete student |

### Cameras (`/api/v1/cameras`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List cameras |
| POST | `/` | Add camera |
| GET | `/{id}` | Get camera |
| PUT | `/{id}` | Update camera |
| DELETE | `/{id}` | Delete camera |
| POST | `/{id}/test` | Test connection |
| POST | `/{id}/start` | Start streaming |
| POST | `/{id}/stop` | Stop streaming |
| GET | `/{id}/status` | Get status |

### Alerts (`/api/v1/alerts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List alerts |
| POST | `/` | Create alert |
| GET | `/{id}` | Get alert |
| POST | `/{id}/acknowledge` | Acknowledge |
| POST | `/{id}/resolve` | Resolve |
| POST | `/{id}/dismiss` | Dismiss |

### Reports (`/api/v1/reports`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List reports |
| POST | `/` | Create report |
| GET | `/{id}` | Get report |
| POST | `/generate` | Auto-generate |
| POST | `/{id}/archive` | Archive |

### Detections (`/api/v1/detections`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List detection logs |
| GET | `/{id}` | Get detection log |
| GET | `/stats/summary` | Detection stats |

### WebSocket (`/ws`)
| Event | Direction | Description |
|-------|-----------|-------------|
| `connected` | Server | Connection acknowledgment |
| `detection` | Server | Live detection data |
| `alert` | Server | New alert notification |
| `risk_score` | Server | Risk score update |
| `camera_status` | Server | Camera status change |
| `ping` | Client | Heartbeat |
| `pong` | Server | Heartbeat response |
| `subscribe` | Client | Subscribe to channels |
| `unsubscribe` | Client | Unsubscribe from channels |

## AI Pipeline

```
Camera Stream
    ↓
YOLOv8 Person Detection
    ↓
MediaPipe Pose Landmarks (33 keypoints)
    ↓
Feature Extraction:
  - Walking Speed
  - Body Sway
  - Arm Swing
  - Step Length
  - Balance Score
  - Movement Stability
    ↓
Risk Score Calculation (0-100)
    ↓
Database Storage + WebSocket Broadcast
    ↓
Frontend Dashboard
```

## Configuration

Key environment variables in `.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `SECRET_KEY` | JWT signing key | (required) |
| `DATABASE_URL` | Async PostgreSQL URL | postgresql+asyncpg://... |
| `YOLO_MODEL_PATH` | YOLOv8 model path | yolov8n.pt |
| `AI_PROCESSING_INTERVAL` | Seconds between AI processing | 2.0 |
| `RISK_SCORE_HIGH_THRESHOLD` | High risk threshold | 75 |
| `RISK_SCORE_MEDIUM_THRESHOLD` | Medium risk threshold | 40 |

## Testing

```bash
pytest app/tests/ -v
```

## Extending

The modular architecture supports adding new AI modules:

- **Pupil Detection**: Add module under `app/ai/`, create model + service, add API routes
- **Thermal Analysis**: Extend `AIPipeline` with thermal camera support
- **Electronic Nose**: Add sensor data ingestion via new WebSocket channel

## License

Proprietary — Safeguard AI
