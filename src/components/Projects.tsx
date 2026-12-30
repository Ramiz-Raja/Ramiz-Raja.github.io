"use client";

import { useEffect, useRef, useState } from "react";
import { type Project, projects } from "@/data/profile";
import { prefersReducedMotion } from "@/lib/gsap";
import { Card3D } from "./Card3D";
import { exhibits } from "./Exhibits";
import { Headline } from "./Headline";
import { Stripes } from "./Stripes";
import s from "./Projects.module.css";

function Card({ project, live }: { project: Project; live: boolean }) {
  const { ground, art } = exhibits[project.id];
  return (
    <Card3D
      ground={ground}
      label={`Illustration: ${project.exhibit}`}
      art={<div className={s.art} data-live={live || undefined} key={String(live)}>{art}</div>}
    />
  );
}

function Turntable({ project }: { project: Project }) {
  const [shown, setShown] = useState(project);
  const [turning, setTurning] = useState(false);

  useEffect(() => {
    if (project.id === shown.id) {
      // Scrolled back before the turn finished.
      setTurning(false);
      return;
    }
    if (prefersReducedMotion()) {
      setShown(project);
      return;
    }
    setTurning(true);
    const id = setTimeout(() => {
      setShown(project);
      setTurning(false);
    }, 260);
    return () => clearTimeout(id);
  }, [project, shown.id]);

  return (
    <div className={s.turn} data-turning={turning || undefined} key={shown.id}>
      <Card project={shown} live />
    </div>
  );
}

function InlineCard({ project }: { project: Project }) {
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setLive(true);
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return <div className={s.inline} ref={ref}><Card project={project} live={live} /></div>;
}

export function Projects() {
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.index))),
      { rootMargin: "-48% 0px -48%" },
    );
    list.current!.querySelectorAll("article").forEach((a) => io.observe(a));
    return () => io.disconnect();
  }, []);

  return (
    <section id="projects" className={`sheet blue ${s.projects}`} aria-labelledby="projects-title">
      <Stripes mode="fall" tone="garnet" />
      <header className="head">
        <Headline id="projects-title" lines={["Projects"]} />
        <p className="lede" data-rise="">
          Five projects, four of them in healthcare. The cards illustrate how each one works, using sample data.
        </p>
      </header>

      <div className={s.room}>
        <div className={s.list} ref={list}>
          {projects.map((p, i) => (
            <article key={p.id} data-index={i} id={`project-${p.id}`} aria-labelledby={`name-${p.id}`}>
              <InlineCard project={p} />
              <h3 id={`name-${p.id}`}>{p.name}</h3>
              <p className="lede">{p.summary}</p>
              <dl className={s.detail} data-rise="each">
                <div><dt>The problem</dt><dd>{p.problem}</dd></div>
                <div><dt>What I built</dt><dd>{p.built}</dd></div>
              </dl>
              <p className={s.stack}><span className="sr">Built with </span>{p.stack.map((t) => <span key={t}>{t}</span>)}</p>
            </article>
          ))}
        </div>

        <div className={s.case}>
          <div className={s.cabinet}>
            <Turntable project={projects[active]} />
            <div className={s.shelf} />
            <nav className={s.index} aria-label="Projects">
              {projects.map((p, i) => (
                <a key={p.id} href={`#project-${p.id}`} aria-label={p.name} aria-current={i === active || undefined}>{i + 1}</a>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </section>
  );
}
