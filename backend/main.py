import random
import uuid
from pathlib import Path

from fastapi import BackgroundTasks, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from comfy_client import ComfyClient, build_workflow, build_workflow_i2v
from config import settings

app = FastAPI(title="Video Gen API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory job store. Fine for now, but it resets when the server restarts.
jobs: dict[str, dict] = {}

UPLOAD_DIR = Path("uploads")
ALLOWED_IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB


class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=2000)
    seconds: int = Field(default=5, ge=3, le=10)
    seed: int | None = None


def run_job(job_id: str, req: GenerateRequest) -> None:
    jobs[job_id]["status"] = "running"
    try:
        seed = req.seed if req.seed is not None else random.randint(0, 2**32 - 1)
        client = ComfyClient()
        workflow = build_workflow(prompt=req.prompt, seed=seed, seconds=req.seconds)
        prompt_id = client.queue(workflow)
        outputs = client.wait(prompt_id)
        video = client.find_video(outputs)
        path = client.download(video)
        jobs[job_id].update(status="done", video_url=f"/api/videos/{path.name}")
    except Exception as e:
        jobs[job_id].update(status="failed", error=str(e))


def run_job_i2v(
    job_id: str, prompt: str, seed: int | None, seconds: int, image_path: Path
) -> None:
    jobs[job_id]["status"] = "running"
    try:
        seed = seed if seed is not None else random.randint(0, 2**32 - 1)
        client = ComfyClient()
        image_name = client.upload_image(image_path)  # send the image to ComfyUI first
        workflow = build_workflow_i2v(
            prompt=prompt, seed=seed, seconds=seconds, image_name=image_name
        )
        prompt_id = client.queue(workflow)
        outputs = client.wait(prompt_id)
        video = client.find_video(outputs)
        path = client.download(video)
        jobs[job_id].update(status="done", video_url=f"/api/videos/{path.name}")
    except Exception as e:
        jobs[job_id].update(status="failed", error=str(e))
    finally:
        image_path.unlink(missing_ok=True)  # always delete the temporary upload


@app.post("/api/generate")
def generate(req: GenerateRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    jobs[job_id] = {"status": "queued", "video_url": None, "error": None}
    background_tasks.add_task(run_job, job_id, req)
    return {"job_id": job_id}


@app.post("/api/generate-i2v")
async def generate_i2v(
    background_tasks: BackgroundTasks,
    prompt: str = Form(min_length=3, max_length=2000),
    seconds: int = Form(default=5, ge=3, le=10),
    seed: int | None = Form(default=None),
    image: UploadFile = File(...),
):
    if image.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Image must be PNG, JPEG or WebP")

    data = await image.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image is too large (max 10 MB)")

    # Save under our own random name; never trust the filename the user sent
    UPLOAD_DIR.mkdir(exist_ok=True)
    suffix = Path(image.filename or "").suffix.lower() or ".png"
    image_path = UPLOAD_DIR / f"{uuid.uuid4().hex}{suffix}"
    image_path.write_bytes(data)

    job_id = str(uuid.uuid4())
    jobs[job_id] = {"status": "queued", "video_url": None, "error": None}
    background_tasks.add_task(run_job_i2v, job_id, prompt, seed, seconds, image_path)
    return {"job_id": job_id}


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str):
    job = jobs.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@app.get("/api/videos/{filename}")
def get_video(filename: str):
    path = Path(settings.output_dir) / Path(filename).name  # .name blocks path tricks like ../
    if not path.exists():
        raise HTTPException(status_code=404, detail="Video not found")
    return FileResponse(path, media_type="video/mp4")