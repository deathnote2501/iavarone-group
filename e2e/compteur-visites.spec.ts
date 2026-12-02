// Copie identique dans les cinq vitrines, source : iac_iavarone-conseil, ne pas modifier dans un seul dépôt.
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const ENDPOINT = "/api/compteur";
const CHROME =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

type Totals = {
  pages: {
    chemin: string;
    origine: string;
    appareil: string;
    pages_vues: number;
    visites: number;
  }[];
  ecarts: { motif: string; nb: number }[];
};

async function readTotals(request: APIRequestContext): Promise<Totals> {
  const response = await request.get(ENDPOINT);
  expect(response.status()).toBe(200);
  return response.json();
}

async function waitForBeacon(page: Page) {
  const request = await page.waitForRequest(
    (entry) => new URL(entry.url()).pathname === ENDPOINT && entry.method() === "POST",
  );
  const response = await request.response();
  expect(response?.status()).toBe(204);
  expect(response?.headers()["cache-control"]).toBe("no-store");
  expect(response?.headers()["set-cookie"]).toBeUndefined();
  return request;
}

test.use({ userAgent: CHROME, viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
});

test("counts before consent and recognizes a client-side navigation", async ({
  page,
  context,
  request,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "webdriver", { get: () => false }),
  );
  const firstBeacon = waitForBeacon(page);
  await page.goto("/");
  await firstBeacon;
  const first = await readTotals(request);
  expect(first.pages).toContainEqual(
    expect.objectContaining({
      chemin: "/",
      origine: "direct",
      appareil: "ordinateur",
      pages_vues: 1,
      visites: 1,
    }),
  );
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);

  const link = page
    .locator('header a[href^="/"]:not([href="/"]):not([href^="//"]):not([target="_blank"]):visible')
    .first();
  const target = new URL((await link.getAttribute("href"))!, page.url()).pathname;
  const documentBefore = await page.evaluate(() => performance.timeOrigin);
  const nextBeacon = waitForBeacon(page);
  await link.click();
  await nextBeacon;
  expect(new URL(page.url()).pathname).toBe(target);
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(documentBefore);
  expect((await readTotals(request)).pages).toContainEqual(
    expect.objectContaining({
      chemin: target,
      origine: "interne",
      appareil: "ordinateur",
      pages_vues: 1,
      visites: 0,
    }),
  );
});

test("aggregates an automated browser as a rejection", async ({ page, request }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "webdriver", { get: () => true }),
  );
  const before = await readTotals(request);
  const beacon = waitForBeacon(page);
  await page.goto("/?src=compteur-e2e-webdriver");
  expect((await beacon).postDataJSON().wd).toBe(true);
  const after = await readTotals(request);
  expect(after.pages).toEqual(before.pages);
  expect(after.ecarts.find(({ motif }) => motif === "automatisation")?.nb).toBe(
    (before.ecarts.find(({ motif }) => motif === "automatisation")?.nb ?? 0) + 1,
  );
});

test("ignores a beacon with Sec-GPC without recording a rejection", async ({
  page,
  request,
  context,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "webdriver", { get: () => true }),
  );
  await context.setExtraHTTPHeaders({ "Sec-GPC": "1" });
  const before = await readTotals(request);
  const beacon = waitForBeacon(page);
  await page.goto("/?src=compteur-e2e-gpc");
  expect(await (await beacon).headerValue("sec-gpc")).toBe("1");
  const after = await readTotals(request);
  expect(after.pages).toEqual(before.pages);
  expect(after.ecarts.find(({ motif }) => motif === "automatisation")).toEqual(
    before.ecarts.find(({ motif }) => motif === "automatisation"),
  );
});

test("rejects malformed, oversized and cross-origin beacons", async ({ baseURL, request }) => {
  const payload = JSON.stringify({ p: "/", r: "", u: baseURL, wd: false });
  const before = await readTotals(request);
  for (const options of [
    { data: "{", headers: { "Content-Type": "text/plain" } },
    { data: payload.padEnd(2049), headers: { "Content-Type": "text/plain" } },
    { data: payload, headers: { "Content-Type": "text/plain", Origin: "https://example.org" } },
    { data: payload, headers: { "Content-Type": "text/plain", "Sec-Fetch-Site": "same-site" } },
  ]) {
    expect((await request.post(ENDPOINT, options)).status()).toBe(204);
  }
  const after = await readTotals(request);
  expect(after.pages).toEqual(before.pages);
  expect(after.ecarts.find(({ motif }) => motif === "invalide")?.nb).toBe(
    (before.ecarts.find(({ motif }) => motif === "invalide")?.nb ?? 0) + 4,
  );
});
