import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { GET } from "../app/reports/[token]/og/route";

const lookup = vi.hoisted(() => vi.fn());
vi.mock("./lead-store", () => ({ readReport: lookup }));
vi.mock("next/og", () => ({
  ImageResponse: class extends Response {
    constructor(element: Parameters<typeof renderToStaticMarkup>[0], options: ResponseInit) {
      super(renderToStaticMarkup(element), options);
    }
  },
}));

const image = () => GET(new Request("https://example.org"), { params: Promise.resolve({ token: "test" }) });

it("returns an empty 404 for invalid links and 503 for storage outages", async () => {
  lookup.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("hidden"));
  expect((await image()).status).toBe(404);
  expect((await image()).status).toBe(503);
});

it("renders only branded savings text, with no contact details or shared cache", async () => {
  lookup.mockResolvedValueOnce({ email: "hidden@example.org", summary: { monthlySavings: 1234.56 } });
  const response = await image();
  expect(response.headers.get("cache-control")).toContain("no-store");
  const html = await response.text();
  expect(html).toContain("Meterline");
  expect(html).toContain("$1,234.56");
  expect(html).not.toContain("hidden");
});
