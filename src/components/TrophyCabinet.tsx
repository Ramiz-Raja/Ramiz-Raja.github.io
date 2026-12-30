"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { certifications } from "@/data/profile";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import s from "./TrophyCabinet.module.css";

const Trophies = dynamic(() => import("@/scene/Trophies"), { ssr: false });

/** One trophy per certificate. The whole niche links to the issuer's proof. */
export function TrophyCabinet() {
  const root = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "1800px" });
    io.observe(root.current!);
    if (prefersReducedMotion()) return () => io.disconnect();
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      gsap
        .timeline({ scrollTrigger: { trigger: root.current, start: "top 62%", once: true } })
        .fromTo(q("[data-lamp]"), { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.12, ease: "power1.inOut" })
        .to(q("[data-door='left']"), { rotateY: -108, duration: 1.7, ease: "power2.inOut" }, 0.25)
        .to(q("[data-door='right']"), { rotateY: 108, duration: 1.7, ease: "power2.inOut" }, 0.25)
        .to(q("[data-door]"), { autoAlpha: 0, duration: 0.45 }, 1.5);
    }, root);
    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <div className={s.cabinet} ref={root} data-cabinet>
      <div className={s.crown} aria-hidden="true" />
      <div className={s.inside}>
        <ul className={s.shelves}>
          {certifications.map((c, i) => (
            <li key={c.name}>
              <a href={c.url} target="_blank" rel="noreferrer" aria-label={`Verify ${c.name} from ${c.issuer} (opens in a new tab)`}>
                <span className={s.niche} data-niche>
                  <span className={s.lamp} data-lamp />
                  <img src={`/img/trophy-${i + 1}.webp`} width={560} height={460} alt="" loading="lazy" />
                </span>
                <span className={s.plaque}>
                  <span className={s.name}>{c.name}</span>
                  <span className={s.issuer}>{c.issuer}{c.date && `, ${c.date}`}</span>
                  <span className={s.verify}>Verify</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {near && <Trophies />}
        <div className={s.doors} aria-hidden="true">
          <span data-door="left" />
          <span data-door="right" />
        </div>
      </div>
      <div className={s.plinth} aria-hidden="true" />
    </div>
  );
}
