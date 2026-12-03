from comfy_client import ComfyClient, build_workflow

client = ComfyClient()
wf = build_workflow(
    prompt="A street musician plays guitar in a retro subway station. The camera slowly moves right. Ambient city noise and soft guitar music.",
    seed=12345,
    seconds=5,        # test 5 first, then change to 10
    megapixels=0.5,   # smaller for a faster first test
)

prompt_id = client.queue(wf)
print("Queued:", prompt_id)

outputs = client.wait(prompt_id)
print("Outputs:", outputs)

video = client.find_video(outputs)
path = client.download(video)
print("Saved to:", path)