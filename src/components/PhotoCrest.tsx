"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import s from "./PhotoCrest.module.css";

/**
 * The portrait, printed half blue and half garnet. Scrolling turns it, card by
 * card, into the club crest. Without WebGL the two pictures fade into each other;
 * with reduced motion the photo simply stays.
 */
export function PhotoCrest({ alt, onTurn }: { alt: string; onTurn: (crest: boolean) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const crest = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = stick.current!;
    let goal = 0;
    let turned = false;
    const trigger = ScrollTrigger.create({
      trigger: track.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: ({ progress }) => {
        goal = Math.min(1, Math.max(0, (progress - 0.1) / 0.68));
        el.style.setProperty("--t", goal.toFixed(3));
        if (goal > 0.5 !== turned) onTurn((turned = goal > 0.5));
      },
    });

    let gone = false;
    let frame = 0;
    let stop = () => {};
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      if (!document.createElement("canvas").getContext("webgl2")) return; // The plain pictures carry on.
      const { crestCards } = await import("@/scene/CrestCards");
      const cards = await crestCards(canvas.current!, window.innerWidth < 700).catch(() => null);
      if (!cards) return;
      if (gone) return cards.dispose();

      const { uniforms: u } = cards;
      const measure = () => {
        const all = el.getBoundingClientRect();
        cards.resize(all.width, all.height);
        u.uKeep.value = all.left > 40 ? 0.1 : 0;
        for (const [img, box] of [[photo, u.uPhoto], [crest, u.uCrest]] as const) {
          const r = img.current!.getBoundingClientRect();
          box.value.set(r.left - all.left, r.top - all.top, r.width, r.height);
        }
      };
      let on = false;
      const look = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const all = el.getBoundingClientRect();
        u.uTouch.value.x = e.clientX - all.left;
        u.uTouch.value.y = e.clientY - all.top;
        on = true;
      };
      const leave = () => (on = false);
      const section = el.closest("section")!;
      section.addEventListener("pointermove", look, { passive: true });
      section.addEventListener("pointerleave", leave);

      let last = 0;
      const draw = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;
        u.uTime.value += dt;
        u.uT.value += (goal - u.uT.value) * (1 - Math.exp(-dt * 9));
        if (Math.abs(goal - u.uT.value) < 0.0005) u.uT.value = goal;
        u.uTouch.value.z += ((on ? 1 : 0) - u.uTouch.value.z) * Math.min(1, dt * 6);
        cards.draw();
        el.dataset.live = "";
        frame = requestAnimationFrame(draw);
      };
      const resize = new ResizeObserver(measure);
      resize.observe(el);
      const seen = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(frame);
        if (e.isIntersecting) frame = requestAnimationFrame(draw);
      });
      u.uT.value = goal;
      seen.observe(el);
      stop = () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        seen.disconnect();
        section.removeEventListener("pointermove", look);
        section.removeEventListener("pointerleave", leave);
        delete el.dataset.live;
        cards.dispose();
      };
    }, { rootMargin: "900px" });
    near.observe(el);

    return () => {
      gone = true;
      near.disconnect();
      trigger.kill();
      stop();
    };
  }, [onTurn]);

  const print = (tone: "blue" | "garnet") => ({
    src: `/img/photo-${tone}.webp`,
    srcSet: `/img/photo-${tone}-sm.webp 960w, /img/photo-${tone}.webp 1700w`,
    sizes: "(max-width: 960px) 176vw, 80vw",
    width: 1700,
    height: 1313,
    loading: "lazy" as const,
  });

  return (
    <div className={s.track} ref={track} data-photo>
      <div className={s.stick} ref={stick}>
        <div className={s.cloth} />
        <div className={s.photo}>
          <img {...print("blue")} alt={alt} ref={photo} />
          <div className={s.garnet}><img {...print("garnet")} alt="" /></div>
        </div>
        <img className={s.crest} src="/img/crest.svg" alt="FC Barcelona crest" width={142} height={144} loading="lazy" ref={crest} />
        <canvas className={s.cards} ref={canvas} aria-hidden="true" />
      </div>
    </div>
  );
}
