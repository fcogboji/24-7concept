import type { ReactNode } from "react";
import Image from "next/image";
import { BrandLogo } from "@/components/brand-logo";
import { LAND } from "@/lib/brand";

const CUSTOMER_TONES = [
  "bg-teal-50 text-teal-700",
  "bg-blue-50 text-blue-700",
  "bg-amber-50 text-amber-700",
  "bg-violet-50 text-violet-700",
  "bg-rose-50 text-rose-700",
] as const;

const CUSTOMER_PHOTOS = [
  {
    src: "/customer-photo.png",
    alt: "Customer",
    width: 437,
    height: 702,
    className: "object-[center_15%]",
  },
  {
    src: "/customer-pair.png",
    alt: "Two customers",
    width: 483,
    height: 634,
    className: "object-[center_15%]",
  },
  {
    // Unsplash: Four smiling business people in a modern office.
    src: "https://images.unsplash.com/photo-1758518727477-3885839edee7?auto=format&fit=crop&crop=faces&w=192&h=192&q=85",
    alt: "Business people meeting",
    width: 192,
    height: 192,
    className: "object-center",
  },
  {
    // Unsplash: Three business people in suits discussing documents.
    src: "https://images.unsplash.com/photo-1758518727343-e578b7795ad5?auto=format&fit=crop&crop=faces&w=192&h=192&q=85",
    alt: "Business people discussing documents",
    width: 192,
    height: 192,
    className: "object-center",
  },
  {
    // Unsplash: Four people collaborating around a laptop in a modern office.
    src: "https://images.unsplash.com/photo-1603201667230-bd139210db18?auto=format&fit=crop&crop=faces&w=192&h=192&q=85",
    alt: "Business team collaborating",
    width: 192,
    height: 192,
    className: "object-center",
  },
] as const;

function FlowNode({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-white shadow-lg ring-1 ring-slate-200 transition duration-300 hover:scale-110 hover:shadow-xl sm:h-16 sm:w-16 ${className}`}>
      {children}
    </div>
  );
}

export function CustomerFlowSection() {
  return (
    <section className="bg-white px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="customer-flow-title">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: LAND.green }}>
            More conversations. More customers.
          </p>
          <h2 id="customer-flow-title" className="mt-2 font-[family-name:var(--font-fraunces)] text-3xl font-bold leading-tight text-[#132a4a] sm:text-4xl">
            Connect with Faztino. Bring customers to your business.
          </h2>
          <p className="mt-3 leading-relaxed text-slate-600">
            Faztino helps turn customer questions into enquiries, appointments, and new business.
          </p>
        </div>

        <div className="customer-flow-panel relative mt-8 h-[340px] overflow-hidden rounded-3xl border border-teal-100 bg-gradient-to-br from-[#f5fbfa] via-white to-[#f5f8ff] sm:h-[400px]">
          <svg viewBox="0 0 1000 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <path d="M150 200H500" fill="none" stroke="#0D9488" strokeOpacity=".22" strokeWidth="3" />
            <path d="M500 200C635 200 700 72 850 72M500 200C635 200 700 136 850 136M500 200H850M500 200C635 200 700 264 850 264M500 200C635 200 700 328 850 328" fill="none" stroke="#0D9488" strokeOpacity=".22" strokeWidth="3" />
            <circle className="customer-flow-particle" r="5" fill="#0D9488"><animateMotion dur="2.4s" repeatCount="indefinite" path="M850 72C700 72 635 200 500 200" /></circle>
            <circle className="customer-flow-particle" r="5" fill="#0D9488"><animateMotion dur="2.4s" begin=".35s" repeatCount="indefinite" path="M850 136C700 136 635 200 500 200" /></circle>
            <circle className="customer-flow-particle" r="5" fill="#0D9488"><animateMotion dur="2.4s" begin=".7s" repeatCount="indefinite" path="M850 200H500" /></circle>
            <circle className="customer-flow-particle" r="5" fill="#0D9488"><animateMotion dur="2.4s" begin="1.05s" repeatCount="indefinite" path="M850 264C700 264 635 200 500 200" /></circle>
            <circle className="customer-flow-particle" r="5" fill="#0D9488"><animateMotion dur="2.4s" begin="1.4s" repeatCount="indefinite" path="M850 328C700 328 635 200 500 200" /></circle>
            <circle className="customer-flow-particle" r="5" fill="#F0A202"><animateMotion dur="1.8s" begin="1.3s" repeatCount="indefinite" path="M500 200H150" /></circle>
          </svg>

          <div className="absolute left-[15%] top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 text-center">
            <FlowNode className="overflow-hidden p-0">
              <Image src="/business-handshake.png" alt="Business people shaking hands" width={740} height={493} className="h-full w-full object-cover" />
            </FlowNode>
            <span className="whitespace-nowrap text-xs font-semibold text-slate-700 sm:text-sm">Your business</span>
          </div>

          <div className="absolute left-1/2 top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 text-center">
            <FlowNode className="!w-auto !rounded-2xl border-teal-100 px-3 ring-teal-100">
              <BrandLogo variant="compact" />
            </FlowNode>
          </div>

          <div className="absolute left-[85%] top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
            <div className="flex flex-col gap-2">
              {CUSTOMER_TONES.map((tone, index) => (
                <FlowNode key={index} className={`!h-[52px] !w-[52px] ${tone} sm:!h-[60px] sm:!w-[60px]`}>
                  <Image
                    src={CUSTOMER_PHOTOS[index].src}
                    alt={CUSTOMER_PHOTOS[index].alt}
                    width={CUSTOMER_PHOTOS[index].width}
                    height={CUSTOMER_PHOTOS[index].height}
                    unoptimized
                    className={`h-full w-full object-cover ${CUSTOMER_PHOTOS[index].className}`}
                  />
                </FlowNode>
              ))}
            </div>
            <span className="whitespace-nowrap text-xs font-semibold text-slate-700 sm:text-sm">Your customers</span>
          </div>
        </div>
      </div>
    </section>
  );
}
