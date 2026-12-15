import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * The site's one demo player (review F9): a silent clip that plays only while
 * on screen, with a Pause/Play button (WCAG 2.2.2) and a Full screen button,
 * so the screens can be read on a phone (review F22). Nothing downloads until
 * it plays. Under reduced motion it never autoplays; Play starts it.
 *
 * `DemoVideo` renders its own <video> (home). Case-study clips come from
 * Markdown as plain HTML with native controls (they work without
 * JavaScript); `ProseDemos` swaps those for the same controls.
 */

type Props = {
  src: string;
  poster?: string;
  width: number;
  height: number;
  /** Describes what the clip shows (the video has no audio). */
  label: string;
  className?: string;
};

export function DemoVideo({
  src,
  poster,
  width,
  height,
  label,
  className = "",
}: Props) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  return (
    <div className="relative">
      <video
        ref={setVideo}
        src={src}
        poster={poster}
        width={width}
        height={height}
        aria-label={label}
        muted
        loop
        playsInline
        preload="none"
        className={className}
      />
      {video && <DemoControls video={video} />}
    </div>
  );
}

/**
 * Finds the Markdown clips (`<div class="demo"><video data-demo>`) inside
 * `root` and gives each the demo controls.
 */
export function ProseDemos({ root }: { root: HTMLElement | null }) {
  // The prose is set once from the loader's HTML, so the clips found when
  // it mounts are the clips for good.
  const videos = useMemo(
    () => [
      ...(root?.querySelectorAll<HTMLVideoElement>("video[data-demo]") ?? []),
    ],
    [root],
  );
  return videos.map((v, i) =>
    v.parentElement
      ? createPortal(<DemoControls video={v} />, v.parentElement, String(i))
      : null,
  );
}

type FullscreenVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
};

function DemoControls({ video }: { video: HTMLVideoElement }) {
  const [playing, setPlaying] = useState(false);
  // The visitor's own pause wins over scrolling back into view.
  const userPaused = useRef(false);

  useEffect(() => {
    // Markdown clips arrive with native controls (for no-JS visitors); they
    // are already muted and looped by their attributes.
    video.removeAttribute("controls");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      userPaused.current = true;
    }
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    // Native controls only while full screen (to scrub or leave).
    const onFullscreen = () => {
      video.toggleAttribute("controls", document.fullscreenElement === video);
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (document.fullscreenElement === video) return;
        if (entry!.isIntersecting) {
          if (!userPaused.current) void video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(video);
    return () => {
      io.disconnect();
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, [video]);

  function toggle() {
    if (video.paused) {
      userPaused.current = false;
      void video.play().catch(() => {});
    } else {
      userPaused.current = true;
      video.pause();
    }
  }

  function fullscreen() {
    const v = video as FullscreenVideo;
    userPaused.current = false;
    void v.play().catch(() => {});
    if (v.requestFullscreen) {
      void v
        .requestFullscreen()
        // Phones: the clips are landscape, so turn the screen where allowed.
        .then(() =>
          (
            screen.orientation as ScreenOrientation & {
              lock?: (o: string) => Promise<void>;
            }
          )
            .lock?.("landscape")
            .catch(() => {}),
        )
        .catch(() => {});
    } else {
      // iPhone Safari: only the video's own full-screen player.
      v.webkitEnterFullscreen?.();
    }
  }

  const button =
    "inline-flex min-h-9 items-center gap-2 rounded-full bg-paper/90 px-3 meta text-ink transition-colors hover:bg-paper pointer-coarse:min-h-11";

  return (
    <div className="absolute right-3 bottom-3 flex gap-2">
      <button type="button" onClick={toggle} className={button}>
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
      <button
        type="button"
        onClick={fullscreen}
        aria-label="Full screen demo"
        className={`${button} justify-center pointer-coarse:min-w-11`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-3 fill-none stroke-current stroke-[1.5]"
        >
          <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
        </svg>
      </button>
    </div>
  );
}
