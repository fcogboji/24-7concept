"use client";

import { useState } from "react";

export function AssistantSettings({
  initial,
}: {
  initial: {
    appointmentReminders: boolean;
    appointmentReminderHours: number;
    leadFollowUps: boolean;
    leadFollowUpHours: number;
  };
}) {
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/assistant/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      setNotice(response.ok ? "Settings saved." : data.error || "Could not save settings.");
    } catch {
      setNotice("Network error. Try again.");
    }
    setBusy(false);
  }

  return (
    <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-gray-900">Reminder settings</h2>
      <p className="mt-1 text-sm text-gray-500">Items enter the approval queue at these times. The assistant never emails customers until you approve.</p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-700" checked={settings.appointmentReminders} onChange={(e) => setSettings({ ...settings, appointmentReminders: e.target.checked })} />
          <span className="flex-1">
            <span className="block text-sm font-medium text-gray-800">Appointment reminders</span>
            <span className="mt-2 flex items-center gap-2 text-sm text-gray-600">Queue email
              <input aria-label="Hours before appointment" type="number" min={1} max={720} disabled={!settings.appointmentReminders} className="w-20 rounded-lg border border-gray-200 px-2 py-1 disabled:bg-gray-100" value={settings.appointmentReminderHours} onChange={(e) => setSettings({ ...settings, appointmentReminderHours: Number(e.target.value) })} />
              hours before
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-700" checked={settings.leadFollowUps} onChange={(e) => setSettings({ ...settings, leadFollowUps: e.target.checked })} />
          <span className="flex-1">
            <span className="block text-sm font-medium text-gray-800">Uncontacted lead reminders</span>
            <span className="mt-2 flex items-center gap-2 text-sm text-gray-600">Queue after
              <input aria-label="Hours before lead reminder" type="number" min={1} max={720} disabled={!settings.leadFollowUps} className="w-20 rounded-lg border border-gray-200 px-2 py-1 disabled:bg-gray-100" value={settings.leadFollowUpHours} onChange={(e) => setSettings({ ...settings, leadFollowUpHours: Number(e.target.value) })} />
              hours
            </span>
          </span>
        </label>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <button type="button" onClick={save} disabled={busy} className="btn-brand rounded-full px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save settings"}</button>
        {notice && <span className="text-sm text-gray-600" role="status">{notice}</span>}
      </div>
    </section>
  );
}
