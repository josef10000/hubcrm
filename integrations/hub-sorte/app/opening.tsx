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
    const finish = () => {
      const overlay = document.querySelector(".opening");
      setPhase(
        overlay && getComputedStyle(overlay).visibility === "visible"
          ? "ready"
          : "done",
      );
    };
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", finish, { once: true });
    else finish();
    return () => document.removeEventListener("DOMContentLoaded", finish);
  }, []);
  if (phase === "done") return null;
  return (
    <div
      aria-hidden="true"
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
