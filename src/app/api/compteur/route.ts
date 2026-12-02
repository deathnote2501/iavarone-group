import { creerRouteCompteur } from "@/lib/compteur/serveur";
import { SITE } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const { POST, GET } = creerRouteCompteur({ site: new URL(SITE.url).hostname });
