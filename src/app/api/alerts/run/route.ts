import { timingSafeEqual } from "node:crypto";
import { alertsEnabled } from "../../../../lib/alert-token";
import { runAlerts } from "../../../../lib/price-alerts";

export const maxDuration = 60;

export async function POST(request: Request) {
  const header = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + process.env.CRON_SECRET);
  if (!alertsEnabled() || header.length !== expected.length || !timingSafeEqual(header, expected)) {
    return new Response(null, { status: 403 });
  }
  try {
    const counts = await runAlerts();
    return Response.json(counts, { status: counts.failed ? 503 : 200 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
