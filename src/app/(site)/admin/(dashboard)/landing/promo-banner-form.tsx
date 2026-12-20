"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function PromoBannerForm({ initialText }: { initialText: string }) {
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus("");
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promoBannerText: text.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus(data.error ?? "Could not save. Try again.");
        return;
      }
      setStatus("Promo line updated.");
      router.refresh();
    } catch {
      setStatus("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-stone-900">Promo line</h2>
      <p className="mt-1 text-xs text-stone-500">Edit the announcement shown above the navigation on the public landing page.</p>
      <label htmlFor="promo-banner-text" className="mt-4 block text-sm font-medium text-stone-900">Promo text</label>
      <input
        id="promo-banner-text"
        type="text"
        maxLength={160}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="40% off for first 2 months"
        className="mt-2 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm text-stone-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center rounded-lg bg-stone-900 px-4 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60">
          {saving ? "Saving…" : "Save message"}
        </button>
        {status ? <span role="status" className="text-sm text-teal-800">{status}</span> : null}
      </div>
    </form>
  );
}
