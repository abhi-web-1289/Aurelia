"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HeroCardData } from "@/lib/types";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const lerp = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const circleDiameter =
  "min(calc(0.68 * min(100vw, 100svh)), 660px)";

function makeRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

type Phase = "scatter" | "line" | "circle";

type CardAnimation = {
  el: HTMLAnchorElement;
  index: number;
  previousU: number | null;
  current: { x: number; y: number; rotation: number; scale: number; opacity: number };
  scatter: { x: number; y: number; rotation: number };
};

export function ScrollMorphHero({
  listingCount,
  neighborhoodCount,
  cards,
}: {
  listingCount: number;
  neighborhoodCount: number;
  cards: HeroCardData[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  useEffect(() => {
    const track = trackRef.current;
    const hero = heroRef.current;
    const ring = ringRef.current;
    const intro = introRef.current;
    const content = contentRef.current;
    if (!track || !hero || !ring || !intro || !content) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = hero.clientWidth;
    let height = hero.clientHeight;
    let phase: Phase = reduceMotion ? "circle" : "scatter";
    let smoothProgress = reduceMotion ? 1 : 0;
    let parallaxX = 0;
    let frame = 0;
    let visible = true;

    const timeouts: number[] = [];
    const previousOverflow = document.documentElement.style.overflow;

    const random = makeRandom(20260815);
    const cards: CardAnimation[] = [];
    cardRefs.current.forEach((el, index) => {
      if (!el) return;
      const x = (random() - 0.5) * 1700;
      const y = (random() - 0.5) * 1100;
      const rotation = (random() - 0.5) * 180;
      cards.push({
        el,
        index,
        previousU: null,
        current: {
          x,
          y,
          rotation,
          scale: 0.4,
          opacity: reduceMotion ? 1 : 0,
        },
        scatter: { x, y, rotation },
      });
    });
    if (cards.length === 0) return;

    if (reduceMotion) {
      intro.style.opacity = "0";
      intro.style.filter = "blur(10px)";
      content.style.opacity = "1";
      content.style.transform = "translate(-50%, 0px)";
      content.style.pointerEvents = "auto";
    } else {
      document.documentElement.style.overflow = "hidden";
      timeouts.push(
        window.setTimeout(() => {
          phase = "line";
        }, 500),
      );
      timeouts.push(
        window.setTimeout(() => {
          phase = "circle";
        }, 2500),
      );
      timeouts.push(
        window.setTimeout(() => {
          document.documentElement.style.overflow = previousOverflow;
        }, 3200),
      );
    }

    const onResize = () => {
      width = hero.clientWidth;
      height = hero.clientHeight;
    };
    const onMouseMove = (event: MouseEvent) => {
      parallaxX = ((event.clientX / width) * 2 - 1) * 80;
    };
    window.addEventListener("resize", onResize);
    if (!reduceMotion) hero.addEventListener("mousemove", onMouseMove);

    const animate = (now: number) => {
      if (!visible) {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(animate);
      const rect = track.getBoundingClientRect();
      if (rect.bottom < -200) return;

      const time = now / 1000;
      const progress = clamp(-rect.top / Math.max(1, rect.height - height), 0, 1);
      smoothProgress = reduceMotion ? progress : lerp(smoothProgress, progress, 0.12);

      const mobile = width < 768;
      const minDimension = Math.min(width, height);
      const morph = ease(clamp(smoothProgress / 0.2, 0, 1));
      const rotation =
        Math.max(0, smoothProgress - 0.2) * 3.4 + time * 0.035 * morph;

      if (phase === "circle") {
        const introOpacity = clamp(1 - morph * 2, 0, 1);
        intro.style.opacity = String(introOpacity);
        intro.style.filter = `blur(${(1 - introOpacity) * 10}px)`;
        const contentOpacity = clamp((morph - 0.75) / 0.25, 0, 1);
        content.style.opacity = String(contentOpacity);
        content.style.transform = `translate(-50%, ${lerp(24, 0, contentOpacity)}px)`;
        content.style.pointerEvents = contentOpacity > 0.5 ? "auto" : "none";
      } else {
        intro.style.opacity = "1";
        intro.style.filter = "none";
        content.style.opacity = "0";
        content.style.pointerEvents = "none";
      }

      const radius = mobile ? 320 : clamp(width * 0.5, 560, 780);
      const spread = ((mobile ? 100 : 130) * Math.PI) / 180;
      const step = spread / cards.length;
      const start = -Math.PI / 2 - spread / 2;
      const centerY = height * (mobile ? 0.27 : 0.26) + radius;
      const arcScale = mobile ? 0.66 : 0.92;

      ring.style.width = `${radius * 2}px`;
      ring.style.height = `${radius * 2}px`;
      ring.style.opacity = String(morph * 0.9);
      ring.style.transform = `translate(-50%, -50%) translate(${parallaxX * 0.3}px, ${centerY}px)`;

      cards.forEach((card) => {
        let target: { x: number; y: number; rotation: number; scale: number; opacity: number };
        let snap = false;
        let zIndex = card.index;

        if (phase === "scatter") {
          target = {
            x: card.scatter.x,
            y: card.scatter.y,
            rotation: card.scatter.rotation,
            scale: 0.4,
            opacity: 0,
          };
        } else if (phase === "line") {
          const spacing = mobile ? 44 : 66;
          target = {
            x: card.index * spacing - (cards.length * spacing) / 2 + spacing / 2,
            y: mobile ? 110 : 150,
            rotation: 0,
            scale: mobile ? 0.3 : 0.42,
            opacity: 1,
          };
        } else {
          const circleRadius = Math.min(minDimension * 0.34, 330);
          const spin = time * 0.12 * (1 - morph);
          const circleAngle = (card.index / cards.length) * Math.PI * 2 - Math.PI / 2 + spin;
          const circleX = Math.cos(circleAngle) * circleRadius;
          const circleY = Math.sin(circleAngle) * circleRadius;
          const circleRotation = (circleAngle * 180) / Math.PI + 90;
          const circleScale = mobile ? 0.34 : 0.5;

          const u = ((((card.index + 0.5) * step + rotation) % spread) + spread) % spread;
          if (card.previousU !== null && Math.abs(u - card.previousU) > spread / 2) {
            snap = true;
          }
          card.previousU = u;

          const angle = start + u;
          const centerness = 1 - Math.abs(u / spread - 0.5) * 2;
          const fade = clamp(Math.min(u, spread - u) / (step * 0.5), 0, 1);
          const arcX = Math.cos(angle) * radius + parallaxX * 0.3;
          const arcY = Math.sin(angle) * radius + centerY;
          const arcRotation = (((angle + Math.PI / 2) * 180) / Math.PI) * 0.4;
          const arcScaleValue = arcScale * (1 + centerness * 0.14);

          target = {
            x: lerp(circleX, arcX, morph),
            y: lerp(circleY, arcY, morph),
            rotation: lerp(circleRotation, arcRotation, morph),
            scale: lerp(circleScale, arcScaleValue, morph),
            opacity: lerp(1, fade, morph),
          };
          zIndex = morph > 0.5 ? Math.round(100 + centerness * 100) : card.index;
        }

        if (card.el.matches(":hover, :focus-visible")) zIndex = 999;

        if (snap) {
          card.current.x = target.x;
          card.current.y = target.y;
          card.current.rotation = target.rotation;
          card.current.scale = target.scale;
          card.current.opacity = 0;
        }

        const smoothing = 0.085;
        card.current.x = lerp(card.current.x, target.x, smoothing);
        card.current.y = lerp(card.current.y, target.y, smoothing);
        card.current.rotation = lerp(card.current.rotation, target.rotation, smoothing);
        card.current.scale = lerp(card.current.scale, target.scale, smoothing);
        card.current.opacity = lerp(
          card.current.opacity,
          target.opacity,
          snap ? 0.3 : smoothing,
        );

        card.el.style.transform = `translate(${card.current.x}px, ${card.current.y}px) rotate(${card.current.rotation}deg) scale(${card.current.scale})`;
        card.el.style.opacity = String(card.current.opacity);
        card.el.style.zIndex = String(zIndex);
        card.el.style.pointerEvents = card.current.opacity > 0.1 ? "auto" : "none";
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && frame === 0) frame = requestAnimationFrame(animate);
      },
      { rootMargin: "200px" },
    );
    observer.observe(track);

    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      timeouts.forEach((timeout) => window.clearTimeout(timeout));
      window.removeEventListener("resize", onResize);
      hero.removeEventListener("mousemove", onMouseMove);
      document.documentElement.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div ref={trackRef} className="relative h-[380vh]">
      <section
        ref={heroRef}
        aria-label="Featured residences"
        className="sticky top-0 h-svh w-full overflow-hidden bg-surface [perspective:1000px]"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(55vmax 40vmax at 12% 8%, rgba(184, 149, 106, 0.16), transparent 60%), radial-gradient(50vmax 40vmax at 95% 90%, rgba(184, 149, 106, 0.12), transparent 60%), radial-gradient(40vmax 30vmax at 50% 105%, rgba(12, 12, 12, 0.06), transparent 70%)",
          }}
        />

        <div
          ref={ringRef}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 rounded-full border border-tertiary/35 opacity-0 will-change-[transform,opacity]"
        />

        <div
          ref={introRef}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 text-center will-change-[opacity,filter]"
          style={{ width: `calc(${circleDiameter} * 0.8)` }}
        >
          <p className="eyebrow eyebrow-both justify-center">Bangladesh</p>
          <h1
            className="mt-5 leading-[1.02]"
            style={{
              fontSize: `clamp(1.25rem, calc(${circleDiameter} * 0.115), 5.6rem)`,
            }}
          >
            EstateX
          </h1>
          <p className="mt-6 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-secondary">
            Scroll to explore
          </p>
        </div>

        <div
          ref={contentRef}
          className="pointer-events-none absolute left-1/2 top-[calc(72px+3.5vh)] z-20 w-[min(92vw,880px)] text-center opacity-0 will-change-[opacity,transform]"
        >
          <h2 className="text-[clamp(2rem,4.8vw,4rem)] leading-[1.05]">
            Residences, <em className="italic text-tertiary">thoughtfully</em> curated.
          </h2>
          <p className="mx-auto mt-3 hidden max-w-[34rem] text-[clamp(0.9rem,1.2vw,1.05rem)] font-light text-secondary sm:block">
            From quiet retreats to landmark penthouses, discover exceptional properties
            selected by people who know them intimately.
          </p>

          <form
            action="/properties"
            method="get"
            autoComplete="off"
            className="pointer-events-auto mx-auto mt-5 grid grid-cols-1 gap-0 rounded-[22px] border border-outline-variant bg-white/80 p-2 text-left shadow-float backdrop-blur-md sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-center sm:rounded-full sm:p-2 sm:pl-3"
          >
            <label className="block cursor-text border-b border-outline-variant px-[18px] py-2.5 sm:border-b-0 sm:border-r sm:px-[22px] sm:py-1.5">
              <span className="block text-[0.62rem] font-medium uppercase tracking-[0.22em] text-tertiary">
                Location
              </span>
              <input
                name="q"
                placeholder="City, neighborhood or address"
                aria-label="Location"
                className="w-full cursor-text appearance-none border-0 bg-transparent pt-0.5 text-[0.95rem] text-on-surface outline-none placeholder:text-outline"
              />
            </label>

            <label className="hidden cursor-pointer border-b border-outline-variant px-[18px] py-2.5 sm:block sm:border-b-0 sm:border-r sm:px-[22px] sm:py-1.5">
              <span className="block text-[0.62rem] font-medium uppercase tracking-[0.22em] text-tertiary">
                Purpose
              </span>
              <select
                name="purpose"
                aria-label="Purpose"
                className="w-full cursor-pointer appearance-none border-0 bg-transparent pt-0.5 text-[0.95rem] text-on-surface outline-none"
              >
                <option value="">Buy or rent</option>
                <option value="SALE">Buy</option>
                <option value="RENT">Rent</option>
                <option value="NEW">New development</option>
              </select>
            </label>

            <label className="hidden cursor-pointer border-b border-outline-variant px-[18px] py-2.5 sm:block sm:border-b-0 sm:border-r sm:px-[22px] sm:py-1.5">
              <span className="block text-[0.62rem] font-medium uppercase tracking-[0.22em] text-tertiary">
                Price
              </span>
              <select
                name="price"
                aria-label="Price range"
                className="w-full cursor-pointer appearance-none border-0 bg-transparent pt-0.5 text-[0.95rem] text-on-surface outline-none"
              >
                <option value="">Any budget</option>
                <option value="under-1">Under ৳1 Crore</option>
                <option value="1-3">৳1 – 3 Crore</option>
                <option value="3-10">৳3 – 10 Crore</option>
                <option value="10-plus">৳10 Crore+</option>
              </select>
            </label>

            <Button type="submit" className="mx-1.5 my-1.5 px-7 py-3.5 sm:m-0">
              Search
              <ArrowRight className="size-3.5" />
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[0.62rem] uppercase tracking-[0.18em] text-secondary">
            <span>
              <b className="font-semibold text-on-surface">{listingCount}</b> approved residences
            </span>
            <span aria-hidden className="size-1 rounded-full bg-tertiary" />
            <span>
              <b className="font-semibold text-on-surface">{neighborhoodCount}</b> curated
              neighborhoods
            </span>
          </div>
        </div>

        <div className="absolute inset-0 z-[5]">
          {cards.map((card, index) => (
            <Link
              key={`${card.listingId}-${index}`}
              href={`/properties/${card.listingId}`}
              ref={(element) => {
                cardRefs.current[index] = element;
              }}
              prefetch={false}
              aria-label={`View ${card.title}`}
              title={card.title}
              className="group absolute left-1/2 top-1/2 -ml-[65px] -mt-[90px] h-[180px] w-[130px] cursor-pointer border-0 bg-transparent p-0 opacity-0 will-change-[transform,opacity] [perspective:1000px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tertiary focus-visible:ring-offset-2"
            >
              <span className="relative block h-full w-full transition-transform duration-700 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)] group-focus-visible:[transform:rotateY(180deg)]">
                <span className="absolute inset-0 overflow-hidden rounded-[14px] shadow-[0_1px_2px_rgba(0,0,0,0.06),0_18px_34px_-10px_rgba(12,12,12,0.3)] [backface-visibility:hidden]">
                  <Image
                    src={card.imageUrl}
                    alt={card.title}
                    fill
                    sizes="150px"
                    loading={index < 6 ? "eager" : "lazy"}
                    draggable={false}
                    className="select-none object-cover"
                  />
                  <span className="absolute inset-0 rounded-[14px] bg-gradient-to-b from-white/10 to-black/20 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.4)]" />
                </span>
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-[14px] border border-[#2a2622] bg-deep-black text-surface [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  <b className="text-[0.6rem] font-medium uppercase tracking-[0.26em] text-tertiary">
                    View
                  </b>
                  <span className="font-display text-[1.25rem] italic">Residence</span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
