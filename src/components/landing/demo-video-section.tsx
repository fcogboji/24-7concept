"use client";

import { useState } from "react";
import Link from "next/link";
import { BTN_FOREST } from "@/components/brand-logo";
import { LAND } from "@/lib/brand";

export function DemoVideoSection({
  embedUrl,
  thumbnailUrl,
  label,
}: {
  embedUrl: string;
  thumbnailUrl: string | null;
  label: string | null;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <section id="how-it-works" className="bg-white px-4 py-14 sm:px-6 sm:py-16">
      <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: LAND.green }}>
            {label || "See Faztino in action"}
          </p>
          <h2 className="mt-2 max-w-xl font-[family-name:var(--font-fraunces)] text-3xl font-bold leading-tight text-[#132a4a] sm:text-4xl">
            See how it works
          </h2>
          <p className="mt-3 max-w-lg leading-relaxed text-slate-600">
            Watch how Faztino answers enquiries, captures the details, and helps customers book.
          </p>
          <Link href="/register" className={`mt-6 inline-flex min-h-12 items-center rounded-full px-6 text-sm font-bold text-white ${BTN_FOREST}`}>
            Start your free trial <span aria-hidden className="ml-1 text-lg leading-none">→</span>
          </Link>
        </div>

        <div className="relative aspect-video overflow-hidden rounded-3xl bg-[#132a4a] shadow-[0_20px_60px_-28px_rgba(15,45,50,.45)]">
          {playing ? (
            <iframe
              src={embedUrl}
              title={label || "How Faztino works"}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label="Play the Faztino product video"
              className="absolute inset-0 flex w-full items-center justify-center bg-cover bg-center text-white"
              style={thumbnailUrl ? { backgroundImage: `linear-gradient(rgba(19,42,74,.22),rgba(19,42,74,.38)),url("${thumbnailUrl}")` } : undefined}
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#132a4a] shadow-xl transition-transform hover:scale-105" aria-hidden>
                <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
