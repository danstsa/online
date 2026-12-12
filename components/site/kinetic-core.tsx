"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/site-content";

export function KineticCore({ onTrigger }: { onTrigger?: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<{ rx: number; ry: number; gx: number; gy: number } | null>(null);
  const [pulseId, setPulseId] = useState(0);
  const [surge, setSurge] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const flushTilt = () => {
    rafRef.current = null;
    const el = boxRef.current;
    const next = pendingRef.current;
    if (!el || !next) return;
    el.style.setProperty("--rx", `${next.rx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${next.ry.toFixed(2)}deg`);
    el.style.setProperty("--gx", `${next.gx}%`);
    el.style.setProperty("--gy", `${next.gy}%`);
  };

  const handleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = boxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    pendingRef.current = {
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 20,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    };
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(flushTilt);
    }
  };

  const handleLeave = () => {
    pendingRef.current = { rx: 0, ry: 0, gx: 50, gy: 50 };
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(flushTilt);
    }
  };

  const handleTrigger = () => {
    setPulseId((id) => id + 1);
    setSurge(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSurge(false), 1100);
    onTrigger?.();
  };

  return (
    <div
      ref={boxRef}
      role="button"
      tabIndex={0}
      aria-label="点击触发动力学核心能量共振"
      className={`hud-core-capsule${surge ? " is-surge" : ""}`}
      style={{
        ["--rx" as string]: "0deg",
        ["--ry" as string]: "0deg",
        ["--gx" as string]: "50%",
        ["--gy" as string]: "50%",
      }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={handleTrigger}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleTrigger();
        }
      }}
    >
      <span className="hud-node left" aria-hidden="true" />
      <span className="hud-node bottom" aria-hidden="true" />
      <span className="hud-node right" aria-hidden="true" />

      <div className="hud-core-spotlight" aria-hidden="true" />

      <div className="hud-core-reticle" aria-hidden="true">
        <span className="reticle-ring" />
        <span className="reticle-lines" />
      </div>

      <div className="core-orbit-stage" aria-hidden="true">
        <div className="core-glow-aura" />
        <div className="core-halo-ring" />
        <Image
          src="/images/kinetic-core-sm.jpg"
          alt=""
          width={720}
          height={540}
          unoptimized
          priority
          sizes="(max-width: 800px) 92vw, 560px"
          className="hud-core-img"
        />
        <div className="core-ring core-ring-outer" />
        <div className="core-ring core-ring-mid" />
        <div className="core-ring core-ring-inner" />
        <div className="core-satellites">
          <span className="sat sat-1" />
          <span className="sat sat-2" />
          <span className="sat sat-3" />
        </div>
        {pulseId > 0 ? <span key={pulseId} className="core-shockwave" /> : null}
      </div>

      <div className="hud-core-caption">
        <span>{`KINETIC ENGINE // CORE ${site.coreVersion}${process.env.NEXT_PUBLIC_BUILD_SHA ? ` · ${process.env.NEXT_PUBLIC_BUILD_SHA}` : ""}`}</span>
        <span>{surge ? "RESONANCE PULSE: OVERDRIVE" : "GRAVITATIONAL RESONANCE: ACTIVE"}</span>
      </div>
    </div>
  );
}
