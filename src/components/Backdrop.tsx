"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useCallback, useEffect, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { stage } from "@/scene/stage";
import s from "./Backdrop.module.css";

const StadiumCanvas = dynamic(() => import("@/scene/StadiumCanvas"), { ssr: false });

function supports3D() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

/** If the scene ever fails, the still image underneath simply stays. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The stadium sits fixed behind the page and shows through three clear sections. */
export function Backdrop() {
  const [family, setFamily] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    stage.reducedMotion = prefersReducedMotion();
    if (!supports3D()) {
      setStill(true);
      document.documentElement.dataset.flat = "";
      return;
    }
    // Walk out of the tunnel only when the visitor arrives at the top of the page.
    stage.intro = stage.reducedMotion || window.scrollY > 40 ? 1 : 0;
    setFamily(getComputedStyle(document.documentElement).getPropertyValue("--font-display"));

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      stage.pointerOn = true;
      stage.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      stage.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const onReady = useCallback(() => {
    setReady(true);
    document.documentElement.dataset.stadium = "ready";
    gsap.to(stage, { intro: 1, duration: 3.2, ease: "power2.inOut" });
  }, []);

  return (
    <div className={s.backdrop} aria-hidden="true" data-still={still || undefined}>
      {family && (
        <Guard>
          <div className={s.canvas} data-ready={ready || undefined}>
            <StadiumCanvas family={family} onReady={onReady} />
          </div>
        </Guard>
      )}
    </div>
  );
}
