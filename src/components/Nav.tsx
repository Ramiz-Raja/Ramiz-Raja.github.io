"use client";

import { useEffect, useRef, useState } from "react";
import { nav, profile } from "@/data/profile";
import { ScrollTrigger } from "@/lib/gsap";
import s from "./Nav.module.css";

/** One bar across the top. The gold line along its foot shows how far down the page you are. */
export function Nav() {
  const line = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState("");
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: ({ progress }) => {
        if (line.current) line.current.style.transform = `scaleX(${progress})`;
        const mark = window.innerHeight * 0.45;
        const active = nav.findLast(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < mark);
        setCurrent(active?.id ?? "");
      },
    });
    return () => trigger.kill();
  }, []);

  useEffect(() => {
    // Listen from the start and ask the button, so a busy page cannot miss the key just after opening.
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || toggle.current?.getAttribute("aria-expanded") !== "true") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);

  return (
    <header className={s.bar}>
      <a className={s.bug} href="#top" aria-label="Ramiz Raja, back to top">
        <span className={s.stripes} aria-hidden="true" />
        <span className={s.name}>Ramiz Raja</span>
      </a>
      <button ref={toggle} className={s.toggle} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="menu" className={s.links} data-open={open || undefined} aria-label="Main">
        {nav.map(({ id, label }) => (
          <a key={id} href={`#${id}`} aria-current={current === id ? "true" : undefined} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        <a className={s.cv} href={profile.cv} download aria-label="Download CV">Download CV</a>
      </nav>
      <span className={s.progress} ref={line} aria-hidden="true" />
    </header>
  );
}
