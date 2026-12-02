// Copie identique dans les cinq vitrines, source : iac_iavarone-conseil, ne pas modifier dans un seul dépôt.
export type Device = "ordinateur" | "mobile" | "tablette";
export type Reason =
  | "robot"
  | "navigateur_sans_tete"
  | "automatisation"
  | "prerendu"
  | "apercu"
  | "centre_de_donnees"
  | "invalide";

export interface Payload {
  p: string;
  r: string;
  u: string;
  wd: boolean;
}

interface VisitSource {
  origine: string;
  visite: boolean;
}

interface AnalysisRequest {
  enabled: boolean;
  headers: Headers;
  site: string;
  requestHost: string;
  sameOrigin: boolean;
  payload: Payload | null;
  ip: string;
}

type Analysis =
  | ({ action: "compter"; chemin: string; appareil: Device } & VisitSource)
  | { action: "ecarter"; motif: Reason }
  | { action: "ignorer" };

export function categoryOfDevice(userAgent: string): Device;
export function isDatacenterIp(ip: string): boolean;
export function excludedPath(path: string): boolean;
export function normalizePath(path: string): string;
export function sourceOfVisit(
  site: string,
  referrer: string,
  pageUrl: string,
  requestHost?: string,
): VisitSource;
export function analyser(request: AnalysisRequest): Analysis;
