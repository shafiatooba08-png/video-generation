import json
import time
import uuid
from pathlib import Path

import requests

from config import settings

WORKFLOW_PATH = Path("workflows/ltx25_t2v.json")
I2V_WORKFLOW_PATH = Path("workflows/ltx25_i2v.json")


def build_workflow(prompt: str, seed: int, seconds: int, megapixels: float = 0.9) -> dict:
    """Load the exported LTX 2.5 workflow and fill in the user's values."""
    wf = json.loads(WORKFLOW_PATH.read_text(encoding="utf-8"))

    wf["405:376"]["inputs"]["value"] = prompt        # prompt text
    wf["405:339"]["inputs"]["noise_seed"] = seed     # seed, stage 1
    wf["405:338"]["inputs"]["noise_seed"] = seed     # seed, stage 2
    wf["405:362"]["inputs"]["value"] = seconds       # duration in seconds
    wf["409"]["inputs"]["megapixels"] = megapixels   # controls width/height

    wf.pop("413", None)  # unconnected SaveVideo node, would fail validation
    return wf


def build_workflow_i2v(
    prompt: str, seed: int, seconds: int, image_name: str, megapixels: float = 0.9
) -> dict:
    """Load the exported LTX 2.5 image-to-video workflow and fill in the user's values."""
    wf = json.loads(I2V_WORKFLOW_PATH.read_text(encoding="utf-8"))

    wf["395"]["inputs"]["image"] = image_name         # uploaded start image
    wf["398:376"]["inputs"]["value"] = prompt         # prompt text
    wf["398:339"]["inputs"]["noise_seed"] = seed      # seed, stage 1
    wf["398:338"]["inputs"]["noise_seed"] = seed      # seed, stage 2
    wf["398:362"]["inputs"]["value"] = seconds        # duration in seconds
    wf["403"]["inputs"]["megapixels"] = megapixels    # controls width/height
    return wf


class ComfyClient:
    def __init__(self):
        self.base = settings.comfy_url.rstrip("/")
        self.client_id = str(uuid.uuid4())

    def upload_image(self, image_path: Path) -> str:
        """Upload an image to ComfyUI's input folder and return the name for LoadImage."""
        # Random prefix so two users uploading "photo.png" never overwrite each other
        unique_name = f"{uuid.uuid4().hex}_{image_path.name}"
        with open(image_path, "rb") as f:
            r = requests.post(
                f"{self.base}/upload/image",
                files={"image": (unique_name, f)},
                data={"type": "input"},
                timeout=60,
            )
        r.raise_for_status()
        info = r.json()
        if info.get("subfolder"):
            return f"{info['subfolder']}/{info['name']}"
        return info["name"]

    def queue(self, workflow: dict) -> str:
        r = requests.post(
            f"{self.base}/prompt",
            json={"prompt": workflow, "client_id": self.client_id},
            timeout=30,
        )
        if r.status_code != 200:
            raise RuntimeError(f"ComfyUI rejected the workflow: {r.text}")
        return r.json()["prompt_id"]

    def wait(self, prompt_id: str, timeout: int = 1800, poll: int = 3) -> dict:
        start = time.time()
        while time.time() - start < timeout:
            r = requests.get(f"{self.base}/history/{prompt_id}", timeout=30)
            history = r.json()
            if prompt_id in history:
                entry = history[prompt_id]
                if entry.get("status", {}).get("status_str") == "error":
                    raise RuntimeError(f"Generation failed: {entry['status']}")
                return entry["outputs"]
            time.sleep(poll)
        raise TimeoutError("Video generation timed out")

    def find_video(self, outputs: dict) -> dict:
        for node_output in outputs.values():
            for key in ("images", "videos", "gifs"):
                for f in node_output.get(key, []):
                    if f["filename"].lower().endswith((".mp4", ".webm", ".webp", ".gif")):
                        return f
        raise RuntimeError(f"No video found in outputs: {outputs}")

    def download(self, file_info: dict) -> Path:
        params = {
            "filename": file_info["filename"],
            "subfolder": file_info.get("subfolder", ""),
            "type": file_info.get("type", "output"),
        }
        out_dir = Path(settings.output_dir)
        out_dir.mkdir(exist_ok=True)
        dest = out_dir / file_info["filename"]
        with requests.get(f"{self.base}/view", params=params, stream=True, timeout=120) as r:
            r.raise_for_status()
            with open(dest, "wb") as f:
                for chunk in r.iter_content(chunk_size=1024 * 1024):
                    f.write(chunk)
        return dest