"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LAND } from "@/lib/brand";

const INDUSTRIES = [
  {
    key: "home",
    tab: "Home services",
    body: "From boiler call-outs to emergency repairs, Faztino answers every call, takes the details and books the job in — even when you're elbow-deep in someone's airing cupboard.",
  },
  {
    key: "salons",
    tab: "Salons & barbers",
    body: "Clients can call or message any time to check availability and grab a slot, so your chair never sits empty because the phone went unanswered mid-cut.",
  },
  {
    key: "dental",
    tab: "Dental & clinics",
    body: "New patient enquiries and reschedules get answered instantly, so your front desk can focus on the person standing in front of them.",
  },
  {
    key: "estate",
    tab: "Estate agents",
    body: "Viewing requests and valuation enquiries get captured around the clock, so no lead goes cold waiting on a callback.",
  },
] as const;

function Arrow() {
  return (
    <span aria-hidden className="ml-1 text-lg leading-none">
      →
    </span>
  );
}

export function IndustriesShowcase() {
  const [active, setActive] = useState<(typeof INDUSTRIES)[number]["key"]>(INDUSTRIES[0].key);
  const industry = INDUSTRIES.find((i) => i.key === active) ?? INDUSTRIES[0];

  return (
    <section id="industries" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <h2 className="text-center font-[family-name:var(--font-fraunces)] text-3xl font-bold text-[#132a4a] sm:text-4xl">
        Built for busy local businesses
      </h2>

      <div className="mt-8 flex flex-wrap justify-center gap-2 sm:gap-3">
        {INDUSTRIES.map((i) => {
          const isActive = i.key === active;
          return (
            <button
              key={i.key}
              type="button"
              onClick={() => setActive(i.key)}
              aria-pressed={isActive}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                isActive ? "bg-[#132a4a] text-white shadow-md" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {i.tab}
            </button>
          );
        })}
      </div>

      <div className="relative mt-8 overflow-hidden rounded-[2rem]" style={{ backgroundColor: LAND.green }}>
        <div className="relative z-10 grid gap-6 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="text-white">
            <h3 className="font-[family-name:var(--font-fraunces)] text-2xl font-bold sm:text-3xl">
              Let Faztino handle the first hello.
            </h3>
            <p className="mt-3 max-w-md text-white/85">{industry.body}</p>
            <p className="mt-4 text-sm font-semibold text-white/90">14 days free, then 40% off your first 2 months</p>
            <Link
              href="/register"
              className="mt-5 inline-flex min-h-12 items-center rounded-full bg-white px-6 text-sm font-bold text-[#132a4a] shadow-lg"
            >
              Start your free trial <Arrow />
            </Link>
          </div>
          <div className="flex justify-center">
            <Image src="/storefront-open.png" alt="Shopfront window with a hanging OPEN sign and potted plant" width={560} height={456} className="h-auto w-full max-w-sm rounded-2xl shadow-xl" />
          </div>
        </div>
      </div>
    </section>
  );
}
