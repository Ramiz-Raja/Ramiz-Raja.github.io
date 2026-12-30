"use client";

import { type PointerEvent, type ReactNode, useRef } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import s from "./Card3D.module.css";

/** A thick, gold-edged player card. The art floats above the face, so it shifts as the card leans. */
export function Card3D({ ground, art, plate, label, className = "" }: {
  ground: string;
  art: ReactNode;
  plate?: ReactNode;
  label?: string;
  className?: string;
}) {
  const card = useRef<HTMLDivElement>(null);

  const lean = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = card.current!;
    const r = el.parentElement!.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${-y * 22}deg`);
    el.style.setProperty("--ry", `${x * 30}deg`);
    el.style.setProperty("--shine", `${(x + 0.5) * 100}%`);
  };
  const settle = () => {
    card.current?.style.setProperty("--rx", "0deg");
    card.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <div className={`${s.space} ${className}`} onPointerMove={lean} onPointerLeave={settle} {...(label && { role: "img", "aria-label": label })}>
      <div className={s.sway}>
        <div className={s.card} ref={card}>
          <div className={s.shadow} />
          {[5, 4, 3, 2, 1].map((n) => <div key={n} className={s.edge} style={{ transform: `translateZ(${-n * 3}px)` }} />)}
          <div className={s.rim} />
          <div className={s.face} style={{ background: ground }}><div className={s.foil} /></div>
          <div className={s.art}>{art}</div>
          {plate && <div className={s.plate}>{plate}</div>}
        </div>
      </div>
    </div>
  );
}
