"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { featuredProjects, site } from "@/lib/site-content";
import { KineticCore } from "./kinetic-core";
import { Reveal } from "./reveal";

function RadarDial({ size = 54 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className="hud-radar" aria-hidden="true">
      <circle cx="32" cy="32" r="28" stroke="rgba(56,217,245,0.3)" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="20" stroke="rgba(167,139,250,0.3)" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="32" cy="32" r="11" stroke="rgba(56,217,245,0.42)" strokeWidth="1" />
      <path d="M32 4v6M32 54v6M4 32h6M54 32h6" stroke="rgba(56,217,245,0.4)" strokeWidth="1.1" />
      <g className="radar-sweep">
        <path d="M32 32 L32 6 A26 26 0 0 1 54 19 Z" fill="rgba(56,217,245,0.22)" />
        <path d="M32 32 L54 19" stroke="#67e8f9" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <circle cx="32" cy="32" r="2.6" fill="#38d9f5" />
      <circle cx="44" cy="21" r="2" fill="#a78bfa" />
    </svg>
  );
}

const BRANCHES = [
  { base: "M240 4 V36 H194 V84", pulse: "M240 4 V36 H194 V84", cx: 194, topX: 240, tone: "cyan" },
  { base: "M600 4 V36 V84", pulse: "M600 4 V36 V84", cx: 600, topX: 600, tone: "violet" },
  { base: "M960 4 V36 H1006 V84", pulse: "M960 4 V36 H1006 V84", cx: 1006, topX: 960, tone: "cyan" },
] as const;

function CardThumb({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (imgRef.current?.complete) setLoaded(true);
  }, []);

  return (
    <div className={`hud-card-thumb${loaded ? " is-loaded" : " is-loading"}`}>
      {!loaded ? <span className="hud-skeleton" aria-hidden="true" /> : null}
      <Image
        ref={imgRef}
        src={src}
        alt={alt}
        width={480}
        height={360}
        unoptimized
        sizes="(max-width: 980px) 45vw, 190px"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </div>
  );
}

export function HudStage() {
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [surge, setSurge] = useState(false);
  const surgeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingSpotRef = useRef<{ el: HTMLAnchorElement; gx: number; gy: number } | null>(null);

  useEffect(() => {
    return () => {
      if (surgeTimerRef.current) window.clearTimeout(surgeTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerOverdrive = () => {
    setSurge(true);
    if (surgeTimerRef.current) window.clearTimeout(surgeTimerRef.current);
    surgeTimerRef.current = window.setTimeout(() => setSurge(false), 1100);
  };

  const flushSpot = () => {
    rafRef.current = null;
    const next = pendingSpotRef.current;
    if (!next) return;
    next.el.style.setProperty("--gx", `${next.gx}%`);
    next.el.style.setProperty("--gy", `${next.gy}%`);
  };

  const handleCardMove = (event: React.PointerEvent<HTMLAnchorElement>) => {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const gx = Math.round(((event.clientX - rect.left) / rect.width) * 100);
    const gy = Math.round(((event.clientY - rect.top) / rect.height) * 100);
    pendingSpotRef.current = { el, gx, gy };
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(flushSpot);
    }
  };

  const resetCardSpot = (el: HTMLAnchorElement) => {
    pendingSpotRef.current = { el, gx: 50, gy: 50 };
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(flushSpot);
    }
  };

  return (
    <section className={`hud-stage${surge ? " is-surge" : ""}`}>
      <div className="hud-hero-grid">
        <div className="hud-hero-left">
          <p className="hud-kicker site-rise site-rise-1">DANSTSA //</p>
          <h1 className="hud-title site-rise site-rise-2">
            CREATIVE ENGINEER &amp;
            <span>{site.role}</span>
          </h1>

          <div className="hud-control-panel site-rise site-rise-3">
            <div className="hud-telemetry">
              <RadarDial size={72} />
              <div className="hud-meters">
                <div className="hud-bar-track">
                  <span className="hud-bar-fill cyan" style={{ width: "78%" }} />
                </div>
                <div className="hud-bar-track">
                  <span className="hud-bar-fill violet" style={{ width: "62%" }} />
                </div>
                <div className="hud-mini-row">
                  <div className="hud-mini-rings">
                    <span className="mini-ring" />
                    <span className="mini-ring violet" />
                  </div>
                  <div className="hud-eq" aria-hidden="true">
                    {[45, 82, 56, 95, 64, 86, 52].map((height, index) => (
                      <i key={index} style={{ height: `${height}%`, animationDelay: `${index * 110}ms` }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="hud-cta-stack">
              <Link href="/profile" prefetch={false} className="hud-pill-btn cyan">
                ENTER ORBIT
              </Link>
              <Link href="/games/delta" prefetch={false} className="hud-pill-btn violet">
                SYSTEM INITIALIZE
              </Link>
            </div>
            <span className="hud-node right" aria-hidden="true" />
          </div>
        </div>

        <div className="hud-hero-right site-rise site-rise-2">
          <KineticCore onTrigger={triggerOverdrive} />
        </div>
      </div>

      <svg className="hud-circuits" viewBox="0 0 1200 88" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="wireGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38d9f5" />
            <stop offset="55%" stopColor="#38d9f5" />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
          <filter id="wireGlow" x="-8%" y="-40%" width="116%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path d="M240 36 H960" fill="none" stroke="url(#wireGrad)" strokeWidth="1.8" filter="url(#wireGlow)" opacity="0.45" />
        {BRANCHES.map((branch, idx) => {
          const isActive = activeCard === idx;
          return (
            <g key={branch.cx} className={`circuit-branch ${branch.tone}${isActive ? " is-active" : ""}`}>
              <path d={branch.base} fill="none" className="circuit-base" filter="url(#wireGlow)" />
              <path d={branch.pulse} fill="none" strokeLinecap="round" className={`circuit-pulse ${branch.tone}`} />
              <circle cx={branch.topX} cy="36" r="4.5" className="circuit-joint" />
              <circle cx={branch.cx} cy="84" r="4" className="circuit-terminal" />
            </g>
          );
        })}
      </svg>

      <div className="hud-cards-row">
        {featuredProjects.map((card, index) => {
          const isCardActive = activeCard === index;
          return (
            <Reveal key={card.code} delay={index * 90}>
              <Link
                href={card.href}
                prefetch={false}
                className={`hud-project-card tone-${card.tone}${isCardActive ? " is-linked" : ""}${surge ? " is-surge" : ""}`}
                style={{
                  ["--gx" as string]: "50%",
                  ["--gy" as string]: "50%",
                }}
                onPointerEnter={() => setActiveCard(index)}
                onPointerLeave={(event) => {
                  setActiveCard((prev) => (prev === index ? null : prev));
                  resetCardSpot(event.currentTarget);
                }}
                onPointerMove={handleCardMove}
                onFocus={() => setActiveCard(index)}
                onBlur={() => setActiveCard((prev) => (prev === index ? null : prev))}
              >
                <div className="hud-card-spotlight" aria-hidden="true" />
                <div className="hud-card-body">
                  <span className="hud-card-code">{card.code}</span>
                  <h3>{card.title}</h3>
                  <div className="hud-card-metrics">
                    <RadarDial size={44} />
                    <div className="hud-card-lines">
                      <span className="line-short" />
                      <span className="line-med" />
                      <div className="hud-bar-track sm">
                        <span className={`hud-bar-fill ${card.tone}`} style={{ width: card.progress }} />
                      </div>
                    </div>
                  </div>
                </div>
                <CardThumb src={card.image} alt={card.alt} />
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
