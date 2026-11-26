import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { api, ApiError } from "@/lib/api";
import { toCsv } from "@/lib/csv";

// Always evaluated per request, never statically cached.
export const dynamic = "force-dynamic";

// The roster holds email addresses, so the download is for managers only. The
// session cookie authenticates the request, so no token ever appears in a URL.
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!session.canManage) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  try {
    const roster = await api.meetings.listCheckins(session.apiToken, params.id);
    const csv = toCsv(
      ["Name", "Email", "Discord username", "Checked in at (UTC)"],
      roster.map((entry) => [entry.name, entry.email, entry.usernameSnapshot, entry.checkedInAt.toISOString()]),
    );

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="event-${params.id}-checkins.csv"`,
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    throw error;
  }
}
