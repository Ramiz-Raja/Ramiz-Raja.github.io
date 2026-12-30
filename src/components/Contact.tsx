"use client";

import { type FormEvent, useState } from "react";
import { profile } from "@/data/profile";
import { Headline } from "./Headline";
import { Stripes } from "./Stripes";
import s from "./Contact.module.css";

const endpoint = process.env.NEXT_PUBLIC_FORM_ENDPOINT;
const accessKey = process.env.NEXT_PUBLIC_FORM_ACCESS_KEY;

type Status = "idle" | "sending" | "sent" | "failed" | "opened";

const messages: Record<Status, string> = {
  idle: "",
  sending: "Sending…",
  sent: "Message sent. I’ll reply by email.",
  failed: `That didn’t send. Please email me directly at ${profile.email}.`,
  opened: `Your email app should now be open with the message ready to send. If nothing happened, write to ${profile.email}.`,
};

export function Contact() {
  const [status, setStatus] = useState<Status>("idle");
  const [copied, setCopied] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { name, email, message } = Object.fromEntries(new FormData(form)) as Record<string, string>;

    if (!endpoint) {
      const subject = encodeURIComponent(`Portfolio message from ${name}`);
      const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
      window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
      setStatus("opened");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, email, message, ...(accessKey && { access_key: accessKey }) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <section id="contact" className={s.contact} data-shot="contact" aria-labelledby="contact-title">
      <Stripes mode="fall" tone="blue" />
      <div className={s.layout}>
        <div className={s.pitch}>
          <Headline id="contact-title" lines={["Ready for", "the next", "kick-off?"]} />
          <p className="lede">I’m open to software engineering and AI roles, and to hard problems worth solving.</p>
          <ul className={s.links}>
            <li>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
              <button type="button" onClick={copy} aria-live="polite">{copied ? "Copied" : "Copy"}</button>
            </li>
            <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
            {profile.github && <li><a href={profile.github} target="_blank" rel="noreferrer">GitHub</a></li>}
            <li><a href={profile.cv} download>Download my CV</a></li>
          </ul>
        </div>

        <form className={s.form} onSubmit={submit}>
          <label>
            Your name
            <input name="name" autoComplete="name" required />
          </label>
          <label>
            Your email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Message
            <textarea name="message" rows={5} required />
          </label>
          <button className="btn" type="submit" disabled={status === "sending"}>
            {endpoint ? "Send message" : "Write in email app"}
          </button>
          <p role="status" className={s.status}>{messages[status]}</p>
        </form>
      </div>
    </section>
  );
}
