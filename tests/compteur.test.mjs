// Copie identique dans les cinq vitrines, source : iac_iavarone-conseil, ne pas modifier dans un seul dépôt.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const standardDirectory = new URL("../lib/compteur/", import.meta.url);
const directory = existsSync(standardDirectory)
  ? standardDirectory
  : new URL("../src/lib/compteur/", import.meta.url);
const { analyser, categoryOfDevice, isDatacenterIp, normalizePath, sourceOfVisit } = await import(
  new URL("coeur.mjs", directory)
);

const SITE = "example.fr";
const CHROME =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const FIREFOX = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0";
const SAFARI =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const payload = { p: "/", r: "", u: `https://${SITE}/`, wd: false };

function analyse({ headers, ...overrides } = {}) {
  return analyser({
    site: SITE,
    requestHost: SITE,
    enabled: true,
    sameOrigin: true,
    ip: "82.64.0.1",
    payload,
    headers: new Headers({ "user-agent": CHROME, ...headers }),
    ...overrides,
  });
}

const exclude = (motif) => ({ action: "ecarter", motif });

test("robots, crawlers, previews, monitors and empty user agents are excluded", () => {
  for (const ua of [
    "",
    "  ",
    "Googlebot/2.1",
    "facebookexternalhit/1.1",
    "WhatsApp/2.24",
    "curl/8.1",
    "python-requests/2.31",
    "Lighthouse",
    "Mozilla/5.0 ChatGPT-User/1.0",
    "Vercel-Screenshot",
    "Claude-User",
    "Google-InspectionTool/1.0",
    "Quora Link Preview",
    "SkypeUriPreview/1.2",
  ]) {
    assert.deepEqual(analyse({ headers: { "user-agent": ua } }), exclude("robot"), ua);
  }
});

test("headless engines and browser automation are excluded", () => {
  for (const ua of [
    "HeadlessChrome/131.0",
    "PhantomJS",
    "Puppeteer",
    "Playwright",
    "Electron/1.2",
    "SlimerJS",
  ]) {
    assert.deepEqual(
      analyse({ headers: { "user-agent": ua } }),
      exclude("navigateur_sans_tete"),
      ua,
    );
  }
  assert.deepEqual(analyse({ payload: { ...payload, wd: true } }), exclude("automatisation"));
  for (const ua of [CHROME, FIREFOX, SAFARI]) {
    assert.equal(analyse({ headers: { "user-agent": ua } }).action, "compter", ua);
  }
});

test("classifies a desktop, phone and tablet", () => {
  assert.equal(categoryOfDevice(CHROME), "ordinateur");
  assert.equal(
    categoryOfDevice("Mozilla/5.0 (Linux; Android 13) Chrome/131.0 Mobile Safari/537.36"),
    "mobile",
  );
  assert.equal(
    categoryOfDevice("Mozilla/5.0 (Linux; Android 13; Pixel Tablet) Chrome/131.0 Safari/537.36"),
    "tablette",
  );
  assert.equal(
    categoryOfDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Mobile/15E148 Safari/604.1"),
    "tablette",
  );
});

test("excludes prefetch, prerender and link previews", () => {
  for (const headers of [
    { "sec-purpose": "prefetch;prerender" },
    { purpose: "prefetch" },
    { "x-moz": "prefetch" },
  ]) {
    assert.deepEqual(analyse({ headers }), exclude("prerendu"));
  }
  assert.deepEqual(analyse({ headers: { "x-purpose": "preview" } }), exclude("apercu"));
});

test("looks up datacenter IPv4 ranges and does not apply the list to IPv6", () => {
  assert.equal(isDatacenterIp("52.95.110.1"), true);
  assert.deepEqual(analyse({ ip: "52.95.110.1" }), exclude("centre_de_donnees"));
  for (const ip of ["82.64.0.1", "2600:1f18::1", "::ffff:52.95.110.1", "300.1.2.3"]) {
    assert.equal(isDatacenterIp(ip), false, ip);
    assert.equal(analyse({ ip }).action, "compter", ip);
  }
});

test("attributes sources in order and reserves the internal bucket", () => {
  const page = (query) => `https://${SITE}/${query}`;
  const external = "https://www.Google.com/search?q=terme";
  assert.deepEqual(sourceOfVisit(SITE, `https://www.${SITE}/autre`, page("?src=ignored")), {
    origine: "interne",
    visite: false,
  });
  assert.deepEqual(sourceOfVisit(SITE, external, page("?src=Info-Lettre&utm_source=ignored")), {
    origine: "info-lettre",
    visite: true,
  });
  assert.deepEqual(sourceOfVisit(SITE, external, page("?utm_source=Google&utm_medium=CPC")), {
    origine: "google / cpc",
    visite: true,
  });
  assert.deepEqual(sourceOfVisit(SITE, external, page("?utm_medium=CPC")), {
    origine: "google.com",
    visite: true,
  });
  assert.deepEqual(sourceOfVisit(SITE, "", page("")), { origine: "direct", visite: true });
  assert.deepEqual(sourceOfVisit(SITE, "", page("?src=INTERNE")), {
    origine: "direct",
    visite: true,
  });
  assert.deepEqual(sourceOfVisit(SITE, "", page("?src=A%20B*%2B")), {
    origine: "a b",
    visite: true,
  });
  assert.equal(sourceOfVisit(SITE, "", page(`?src=${"A".repeat(150)}`)).origine.length, 100);
});

test("normalizes pathname without changing its case and bounds SQL values", () => {
  assert.equal(normalizePath("/RDV/?src=mail#bloc"), "/RDV");
  assert.equal(normalizePath("/"), "/");
  assert.equal(normalizePath("/été/%20"), "/(autre)t(autre)/%20");
  assert.equal(normalizePath(`/${"x".repeat(250)}`).length, 200);
  assert.match(normalizePath(`/${"x".repeat(195)}!`), /^\/[a-z]+$/);
});

test("privacy, private routes and disabled deployments produce no write", () => {
  for (const input of [
    { headers: { dnt: "1", "user-agent": "robot" }, sameOrigin: false, payload: null },
    { headers: { "sec-gpc": "1" }, payload: { ...payload, wd: true } },
    { enabled: false },
    { payload: { ...payload, p: "/admin" } },
    { payload: { ...payload, p: "/api/compteur" } },
  ]) {
    assert.deepEqual(analyse(input), { action: "ignorer" });
  }
  for (const input of [
    { sameOrigin: false },
    { payload: null },
    { payload: { ...payload, p: "rdv" } },
  ]) {
    assert.deepEqual(analyse(input), exclude("invalide"));
  }
  assert.equal(analyse({ payload: { ...payload, p: "/rdv" } }).action, "compter");
});

test("counter sources contain no browser storage, response cookie or request logging", () => {
  for (const file of ["CompteurVisites.tsx", "coeur.mjs", "serveur.ts"]) {
    const source = readFileSync(new URL(file, directory), "utf8");
    assert.doesNotMatch(
      source,
      /document\.cookie|localStorage|sessionStorage|indexedDB|Set-Cookie|console\.log/,
    );
  }
});
