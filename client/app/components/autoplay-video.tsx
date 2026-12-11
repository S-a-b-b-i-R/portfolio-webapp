import { useEffect, useRef, useState } from "react";

type Props = {
  src: string;
  poster?: string;
  width: number;
  height: number;
  /** Describes what the clip shows (the video has no audio). */
  label: string;
  className?: string;
};

/**
 * A silent demo clip that plays only while on screen, with a pause button
 * (WCAG 2.2.2). Nothing downloads until it's near the viewport. Under reduced
 * motion it never autoplays; the button starts it.
 */
export function AutoplayVideo({
  src,
  poster,
  width,
  height,
  label,
  className = "",
}: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // The visitor's own pause wins over scrolling back into view.
  const userPaused = useRef(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      userPaused.current = true;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry!.isIntersecting) {
          if (!userPaused.current) void video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  function toggle() {
    const video = ref.current!;
    if (video.paused) {
      userPaused.current = false;
      void video.play().catch(() => {});
    } else {
      userPaused.current = true;
      video.pause();
    }
  }

  return (
    <div className="relative">
      <video
        ref={ref}
        src={src}
        poster={poster}
        width={width}
        height={height}
        aria-label={label}
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className={className}
      />
      <button
        type="button"
        onClick={toggle}
        className="absolute right-3 bottom-3 inline-flex min-h-9 items-center gap-2 rounded-full bg-paper/90 px-3 meta text-ink transition-colors hover:bg-paper pointer-coarse:min-h-11"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-3 fill-current"
        >
          {playing ? (
            <path d="M4 3h3v10H4zM9 3h3v10H9z" />
          ) : (
            <path d="M4 2.5v11l9-5.5z" />
          )}
        </svg>
        {playing ? "Pause" : "Play"}
        <span className="sr-only"> demo</span>
      </button>
    </div>
  );
}
