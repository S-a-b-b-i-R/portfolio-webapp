import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { showToast } from "~/components/terminal-toast";
import { formatShortDate } from "~/lib/dates";
import { PALETTE_PAGES, PALETTE_URL, type PaletteData } from "~/lib/palette";
import { setTheme, useTheme } from "~/lib/theme";

// The command palette: a modal <dialog> (focus stays inside, Esc closes,
// focus returns to whatever opened it) holding a combobox. Typing filters,
// arrow keys move, Enter opens or runs the highlighted item.

type Item = {
  id: string;
  group: string;
  label: string;
  /** Mono detail on the right: a date, a host. */
  hint?: string;
  run: () => void | "keep-open";
  /** Other words that find it ("cv" for the résumé). */
  keywords?: string;
  /** Hidden unless the query is exactly one of these words. */
  secret?: string[];
};

/** Lower case without accents, so "resume" finds "résumé". */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Shown when nothing matches, so the search never dead-ends. */
const FALLBACK = ["page/contact", "copy-email", "page/"];

/** Search words for the pages, by path. */
const PAGE_KEYWORDS: Record<string, string> = {
  "/": "start index",
  "/projects": "work case studies portfolio plantflow",
  "/blog": "writing posts articles",
  "/about": "experience education cv bio papers publications",
  "/contact": "email hire message freelance",
  "/colophon": "lighthouse performance scores build",
};

// Fetched once per page load, on first open; a failure is retried on the
// next open.
let dataPromise: Promise<PaletteData> | undefined;
const loadData = () =>
  (dataPromise ??= fetch(PALETTE_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`${PALETTE_URL}: ${r.status}`);
      return r.json() as Promise<PaletteData>;
    })
    .catch((err: unknown) => {
      dataPromise = undefined;
      throw err;
    }));

const host = (href: string) => {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
};

/** Every word of the query appears in the item's label or keywords. */
const matches = (item: Item, words: string[]) => {
  if (item.secret) return item.secret.includes(words.join(" "));
  const text = fold(`${item.label} ${item.keywords ?? ""}`);
  return words.every((w) => text.includes(w));
};

export default function PaletteDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const theme = useTheme();
  const listId = useId();
  const [data, setData] = useState<PaletteData | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);

  // On every open until it has loaded.
  useEffect(() => {
    if (!open || data) return;
    loadData().then(
      (d) => {
        setData(d);
        setFailed(false);
      },
      () => setFailed(true),
    );
  }, [open, data]);

  // Open state lives in React; the dialog follows it.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      setActive(0);
      setCopied(false);
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (to: string) => () => {
      void navigate(to, { viewTransition: true });
    };
    // Files and other sites: a full page load, not a client-side route.
    const visit = (href: string) => () => {
      window.location.assign(href);
    };

    const list: Item[] = PALETTE_PAGES.map((p) => ({
      id: `page${p.to}`,
      group: "Pages",
      label: p.label,
      keywords: PAGE_KEYWORDS[p.to],
      run: go(p.to),
    }));
    if (data) {
      for (const p of data.projects) {
        list.push({
          id: `project-${p.slug}`,
          group: "Projects",
          label: p.title,
          run: go(`/projects/${p.slug}`),
        });
      }
      for (const p of data.posts) {
        list.push({
          id: `post-${p.slug}`,
          group: "Writing",
          label: p.title,
          hint: formatShortDate(p.publishedAt),
          run: go(`/blog/${p.slug}`),
        });
      }
    }
    list.push({
      id: "theme",
      group: "Actions",
      label:
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
      keywords: "dark light mode colour color",
      run: () => setTheme(theme === "dark" ? "light" : "dark"),
    });
    if (data) {
      list.push({
        id: "copy-email",
        group: "Actions",
        label: "Copy email address",
        keywords: "mail contact",
        hint: copied ? "Copied" : data.email,
        run: () => {
          void navigator.clipboard.writeText(data.email).then(
            () => setCopied(true),
            // No clipboard access: write it instead.
            () => window.location.assign(`mailto:${data.email}`),
          );
          return "keep-open";
        },
      });
      if (data.resumeUrl) {
        list.push({
          id: "resume",
          group: "Actions",
          label: "Open résumé",
          keywords: "cv pdf download",
          hint: "PDF",
          run: visit(data.resumeUrl),
        });
      }
      for (const p of data.profiles) {
        list.push({
          id: `profile-${p.href}`,
          group: "Actions",
          label: p.label,
          hint: host(p.href),
          run: visit(p.href),
        });
      }
    }
    list.push({
      id: "rss",
      group: "Actions",
      label: "RSS feed",
      keywords: "subscribe feed",
      hint: "XML",
      run: visit("/rss.xml"),
    });
    // The easter egg: not listed, found only by typing it.
    list.push({
      id: "whoami",
      group: "Actions",
      label: "whoami",
      hint: "terminal",
      secret: ["whoami", "sudo", "hire", "hire sabbir", "sudo hire sabbir"],
      run: () =>
        showToast([
          { prompt: true, text: "whoami" },
          {
            text: "sabbir: full-stack engineer, Dhaka. Builds the software a business runs on.",
          },
          { prompt: true, text: "sudo hire sabbir" },
          { text: "Permission granted. Say hello at /contact." },
        ]),
    });
    return list;
  }, [data, theme, copied, navigate]);

  const words = fold(query).split(/\s+/).filter(Boolean);
  const found = items.filter((i) => matches(i, words));
  const shown =
    found.length > 0
      ? found
      : items.filter((i) => FALLBACK.includes(i.id) && !i.secret);
  const current = shown[Math.min(active, shown.length - 1)];
  const optionId = (i: Item) => `${listId}-${i.id}`;

  // Keep the highlighted option in view as the arrow keys move it.
  useEffect(() => {
    if (!current) return;
    document
      .getElementById(optionId(current))
      ?.scrollIntoView({ block: "nearest" });
  });

  const run = (item: Item) => {
    if (item.run() !== "keep-open") onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!shown.length) return;
    const index = shown.indexOf(current!);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((index + step + shown.length) % shown.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(current!);
    }
  };

  const groups = [...new Set(shown.map((i) => i.group))];

  return (
    <dialog
      ref={dialogRef}
      aria-label="Search and commands"
      onClose={onClose}
      // A click on the backdrop lands on the dialog itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="palette mx-auto mt-[12vh] w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-rule bg-paper p-0 text-ink shadow-2xl backdrop:bg-paper/70 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center gap-3 border-b border-rule px-4 focus-within:border-accent">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 shrink-0 fill-none stroke-muted stroke-[1.5]"
        >
          <circle cx="10.5" cy="10.5" r="6.25" />
          <path strokeLinecap="round" d="m15.25 15.25 5 5" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={current ? optionId(current) : undefined}
          aria-label="Search pages, projects, writing and actions"
          placeholder="Search or jump to…"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="min-h-14 w-full bg-transparent text-lg outline-none placeholder:text-muted"
        />
      </div>

      {/* Always in the page, so screen readers announce the text when it
          appears. */}
      <p role="status" className="px-5 pt-4 text-muted empty:hidden">
        {found.length === 0
          ? `Nothing matches “${query}”. Try one of these:`
          : ""}
      </p>
      <div
        id={listId}
        role="listbox"
        aria-label="Results"
        className="max-h-[min(60vh,28rem)] overflow-y-auto overscroll-contain p-2"
      >
        {groups.map((g) => (
          <div
            key={g}
            role="group"
            aria-labelledby={`${listId}-${g}`}
            className="py-1"
          >
            <div
              id={`${listId}-${g}`}
              role="presentation"
              className="px-3 pt-2 pb-1 text-sm text-muted"
            >
              {g}
            </div>
            {shown
              .filter((i) => i.group === g)
              .map((i) => (
                <div
                  key={i.id}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === current}
                  onPointerMove={() => setActive(shown.indexOf(i))}
                  onClick={() => run(i)}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-md px-3 aria-selected:bg-accent/10 aria-selected:text-accent"
                >
                  <span className="max-w-[70%] shrink-0 truncate">
                    {i.label}
                  </span>
                  {i.hint && (
                    <span className="min-w-0 truncate meta text-muted normal-case">
                      {i.hint}
                    </span>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>

      {failed && (
        <p className="border-t border-rule px-4 py-2 text-sm text-muted">
          Projects and writing couldn’t be loaded; pages and actions still work.
        </p>
      )}
      <p
        aria-hidden="true"
        className="hidden border-t border-rule px-4 py-2 meta text-muted pointer-fine:block"
      >
        ↑↓ move · Enter open · Esc close
      </p>
      {/* Result count while typing; the copy confirmation. */}
      <p role="status" className="sr-only">
        {copied
          ? "Email address copied."
          : words.length
            ? `${shown.length || "No"} ${shown.length === 1 ? "result" : "results"}`
            : ""}
      </p>
    </dialog>
  );
}
