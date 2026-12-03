"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  DEFAULT_SECONDS,
  MAX_PROMPT_LENGTH,
  MAX_SECONDS,
  MIN_PROMPT_LENGTH,
  MIN_SECONDS,
} from "@/lib/constants";
import type { GenerationInput } from "@/types/generation";

type FieldErrors = Partial<Record<"prompt" | "seconds", string>>;

type GenerationFormProps = {
  active: boolean;
  onGenerate: (input: GenerationInput) => void;
};

const controlClass = "form-control px-3.5 py-3 text-[13px]";
const labelClass = "mb-2 block text-[12px] font-semibold text-[#41423d]";

export function GenerationForm({ active, onGenerate }: GenerationFormProps) {
  const [prompt, setPrompt] = useState("");
  const [seconds, setSeconds] = useState(DEFAULT_SECONDS);
  const [errors, setErrors] = useState<FieldErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();
    const nextErrors: FieldErrors = {};

    if (trimmedPrompt.length < MIN_PROMPT_LENGTH) {
      nextErrors.prompt = `Prompt must be at least ${MIN_PROMPT_LENGTH} characters.`;
    } else if (trimmedPrompt.length > MAX_PROMPT_LENGTH) {
      nextErrors.prompt = `Prompt must be no more than ${MAX_PROMPT_LENGTH} characters.`;
    }
    if (
      !Number.isInteger(seconds) ||
      seconds < MIN_SECONDS ||
      seconds > MAX_SECONDS
    ) {
      nextErrors.seconds = `Duration must be between ${MIN_SECONDS} and ${MAX_SECONDS} seconds.`;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onGenerate({ prompt: trimmedPrompt, seconds });
  }

  return (
    <form
      className="rounded-[18px] border border-[#e8e6e0] bg-white p-5 shadow-[0_8px_32px_rgba(47,45,34,0.035)] sm:p-6"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Create your video</h2>
          <p className="mt-1 text-[11px] text-[#898a83]">A few details are all it takes.</p>
        </div>
        <span className="rounded-full bg-[#f1f3ed] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#63765b]">
          Text to video
        </span>
      </div>

      <div className="mb-5">
        <div className={labelClass}>
          Start image <span className="font-normal text-[#92938c]">· optional</span>
        </div>
        {/* TODO: Re-enable start image upload when image-to-video is supported. */}
        <div
          aria-disabled="true"
          className="flex min-h-[74px] w-full items-center gap-3 rounded-xl border border-dashed border-[#dcdcd5] bg-[#fcfcfa] px-4 opacity-70"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#f0f1ec] text-[18px] text-[#6e8065]">
            +
          </span>
          <span>
            <span className="block text-[12px] font-medium text-[#4c4d47]">Image-to-video is not supported yet</span>
            <span className="mt-1 block text-[10px] text-[#96978f]">Text prompts are supported</span>
          </span>
        </div>
      </div>

      <div className="mb-5">
        <label className={labelClass} htmlFor="prompt">
          Prompt <span className="text-[#c05d49]">*</span>
        </label>
        <textarea
          className={`${controlClass} min-h-[118px] resize-y leading-[1.6]`}
          disabled={active}
          id="prompt"
          onChange={(event) => {
            setPrompt(event.target.value);
            setErrors((current) => ({ ...current, prompt: undefined }));
          }}
          placeholder="A quiet coastal town at golden hour, waves catching the last light..."
          value={prompt}
        />
        <div className="mt-1.5 flex items-center justify-between">
          {errors.prompt ? (
            <p className="text-[11px] text-[#b84d3f]">{errors.prompt}</p>
          ) : (
            <p className="text-[10px] text-[#999a93]">
              Describe the scene, movement, and mood.
            </p>
          )}
          <span className="text-[10px] text-[#a2a39b]">
            {prompt.length} / {MAX_PROMPT_LENGTH} characters
          </span>
        </div>
      </div>

      <details className="group border-t border-[#eeede8] pt-4">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[12px] font-semibold text-[#4a4b45] marker:content-none">
          <span>Video settings</span>
          <span className="flex items-center gap-1.5 text-[10px] font-medium text-[#8d8e86]">
            Choose the video length
            <span className="text-[14px] transition group-open:rotate-180">⌄</span>
          </span>
        </summary>
        <div className="mt-4 max-w-[220px]">
          <label className={labelClass} htmlFor="duration">
            Duration · seconds
          </label>
          <input
            className={controlClass}
            disabled={active}
            id="duration"
            max={MAX_SECONDS}
            min={MIN_SECONDS}
            onChange={(event) => {
              setSeconds(Number(event.target.value));
              setErrors((current) => ({ ...current, seconds: undefined }));
            }}
            type="number"
            value={seconds}
          />
          {errors.seconds && (
            <p className="mt-1 text-[11px] text-[#b84d3f]">{errors.seconds}</p>
          )}
        </div>
      </details>

      <button
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#29342b] px-4 py-3.5 text-[12px] font-semibold text-white shadow-[0_3px_8px_rgba(40,52,43,0.12)] transition hover:bg-[#37463a] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={active}
        type="submit"
      >
        {active ? (
          <>
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
            Generation in progress
          </>
        ) : (
          <>
            Generate video
            <span aria-hidden="true" className="text-[15px] leading-none">↗</span>
          </>
        )}
      </button>
      <p className="mt-2 text-center text-[10px] text-[#a0a199]">Generation may take a few minutes.</p>
    </form>
  );
}
