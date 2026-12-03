from pathlib import Path

from comfy_client import ComfyClient, build_workflow_i2v

client = ComfyClient()

image_name = client.upload_image(Path("test.png"))  # put any image next to this file
print("Uploaded as:", image_name)

workflow = build_workflow_i2v(
    prompt="The person slowly turns their head and smiles, soft wind moves the hair.",
    seed=123,
    seconds=3,
    image_name=image_name,
)
prompt_id = client.queue(workflow)
print("Queued:", prompt_id)

outputs = client.wait(prompt_id)
path = client.download(client.find_video(outputs))
print("Saved:", path)