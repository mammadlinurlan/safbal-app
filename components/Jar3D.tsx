"use client";

import { useEffect, useRef } from "react";
import type { Kind, Shelf } from "@/lib/stage/shelf";

/*
  A product as a real 3D model. It turns a little as the page scrolls, turns to
  the pointer on hover, spins when dragged with a mouse, and makes one full turn
  when the size changes. The photograph passed as children stays until the model
  is ready, and for good where there is no WebGL.
*/

const SCALE: Record<number, number> = { 300: 0.76, 470: 0.9, 900: 1 };
const ease = (t: number) => t * t * (3 - 2 * t);

export default function Jar3D({ kind, grams, children }: Readonly<{ kind: Kind; grams: number; children: React.ReactNode }>) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = useRef(grams);

  useEffect(() => { size.current = grams; }, [grams]);

  useEffect(() => {
    const el = box.current, cv = canvas.current;
    if (!el || !cv) return;
    const card = el.closest<HTMLElement>(".honey-box") ?? el;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tray = kind === "san";

    let shelf: Shelf | null = null, asked = false, dead = false, raf = 0, last = 0, near = false;
    let shown = size.current, swap = 1, from = shown;
    let hover = false, held = false, px = 0, py = 0, spin = 0, push = 0, grabX = 0;
    const now = { yaw: 0, tilt: 0, lift: 0 };
    let first = true, seen = "";

    const fit = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(el.clientWidth * d), h = Math.round(el.clientHeight * d);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; seen = ""; }
    };

    const frame = (t: number) => {
      raf = 0;
      if (dead || !shelf || !near) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;

      if (size.current !== shown && swap >= 1) { from = shown; shown = size.current; swap = calm ? 1 : 0; }
      if (swap < 1) swap = Math.min(1, swap + dt / 0.75);
      const e = ease(swap);

      const r = el.getBoundingClientRect();
      const drift = calm ? 0 : (r.top + r.height / 2) / window.innerHeight - 0.5 + ((r.left + r.width / 2) / window.innerWidth - 0.5) * 0.5;
      if (!held) {
        push *= Math.exp(-3 * dt);
        spin += push * dt;
        if (!hover) spin += (Math.round(spin / (Math.PI * 2)) * Math.PI * 2 - spin) * (1 - Math.exp(-3 * dt));
      }
      const reach = tray ? 0.6 : 0.95;
      const goal = {
        yaw: hover && !calm ? px * reach : (tray ? -0.22 : -0.28) - drift * (tray ? 0.5 : 0.9),
        tilt: (tray ? -0.1 : 0.05) + (hover && !calm ? py * 0.28 : 0),
        lift: hover && !calm ? 0.035 : 0,
      };
      const k = first ? 1 : 1 - Math.exp(-7 * dt);
      now.yaw += (goal.yaw - now.yaw) * k;
      now.tilt += (goal.tilt - now.tilt) * k;
      now.lift += (goal.lift - now.lift) * k;
      first = false;

      const a = SCALE[from] ?? 0.9, b = SCALE[shown] ?? 0.9;
      const pose = {
        yaw: now.yaw + spin + e * (swap < 1 ? Math.PI * 2 : 0),
        tilt: now.tilt,
        lift: now.lift + Math.sin(Math.PI * e) * 0.03,
        scale: tray ? 0.82 : swap < 1 ? a + (b - a) * e : b,
      };
      const grams = swap < 0.5 ? from : shown;
      // Draw only when something moved.
      const key = [grams, pose.yaw.toFixed(3), pose.tilt.toFixed(3), pose.lift.toFixed(4), pose.scale.toFixed(3)].join();
      if (key !== seen) {
        shelf.draw(cv, kind, grams, pose);
        el.dataset.ready = "";
        seen = key;
      }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const io = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (!near) return;
      if (shelf) return wake();
      if (asked) return;
      asked = true;
      import("@/lib/stage/shelf")
        .then((m) => m.getShelf())
        .then((s) => { if (!dead) { shelf = s; fit(); wake(); } })
        .catch(() => { /* no WebGL: the photograph stays */ });
    }, { rootMargin: "30% 0px" });
    io.observe(el);
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      hover = true;
      const r = card.getBoundingClientRect();
      if (held) {
        const d = (e.clientX - grabX) * 0.012;
        spin += d;
        push = push * 0.6 + d * 60 * 0.4;
        grabX = e.clientX;
      } else px = ((e.clientX - r.left) / r.width) * 2 - 1;
      py = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    const leave = () => { if (!held) hover = false; };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      e.preventDefault();
      held = true;
      push = 0;
      grabX = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    const up = () => { held = false; };
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [kind]);

  return (
    <div ref={box} className="jar-3d">
      <div className="jar-photo">{children}</div>
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
