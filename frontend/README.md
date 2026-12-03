# Motion Studio

A Next.js frontend for an AI video generation app. Describe a scene, choose a
video length, and preview or download the result.

## Run locally

Set `NEXT_PUBLIC_API_URL` in `.env.local` to the URL of the Python backend. The
default local backend address is `http://localhost:8000`.

Install dependencies and start the frontend:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The backend must be
running separately for video generation.

## Environment variables

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the generation backend, for example `http://localhost:8000`. |

Restart the dev server after changing environment variables.

## Backend API

The frontend sends JSON to `POST /api/generate` with `prompt` and `seconds`,
then polls `GET /api/jobs/{job_id}` until the job is done or failed. Completed
jobs return a relative `video_url`, which the frontend joins to the backend
base URL to play or download the generated video.

Start image uploads and image-to-video generation are not supported yet.
