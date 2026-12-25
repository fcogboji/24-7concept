"use client";

import { useState } from "react";

export function LeadActions({
  leadId,
  currentStatus,
  leadEmail,
  leadPhone,
  botName,
  suggestedMessage,
  whatsappUrl,
}: {
  leadId: string;
  currentStatus: string;
  leadEmail: string;
  leadPhone: string | null;
  botName: string;
  suggestedMessage: string;
  whatsappUrl: string | null;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [updating, setUpdating] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [subject, setSubject] = useState(`Following up from ${botName}`);
  const [message, setMessage] = useState(`${suggestedMessage}\n\nBest regards`);
  const [sending, setSending] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [draftActionId, setDraftActionId] = useState<string | null>(null);
  const [emailNote, setEmailNote] = useState<{ text: string; ok: boolean } | null>(null);

  async function updateStatus(newStatus: string) {
    setUpdating(true);
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) setStatus(newStatus);
    } catch { /* ignore */ }
    setUpdating(false);
  }

  async function sendFollowUp() {
    if (!subject.trim() || !message.trim()) return;
    setSending(true);
    setEmailNote(null);
    try {
      const res = await fetch(draftActionId ? `/api/assistant/actions/${draftActionId}` : `/api/leads/${leadId}/follow-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draftActionId
          ? { action: "approve", subject: subject.trim(), message: message.trim() }
          : { subject: subject.trim(), message: message.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setEmailNote({ text: `Follow-up sent to ${leadEmail}`, ok: true });
        setStatus("followed_up");
        setDraftActionId(null);
        setShowEmail(false);
      } else {
        setEmailNote({ text: data.error || "Failed to send", ok: false });
      }
    } catch {
      setEmailNote({ text: "Network error", ok: false });
    }
    setSending(false);
  }

  async function draftWithAi() {
    setDrafting(true);
    setEmailNote(null);
    try {
      const res = await fetch(`/api/leads/${leadId}/draft`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setEmailNote({ text: data.error || "Could not create a draft", ok: false });
      } else {
        setSubject(data.subject);
        setMessage(data.message);
        setDraftActionId(data.actionId);
      }
    } catch {
      setEmailNote({ text: "Network error", ok: false });
    }
    setDrafting(false);
  }

  const statusLabels: Record<string, string> = {
    new: "New",
    contacted: "Contacted",
    whatsapp_sent: "WhatsApp sent",
    followed_up: "Followed up",
    booked: "Booked",
    dismissed: "Dismissed",
  };

  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="min-h-[44px] rounded-lg border border-gray-200 px-2 py-1.5 text-sm text-gray-700 outline-none"
          value={status}
          disabled={updating}
          onChange={(e) => updateStatus(e.target.value)}
        >
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => void updateStatus("whatsapp_sent")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
          >
            WhatsApp
          </a>
        ) : leadPhone ? (
          <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
            Check phone country code
          </span>
        ) : null}

        <button
          type="button"
          className="btn-brand inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-white transition-colors"
          onClick={() => setShowEmail(!showEmail)}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
          Follow up
        </button>
      </div>

      {emailNote && (
        <p className={`text-xs ${emailNote.ok ? "text-emerald-700" : "text-red-700"}`}>{emailNote.text}</p>
      )}

      {showEmail && (
        <div className="mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 p-4">
          <p className="mb-1 text-xs font-medium text-gray-500">To: {leadEmail}</p>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={drafting}
              className="rounded-full border border-[#0d9488]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#0d766e] hover:bg-teal-50 disabled:opacity-50"
              onClick={draftWithAi}
            >
              {drafting ? "Drafting…" : "Draft with AI"}
            </button>
            <button
              type="button"
              className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              onClick={() => setMessage(`${suggestedMessage}\n\nBest regards`)}
            >
              Use suggested reply
            </button>
          </div>
          <p className="mb-2 text-xs text-gray-500">Review and edit the draft before you send it.</p>
          <input
            type="text"
            className="mb-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#0d9488]"
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <textarea
            className="mb-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#0d9488]"
            rows={5}
            placeholder="Your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200"
              onClick={() => setShowEmail(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={sending || !subject.trim() || !message.trim()}
              className="btn-brand rounded-lg px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
              onClick={sendFollowUp}
            >
              {sending ? "Sending…" : "Send email"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
