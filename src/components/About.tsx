"use client";

import { useEffect, useRef, useState } from "react";
import { facts, milestones, profile } from "@/data/profile";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { Headline } from "./Headline";
import { PhotoCrest } from "./PhotoCrest";
import { Stripes } from "./Stripes";
import s from "./About.module.css";

const route = milestones.map((m, i) => `${i ? "L" : "M"}${m.x} ${m.y}`).join(" ");

function PitchLines() {
  return (
    <g className={s.chalk}>
      <rect x="0.5" y="0.5" width="104" height="67" />
      <path d="M52.5 .5V67.5M.5 13.8H17V54.2H.5M104.5 13.8H88V54.2H104.5M.5 24.8H6V43.2H.5M104.5 24.8H99V43.2H104.5" />
      <circle cx="52.5" cy="34" r="9.15" />
      <path d="M17 26.7a9.15 9.15 0 0 1 0 14.6M88 26.7a9.15 9.15 0 0 0 0 14.6" />
    </g>
  );
}

/** Career milestones drawn as a passing move, from the first touch to the final third. */
function PassMap() {
  const root = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const ball = useRef<SVGCircleElement>(null);
  const [active, setActive] = useState(0);
  const total = milestones.length - 1;

  useEffect(() => {
    const line = path.current!;
    const length = line.getTotalLength();
    // Distance along the route at which each milestone sits.
    const stops = [0];
    for (let i = 1; i < milestones.length; i++) {
      const a = milestones[i - 1], b = milestones[i];
      stops.push(stops[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    const place = (t: number) => {
      const p = line.getPointAtLength(t * length);
      ball.current?.setAttribute("cx", String(p.x));
      ball.current?.setAttribute("cy", String(p.y));
      line.style.strokeDashoffset = String(length * (1 - t));
      // At full stretch the ball rolls on past the last pass.
      if (t > 0.999) ball.current?.setAttribute("cx", String(p.x + 5.4));
      setActive(Math.max(0, stops.findLastIndex((d) => d <= t * length + 0.6)));
    };
    line.style.strokeDasharray = String(length);
    if (prefersReducedMotion()) {
      place(1);
      return;
    }
    const state = { t: 0 };
    place(0);
    const tween = gsap.to(state, {
      t: 1,
      ease: "none",
      onUpdate: () => place(state.t),
      scrollTrigger: { trigger: root.current, start: "top 65%", end: "bottom 75%", scrub: 0.5 },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <div className={s.move} ref={root}>
      <div className={s.board}>
        <svg viewBox="-1 -1 107 70" role="img" aria-label="A football pitch with six passes, one for each career milestone listed alongside">
          <PitchLines />
          <path d={route} className={s.ghost} />
          <path d={route} className={s.pass} ref={path} />
          {milestones.map((m, i) => (
            <g key={m.title} className={s.spot} data-on={i <= active || undefined}>
              <circle cx={m.x} cy={m.y} r="2.9" />
              <text x={m.x} y={m.y + 1.15}>{i + 1}</text>
            </g>
          ))}
          <circle ref={ball} r="1.5" cx={milestones[0].x} cy={milestones[0].y} className={s.ball} />
        </svg>
      </div>
      <ol className={s.steps}>
        {milestones.map((m, i) => (
          <li key={m.title} data-on={i <= active || undefined} data-last={i === total || undefined}>
            <span className={s.date}>{m.date}</span>
            <div>
              <h4>{i + 1}. {m.title}</h4>
              <p className={s.place}>{m.place}</p>
              <p>{m.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Counts up once, when it comes into view. The final figure is in the markup from the start. */
function Figure({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = (n: number) => `${value % 1 ? n.toFixed(1) : Math.round(n).toLocaleString("en-US")}${suffix}`;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const state = { n: 0 };
    const tween = gsap.to(state, {
      n: value,
      duration: 1.4,
      ease: "power3.out",
      onUpdate: () => {
        if (ref.current) ref.current.textContent = text(state.n);
      },
      scrollTrigger: { trigger: ref.current, start: "top 88%", once: true },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      if (ref.current) ref.current.textContent = text(value);
    };
  });
  return <span ref={ref}>{text(value)}</span>;
}

export function About() {
  const [crest, setCrest] = useState(false);
  return (
    <section id="about" className={`sheet blue ${s.about}`} aria-labelledby="about-title">
      <Stripes mode="rise" tone="blue" />
      <div className={s.spread} data-crest={crest || undefined}>
        <PhotoCrest alt="Ramiz Raja smiling, in a white T-shirt" onTurn={setCrest} />
        <div className={s.story}>
          <Headline id="about-title" lines={["About me"]} />
          {/* The second half of the story takes over as the photo becomes the crest. */}
          <div className={s.halves}>
            <div className={s.copy}>
              <p className="lede">
                I’m Ramiz, a software engineer in Bagh, Pakistan. I build AI for healthcare software.
              </p>
              <p>
                At CareCloud I work on clinical documents, denied claims and the data behind them. I use language models,
                retrieval and machine learning to take slow manual work off people’s desks.
              </p>
              <dl className={s.languages}>
                {profile.languages.map(([name, level]) => (
                  <div key={name}><dt>{name}</dt><dd>{level}</dd></div>
                ))}
              </dl>
            </div>
            <div className={s.copy}>
              <p className="lede">
                Away from the keyboard I’m a lifelong Barça supporter, which is why this page is built like a match night.
              </p>
              <p>
                I studied computer science at SZABIST in Islamabad, interned on a tuberculosis screening app, then joined
                CareCloud.
              </p>
            </div>
          </div>
        </div>
      </div>

      <dl className={s.facts}>
        {facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd><Figure value={f.value} suffix={f.suffix} /></dd>
          </div>
        ))}
      </dl>

      <div className={s.journey}>
        <h3 className="subhead">My journey so far</h3>
        <PassMap />
      </div>
    </section>
  );
}
