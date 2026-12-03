import {
  MAX_WAIT_MS,
  POLL_INTERVAL_MS,
} from "@/lib/constants";
import type {
  GenerationStatus,
  JobResponse,
  StartGenerationResponse,
} from "@/types/generation";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

type ApiErrorResponse = {
  detail?: unknown;
  error?: unknown;
};

function getApiBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. Add it to .env.local",
    );
  }
  return API_BASE_URL;
}

async function fetchApi(url: string, signal: AbortSignal, init?: RequestInit) {
  try {
    return await fetch(url, { ...init, signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    if (error instanceof TypeError) {
      throw new Error(
        "Could not connect to the video generation backend. Check that it is running and try again.",
      );
    }
    throw error;
  }
}

async function getErrorMessage(response: Response): Promise<string> {
  const payload = (await response.json().catch(() => null)) as
    | ApiErrorResponse
    | null;
  const message = [payload?.error, payload?.detail].find(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return message ?? `The server returned an error (${response.status}).`;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object") {
    throw new Error("The server returned an empty or invalid response.");
  }
  return payload as T;
}

export async function startGeneration(
  prompt: string,
  seconds: number,
  signal: AbortSignal = new AbortController().signal,
): Promise<string> {
  const response = await fetchApi(`${getApiBaseUrl()}/api/generate`, signal, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, seconds }),
  });
  const payload = await readJson<StartGenerationResponse>(response);
  if (typeof payload.job_id !== "string" || payload.job_id.length === 0) {
    throw new Error("The server did not return a job ID.");
  }
  return payload.job_id;
}

export async function pollGeneration(
  jobId: string,
  signal: AbortSignal = new AbortController().signal,
  onStatus?: (status: Extract<GenerationStatus, "queued" | "running">) => void,
): Promise<string> {
  const apiBaseUrl = getApiBaseUrl();
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  if (signal.aborted) {
    throw new DOMException("Request aborted.", "AbortError");
  }
  signal.addEventListener("abort", abortFromCaller, { once: true });

  const timeoutId = setTimeout(() => controller.abort(), MAX_WAIT_MS);
  const startedAt = Date.now();

  try {
    while (true) {
      if (Date.now() - startedAt >= MAX_WAIT_MS) {
        throw new Error("Generation timed out. Please try again.");
      }

      const response = await fetchApi(
        `${apiBaseUrl}/api/jobs/${encodeURIComponent(jobId)}`,
        controller.signal,
      );
      if (response.status === 404) {
        throw new Error("The job was lost, please try again.");
      }

      const payload = await readJson<JobResponse>(response);
      if (payload.status === "failed") {
        throw new Error(payload.error || "The video generation failed.");
      }
      if (payload.status === "done") {
        if (typeof payload.video_url !== "string" || !payload.video_url) {
          throw new Error("The server finished the job without a video URL.");
        }
        return `${apiBaseUrl}${payload.video_url}`;
      }
      if (payload.status !== "queued" && payload.status !== "running") {
        throw new Error("The server returned an unknown generation status.");
      }
      onStatus?.(payload.status);

      await delay(POLL_INTERVAL_MS, controller.signal);
    }
  } catch (error) {
    if (controller.signal.aborted && !signal.aborted) {
      throw new Error("Generation timed out. Please try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    signal.removeEventListener("abort", abortFromCaller);
  }
}

function delay(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Request aborted.", "AbortError"));
      return;
    }

    const timeoutId = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    const abort = () => {
      clearTimeout(timeoutId);
      signal.removeEventListener("abort", abort);
      reject(new DOMException("Request aborted.", "AbortError"));
    };
    signal.addEventListener("abort", abort, { once: true });
  });
}
