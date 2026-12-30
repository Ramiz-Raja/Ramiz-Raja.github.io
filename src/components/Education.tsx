import { Headline } from "./Headline";
import { Stripes } from "./Stripes";
import { TrophyCabinet } from "./TrophyCabinet";
import s from "./Education.module.css";

export function Education() {
  return (
    <section id="education" className={`sheet blue ${s.education}`} aria-labelledby="education-title">
      <Stripes mode="fall" tone="garnet" />
      <header className="head">
        <Headline id="education-title" lines={["Education"]} />
        <p className="lede" data-rise="">Four years of computer science, then six certifications in AI, data and marketing.</p>
      </header>

      <div className={s.degree} data-rise="">
        <p className={s.years}>2021–25</p>
        <div>
          <h3>BS Computer Science</h3>
          <p className="lede">SZABIST University, Islamabad</p>
          <p>February 2021 to January 2025</p>
        </div>
      </div>

      <div className={`head ${s.sub}`}>
        <h3 className="subhead">Trophy cabinet</h3>
        <p>Each trophy is a certification. Pick one to see the proof from the people who awarded it.</p>
      </div>
      <TrophyCabinet />
    </section>
  );
}
