import { test, expect } from "@playwright/test";

test.use({ javaScriptEnabled: false });

test("formation-ia/annecy: title, H1, zone d'intervention and elision", async ({ page }) => {
  await page.goto("/formation-ia/annecy");
  await expect(page).toHaveTitle(/Formation IA générative à Annecy et Grand Annecy/);
  await expect(page.locator("h1")).toHaveText("Formation IA générative à Annecy et Grand Annecy");
  const zone = page.locator("section", { has: page.getByRole("heading", { name: "Zone d'intervention : Annecy et Grand Annecy" }) });
  for (const c of ["Annecy-le-Vieux", "Seynod", "Cran-Gevrier", "Meythet", "Pringy", "Argonay", "Épagny Metz-Tessy", "Sévrier"]) {
    await expect(zone).toContainText(c);
  }
  const text = await page.locator("main").innerText();
  expect(text).toContain("entreprises d'Annecy");
  expect(text).not.toContain("de Annecy");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^Formateur IA à Annecy et dans le Grand Annecy/);
  await expect(page.getByRole("heading", { name: "Formation IA pour les entreprises d'Annecy", level: 2, exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Formation création de contenu avec l'IA à Annecy", level: 2 })).toBeVisible();
});

test("agent-ia/annecy: the title and hero answer describe help setting up an agent", async ({ page }) => {
  await page.goto("/agent-ia/annecy");
  await expect(page).toHaveTitle(/^Agent IA à Annecy : création et mise en place pour PME/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^Besoin d'aide pour mettre en place un agent IA à Annecy/);
  await expect(page.locator("h1 + p")).toContainText("aide les PME d'Annecy à créer et mettre en place un agent IA");
});

test("elision does not alter consonant cities; zone only on Annecy", async ({ page }) => {
  await page.goto("/formation-ia/lyon");
  const text = await page.locator("main").innerText();
  expect(text).toContain("entreprises de Lyon");
  await expect(page.getByRole("heading", { name: /Zone d'intervention/ })).toHaveCount(0);
});

test("sitemap dates edited routes and omits lastmod on a city without a dated change", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const entry = (u: string) => xml.split("<url>").find((b) => b.includes(`<loc>${u}</loc>`)) ?? "";
  for (const path of ["/formation-ia/annecy", "/agent-ia/annecy", "/conseil-ia/paris", "/ressources/prompt-engineering-guide", "/marques/kaliopi"]) {
    expect(entry(`https://iavarone-group.fr${path}`)).toContain("<lastmod>2026-12-02");
  }
  // Lyon is handed to jeromeiavarone.fr (cannibalisation, 2026-07-27) and stays out of the sitemap:
  // Roanne is an indexed city without a dated editorial change.
  const roanne = entry("https://iavarone-group.fr/formation-ia/roanne");
  expect(roanne).toContain("/formation-ia/roanne</loc>");
  expect(roanne).not.toContain("<lastmod>");
  expect(entry("https://iavarone-group.fr/formation-ia/lyon")).toBe("");
});
