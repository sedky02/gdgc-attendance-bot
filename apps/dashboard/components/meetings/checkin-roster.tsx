"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { EmptyState } from "@/components/ui/empty-state";
import { formatTime } from "@/lib/format";

const LIVE_POLL_INTERVAL_MS = 5_000;

export function CheckinRoster({ apiToken, meetingId, isLive }: { apiToken: string; meetingId: string; isLive: boolean }) {
  const rosterQuery = useQuery({
    queryKey: ["meeting-checkins", meetingId],
    queryFn: () => api.meetings.listCheckins(apiToken, meetingId),
    refetchInterval: isLive ? LIVE_POLL_INTERVAL_MS : false,
  });

  if (rosterQuery.isLoading) {
    return <p className="text-sm text-slate-500">Loading check-ins…</p>;
  }
  if (rosterQuery.isError || !rosterQuery.data) {
    return <p className="text-sm text-red-600">Couldn&apos;t load check-ins.</p>;
  }

  const roster = rosterQuery.data;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Check-ins ({roster.length})</h2>
        {roster.length > 0 && (
          <a
            href={`/api/meetings/${meetingId}/checkins`}
            download
            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Download CSV
          </a>
        )}
      </div>
      {roster.length === 0 ? (
        <EmptyState message="Nobody has checked in yet." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Discord</th>
                <th className="py-2 font-medium">Checked in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roster.map((entry) => (
                <tr key={entry.discordUserId} className="hover:bg-slate-50">
                  <td className="py-2 pr-4 font-medium text-slate-900">{entry.name}</td>
                  <td className="py-2 pr-4 text-slate-600">{entry.email}</td>
                  <td className="py-2 pr-4 text-slate-600">
                    {entry.usernameSnapshot} <span className="text-xs text-slate-400">{entry.discordUserId}</span>
                  </td>
                  <td className="py-2 text-slate-600">{formatTime(entry.checkedInAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
