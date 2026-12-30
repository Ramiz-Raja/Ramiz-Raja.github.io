"use client";

import { useEffect, useRef, useState } from "react";
import { experience } from "@/data/profile";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import s from "./SubstitutionBoard.module.css";

/** On narrow boards the dates break after the dash, never before it. */
const keep = (dates: string) => dates.replace(" –", "\u00a0–");

/** The fourth official's board: the promotion shown as a substitution. Junior comes off, Software Engineer comes on. */
export function SubstitutionBoard() {
  const ref = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLit(true), { threshold: 0.6 });
    io.observe(ref.current!);
    if (prefersReducedMotion()) return () => io.disconnect();
    // The board is raised overhead as it comes into view.
    const tween = gsap.fromTo(ref.current, { rotateX: 52, y: 90, transformPerspective: 1000, transformOrigin: "50% 100%" }, {
      rotateX: 0,
      y: 0,
      ease: "power1.out",
      scrollTrigger: { trigger: ref.current, start: "top 100%", end: "top 48%", scrub: 0.4 },
    });
    return () => {
      io.disconnect();
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  const [off, on] = experience.roles;
  return (
    <div className={s.scene} data-board>
      <div className={s.board} ref={ref} data-lit={lit || undefined}>
        <div className={s.off}>
          <span className={s.led} aria-hidden="true">JR</span>
          <div className={s.caption}>
            <h4>{off.title}</h4>
            <p>{keep(off.dates)}</p>
          </div>
        </div>
        <div className={s.on}>
          <span className={s.led} aria-hidden="true">SE</span>
          <div className={s.caption}>
            <h4>{on.title}</h4>
            <p>{keep(on.dates)}</p>
          </div>
        </div>
      </div>
      <div className={s.story}>
        <h3 className="subhead">Then the board went up</h3>
        <p className="lede">Nine months after signing, the junior role came off and Software Engineer came on.</p>
      </div>
    </div>
  );
}
