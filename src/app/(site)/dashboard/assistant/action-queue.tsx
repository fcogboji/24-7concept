"use client";

import { useState } from "react";

type QueueAction = {
  id: string;
  title: string;
  kind: string;
  recipient: string | null;
  subject: string | null;
  message: string | null;
  botName: string;
  createdAt: string;
  lastError: string | null;
};

const kindLabels: Record<string, string> = {
  lead_draft: "AI lead draft",
  lead_followup: "Lead follow-up reminder",
  appointment_reminder: "Appointment reminder",
  missed_call: "Missed call",
};

export function ActionQueue({ initial }: { initial: QueueAction[] }) {
  const [items, setItems] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(item: QueueAction, action: "approve" | "dismiss", subject?: string, message?: string) {
    setBusyId(item.id);
    setError(null);
    try {
      const response = await fetch(`/api/assistant/actions/${item.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, subject, message }),
      });
      const data = await response.json();
      if (!response.ok) setError(data.error || "Could not update this item.");
      else setItems((current) => current.filter((candidate) => candidate.id !== item.id));
    } catch {
      setError("Network error. Try again.");
    }
    setBusyId(null);
  }

  if (!items.length) {
    return <div className="rounded-xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center text-sm text-gray-500">Your approval queue is clear.</div>;
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      {items.map((item) => (
        <QueueCard key={item.id} item={item} busy={busyId === item.id} onAction={act} />
      ))}
    </div>
  );
}

function QueueCard({
  item,
  busy,
  onAction,
}: {
  item: QueueAction;
  busy: boolean;
  onAction: (item: QueueAction, action: "approve" | "dismiss", subject?: string, message?: string) => Promise<void>;
}) {
  const [subject, setSubject] = useState(item.subject || "");
  const [message, setMessage] = useState(item.message || "");
  const canEmail = Boolean(item.recipient && subject.trim() && message.trim());

  return (
    <article className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">{kindLabels[item.kind] || "Assistant task"}</span>
          <h2 className="mt-2 font-semibold text-gray-900">{item.title}</h2>
          <p className="mt-1 text-xs text-gray-500">{item.botName} · Added {new Date(item.createdAt).toLocaleString()}</p>
        </div>
        {item.recipient ? <span className="break-all text-sm text-gray-600">To: {item.recipient}</span> : null}
      </div>
      {item.recipient ? (
        <div className="mt-4 space-y-2">
          <label className="block text-xs font-medium text-gray-600">Subject<input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900" /></label>
          <label className="block text-xs font-medium text-gray-600">Message<textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={5000} rows={5} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900" /></label>
        </div>
      ) : (
        <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm leading-relaxed text-gray-700">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Callback note</p>
          <p className="whitespace-pre-wrap">{item.message || "Call this person back when convenient."}</p>
          <p className="mt-2 text-xs text-gray-500">No customer email is linked, so this stays a callback task.</p>
        </div>
      )}
      {item.lastError && <p className="mt-2 text-sm text-red-700">{item.lastError}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busy} onClick={() => void onAction(item, "dismiss")} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50">Dismiss</button>
        {item.recipient ? (
          <button type="button" disabled={busy || !canEmail} onClick={() => void onAction(item, "approve", subject, message)} className="btn-brand rounded-full px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Sending…" : "Approve & send"}</button>
        ) : (
          <button type="button" disabled={busy} onClick={() => void onAction(item, "dismiss")} className="btn-brand rounded-full px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Mark handled"}</button>
        )}
      </div>
    </article>
  );
}
