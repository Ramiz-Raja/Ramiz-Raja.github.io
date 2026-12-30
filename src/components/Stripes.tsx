/**
 * Jersey stripes that join two sections. "fall" hangs the previous colour over
 * this section and draws it up; "rise" grows this section's colour over the
 * stadium above it. Driven by ScrollStage.
 */
export function Stripes({ mode, tone }: { mode: "rise" | "fall"; tone: "blue" | "garnet" }) {
  return (
    <div className={`stripes stripes--${mode} ${tone}`} data-stripes={mode} aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => <span key={i} />)}
    </div>
  );
}
