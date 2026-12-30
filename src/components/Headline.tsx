/** Letters turn over like cards in the crowd. Screen readers get the plain text. */
export function Headline({ id, lines, className = "" }: { id: string; lines: string[]; className?: string }) {
  return (
    <h2 id={id} className={`headline ${className}`}>
      <span className="sr">{lines.join(" ")}</span>
      {lines.map((line) => (
        <span className="line" aria-hidden="true" key={line}>
          {[...line].map((c, i) => <i key={i}>{c === " " ? "\u00a0" : c}</i>)}
        </span>
      ))}
    </h2>
  );
}
