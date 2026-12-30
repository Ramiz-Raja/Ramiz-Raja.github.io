"use client";

import { useEffect } from "react";
import { ScrollTrigger, gsap, prefersReducedMotion } from "@/lib/gsap";
import { type Shot, stage, windowStore } from "@/scene/stage";

/** Wires page scroll to the stadium camera and to the headlines. */
export function ScrollStage() {
  useEffect(() => {
    const still = prefersReducedMotion();
    const ctx = gsap.context(() => {
      const open = new Set<Shot>();
      (["hero", "football", "contact"] as Shot[]).forEach((shot) => {
        const el = document.querySelector<HTMLElement>(`[data-shot="${shot}"]`);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            if (self.isActive) open.add(shot);
            else open.delete(shot);
            windowStore.set(open.size ? [...open][open.size - 1] : null);
          },
        });
        gsap.fromTo(stage, { [shot]: 0 }, {
          [shot]: 1,
          ease: "none",
          immediateRender: false,
          scrollTrigger: {
            trigger: el,
            start: shot === "contact" ? "top bottom" : "top top",
            end: "bottom bottom",
            scrub: still ? true : 0.5,
          },
        });
      });

      if (still) return;

      gsap.utils.toArray<HTMLElement>(".headline").forEach((el) => {
        gsap.from(el.querySelectorAll("i"), {
          rotateX: -100,
          yPercent: 35,
          autoAlpha: 0,
          duration: 0.75,
          ease: "back.out(1.7)",
          stagger: 0.028,
          scrollTrigger: { trigger: el, start: "top 84%", once: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-stripes]").forEach((el) => {
        const fall = el.dataset.stripes === "fall";
        gsap.fromTo(el.children, { scaleY: fall ? 1 : 0 }, {
          scaleY: fall ? 0 : 1,
          ease: "none",
          stagger: { each: 0.09, from: fall ? "edges" : "center" },
          scrollTrigger: fall
            ? { trigger: el, start: "top 96%", end: "top 38%", scrub: 0.4 }
            : { trigger: el.parentElement, start: "top 100%", end: "top 62%", scrub: 0.4 },
        });
      });

      // Blocks tip up into place as they arrive.
      gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((el) => {
        const items = el.dataset.rise === "each" ? [...el.children] : [el];
        gsap.from(items, {
          autoAlpha: 0,
          y: 48,
          rotateX: -24,
          transformPerspective: 900,
          transformOrigin: "50% 100%",
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.09,
          clearProps: "transform",
          scrollTrigger: { trigger: el, start: "top 86%", once: true },
        });
      });
    });

    // Fonts change section heights, so measure again once they settle.
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  return null;
}
