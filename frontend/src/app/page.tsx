"use client";

import Link from "next/link";
import { GenerationForm } from "@/components/GenerationForm";
import { ResultPanel } from "@/components/ResultPanel";
import { useGenerationJob } from "@/hooks/useGenerationJob";
import type { GenerationInput } from "@/types/generation";

export default function Home() {
  const { job, generate, retry, isActive } = useGenerationJob();

  function handleGenerate(input: GenerationInput) {
    void generate(input);
  }

  return (
    <main className="min-h-screen px-5 pb-12 pt-6 sm:px-8 sm:pt-8">
      <div className="mx-auto max-w-[1180px]">
        <header className="mb-9 flex items-center justify-between">
          <Link aria-label="Motion Studio home" className="flex items-center gap-3" href="/">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="text-[17px] font-semibold tracking-[-0.04em] text-[#20211f]">
              motion<span className="font-normal text-[#777a72]">studio</span>
            </span>
          </Link>
          <div className="hidden items-center gap-2 text-[12px] font-medium text-[#777a72] sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#82a27c]" />
            Ready to create
          </div>
        </header>

        <section className="mb-7 max-w-[710px]">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.19em] text-[#8a8b83]">
            Your ideas, in motion
          </p>
          <h1 className="text-[35px] font-medium leading-[1.12] tracking-[-0.055em] text-[#22231f] sm:text-[43px]">
            Make a moment
            <br className="sm:hidden" /> come alive.
          </h1>
          <p className="mt-3 max-w-[500px] text-[14px] leading-6 text-[#777a72]">
            Describe a scene, set the details, and turn your imagination into a
            video.
          </p>
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)]">
          <GenerationForm active={isActive} onGenerate={handleGenerate} />
          <ResultPanel job={job} onRetry={retry} />
        </div>

        <footer className="mt-7 flex flex-col gap-1 border-t border-[#e7e5df] pt-4 text-[11px] text-[#92938c] sm:flex-row sm:items-center sm:justify-between">
          <span>Thoughtful tools for turning ideas into moving images.</span>
          <span>Prompts are yours.</span>
        </footer>
      </div>
    </main>
  );
}
