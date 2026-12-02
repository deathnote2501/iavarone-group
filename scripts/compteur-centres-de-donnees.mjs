// Copie identique dans les cinq vitrines, source : iac_iavarone-conseil, ne pas modifier dans un seul dépôt.
import { writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const source = "https://raw.githubusercontent.com/X4BNet/lists_vpn/main/output/datacenter/ipv4.txt";
const response = await fetch(source, { signal: AbortSignal.timeout(30_000) });
if (!response.ok)
  throw new Error(`Impossible de télécharger les plages X4BNet (${response.status})`);

const ranges = (await response.text())
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => {
    const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(line);
    if (!match) throw new Error(`CIDR invalide : ${line}`);
    const [a, b, c, d, prefix] = match.slice(1).map(Number);
    if (Math.max(a, b, c, d) > 255 || prefix > 32) throw new Error(`CIDR invalide : ${line}`);
    const address = ((a * 256 + b) * 256 + c) * 256 + d;
    const size = 2 ** (32 - prefix);
    const start = Math.floor(address / size) * size;
    return [start, start + size - 1];
  })
  .sort(([a], [b]) => a - b);
if (!ranges.length) throw new Error("Liste de plages vide");

const merged = [];
for (const [start, end] of ranges) {
  const previous = merged.at(-1);
  if (previous && start <= previous[1] + 1) previous[1] = Math.max(previous[1], end);
  else merged.push([start, end]);
}

const bytes = Buffer.alloc(merged.length * 8);
for (const [index, [start, end]] of merged.entries()) {
  bytes.writeUInt32BE(start, index * 8);
  bytes.writeUInt32BE(end, index * 8 + 4);
}

const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
const lines = bytes.toString("base64").match(/.{1,120}/g);
const content =
  "// Copie identique dans les cinq vitrines, source : iac_iavarone-conseil, ne pas modifier dans un seul dépôt.\n" +
  `// Copie X4BNet du ${date} : ${ranges.length} CIDR, ${merged.length} plages IPv4 fusionnées.\n` +
  "// Généré par scripts/compteur-centres-de-donnees.mjs. Bornes inclusives uint32, ordre réseau, en base64.\n" +
  `export default [\n${lines.map((line) => `  "${line}",`).join("\n")}\n].join("");\n`;
if (Buffer.byteLength(content) >= 600_000)
  throw new Error("Liste générée supérieure à la limite de taille");

const standardDirectory = new URL("../lib/compteur/", import.meta.url);
const directory = existsSync(standardDirectory)
  ? standardDirectory
  : new URL("../src/lib/compteur/", import.meta.url);
await writeFile(new URL("centres-de-donnees.mjs", directory), content);
console.log(
  `${ranges.length} CIDR → ${merged.length} plages (${Buffer.byteLength(content)} octets)`,
);
