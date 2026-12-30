import Link from "next/link";
import s from "./not-found.module.css";

export default function NotFound() {
  return (
    <main className={`sheet blue ${s.page}`}>
      <h1 className="headline">Offside</h1>
      <p className="lede">This page strayed behind the last defender. The address may be mistyped, or the page has moved.</p>
      <Link className="btn" href="/">Back to the pitch</Link>
    </main>
  );
}
