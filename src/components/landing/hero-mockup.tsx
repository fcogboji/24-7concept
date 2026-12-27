import { LAND } from "@/lib/brand";

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.5 5.5a2 2 0 012-2h2.1a1 1 0 01.96.73l1.1 3.9a1 1 0 01-.27 1L7.9 10.6a11.6 11.6 0 005.5 5.5l1.47-1.48a1 1 0 011-.27l3.9 1.1a1 1 0 01.73.96v2.1a2 2 0 01-2 2h-.5C9.6 20.5 3.5 14.4 3.5 7V5.5z"
      />
    </svg>
  );
}

function CallerBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-fit max-w-[85%] rounded-2xl rounded-tl-md bg-gray-100 px-3.5 py-2.5 text-sm leading-snug text-gray-700">
      {children}
    </div>
  );
}

function AgentBubble({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-md px-3.5 py-2.5 text-sm leading-snug text-white"
      style={{ backgroundColor: LAND.green }}
    >
      {children}
    </div>
  );
}

/**
 * Hero illustration: a real-looking phone call, answered by Faztino and
 * resolved into a booking — written out as a chat transcript for the mockup.
 */
export function HeroMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[420px] overflow-hidden rounded-[1.75rem] bg-white shadow-[0_40px_80px_-40px_rgba(8,15,35,0.55)] lg:max-w-none">
      <div className="flex items-center gap-3 px-5 pb-4 pt-5" style={{ backgroundColor: LAND.green }}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
          <PhoneIcon />
        </span>
        <div className="text-white">
          <p className="text-base font-bold leading-tight">Sarah Johnson</p>
          <p className="text-xs text-white/80">Answered by Faztino · 9:47 pm</p>
        </div>
      </div>

      <div className="space-y-3 px-5 py-5">
        <p className="text-center text-xs italic text-gray-400">Example call, written out</p>

        <CallerBubble>My boiler&apos;s stopped working. Can someone come tomorrow?</CallerBubble>
        <AgentBubble>Sorry to hear that. I have 10:00 free. What&apos;s your postcode?</AgentBubble>
        <div className="ml-auto w-fit rounded-2xl rounded-tr-md bg-gray-100 px-3.5 py-2 text-sm font-medium text-gray-700">
          E17 4QH
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm font-bold" style={{ color: LAND.ink }}>
            Booked: tomorrow, 10:00
          </p>
          <p className="text-xs text-gray-500">Boiler fault · E17 4QH</p>
        </div>
      </div>
    </div>
  );
}
