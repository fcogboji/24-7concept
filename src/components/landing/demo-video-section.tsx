"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { BTN_FOREST } from "@/components/brand-logo";
import { LAND } from "@/lib/brand";

const MOSAIC_TILES = [
  { className: "left-[4%] top-[8%] h-16 w-16 rounded-full sm:left-[9%] sm:top-[12%] sm:h-20 sm:w-20", color: LAND.greenSoft },
  { className: "left-[26%] top-[3%] h-20 w-20 rounded-2xl sm:left-[29%] sm:top-[4%] sm:h-24 sm:w-24", image: "/robot-typing-laptop.png", delay: "-1s" },
  { className: "right-[27%] top-[5%] h-16 w-16 rounded-full sm:right-[27%] sm:top-[9%] sm:h-20 sm:w-20", color: "#F2EAF0" },
  { className: "right-[5%] top-[12%] h-20 w-20 rounded-2xl sm:right-[8%] sm:top-[10%] sm:h-24 sm:w-24", image: "/robot-chat-replies.png", delay: "-2s" },
  { className: "left-[8%] top-[43%] h-16 w-16 rounded-2xl sm:left-[3%] sm:top-[42%] sm:h-24 sm:w-24", image: "/robot-support-call.png", delay: "-3s" },
  { className: "right-[6%] top-[48%] h-16 w-16 rounded-full sm:right-[5%] sm:top-[44%] sm:h-20 sm:w-20", color: "#E6F4F4" },
  { className: "bottom-[8%] left-[24%] h-14 w-14 rounded-full sm:bottom-[8%] sm:left-[22%] sm:h-20 sm:w-20", color: "#F6E9D4" },
  { className: "bottom-[5%] right-[23%] h-16 w-16 rounded-2xl sm:bottom-[6%] sm:right-[24%] sm:h-20 sm:w-20", image: "/robot-typing-laptop.png", delay: "-1.5s" },
] as const;

export function RequestDemoSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    setMessage("");

    try {
      const response = await fetch("/api/early-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, features: ["demo"], companyWebsite: "" }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not send your request.");

      setStatus("saved");
      setMessage("Thanks. Your request is in, and we’ll follow up about a walkthrough.");
      setEmail("");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not send your request.");
    }
  }

  return (
    <section id="demo-request" className="overflow-hidden bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative mx-auto h-[450px] max-w-5xl sm:h-[520px]">
          {MOSAIC_TILES.map((tile, index) => (
            <div
              key={index}
              className={`landing-mosaic-float absolute overflow-hidden shadow-sm ${tile.className}`}
              style={{
                animationDelay: "delay" in tile ? tile.delay : `${index * -0.6}s`,
                ...( "color" in tile ? { backgroundColor: tile.color } : {}),
              }}
              aria-hidden="true"
            >
              {"image" in tile ? (
                <Image src={tile.image} alt="" fill sizes="(max-width: 640px) 80px, 96px" className="object-cover" />
              ) : null}
            </div>
          ))}

          <div className="absolute inset-x-2 top-1/2 z-10 mx-auto w-auto max-w-2xl -translate-y-1/2 rounded-3xl bg-white/95 px-4 py-6 text-center shadow-[0_20px_60px_-30px_rgba(16,31,70,0.35)] backdrop-blur sm:inset-x-0 sm:w-full sm:px-10 sm:py-9">
            <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: LAND.green }}>
              Personal product walkthrough
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-fraunces)] text-2xl font-bold tracking-tight sm:text-4xl" style={{ color: LAND.ink }}>
              Join over 2000 users
            </h2>
            <p className="mt-4 text-base leading-relaxed" style={{ color: LAND.body }}>
              See how Faztino answers website visitors, captures leads, and helps customers book appointments.
            </p>

            <form onSubmit={submit} className="mx-auto mt-7 flex max-w-xl flex-col gap-3 sm:flex-row">
              <label className="sr-only" htmlFor="demo-request-email">Work email</label>
              <input
                id="demo-request-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Your work email"
                className="land-field min-h-12 flex-1 rounded-full px-5 text-sm text-gray-900 placeholder:text-gray-400"
              />
              <button
                type="submit"
                disabled={status === "saving" || status === "saved"}
                className={`min-h-12 w-full rounded-full px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${BTN_FOREST}`}
              >
                {status === "saving" ? "Sending…" : status === "saved" ? "Requested" : "Request a demo"}
              </button>
            </form>
            <p className={`mt-3 min-h-5 text-sm ${status === "error" ? "text-red-700" : ""}`} style={status === "error" ? undefined : { color: LAND.body }} role="status">
              {message || "We’ll use your email to respond to this demo request."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
