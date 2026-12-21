import type { NextRequest } from "next/server";
import { readReport } from "./lib/lead-store";

export const config = { matcher: "/reports/:token" };

// Cache Components can flush the page shell before notFound() runs.
// Check the signed snapshot here, without forwarding report data in headers.
export async function proxy(request: NextRequest) {
  const token = request.nextUrl.pathname.split("/")[2];
  const report = await readReport(token).catch(() => undefined);
  if (report) return;

  const message = report === null ? "Report not found." : "Report temporarily unavailable. Please try again later.";
  return new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="robots" content="noindex"><title>Report unavailable</title>' +
    '<main><h1>404</h1><p>' + message + '</p><a href="/">Return to TokenTuner</a></main></html>',
    { status: 404, headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, noarchive",
      "X-Content-Type-Options": "nosniff",
    } },
  );
}
