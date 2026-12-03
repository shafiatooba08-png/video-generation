import type { GenerationJob } from "@/types/generation";

type ResultPanelProps = {
  job: GenerationJob;
  onRetry: () => void;
};

export function ResultPanel({ job, onRetry }: ResultPanelProps) {
  return (
    <section
      aria-live="polite"
      className="overflow-hidden rounded-[18px] border border-[#e8e6e0] bg-white p-5 shadow-[0_8px_32px_rgba(47,45,34,0.035)] sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Your result</h2>
          <p className="mt-1 text-[11px] text-[#898a83]">The preview will appear here.</p>
        </div>
        {job.status !== "idle" && (
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${statusStyle(job.status)}`}>
            {job.status}
          </span>
        )}
      </div>

      {job.status === "done" && job.videoUrl ? (
        <div>
          <div className="overflow-hidden rounded-[13px] bg-[#1f2924]">
            <video
              className="aspect-video w-full object-contain"
              controls
              playsInline
              src={job.videoUrl}
            >
              Your browser does not support video playback.
            </video>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold text-[#45463f]">Your video is ready</p>
              <p className="mt-1 text-[10px] text-[#92938c]">Generated just now</p>
            </div>
            <a
              className="rounded-lg border border-[#e3e3dc] px-3.5 py-2 text-[11px] font-semibold text-[#4e5e48] transition hover:border-[#b8c5b0] hover:bg-[#f8faf6]"
              download="motion-studio-video"
              href={job.videoUrl}
            >
              Download
              <span aria-hidden="true" className="ml-1.5">↓</span>
            </a>
          </div>
        </div>
      ) : job.status === "failed" ? (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-[13px] bg-[#faf8f5] px-8 text-center">
          <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#f5e8e3] text-[18px] text-[#b7614f]">
            !
          </span>
          <h3 className="text-[14px] font-semibold text-[#45443f]">Generation didn’t finish</h3>
          <p className="mt-2 max-w-[310px] text-[12px] leading-5 text-[#85857d]">
            {job.error ?? "Something went wrong while generating your video."}
          </p>
          <button
            className="mt-5 rounded-lg bg-[#29342b] px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#37463a]"
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : job.status === "submitting" ||
        job.status === "queued" ||
        job.status === "running" ? (
        <div className="flex min-h-[340px] flex-col justify-center rounded-[13px] bg-[#f5f5f0] p-7 sm:p-9">
          <div className="relative mb-7 aspect-video overflow-hidden rounded-xl bg-[#dfe5d8]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_22%,rgba(244,222,174,0.94),transparent_22%),linear-gradient(145deg,#8a9b79,#45574c_68%,#27362e)]" />
            <div className="absolute -bottom-9 -left-8 h-[45%] w-[115%] rotate-[-8deg] rounded-[50%] bg-[#23352d]/60" />
            <span className="absolute left-[28%] top-[24%] h-10 w-10 animate-pulse rounded-full bg-[#f5e6bd]/75 blur-[1px]" />
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#758a69]/30 border-t-[#758a69]" />
            <p className="text-center text-[12px] font-semibold text-[#484a43]">
              Generating your video, this can take 1-2 minutes
            </p>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-[13px] bg-[#f5f5f0] px-8 text-center">
          <div className="relative mb-5 h-[145px] w-[230px] overflow-hidden rounded-[13px] bg-[#dce2d5]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_23%,#f0dcb0_0_11%,transparent_11.5%),linear-gradient(160deg,#c8d1c1,#e8e8d9_57%,#c9d2c2)]" />
            <div className="absolute -bottom-9 -left-7 h-[85px] w-[280px] rotate-[-9deg] rounded-[50%] bg-[#879982]" />
            <div className="absolute -bottom-12 -right-10 h-[94px] w-[190px] rotate-[7deg] rounded-[50%] bg-[#647965]" />
            <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/70 text-[13px] text-[#51624c] shadow-sm backdrop-blur">
              ▶
            </span>
          </div>
          <h3 className="text-[13px] font-semibold text-[#4a4b45]">Your next idea, in motion</h3>
          <p className="mt-2 max-w-[280px] text-[11px] leading-5 text-[#91928a]">
            Your generated video will show up here. Add a prompt to get started.
          </p>
        </div>
      )}
    </section>
  );
}

function statusStyle(status: GenerationJob["status"]) {
  if (status === "done") return "bg-[#eaf2e6] text-[#59714f]";
  if (status === "failed") return "bg-[#f7e9e5] text-[#a65547]";
  if (status === "queued") return "bg-[#f5f0e2] text-[#8a7445]";
  if (status === "running" || status === "submitting") return "bg-[#edf0e9] text-[#66745d]";
  return "bg-[#f1f1ec] text-[#777a72]";
}
