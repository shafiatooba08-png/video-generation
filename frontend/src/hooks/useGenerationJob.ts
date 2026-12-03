"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pollGeneration, startGeneration } from "@/lib/api";
import type { GenerationInput, GenerationJob } from "@/types/generation";

const initialJob: GenerationJob = {
  status: "idle",
  videoUrl: null,
  error: null,
};

export function useGenerationJob() {
  const [job, setJob] = useState<GenerationJob>(initialJob);
  const controllerRef = useRef<AbortController | null>(null);
  const lastInputRef = useRef<GenerationInput | null>(null);

  const stopCurrentJob = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  useEffect(() => stopCurrentJob, [stopCurrentJob]);

  const generate = useCallback(
    async (input: GenerationInput) => {
      stopCurrentJob();
      lastInputRef.current = input;
      const controller = new AbortController();
      controllerRef.current = controller;
      setJob({ ...initialJob, status: "submitting" });

      try {
        const jobId = await startGeneration(
          input.prompt,
          input.seconds,
          controller.signal,
        );
        if (controller.signal.aborted) return;

        setJob({ ...initialJob, status: "queued" });
        const videoUrl = await pollGeneration(
          jobId,
          controller.signal,
          (status) => {
            if (!controller.signal.aborted) {
              setJob((current) => ({ ...current, status }));
            }
          },
        );
        if (controller.signal.aborted) return;
        setJob({ status: "done", videoUrl, error: null });
      } catch (error) {
        if (controller.signal.aborted) return;
        setJob({
          ...initialJob,
          status: "failed",
          error:
            error instanceof Error
              ? error.message
              : "Something went wrong while generating your video.",
        });
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
      }
    },
    [stopCurrentJob],
  );

  const retry = useCallback(() => {
    if (lastInputRef.current) {
      void generate(lastInputRef.current);
    }
  }, [generate]);

  return {
    job,
    generate,
    retry,
    isActive:
      job.status === "submitting" ||
      job.status === "queued" ||
      job.status === "running",
  };
}
