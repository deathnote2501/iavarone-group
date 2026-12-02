// Copie identique dans les cinq vitrines, source : iac_iavarone-conseil, ne pas modifier dans un seul dépôt.
import postgres from "postgres";
import { analyser, type Device, type Payload, type Reason } from "./coeur.mjs";

const MAX_BODY_BYTES = 2048;
const NO_CACHE = { "Cache-Control": "no-store" };
const parisDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" });

function isPayload(value: unknown): value is Payload {
  if (!value || typeof value !== "object") return false;
  const { p, r, u, wd } = value as Partial<Payload>;
  return (
    typeof p === "string" &&
    typeof r === "string" &&
    typeof u === "string" &&
    typeof wd === "boolean"
  );
}

async function readPayload(request: Request): Promise<Payload | null> {
  const mediaType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (mediaType !== "text/plain" || !request.body) return null;

  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        return null;
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    const value: unknown = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length)),
    );
    return isPayload(value) ? value : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

interface PageTotal {
  site: string;
  jour: string;
  chemin: string;
  origine: string;
  appareil: Device;
  pages_vues: number;
  visites: number;
}

interface RejectionTotal {
  site: string;
  jour: string;
  motif: Reason;
  nb: number;
}

export function creerRouteCompteur({ site }: { site: string }) {
  const production = process.env.VERCEL_ENV === "production";
  const useMemory = !production && process.env.COMPTEUR_MEMOIRE === "1";
  const pages = new Map<string, PageTotal>();
  const rejections = new Map<string, RejectionTotal>();
  let database: ReturnType<typeof postgres> | undefined;

  function sql() {
    const url = process.env.HUB_COMPTEUR_DATABASE_URL;
    if (!url) throw new Error("Configuration du compteur absente");
    return (database ??= postgres(url, {
      prepare: false,
      max: 1,
      idle_timeout: 10,
      connect_timeout: 5,
      onnotice: () => {},
    }));
  }

  async function POST(request: Request) {
    const response = new Response(null, { status: 204, headers: NO_CACHE });
    const { headers } = request;
    if (
      (!production && !useMemory) ||
      headers.get("dnt") === "1" ||
      headers.get("sec-gpc") === "1"
    ) {
      return response;
    }

    const requestUrl = new URL(request.url);
    const host = headers.get("host") ?? requestUrl.host;
    const protocol = production ? "https:" : requestUrl.protocol;
    const origin = headers.get("origin");
    const fetchSite = headers.get("sec-fetch-site");
    const sameOrigin =
      (fetchSite === null || fetchSite === "same-origin") &&
      (origin === null || origin === `${protocol}//${host}`);
    const result = analyser({
      enabled: true,
      headers,
      site,
      requestHost: host.split(":", 1)[0] ?? requestUrl.hostname,
      sameOrigin,
      payload: await readPayload(request),
      ip: headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for") ?? "",
    });
    if (result.action === "ignorer") return response;

    try {
      if (useMemory) {
        const jour = parisDate.format(new Date());
        if (result.action === "compter") {
          const { chemin, origine, appareil, visite } = result;
          const key = JSON.stringify([jour, chemin, origine, appareil]);
          const total = pages.get(key) ?? {
            site,
            jour,
            chemin,
            origine,
            appareil,
            pages_vues: 0,
            visites: 0,
          };
          total.pages_vues++;
          total.visites += Number(visite);
          pages.set(key, total);
        } else {
          const { motif } = result;
          const key = JSON.stringify([jour, motif]);
          const total = rejections.get(key) ?? { site, jour, motif, nb: 0 };
          total.nb++;
          rejections.set(key, total);
        }
      } else if (result.action === "compter") {
        await sql()`select compteur.page_vue(${site}, ${result.chemin}, ${result.origine}, ${result.appareil}, ${result.visite})`;
      } else {
        await sql()`select compteur.ecart(${site}, ${result.motif})`;
      }
    } catch {
      console.error("Compteur de visites : écriture impossible");
    }
    return response;
  }

  function GET() {
    if (!useMemory) return new Response(null, { status: 404, headers: NO_CACHE });
    return Response.json(
      { pages: [...pages.values()], ecarts: [...rejections.values()] },
      { headers: NO_CACHE },
    );
  }

  return { POST, GET };
}
