"use client";

import { useEffect, useRef, useState } from "react";
import { profile } from "@/data/profile";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { stage } from "@/scene/stage";
import s from "./Hero.module.css";

function KickTheBall() {
  const ref = useRef<HTMLButtonElement>(null);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    let frame = 0;
    const follow = () => {
      const { x, y, r } = stage.ballScreen;
      const el = ref.current;
      if (el && r) {
        const size = Math.max(48, r * 2.3);
        el.style.width = el.style.height = `${size}px`;
        el.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`;
        el.style.visibility = stage.intro > 0.98 && stage.hero < 0.12 ? "visible" : "hidden";
      }
      frame = requestAnimationFrame(follow);
    };
    const landed = () => setStreak(0);
    frame = requestAnimationFrame(follow);
    window.addEventListener("ball:landed", landed);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("ball:landed", landed);
    };
  }, []);

  return (
    <button
      ref={ref}
      className={s.ball}
      style={{ visibility: "hidden" }}
      aria-label="Kick the ball"
      onClick={() => {
        stage.ball.kick = true;
        setStreak((n) => n + 1);
      }}
    >
      <span className={s.streak} aria-live="polite">{streak > 1 ? `${streak} in a row` : ""}</span>
    </button>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const shirt = useRef<HTMLDivElement>(null);

  // Tell the stadium where the page has left room for the shirt.
  useEffect(() => {
    const el = shirt.current!;
    const measure = () => {
      stage.shirt = { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, h: el.offsetHeight };
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    watch.observe(el.parentElement!);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      // Leave the stage to the stadium as the camera lifts.
      gsap
        .timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "34% top", scrub: 0.4 } })
        .to(q("[data-word='first']"), { x: () => -window.innerWidth, ease: "power1.in" }, 0)
        .to(q("[data-word='last']"), { x: () => window.innerWidth, ease: "power1.in" }, 0)
        .to(q("[data-copy]"), { autoAlpha: 0, y: 40, duration: 0.25 }, 0)
        .to(q("[data-shade]"), { autoAlpha: 0, duration: 0.4 }, 0.1);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="top" className={s.hero} data-shot="hero" ref={root}>
      <div className={s.frame}>
        <div className={s.shade} data-shade aria-hidden="true" />
        <div className={s.shirt} ref={shirt} data-shirt role="img" aria-label="This season’s blue and garnet Barcelona shirt">
          <img src="/img/home-shirt.webp" alt="" loading="lazy" width={900} height={900} />
        </div>
        <KickTheBall />
        <div className={s.front}>
          <p className={s.road} data-copy data-road>
            <span>From Chitral</span>
            {/* The Hindu Kush above Chitral, with Tirich Mir the highest, running out to level ground. */}
            <svg viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 36 16 28 25 31 43 17 51 22 72 3 84 15 91 11 110 27 121 21 141 33 156 29 178 36H400" />
            </svg>
            <span>I have dreams to achieve</span>
          </p>
          <h1 className={s.name}>
            <span data-word="first">Ramiz</span>{" "}<span data-word="last">Raja</span>
          </h1>
          <div className={s.intro} data-copy>
            <div>
              <p className={s.roles}>
                {profile.roles.map((r) => <span key={r}>{r}</span>)}
              </p>
              <p className={s.tagline}>{profile.tagline}</p>
            </div>
            <div className={s.actions}>
              <a className="btn" href="#projects">Explore My Work</a>
              <a className="btn btn--line" href={profile.cv} download>Download My CV</a>
            </div>
          </div>
        </div>
        {/* In the stadium these words are held up by the crowd and painted on the grass. */}
        <p className={s.motto}><span lang="ca">Més que un portfolio.</span> More than a portfolio.</p>
      </div>
    </section>
  );
}
