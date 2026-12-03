export type GenerationStatus = "queued" | "running" | "done" | "failed";

export type GenerationInput = {
  prompt: string;
  seconds: number;
};

export type StartGenerationResponse = {
  job_id: string;
};

export type JobResponse = {
  status: GenerationStatus;
  video_url: string | null;
  error: string | null;
};

export type GenerationJob = {
  status: "idle" | "submitting" | GenerationStatus;
  videoUrl: string | null;
  error: string | null;
};
