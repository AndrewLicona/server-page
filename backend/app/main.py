from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import shutil
import psutil
import logging

logger = logging.getLogger("uvicorn.error")

app = FastAPI(title="Server Page Public Metrics")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=[],
)

class HealthResponse(BaseModel):
    status: str


@app.get("/health", response_model=HealthResponse)
def health():
    return {"status": "ok"}


class SystemMetrics(BaseModel):
    cpu: float
    memory: float
    disk: float
    uptime: int


@app.get("/api/metrics", response_model=SystemMetrics)
def get_metrics():
    cpu = psutil.cpu_percent(interval=None)
    memory = psutil.virtual_memory().percent
    disk = 0.0
    try:
        usage = shutil.disk_usage("/")
        disk = round((usage.used / usage.total) * 100, 1)
    except Exception:
        disk = 0.0

    uptime = 0
    try:
        with open("/proc/uptime", "r", encoding="utf-8") as f:
            uptime = int(float(f.read().split()[0]))
    except Exception:
        uptime = 0

    return {
        "cpu": round(cpu, 1),
        "memory": round(memory, 1),
        "disk": disk,
        "uptime": uptime,
    }
