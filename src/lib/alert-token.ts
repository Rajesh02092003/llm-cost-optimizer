import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export function alertsEnabled() {
  return process.env.PRICE_ALERTS_ENABLED === "true" && (process.env.CRON_SECRET?.trim().length ?? 0) >= 32;
}

function signature(value: string) {
  const key = process.env.REPORT_SIGNING_SECRET;
  if (!key || key.length < 32) throw new Error("Alerts unavailable.");
  return createHmac("sha256", key).update("alerts:v1:" + value).digest("hex");
}

// Separate from the shareable report token. Bind authorization to the original mailbox.
export function managementToken(id: string, email: string) {
  const payload = id + "." + signature("recipient:" + id + ":" + email);
  return payload + "." + signature("manage:" + payload);
}

export function authorizedId(token: string) {
  if (!/^[a-f0-9-]{36}\.[a-f0-9]{64}\.[a-f0-9]{64}$/.test(token)) return null;
  const [id, binding, mac] = token.split(".");
  const expected = signature("manage:" + id + "." + binding);
  return timingSafeEqual(Buffer.from(mac), Buffer.from(expected)) ? id : null;
}
