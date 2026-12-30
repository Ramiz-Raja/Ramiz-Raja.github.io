import type { ReactNode } from "react";
import type { ProjectId } from "@/data/profile";
import s from "./Exhibits.module.css";

/**
 * Hand-drawn explanations of what each project does. They use sample text, not
 * screenshots, and are labelled that way in the trophy room.
 */

function Appeals() {
  const rows = [0, 1, 2, 3, 4, 5, 6, 7];
  const marks: Record<number, string> = { 2: "Payer", 4: "Reason", 6: "Service date" };
  return (
    <svg viewBox="0 0 360 440" className={s.appeals}>
      <g transform="rotate(-4 180 220)">
        <rect x="62" y="52" width="250" height="330" fill="#5a0620" opacity=".55" />
        <rect x="52" y="42" width="250" height="330" fill="#0b1036" stroke="#f0be3c" strokeWidth="2" />
        <rect x="74" y="66" width="104" height="13" fill="#d7def5" />
        <rect x="74" y="88" width="66" height="7" fill="#5f6ca6" />
        {rows.map((i) => (
          <g key={i} transform={`translate(74 ${122 + i * 27})`}>
            {marks[i] && <rect className={s.mark} style={{ animationDelay: `${fix(0.5 + i * 0.16)}s` }} x="-7" y="-8" width="220" height="23" fill="#8e0d3f" />}
            <rect width={[190, 164, 112, 176, 138, 196, 100, 150][i]} height="7" fill={marks[i] ? "#e3b6c8" : "#3d4983"} />
            {marks[i] && <text className={s.tag} style={{ animationDelay: `${fix(0.8 + i * 0.16)}s` }} x="206" y="7.5" textAnchor="end">{marks[i]}</text>}
          </g>
        ))}
      </g>
      <g className={s.denied}>
        <rect x="-86" y="-27" width="172" height="54" fill="#5d0729" stroke="#d92b4b" strokeWidth="6" />
        <text y="13" textAnchor="middle" >Denied</text>
      </g>
      <g className={s.appealed}>
        <rect x="-112" y="-35" width="224" height="70" fill="#0f4aa6" />
        <text y="16" textAnchor="middle">Appeal ready</text>
      </g>
    </svg>
  );
}

/** Fixed precision, so the server and the browser print identical markup. */
const fix = (n: number) => Math.round(n * 100) / 100;

const passages = Array.from({ length: 86 }, (_, i) => {
  // Even scatter from the golden angle, nudged so it does not read as a spiral.
  const a = i * 2.39996;
  const r = 19 * Math.sqrt(i + 0.6);
  return { x: fix(180 + Math.cos(a) * r + Math.sin(i * 7.3) * 7), y: fix(232 + Math.sin(a) * r * 1.02 + Math.cos(i * 5.1) * 7) };
});
const question = { x: 214, y: 186 };
const nearest = passages
  .map((p) => ({ ...p, d: Math.hypot(p.x - question.x, p.y - question.y) }))
  .sort((a, b) => a.d - b.d)
  .slice(0, 5);

function Handbook() {
  return (
    <svg viewBox="0 0 360 440" className={s.handbook}>
      {passages.map((p, i) => (
        <rect key={i} x={fix(p.x - 5)} y={fix(p.y - 3.5)} width="10" height="7" fill="#4f8be6" opacity={fix(0.35 + ((i * 37) % 10) / 18)} />
      ))}
      <circle className={s.search} cx={question.x} cy={question.y} r="46" fill="none" stroke="#f0be3c" strokeWidth="1.5" />
      {nearest.map((p, i) => (
        <g key={i} className={s.hit} style={{ animationDelay: `${fix(0.7 + i * 0.14)}s` }}>
          <line x1={question.x} y1={question.y} x2={p.x} y2={p.y} stroke="#f0be3c" strokeWidth="2" />
          <rect x={fix(p.x - 8)} y={fix(p.y - 5.5)} width="16" height="11" fill="#f0be3c" />
        </g>
      ))}
      <circle cx={question.x} cy={question.y} r="8" fill="#f0be3c" />
      <g className={s.ask}>
        <path d="M28 34H274V84H70L52 100V84H28Z" fill="#0f4aa6" />
        <text x="44" y="65">How much leave do I have?</text>
      </g>
      <g className={s.answer}>
        <path d="M84 358H332V408H84Z" fill="#8e0d3f" />
        <text x="100" y="389">Answer from the handbook</text>
      </g>
    </svg>
  );
}

function Codes() {
  const pairs = [
    ["high blood pressure", "I10", 118],
    ["type 2 diabetes", "E11.9", 194],
    ["persistent cough", "R05.3", 270],
    ["fever", "R50.9", 346],
  ] as const;
  return (
    <svg viewBox="0 0 360 440" className={s.codes}>
      <text x="28" y="66" className={s.note}>Patient note</text>
      {pairs.map(([phrase, code, y], i) => {
        const w = fix(phrase.length * 8.3 + 16);
        return (
          <g key={code}>
            <rect x="20" y={y - 24} width={w} height="34" fill="#070b28" opacity=".45" />
            <rect className={s.sweep} style={{ animationDelay: `${0.3 + i * 0.25}s` }} x="20" y={y - 24} width={w} height="34" fill="#d92b4b" opacity=".3" />
            <text x="28" y={y - 1.5} className={s.phrase}>{phrase}</text>
            <path className={s.link} style={{ animationDelay: `${0.55 + i * 0.25}s` }} pathLength="1" d={`M${20 + w} ${y - 7}H246`} />
            <g className={s.code} style={{ animationDelay: `${0.85 + i * 0.25}s` }}>
              <rect x="246" y={y - 30} width="90" height="46" fill="#8e0d3f" />
              <text x="291" y={y + 1} textAnchor="middle">{code}</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function Pose() {
  const joints = [[180, 92], [180, 142], [180, 252], [136, 146], [152, 256], [208, 256], [146, 330], [216, 330], [142, 402], [222, 402], [118, 204], [112, 258]];
  return (
    <svg viewBox="0 0 360 440" className={s.pose}>
      <path d="M40 404H320" stroke="#c4d2f4" strokeWidth="3" />
      <g fill="none" stroke="#c4d2f4" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="180" cy="92" r="25" />
        <path d="M180 120V252M136 146H224M152 256H208M152 256L146 330L142 402M208 256L216 330L222 402M136 146L118 204L112 258" />
      </g>
      <path d="M224 146V262" stroke="#c4d2f4" strokeWidth="2" strokeDasharray="5 6" />
      <path className={s.angle} pathLength="1" d="M224 206A60 60 0 0 0 275.96 116" />
      <g className={s.arm}>
        <path d="M224 146V262" stroke="#f0be3c" strokeWidth="10" strokeLinecap="round" />
        {[146, 204, 262].map((y) => <circle key={y} cx="224" cy={y} r="8" fill="#5d0729" stroke="#f0be3c" strokeWidth="4" />)}
      </g>
      {joints.slice(1).map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6.5" fill="#5d0729" stroke="#c4d2f4" strokeWidth="3.5" />)}
      <text x="296" y="232" textAnchor="middle" className={s.degrees}>120°</text>
      <text x="296" y="253" textAnchor="middle" className={s.small}>shoulder</text>
    </svg>
  );
}

const records = Array.from({ length: 330 }, (_, i) => {
  const x = 26 + (i % 18) * 18.2 + Math.sin(i * 12.9) * 4.5;
  const y = 40 + Math.floor(i / 18) * 20 + Math.cos(i * 78.2) * 5;
  const boundary = 300 - 0.62 * x + Math.sin(x / 38) * 26;
  const noise = Math.sin(i * 45.7) * 34;
  return { x: fix(x), y: fix(y), high: y + noise > boundary };
});

function Risk() {
  let d = "";
  for (let x = 0; x <= 360; x += 6) d += `${x ? "L" : "M"}${x} ${(300 - 0.62 * x + Math.sin(x / 38) * 26).toFixed(1)}`;
  return (
    <svg viewBox="0 0 360 440" className={s.risk}>
      {records.map((r, i) => (
        <circle key={i} cx={r.x} cy={r.y} r="4.6" fill={r.high ? "#ff6a5e" : "#7fa8ee"} className={s.record} style={{ animationDelay: `${fix((i % 18) * 0.03)}s` }} />
      ))}
      <path d={d} className={s.boundary} pathLength="1" />
      <g className={s.key}>
        <rect x="18" y="20" width="136" height="32" fill="#070b28" />
        <circle cx="34" cy="36" r="5" fill="#7fa8ee" />
        <text x="48" y="42">Lower risk</text>
        <rect x="198" y="388" width="144" height="32" fill="#070b28" />
        <circle cx="214" cy="404" r="5" fill="#ff6a5e" />
        <text x="228" y="410">Higher risk</text>
      </g>
    </svg>
  );
}

export const exhibits: Record<ProjectId, { ground: string; art: ReactNode }> = {
  appeals: { ground: "#8e0d3f", art: <Appeals /> },
  hr: { ground: "#0b1036", art: <Handbook /> },
  icd: { ground: "#0f4aa6", art: <Codes /> },
  rehab: { ground: "#5d0729", art: <Pose /> },
  ckd: { ground: "#43061f", art: <Risk /> },
};
