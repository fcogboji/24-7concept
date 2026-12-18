"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BTN_FOREST, BTN_FOREST_OUTLINE } from "@/components/brand-logo";

const STORAGE_KEY = "faztino_cookie_consent_v1";

export type ConsentValue = "accepted" | "essential";

export function CookieConsent() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<ConsentValue | null | undefined>(undefined);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const v = localStorage.getItem(STORAGE_KEY);
        setConsent(v === "accepted" || v === "essential" ? v : null);
      } catch {
        setConsent(null);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const isLanding = pathname === "/";
  const visible = !pathname?.startsWith("/admin") && consent === null;

  useEffect(() => {
    const cls = "cookie-banner-open";
    if (visible) document.documentElement.classList.add(cls);
    else document.documentElement.classList.remove(cls);

    // The widget lives in a shadow DOM and has a higher inline z-index than
    // the page, so hide its host while the consent dialog needs interaction.
    const syncWidgetVisibility = () => {
      document.querySelectorAll<HTMLElement>('[data-faztino-embed="1"]').forEach((host) => {
        if (visible) {
          host.style.setProperty("display", "none", "important");
          host.style.setProperty("pointer-events", "none", "important");
        } else {
          host.style.removeProperty("display");
          host.style.removeProperty("pointer-events");
        }
      });
    };

    syncWidgetVisibility();
    const observer = new MutationObserver(syncWidgetVisibility);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      document.documentElement.classList.remove(cls);
      document.querySelectorAll<HTMLElement>('[data-faztino-embed="1"]').forEach((host) => {
        host.style.removeProperty("display");
        host.style.removeProperty("pointer-events");
      });
    };
  }, [visible]);

  function save(choice: ConsentValue) {
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      /* ignore */
    }
    setConsent(choice);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed inset-x-0 bottom-0 z-[200] border-t border-stone-200 bg-white p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] sm:p-5"
      style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="text-sm leading-relaxed text-stone-700">
          <p className="font-medium text-stone-900">Cookies & privacy</p>
          <p className="mt-2">
            We use essential cookies to run the service (e.g. sign-in). If you are in the{" "}
            <strong>EEA</strong> or <strong>UK</strong>, we ask for your choice before we use
            non-essential cookies. You can read more in our{" "}
            <Link href="/privacy" className={isLanding ? "land-accent-link" : "font-medium text-teal-800 underline"}>
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy#cookies"
              className={isLanding ? "land-accent-link" : "font-medium text-teal-800 underline"}
            >
              cookie policy
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => save("essential")}
            className={`min-h-12 rounded-full px-4 py-2.5 text-sm font-semibold touch-manipulation ${
              isLanding ? BTN_FOREST_OUTLINE : "btn-brand-outline"
            }`}
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => save("accepted")}
            className={`min-h-12 rounded-full px-4 py-2.5 text-sm font-semibold text-white touch-manipulation ${
              isLanding ? BTN_FOREST : "btn-brand"
            }`}
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
