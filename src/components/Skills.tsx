"use client";

import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { type ProjectId, bench, benchByProject, lines, players, projects } from "@/data/profile";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { Headline } from "./Headline";
import { Stripes } from "./Stripes";
import s from "./Skills.module.css";

const short: Record<ProjectId, string> = {
  appeals: "Appeals",
  hr: "HR Assistant",
  icd: "ICD-10",
  rehab: "RehabTech",
  ckd: "Kidney risk",
};

const BODY = "M42 11 27 17 5 45l17 13 9-10v64q29 6 58 0V48l9 10 17-13-22-28-15-6q-18 15-36 0Z";

/** Drawn once, then stamped for every player. */
function ShirtArt() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <clipPath id="shirt-cut"><path d={BODY} /></clipPath>
        <linearGradient id="shirt-light" x1="0" x2="1" y1="0" y2="0.25">
          <stop offset="0" stopColor="#030618" stopOpacity="0.42" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#030618" stopOpacity="0.45" />
        </linearGradient>
        <symbol id="shirt-home" viewBox="0 0 120 120">
          <g clipPath="url(#shirt-cut)">
            <path d="M0 0H120V120H0Z" fill="#1553bd" />
            <path d="M31 0h11.6v120H31ZM54.2 0h11.6v120H54.2ZM77.4 0H89v120H77.4ZM0 30 27 12l4 0v40L18 62ZM120 30 93 12l-4 0v40l13 10Z" fill="#a50f48" />
            <path d="M3 43 23 59l-3 5L-2 48ZM117 43 97 59l3 5 22-16Z" fill="#f7c744" />
          </g>
          <use href="#shirt-shade" />
        </symbol>
        <symbol id="shirt-keeper" viewBox="0 0 120 120">
          <path d={BODY} fill="#eab52f" />
          <g clipPath="url(#shirt-cut)"><path d="M3 43 23 59l-3 5L-2 48ZM117 43 97 59l3 5 22-16Z" fill="#a50f48" /></g>
          <use href="#shirt-shade" />
        </symbol>
        <g id="shirt-shade">
          <path d={BODY} fill="url(#shirt-light)" />
          <path d="M31 48v64M89 48v64" stroke="#030618" strokeOpacity="0.35" strokeWidth="1.4" />
          <path d="M42 11q18 15 36 0l-4-2q-14 10-28 0Z" fill="#0b1036" />
          <path d="M42 11q18 15 36 0" fill="none" stroke="#f7c744" strokeWidth="2.4" />
          <image href="/img/crest.svg" x="65.5" y="33" width="19" height="19.3" />
        </g>
      </defs>
    </svg>
  );
}

function Shirt({ keeper, captain }: { keeper: boolean; captain: boolean }) {
  return (
    <svg viewBox="0 4 120 114" aria-hidden="true">
      <use href={keeper ? "#shirt-keeper" : "#shirt-home"} width="120" height="120" />
      {captain && <path d="M101 25 109 35.5 93 48 86 38Z" clipPath="url(#shirt-cut)" fill="#f7c744" stroke="#0b1036" strokeWidth="1" />}
    </svg>
  );
}

export function Skills() {
  const stand = useRef<HTMLDivElement>(null);
  const pitch = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(players[0].name);
  const [project, setProject] = useState<ProjectId | null>(null);

  const player = players.find((p) => p.name === selected)!;
  const called = useMemo(() => (project ? players.filter((p) => p.projects.includes(project)) : []), [project]);
  const subs = project ? benchByProject[project] : [];

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // The pitch tips back from a flat tactics board, then the team runs on, strongest first.
      // On narrow screens there is text right above and below, so it turns less.
      const narrow = window.innerWidth <= 960;
      gsap.fromTo(pitch.current, { "--tilt": narrow ? "26deg" : "12deg", "--turn": narrow ? "-5deg" : "-9deg" }, {
        "--tilt": "40deg",
        "--turn": "0deg",
        ease: "power1.out",
        scrollTrigger: { trigger: stand.current, start: "top 95%", end: "top 30%", scrub: 0.4 },
      });
      gsap.from("[data-runner]", {
        y: -190,
        autoAlpha: 0,
        duration: 0.7,
        ease: "bounce.out",
        stagger: 0.12,
        scrollTrigger: { trigger: stand.current, start: "top 55%", once: true },
      });
    }, stand);
    return () => ctx.revert();
  }, []);

  const look = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const r = stand.current!.getBoundingClientRect();
    stand.current!.style.setProperty("--look", `${((e.clientX - r.left) / r.width - 0.5) * -12}deg`);
  };

  return (
    <section id="skills" className={`sheet garnet ${s.skills}`} aria-labelledby="skills-title">
      <Stripes mode="fall" tone="blue" />
      <ShirtArt />
      <header className="head">
        <Headline id="skills-title" lines={["Skills"]} />
        <p className="lede" data-rise="">
          Picked like a starting eleven. My strongest skills lead the attack, and everything behind them helps those
          skills reach a working product.
        </p>
      </header>

      <div className={s.layout}>
        <div className={s.stand} ref={stand} onPointerMove={look} onPointerLeave={() => stand.current?.style.setProperty("--look", "0deg")}>
          <div className={s.pitch} ref={pitch} data-pitch>
            <svg className={s.lines} viewBox="0 0 68 88" preserveAspectRatio="none" aria-hidden="true">
              <path d="M1 1H67V87H1ZM1 44H67M14 1V17H54V1M25 1V6.5H43V1M14 87V71H54V87M25 87V81.5H43V87" />
              <circle cx="34" cy="44" r="9" />
              <path d="M27 17a9 9 0 0 0 14 0M27 71a9 9 0 0 1 14 0" />
            </svg>
            <svg className={s.passes} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {called.flatMap((a, i) =>
                called.slice(i + 1).map((b) => (
                  <line key={`${project}-${a.name}-${b.name}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} pathLength={1} vectorEffect="non-scaling-stroke" />
                )),
              )}
            </svg>
            <ul>
              {players.map((p) => (
                <li key={p.name} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                  <span className={s.shade} aria-hidden="true" />
                  <button
                    className={s.player}
                    aria-pressed={selected === p.name}
                    data-dim={(project && !called.includes(p)) || undefined}
                    data-called={called.includes(p) || undefined}
                    onClick={() => setSelected(p.name)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setSelected(p.name)}
                    onFocus={() => setSelected(p.name)}
                  >
                    <span className={s.runner} data-runner>
                      <Shirt keeper={p.line === "goal"} captain={p === players[0]} />
                      <span className={s.label}>{p.name}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={s.side}>
          <div className={s.card} aria-live="polite">
            <div className={s.who}>
              <Shirt keeper={player.line === "goal"} captain={player === players[0]} />
              <div>
                <p className={s.role}>{lines[player.line]}</p>
                <h3>{player.name}</h3>
              </div>
            </div>
            <p>{player.note}</p>
            {player.projects.length > 0 && (
              <p className={s.played}>
                Used in{" "}
                {player.projects.map((id, i) => (
                  <span key={id}>{i > 0 && ", "}<a href={`#project-${id}`}>{short[id]}</a></span>
                ))}
              </p>
            )}
          </div>

          <div className={s.team}>
            <h4>Team sheet, strongest first</h4>
            <ol>
              {players.map((p) => (
                <li key={p.name}>
                  <button aria-pressed={selected === p.name} onClick={() => setSelected(p.name)}>{p.name}</button>
                </li>
              ))}
            </ol>
          </div>

          <fieldset className={s.filter}>
            <legend>See who plays in each project</legend>
            <div>
              {projects.map((p) => (
                <button key={p.id} type="button" aria-pressed={project === p.id} onClick={() => setProject(project === p.id ? null : p.id)}>
                  {short[p.id]}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <div className={s.bench}>
        <h3 className="subhead">Also in the squad</h3>
        <dl data-rise="each">
          {bench.map((b) => (
            <div key={b.group}>
              <dt>{b.group}</dt>
              <dd>
                {b.items.map((item) => (
                  <span key={item} data-called={subs.includes(item) || undefined} data-dim={(project && !subs.includes(item)) || undefined}>{item}</span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
