"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { Headline } from "./Headline";
import s from "./Football.module.css";

const Jersey = dynamic(() => import("@/scene/Jersey"), { ssr: false });

const lessons = [
  { title: "Build from the back", body: "A good attack starts with a calm first pass. Good software starts with clean data and a clear problem." },
  { title: "Keep the ball moving", body: "Ten short passes beat one hopeful long one. I would rather ship small, look, and go again." },
  { title: "Nobody wins alone", body: "Clinicians, data scientists and engineers each see a different part of the pitch. The best work comes from listening to all of them." },
];

export function Football() {
  const root = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "800px" });
    io.observe(rail.current!);
    if (prefersReducedMotion()) return () => io.disconnect();
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      const trigger = q("[data-shot]")[0];
      gsap.to(q("[data-title]"), { autoAlpha: 0, yPercent: -30, ease: "power1.in", scrollTrigger: { trigger, start: "7% top", end: "23% top", scrub: 0.3 } });
      gsap.fromTo(q("[data-closing]"), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, scrollTrigger: { trigger, start: "42% top", end: "50% top", scrub: 0.3 } });
    }, root);
    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <section id="football" className={s.football} aria-labelledby="football-title" ref={root}>
      <div className={s.tifo} data-shot="football">
        <div className={s.frame}>
          <div className={s.title} data-title>
            <Headline id="football-title" lines={["More than", "a game."]} />
            <p className="lede">I’m a lifelong FC Barcelona supporter. Before a big night, thousands of strangers each hold up one card, and together they make a picture.</p>
          </div>
          <p className={`lede ${s.closing}`} data-closing>
            Software works the same way. Lots of small, careful pieces, and then suddenly something you recognise.
          </p>
        </div>
      </div>

      <div className={`sheet garnet ${s.locker}`}>
        <div className={s.rail} ref={rail} role="img" aria-label="A blue and garnet striped shirt with the name Ramiz and the number 10">
          {near && <Jersey />}
        </div>
        <div className={s.lessons}>
          <h3>What Barcelona taught me about building things</h3>
          <ul data-rise="each">
            {lessons.map((l) => (
              <li key={l.title}>
                <h4>{l.title}</h4>
                <p>{l.body}</p>
              </li>
            ))}
          </ul>
          <p className={s.number}>Number 10 is the playmaker: the one who sees the pass and connects everyone else.</p>
        </div>
      </div>
    </section>
  );
}
