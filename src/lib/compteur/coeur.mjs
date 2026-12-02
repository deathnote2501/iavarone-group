// Copie identique dans les cinq vitrines, source : iac_iavarone-conseil, ne pas modifier dans un seul dépôt.
import datacenterRanges from "./centres-de-donnees.mjs";

const rangeBytes = Uint8Array.from(atob(datacenterRanges), (character) => character.charCodeAt(0));
const ranges = new DataView(rangeBytes.buffer);

const ROBOT =
  /bot|crawl|spider|slurp|facebookexternalhit|embedly|quora link preview|whatsapp|telegram|skypeuripreview|bingpreview|google-inspectiontool|chatgpt-user|claude-user|perplexity|ahrefs|semrush|mj12|petalbot|yandex|baidu|curl|wget|python-requests|httpclient|go-http-client|node-fetch|axios|java\/|okhttp|scrapy|uptime|monitor|pingdom|statuscake|lighthouse|pagespeed|gtmetrix|vercel-screenshot/i;
const HEADLESS = /headlesschrome|phantomjs|puppeteer|playwright|slimerjs/i;

export function categoryOfDevice(userAgent) {
  if (/ipad|tablet|kindle|silk\/|playbook|macintosh.*mobile/i.test(userAgent)) return "tablette";
  if (/android/i.test(userAgent) && !/mobile/i.test(userAgent)) return "tablette";
  return /mobile|iphone|ipod|windows phone|blackberry|opera mini/i.test(userAgent)
    ? "mobile"
    : "ordinateur";
}

export function isDatacenterIp(ip) {
  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)) return false;
  const octets = ip.split(".").map(Number);
  if (octets.some((octet) => octet > 255)) return false;
  const address = octets.reduce((value, octet) => value * 256 + octet, 0);
  let first = 0;
  let last = ranges.byteLength / 8 - 1;
  while (first <= last) {
    const middle = Math.floor((first + last) / 2);
    if (address < ranges.getUint32(middle * 8)) last = middle - 1;
    else if (address > ranges.getUint32(middle * 8 + 4)) first = middle + 1;
    else return true;
  }
  return false;
}

export function excludedPath(path) {
  return path.startsWith("/admin") || path.startsWith("/api");
}

export function normalizePath(path) {
  return (
    path
      .split(/[?#]/, 1)[0]
      .replace(/[^A-Za-z0-9/._~%-]+/g, "(autre)")
      .slice(0, 200)
      .replace(/\([^)]*$/, "")
      .replace(/\/+$/, "") || "/"
  );
}

function webUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url;
  } catch {
    // Missing or malformed referrer.
  }
  return null;
}

function normalizeHost(host) {
  return host.toLowerCase().replace(/^www\./, "");
}

function cleanSource(value) {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9._ /-]/g, "")
    .slice(0, 100)
    .trim();
}

export function sourceOfVisit(site, referrer, pageUrl, requestHost = site) {
  const referringHost = normalizeHost(webUrl(referrer)?.hostname ?? "");
  if (referringHost && [normalizeHost(site), normalizeHost(requestHost)].includes(referringHost)) {
    return { origine: "interne", visite: false };
  }

  const query = webUrl(pageUrl)?.searchParams;
  const source = cleanSource(query?.get("src"));
  const utmSource = cleanSource(query?.get("utm_source"));
  const medium = cleanSource(query?.get("utm_medium"));
  const utm = utmSource && (medium ? cleanSource(`${utmSource} / ${medium}`) : utmSource);
  // "interne" est réservé aux pages dont le référent est le site.
  const origine =
    [source, utm, cleanSource(referringHost)].find((value) => value && value !== "interne") ??
    "direct";
  return { origine, visite: true };
}

export function analyser({ enabled, headers, site, requestHost, sameOrigin, payload, ip }) {
  if (!enabled || headers.get("dnt") === "1" || headers.get("sec-gpc") === "1") {
    return { action: "ignorer" };
  }
  if (payload && excludedPath(payload.p)) return { action: "ignorer" };
  if (!sameOrigin || !payload || !payload.p.startsWith("/") || !webUrl(payload.u)) {
    return { action: "ecarter", motif: "invalide" };
  }

  const purpose = `${headers.get("sec-purpose") ?? ""} ${headers.get("purpose") ?? ""}`;
  if (/prefetch|prerender/i.test(purpose) || /^prefetch$/i.test(headers.get("x-moz") ?? "")) {
    return { action: "ecarter", motif: "prerendu" };
  }
  if (/^preview$/i.test(headers.get("x-purpose") ?? "")) {
    return { action: "ecarter", motif: "apercu" };
  }

  const userAgent = headers.get("user-agent")?.trim() ?? "";
  if (
    HEADLESS.test(userAgent) ||
    (/electron/i.test(userAgent) && !/chrome|chromium|safari|firefox/i.test(userAgent))
  ) {
    return { action: "ecarter", motif: "navigateur_sans_tete" };
  }
  if (!userAgent || ROBOT.test(userAgent)) return { action: "ecarter", motif: "robot" };
  if (payload.wd) return { action: "ecarter", motif: "automatisation" };
  if (isDatacenterIp(ip)) return { action: "ecarter", motif: "centre_de_donnees" };

  return {
    action: "compter",
    chemin: normalizePath(payload.p),
    appareil: categoryOfDevice(userAgent),
    ...sourceOfVisit(site, payload.r, payload.u, requestHost),
  };
}
