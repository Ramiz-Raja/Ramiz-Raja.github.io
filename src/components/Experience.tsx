import { experience } from "@/data/profile";
import { Contract } from "./Contract";
import { Headline } from "./Headline";
import { Stripes } from "./Stripes";
import { SubstitutionBoard } from "./SubstitutionBoard";
import s from "./Experience.module.css";

export function Experience() {
  const { internship } = experience;
  return (
    <section id="experience" className={`sheet garnet ${s.experience}`} aria-labelledby="experience-title">
      <Stripes mode="fall" tone="blue" />
      <header className="head">
        <Headline id="experience-title" lines={["Experience"]} />
        <p className="lede" data-rise="">
          Every career has a signing day. Mine was in August 2025.
        </p>
      </header>

      <Contract />
      <SubstitutionBoard />

      <h3 className="subhead">What I do there</h3>
      <ul className={s.work} data-rise="each">
        {experience.work.map((w) => (
          <li key={w.lead}>
            <h4>{w.lead}</h4>
            <p>{w.body}</p>
          </li>
        ))}
      </ul>

      <h3 className={`subhead ${s.first}`}>Where it started</h3>
      <div className={s.earlier} data-rise="">
        <div>
          <h4>{internship.title}</h4>
          <p className={s.meta}>{internship.company}, {internship.dates}</p>
        </div>
        <ul>
          {internship.work.map((w) => <li key={w}>{w}</li>)}
        </ul>
      </div>
    </section>
  );
}
