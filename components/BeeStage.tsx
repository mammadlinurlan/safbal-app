"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PageTarget, Stage } from "@/lib/stage";

/*
  The 3D layer. While the opening film is on screen the canvas sits behind the
  page. As the sections slide over it, the bee takes off from the jar onto a
  second canvas above them; after the film the first canvas moves up and draws
  the bee alone. The bee is always on screen: it waits at each <BeePerch>, and
  between two of them it travels along the edge of the page.
*/

type Perch = { x: number; y: number; size: number; yaw: number; rest: number; at: number };

// Inline, not only in globals.css: if the stylesheet is late or stale, the canvas
// must still not size its own container, or the page would grow without end.
const LAYER: React.CSSProperties = { position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none" };
const FILL: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function readPerches(vh: number, maxScroll: number): Perch[] {
  return [...document.querySelectorAll<HTMLElement>("[data-perch]")]
    .filter((el) => el.offsetParent !== null)
    .map((el) => {
      const r = el.getBoundingClientRect();
      const y = r.top + window.scrollY + r.height / 2;
      return {
        x: r.left + r.width / 2,
        y,
        size: r.width,
        yaw: Number(el.dataset.yaw ?? 0),
        rest: Number(el.dataset.rest ?? 0),
        at: Math.min(maxScroll, y - vh * 0.52),
      };
    })
    .sort((a, b) => a.y - b.y);
}

/** Where the bee is for this scroll position. `start` is the jar lid, where the film leaves it. */
function whereIsBee(list: Perch[], start: Perch, scroll: number, vw: number, vh: number): PageTarget {
  let i = -1;
  while (i + 1 < list.length && list[i + 1].at <= scroll) i++;
  const from = i < 0 ? start : list[i];
  const to = list[i + 1] ?? from;

  const gap = Math.max(1, to.at - from.at);
  const k = Math.min(1, gap / (vh * 1.25)); // short hops: squeeze the timing
  const leave = to === from ? 0 : smooth(clamp01((scroll - from.at - vh * 0.1 * k) / (vh * 0.5 * k)));
  const arrive = to === from ? 0 : smooth(clamp01((scroll - to.at + vh * 0.6 * k) / (vh * 0.5 * k)));
  const a = 1 - leave, b = arrive * leave, c = leave * (1 - arrive);

  // cruising: small, along the right edge, because every heading starts on the left
  const cruise = vw < 768 ? 40 : 64;
  const cx = vw - cruise * 0.62;
  const cy = vh * (0.34 + 0.3 * clamp01((scroll - from.at) / gap));

  const screenY = (p: Perch) => {
    const y = p === start ? p.y : p.y - scroll;
    return Math.min(vh - p.size * 0.5, Math.max(p.size * 0.6, y));
  };
  return {
    x: from.x * a + to.x * b + cx * c,
    y: screenY(from) * a + screenY(to) * b + cy * c,
    size: from.size * a + to.size * b + cruise * c,
    yaw: from.yaw * a + to.yaw * b - 0.9 * c,
    rest: a > 0.97 ? from.rest : b > 0.97 ? to.rest : 0,
    stand: from === start ? smooth(clamp01(a * 1.6 - 0.6)) : 0,
  };
}

/** Follow the scroll without rushing: a flick of the wheel still plays as a shot. */
function follow(shown: number, target: number, dt: number) {
  const gap = target - shown, d = Math.abs(gap);
  const speed = Math.min(d * 5, Math.max(0.07, d * 0.7));
  return shown + Math.sign(gap) * Math.min(d, speed * dt);
}

export default function BeeStage() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const upper = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const film = document.getElementById("film");
    if (!wrap.current || !canvas.current || !upper.current || !film) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const layer = wrap.current, cv = canvas.current, up = upper.current;
    const ink = up.getContext("2d");
    const play = { p: 0 };
    const pointer = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
    let stage: Stage | null = null;
    let dead = false;

    /* ── the film's titles, cut to the same clock as the camera ── */
    let tl: gsap.core.Timeline | null = null;
    const ctx = gsap.context(() => {
      tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      const show = (n: number, from: number, to: number) => {
        const el = `[data-title='${n}']`;
        tl!.fromTo(el, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.035 }, from).to(el, { autoAlpha: 0, y: -40, duration: 0.03 }, to);
      };
      tl.to(play, { p: 1, duration: 1 }, 0)
        .to("[data-title='1']", { autoAlpha: 0, yPercent: -8, duration: 0.035 }, 0.035)
        .to("[data-bar]", { scaleY: 1, duration: 0.04 }, 0.08)
        .fromTo("[data-skip]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 0.1);
      show(2, 0.15, 0.28);
      show(3, 0.37, 0.5);
      show(4, 0.775, 0.915);
      tl.to("[data-skip]", { autoAlpha: 0, duration: 0.02 }, 0.94)
        .to("[data-bar]", { scaleY: 0, duration: 0.03 }, 0.94)
        .to("[data-vignette]", { autoAlpha: 0, duration: 0.03 }, 0.96);

      // Product boxes stand up as they arrive.
      gsap.matchMedia().add("(min-width: 768px)", () => {
        gsap.utils.toArray<HTMLElement>(".honey-box[data-tilt]").forEach((el, i) => {
          gsap.fromTo(el, { "--tip": "26deg", "--sink": `${60 + (i % 3) * 40}px` }, {
            "--tip": "0deg", "--sink": "0px", ease: "power2.out",
            scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "top 45%", scrub: 0.6 },
          });
        });
      });
    });

    let vw = 0, vh = 0, dpr = 1, filmEnd = 0;
    let perches: Perch[] = [];
    const phone = matchMedia("(max-width: 767px)").matches;
    const maxDpr = phone ? 1.6 : 1.75;

    const measure = () => {
      const w = layer.clientWidth, h = layer.clientHeight;
      const r = film.getBoundingClientRect();
      filmEnd = r.bottom + window.scrollY;
      perches = readPerches(h, root.scrollHeight - window.innerHeight);
      if (w !== vw || h !== vh) {
        vw = w; vh = h;
        stage?.resize(vw, vh, dpr);
      }
    };

    let last = 0, slow = 0, frames = 0, shown = -1;
    const setMode = (m: string) => { if (layer.dataset.mode !== m) layer.dataset.mode = m; };

    const tick = (time: number) => {
      if (!stage) return;
      const raw = time - last;
      const dt = Math.min(0.05, Math.max(0.001, raw));
      last = time;
      const scroll = window.scrollY;
      const still = filmEnd - vh; // from here on the sections slide over the film

      // Drop resolution, not frames, on slower phones.
      if (scroll < filmEnd && raw < 0.2) {
        slow += raw;
        if (++frames === 45) {
          if (slow / frames > 0.024 && dpr > 0.8) {
            dpr = Math.max(0.8, dpr * 0.8);
            stage.resize(vw, vh, dpr);
          }
          slow = frames = 0;
        }
      }

      if (scroll < filmEnd) {
        const target = clamp01(scroll / Math.max(1, still));
        shown = shown < 0 ? target : follow(shown, target, dt);
        tl?.progress(shown);
        pointer.x += (aim.x - pointer.x) * 0.05;
        pointer.y += (aim.y - pointer.y) * 0.05;
      } else shown = 1;

      if (scroll <= still) {
        setMode("film");
        stage.film(play.p, time, dt, pointer);
        return;
      }
      const s = stage.spot();
      const start: Perch = { ...s, yaw: -0.75, rest: 1, at: still };
      const where = whereIsBee(perches, start, scroll, vw, vh);
      if (scroll < filmEnd && ink) {
        // Both at once: the bee goes to the upper canvas, then the film is drawn below.
        setMode("both");
        stage.page(where, time, dt);
        if (up.width !== cv.width || up.height !== cv.height) {
          up.width = cv.width;
          up.height = cv.height;
        } else ink.clearRect(0, 0, up.width, up.height);
        ink.drawImage(cv, 0, 0);
        stage.film(play.p, time, dt, pointer, false);
      } else {
        setMode("page");
        stage.page(where, time, dt);
      }
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      aim.x = (e.clientX / window.innerWidth) * 2 - 1;
      aim.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const ro = new ResizeObserver(measure);
    (async () => {
      try {
        const { createStage } = await import("@/lib/stage");
        const s = await createStage(cv, !phone);
        if (dead) return s.dispose();
        stage = s;
        dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        measure();
        // Build both sets of shaders now, so the hand-over does not stutter.
        s.page({ x: vw / 2, y: vh / 2, size: 40, yaw: 0, rest: 0, stand: 0 }, 0, 0);
        s.film(play.p, 0, 0, pointer);
        ro.observe(document.body);
        window.addEventListener("pointermove", onPointer, { passive: true });
        gsap.ticker.add(tick);
        layer.dataset.ready = "";
      } catch {
        // No WebGL: keep the still picture and lay the film out as plain sections.
        if (!dead) {
          root.classList.add("no-film");
          ScrollTrigger.refresh();
        }
      }
    })();

    return () => {
      dead = true;
      ro.disconnect();
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onPointer);
      ctx.revert();
      stage?.dispose();
    };
  }, []);

  return (
    <>
      <div ref={wrap} className="bee-stage" data-mode="film" aria-hidden="true" style={LAYER}>
        <picture>
          <source media="(max-aspect-ratio: 85/100)" srcSet="/film/poster-tall.webp" />
          <img src="/film/poster-wide.webp" alt="" fetchPriority="high" />
        </picture>
        <canvas ref={canvas} style={FILL} />
      </div>
      <div className="bee-stage bee-upper" aria-hidden="true" style={LAYER}>
        <canvas ref={upper} style={FILL} />
      </div>
    </>
  );
}

