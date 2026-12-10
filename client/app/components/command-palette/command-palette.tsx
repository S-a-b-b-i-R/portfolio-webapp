import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

// The header's search button and the Ctrl+K / Cmd+K shortcut. Only this part
// ships with every page; the dialog is a separate chunk, fetched on first
// open (or when the pointer reaches the button, to have it ready).
const PaletteDialog = lazy(() => import("./palette-dialog"));
const preload = () => void import("./palette-dialog");

// The shortcut hint: "Ctrl K" in the prerendered HTML, "⌘K" on Apple devices
// once hydrated. The platform never changes, so nothing to subscribe to.
const noSubscribe = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform);

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  // Mounted on first open, then kept, so its data and state survive closing.
  const [used, setUsed] = useState(false);
  const mac = useSyncExternalStore(noSubscribe, isApple, () => false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === "k" &&
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey
      ) {
        e.preventDefault();
        setUsed(true);
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onPointerEnter={preload}
        onFocus={preload}
        onClick={() => {
          setUsed(true);
          setOpen(true);
        }}
        className="inline-flex size-11 items-center justify-center gap-2 rounded-full text-muted transition-colors hover:text-ink sm:pointer-fine:w-auto sm:pointer-fine:px-2"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 fill-none stroke-current stroke-[1.5]"
        >
          <circle cx="10.5" cy="10.5" r="6.25" />
          <path strokeLinecap="round" d="m15.25 15.25 5 5" />
        </svg>
        {/* Its name is text, not aria-label, so the visible shortcut hint
            doesn't contradict it; the hint itself is hidden from readers. */}
        <span className="sr-only">Search and commands</span>
        {/* The shortcut, for keyboards only. */}
        <kbd
          aria-hidden="true"
          className="hidden meta whitespace-nowrap sm:pointer-fine:inline"
        >
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      {used && (
        <Suspense fallback={null}>
          <PaletteDialog open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
