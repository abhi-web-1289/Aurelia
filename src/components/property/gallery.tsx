"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type GalleryImage = { id: string; url: string; alt: string | null };

export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return (
      <div className="grid aspect-[16/10] place-items-center rounded-[24px] border border-outline-variant bg-gradient-to-br from-surface-container to-surface-container-high text-xs uppercase tracking-[0.2em] text-secondary">
        Photography coming soon
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-[24px] bg-surface-container">
        <Image
          src={images[active]?.url ?? images[0].url}
          alt={images[active]?.alt ?? title}
          fill
          priority
          sizes="(min-width: 1280px) 70vw, 100vw"
          className="object-cover"
        />
        <span className="absolute bottom-4 right-4 rounded-full bg-deep-black/60 px-3 py-1.5 text-[0.62rem] font-medium uppercase tracking-[0.14em] text-white backdrop-blur">
          {active + 1} / {images.length}
        </span>
      </div>
      {images.length > 1 ? (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`View image ${index + 1}`}
              className={cn(
                "relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition-all",
                index === active ? "border-tertiary" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image
                src={image.url}
                alt={image.alt ?? `${title} photograph ${index + 1}`}
                fill
                sizes="140px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
