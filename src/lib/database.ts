import "server-only";

type DatabaseRequest = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  query?: URLSearchParams;
  body?: unknown;
};

// Use server-controlled table names or rpc/<function> paths only.
export async function databaseRequest(
  resource: string,
  { method = "GET", query, body }: DatabaseRequest = {},
): Promise<unknown> {
  const base = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!base || !key) {
    throw new Error("Supabase database configuration is missing.");
  }

  let url: URL;
  try {
    url = new URL(base);
  } catch {
    throw new Error("Invalid Supabase project URL.");
  }
  if (url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Invalid Supabase project URL.");
  }
  if (!/^(?:rpc\/)?[a-zA-Z_][a-zA-Z0-9_]*$/.test(resource)) {
    throw new Error("Invalid database resource.");
  }
  url.pathname = `/rest/v1/${resource}`;
  url.search = query?.toString() ?? "";

  const signal = AbortSignal.timeout(10_000);
  let response: Response;
  let data: string;
  try {
    response = await fetch(url, {
      method,
      headers: {
        apikey: key,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal,
    });
    data = response.ok ? await response.text() : "";
  } catch {
    throw new Error(signal.aborted ? "Database request timed out." : "Database request failed.");
  }

  // Provider error bodies can contain private row values or query details.
  if (!response.ok) {
    throw new Error(`Database request failed (HTTP ${response.status}).`);
  }
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    throw new Error("Invalid database response.");
  }
}
