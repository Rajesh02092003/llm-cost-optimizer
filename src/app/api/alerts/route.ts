import { alertsEnabled, authorizedId } from "../../../lib/alert-token";
import { reportOrigin } from "../../../lib/lead-store";
import { changeConsent } from "../../../lib/price-alerts";

// Only a deliberate POST from the private email landing page can mutate consent.
export async function POST(request: Request) {
  const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  try {
    if (request.headers.get("origin") !== reportOrigin()) return reply(403);
    const action = request.headers.get("x-alert-action");
    const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
    const id = token && authorizedId(token);
    if (!id || !["subscribe", "stop"].includes(action || "")) return reply(403);
    if (action === "subscribe" && !alertsEnabled()) return reply(503);
    return reply(await changeConsent(id, token, action === "subscribe") ? 204 : 409);
  } catch {
    return reply(503);
  }
}
