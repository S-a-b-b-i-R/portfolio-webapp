/** Right arrow, drawn to match the text stroke. Decorative. */
export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`fill-none stroke-current stroke-[1.5] ${className}`}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 12h16m-6-6 6 6-6 6"
      />
    </svg>
  );
}
