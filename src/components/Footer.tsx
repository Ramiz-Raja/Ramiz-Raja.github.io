import { profile } from "@/data/profile";
import s from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={`sheet blue ${s.footer}`}>
      <div className={s.close}>
        <p className={s.whistle}>Full time. Let’s talk.</p>
        <div className={s.actions}>
          <a className="btn" href="#contact">Get in touch</a>
          <a className="btn btn--line" href={profile.cv} download>Download My CV</a>
        </div>
      </div>
      <div className={s.small}>
        <p>{profile.fullName}, {profile.location}</p>
        <p>Built with the mind of an engineer and the soul of a football fan. Not affiliated with FC Barcelona, who own the club crest.</p>
        <a href="#top">Back to top</a>
      </div>
    </footer>
  );
}
