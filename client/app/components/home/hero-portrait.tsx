/**
 * Hero option B: a halftone portrait in ink dots. The dots are an image mask
 * over the ink colour (`.halftone` in app.css), one mask per theme, made once
 * from a photo; the photo itself is not in the repo.
 */
export function HeroPortrait({ className = "" }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="Portrait of Sabbir Ahmed"
      className={`halftone aspect-[4/5] ${className}`}
    />
  );
}
