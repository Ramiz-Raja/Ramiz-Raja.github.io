"use client";

import { useEffect, useRef } from "react";
import { experience, profile } from "@/data/profile";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { SIGNATURE } from "./signature";
import s from "./Contract.module.css";

const WIDTH = SIGNATURE.width;

function Seal({ text }: { text: string }) {
  return (
    <svg className={s.seal} viewBox="0 0 120 120" data-seal aria-hidden="true">
      <path d="M44 86 34 119l14-7 9 9 6-31ZM76 86l10 33-14-7-9 9-6-31Z" fill="#0b459b" />
      <path d={wax} fill="#a50f48" />
      <circle cx="60" cy="58" r="37" fill="#7d0a36" stroke="#f7c744" strokeWidth="1.6" />
      <path id="seal-ring" d="M60 87.500a29.500 29.500 0 1 1 .1 0" fill="none" />
      <text className={s.ring}><textPath href="#seal-ring" startOffset="50%" textAnchor="middle">{text}</textPath></text>
      <path d="m60 41 4.700 10.600 11.500 1.200-8.600 7.700 2.500 11.300L60 66l-10.100 5.800 2.500-11.300-8.600-7.700 11.500-1.200Z" fill="#f7c744" />
    </svg>
  );
}
/** A blob of wax: a circle with an uneven edge. */
const wax = `M${Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2;
  const r = 48 + Math.sin(a * 5) * 1.8 + Math.sin(a * 9 + 1) * 1.3;
  return `${(60 + Math.cos(a) * r).toFixed(1)} ${(58 + Math.sin(a) * r).toFixed(1)}`;
}).join("L")}Z`;

/** Signing day. Scrolling lifts the contract off the desk, fills it in, signs it and seals it. */
export function Contract() {
  const root = useRef<HTMLDivElement>(null);
  const desk = useRef<HTMLElement>(null);
  const ink = useRef<SVGRectElement>(null);
  const pen = useRef<SVGGElement>(null);
  const [junior] = experience.roles;

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const write = (t: number) => {
      const x = t * WIDTH;
      ink.current?.setAttribute("width", String(x + 1));
      const at = t * (SIGNATURE.pen.length - 1);
      const i = Math.min(SIGNATURE.pen.length - 2, Math.floor(at));
      const y = SIGNATURE.pen[i] + (SIGNATURE.pen[i + 1] - SIGNATURE.pen[i]) * (at - i);
      pen.current?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    };
    write(0);
    // On narrow screens the story is read first and the desk alone is held in view.
    const narrow = window.matchMedia("(max-width: 960px)").matches;
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      const hand = { t: 0 };
      gsap
        .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: narrow ? desk.current : root.current, start: "top 55%", end: "bottom bottom", scrub: 0.5 } })
        .fromTo(q("[data-desk]"), { rotateX: 56, rotateZ: -11, y: 130, scale: 0.86 }, { rotateX: 7, rotateZ: -2, y: 0, scale: 1, duration: 0.34, ease: "power2.out" }, 0)
        // The terms are filled in one by one, then the pen comes down.
        .fromTo(q("[data-term]"), { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: 0.035 }, 0.14)
        .fromTo(pen.current, { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.38)
        .to(hand, { t: 1, duration: 0.34, onUpdate: () => write(hand.t) }, 0.42)
        .to(pen.current, { opacity: 0, duration: 0.03 }, 0.77)
        .fromTo(q("[data-seal]"), { scale: 2.1, rotate: -30, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.06, ease: "power3.in" }, 0.77)
        .fromTo(q("[data-moment]"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.05 }, 0.82)
        // Paper flies from the seal, as it would on the day.
        .fromTo(q("[data-bit]"), { x: 0, y: 0, rotate: 0, opacity: 1, scale: 0 }, {
          x: (i) => Math.cos(i * 2.4) * (3 + (i % 5) * 2.2) * 16,
          y: (i) => Math.sin(i * 2.4) * (3 + (i % 5) * 2.2) * 13 - 40,
          rotate: (i) => i * 97,
          scale: 1,
          duration: 0.1,
          ease: "power2.out",
        }, 0.83)
        .to(q("[data-bit]"), { y: "+=90", opacity: 0, duration: 0.06 }, 0.93);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div className={s.track} ref={root} data-contract>
      <div className={s.stage}>
        <div className={s.story}>
          <h3 className="subhead">{experience.company}</h3>
          <p className={s.meta}>{experience.listing}, {experience.place}</p>
          <p className="lede">A healthcare technology company. I build the AI, language and data features inside its software.</p>
          <p className={s.moment} data-moment>Signed as {junior.title}, August 2025</p>
        </div>

        <figure className={s.desk} ref={desk}>
          <div className={s.hold}><div className={s.papers} data-desk>
            <div className={s.paper}>
              <span className={s.band} aria-hidden="true" />
              <p className={s.title}>Player contract</p>
              <dl className={s.terms}>
                <div data-term><dt>Player</dt><dd>{profile.fullName}</dd></div>
                <div data-term><dt>Club</dt><dd>{experience.company}</dd></div>
                <div data-term><dt>Position</dt><dd>{junior.title}</dd></div>
                <div data-term><dt>Signed</dt><dd>August 2025</dd></div>
                <div data-term><dt>Home ground</dt><dd>{experience.place}</dd></div>
              </dl>
              <p className={s.clause} data-term>The player will turn clinical documents, denied claims and health records into working AI.</p>
              <div className={s.sign}>
                <svg viewBox={`0 -10 ${WIDTH} ${SIGNATURE.height + 14}`} aria-hidden="true">
                  <clipPath id="ink"><rect ref={ink} x="-1" y="-20" width={WIDTH + 2} height={SIGNATURE.height + 40} /></clipPath>
                  <path d={SIGNATURE.path} clipPath="url(#ink)" fillRule="evenodd" className={s.ink} />
                  <g ref={pen} className={s.pen}>
                    <g transform="rotate(38) scale(1.3)">
                      <path d="M0 0 9 -38H-9Z" fill="#ffe08a" />
                      <path d="M0 -6V-26" stroke="#7a5410" strokeWidth="1.6" />
                      <path d="M-11 -38H11L14 -66H-14Z" fill="#0b1036" />
                      <path d="M-15 -66H15V-74H-15Z" fill="#f7c744" />
                      <path d="M-15 -74H15L13 -216Q0 -228 -13 -216Z" fill="#7d0a36" />
                      <path d="M-9 -78H-4L-5 -214H-9Z" fill="#d92b4b" opacity=".7" />
                      <path d="M-15 -120H15V-127H-15Z" fill="#f7c744" />
                    </g>
                  </g>
                </svg>
                <p>Signed by the player</p>
              </div>
              <Seal text="SIGNED · AUGUST 2025" />
              <span className={s.burst} aria-hidden="true">
                {Array.from({ length: 22 }, (_, i) => <i key={i} data-bit />)}
              </span>
            </div>
          </div></div>
          <figcaption className="sr">An illustration in the style of a football contract, not the real document.</figcaption>
        </figure>
      </div>
    </div>
  );
}
