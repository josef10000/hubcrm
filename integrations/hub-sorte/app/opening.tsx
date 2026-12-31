"use client";
import { useEffect, useState } from "react";

export function Clover() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="currentColor"
      aria-hidden="true"
    >
      {[0, 90, 180, 270].map((angle) => (
        <g key={angle} transform={"rotate(" + angle + " 20 20)"}>
          <path d="M18 18H9C-1 18-1 5 6 6C5 -1 18 -1 18 9Z" />
        </g>
      ))}
    </svg>
  );
}

export function Opening() {
  const [phase, setPhase] = useState<"waiting" | "ready" | "done">("waiting");
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPhase("done");
      return;
    }
    let cancelled = false;
    const skip = () => {
      cancelled = true;
      setPhase("done");
    };
    const finish = async () => {
      const overlay = document.querySelector(".opening");
      // Respect the time already played while the app was loading.
      const turn = overlay?.querySelector(".crest svg")?.getAnimations?.()[0];
      if (turn) await turn.finished.catch(() => {});
      if (cancelled) return;
      setPhase(
        overlay && getComputedStyle(overlay).visibility === "visible"
          ? "ready"
          : "done",
      );
    };
    window.addEventListener("keydown", skip, { once: true });
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", finish, { once: true });
    else finish();
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", skip);
      document.removeEventListener("DOMContentLoaded", finish);
    };
  }, []);
  if (phase === "done") return null;
  return (
    <div
      aria-hidden="true"
      onClick={() => setPhase("done")}
      className={"opening " + phase}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setPhase("done");
      }}
    >
      <div className="crest">
        <Clover />
        <div>
          Hub<span>Sorte</span>
        </div>
      </div>
    </div>
  );
}
