"use client";

import { useState, useRef, useEffect, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import styles from "@/components/Book.module.css";

/** How far behind the cover they lie: those of the front, and those before the back. */
const LAYERS = [-1, -2, -3, -4, -48, -49, -50, -51];

/** A book standing on the shelf with its cover to the front. It tips under the pointer, and opens. */
export default function BookCover({ id, color, spine, onOpen, onHover, masthead, corner, name, tagline, art, figure, pills, plain, grain }: {
  // What its place on the shelf is called.
  id: string | number;
  color: string;
  spine: (className: string) => ReactNode;
  onOpen?: (book?: HTMLElement) => void;
  onHover?: () => void;
  masthead: ReactNode;
  corner: ReactNode;
  name: ReactNode;
  tagline?: string;
  art: ReactNode;
  figure?: ReactNode;
  pills: ReactNode;
  /** A binder: it is held as it stands there, with nothing glittering over it and nothing on it going away. */
  plain?: boolean;
  /** What it is made of, from lib/grain.ts. */
  grain?: Record<string, string>;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [mouse, setMouse] = useState({ x: 50, y: 50 });
  const [isHovered, setIsHovered] = useState(false);
  // The sides of the book are only drawn once it has been picked up; at rest you can't see them.
  const [handled, setHandled] = useState(false);

  const [sparkles, setSparkles] = useState<{ id: number; top: number; left: number }[]>([]);
  const sparkleId = useRef(0);

  useEffect(() => {
    if (!isHovered || plain) return;
    const spawn = () => {
      const id = sparkleId.current++;
      setSparkles((prev) => [...prev, { id, top: Math.random() * 78 + 11, left: Math.random() * 78 + 11 }]);
      setTimeout(() => setSparkles((prev) => prev.filter((s) => s.id !== id)), 1100);
    };
    spawn();
    const t = setInterval(spawn, 900);
    return () => clearInterval(t);
  }, [isHovered, plain]);

  function handleMouseMove(e: MouseEvent<HTMLElement>) {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const cx = (e.clientX - left) / width - 0.5;
    const cy = (e.clientY - top) / height - 0.5;
    setTilt({ x: cy * 26, y: cx * -70 });
    setMouse({ x: ((e.clientX - left) / width) * 100, y: ((e.clientY - top) / height) * 100 });
  }

  function handleMouseLeave() {
    setTilt({ x: 0, y: 0 });
    setIsHovered(false);
  }

  const open = () => onOpen?.(cardRef.current ?? undefined);

  return (
    <article
      data-book={id}
      className={`${styles.slot} cursor-pointer select-none`}
      onClick={open}
      onMouseMove={handleMouseMove}
      onMouseEnter={(e) => {
        handleMouseMove(e);
        setIsHovered(true);
        setHandled(true);
        onHover?.();
      }}
      onMouseLeave={handleMouseLeave}
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onKeyDown={onOpen ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } } : undefined}
    >
      <div
        ref={cardRef}
        className={styles.book}
        data-live={isHovered || undefined}
        style={{
          "--c": color, ...grain,
          transform: isHovered ? `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(1.05)` : undefined,
        } as CSSProperties}
      >
        {handled && (
          <div aria-hidden style={{ display: "contents" }}>
            <div className={styles.back} />
            {/* The two boards are thick: the same shape again and again, close behind each other, so that their round corners are too. */}
            {LAYERS.map((z) => <div key={z} className={styles.layer} style={{ "--z": z } as CSSProperties} />)}
            {spine(styles.spine)}
            <div className={`${styles.edge} ${styles.fore}`} />
            <div className={`${styles.edge} ${styles.top}`} />
            <div className={`${styles.edge} ${styles.bottom}`} />
          </div>
        )}

        {/* Front face */}
        <div
          data-grain={grain ? "" : undefined}
          className={`${styles.front} relative flex flex-col overflow-hidden h-full`}
        >
          {art}
          <i aria-hidden className={styles.mount} />

          {/* Masthead */}
          <div
            className={`${styles.head} relative z-10 flex items-center justify-between px-2.5 flex-shrink-0`}
            style={grain ? undefined : { height: 20 }}
          >
            <span className="text-white font-black italic leading-none whitespace-nowrap" style={{ fontSize: 9, letterSpacing: ".1em" }}>
              {masthead}
            </span>
            <span className="flex items-center gap-1">{corner}</span>
          </div>

          {/* Name + tagline */}
          <div className={`relative z-10 px-2.5 pt-1.5 pb-1 flex-shrink-0 ${styles.over}`}>
            <p
              className="font-black leading-tight truncate"
              style={{ fontSize: 14, color, WebkitTextStroke: "2px white", paintOrder: "stroke fill" }}
            >
              {name}
            </p>
            {tagline && (
              <p
                className="font-bold leading-none text-gray-700"
                style={{ fontSize: 7, letterSpacing: ".1em", WebkitTextStroke: "2px white", paintOrder: "stroke fill" }}
              >
                {tagline}
              </p>
            )}
          </div>

          <div className="relative z-10 flex-1" style={{ minHeight: 120 }}>{figure}</div>

          {/* Sparkles */}
          <div className="absolute inset-0 z-[11] pointer-events-none">
            {sparkles.map((s) => (
              <div key={s.id} style={{
                position: "absolute", top: `${s.top}%`, left: `${s.left}%`,
                width: 2, height: 2, borderRadius: "50%", background: "white",
                boxShadow: "0 0 2px 1px rgba(255,255,255,0.95), 0 0 5px 2px rgba(255,255,200,0.6)",
                animation: "sparkle 1.1s ease-in-out forwards", pointerEvents: "none",
              }} />
            ))}
          </div>

          {/* Holo shimmer */}
          <div className={`${styles.glow} z-[8]`} style={{
            opacity: isHovered && !plain ? 1 : 0, transition: "opacity 0.3s",
            background: `linear-gradient(${mouse.x * 1.8}deg,
              hsla(0,100%,60%,0.18) 0%, hsla(60,100%,60%,0.18) 16%,
              hsla(120,100%,60%,0.18) 33%, hsla(180,100%,60%,0.18) 50%,
              hsla(240,100%,60%,0.18) 66%, hsla(300,100%,60%,0.18) 83%,
              hsla(360,100%,60%,0.18) 100%)`,
            mixBlendMode: "color-dodge",
          }} />

          {/* Mouse glow */}
          <div className={`${styles.glow} z-[9]`} style={{
            opacity: isHovered && !plain ? 1 : 0, transition: "opacity 0.3s",
            background: `radial-gradient(circle at ${mouse.x}% ${mouse.y}%, rgba(255,255,255,0.28) 0%, transparent 55%)`,
            mixBlendMode: "overlay",
          }} />

          <div className={`relative z-10 px-1.5 py-1.5 flex flex-row gap-1 flex-shrink-0 ${plain ? "" : styles.over}`}>{pills}</div>
        </div>
      </div>
    </article>
  );
}
