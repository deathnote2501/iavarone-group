import { test, expect } from "@playwright/test";
import { BRANDS } from "../src/lib/site";

// Check the crawler-visible HTML, before hydration and without third-party scripts.
test.use({ javaScriptEnabled: false });

for (const path of ["/contact", "/a-propos"]) {
  test(`self canonical on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://iavarone-group.fr${path}`);
    await expect(page.locator("h1")).toBeVisible();
  });
}
test("sitemap excludes noindex legal pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).not.toContain("/mentions-legales</loc>");
  expect(xml).not.toContain("/confidentialite</loc>");
  expect(xml).toContain("/contact</loc>");
});
test("certification is attributed to partners, not the person", async ({ page }) => {
  await page.goto("/a-propos");
  await expect(page.locator("main")).toContainText("partenaires certifiés Qualiopi");
  await expect(page.locator("main")).not.toContainText("Formateur certifié Qualiopi");
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
  for (const raw of schemas) {
    const value = JSON.parse(raw);
    const nodes = value["@graph"] || [value];
    for (const node of nodes) expect(JSON.stringify(node.hasCredential || {})).not.toContain("Qualiopi");
  }
});
for (const path of ["/", "/a-propos", "/ressources/quest-ce-quun-agent-ia"]) {
  test(`JSON-LD on ${path} parses and has no em dash`, async ({ page }) => {
    await page.goto(path);
    const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(schemas.length).toBeGreaterThan(0);
    const legalNames: string[] = [];
    for (const raw of schemas) {
      const value = JSON.parse(raw);
      expect(JSON.stringify(value)).not.toContain("—");
      const nodes = value["@graph"] || [value];
      for (const node of nodes) {
        if (node.legalName) legalNames.push(node.legalName);
      }
    }
    expect(legalNames.length).toBeGreaterThan(0);
    for (const name of legalNames) expect(name).not.toContain("—");
  });
}
test("shared footer legal line has no em dash", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer).toContainText(/IAvarone Group · IAvarone Conseil, SAS\b/);
  await expect(footer).not.toContainText(/\bSASU\b/);
  await expect(footer).not.toContainText("—");
});

test("prompt engineering training details, booking and FAQ are in the initial HTML", async ({ page }) => {
  await page.goto("/ressources/prompt-engineering-guide");
  await expect(page).toHaveTitle(/^Formation prompt engineering : guide et programme/);
  await expect(page.getByRole("heading", { name: "Formation prompt engineering : programme, durée, financement", level: 2 })).toBeVisible();
  await expect(page.locator('article a[data-cta="milieu"]')).toHaveAttribute("href", /rdv\.jeromeiavarone\.fr\/\?.*\bpage=%2Fressources%2Fprompt-engineering-guide/);

  const questions = await page.locator("article details summary").allTextContents();
  const faq = (await page.locator('script[type="application/ld+json"]').allTextContents())
    .flatMap((raw) => JSON.parse(raw)["@graph"] ?? [])
    .find((node) => node["@type"] === "FAQPage");
  expect(faq.mainEntity.map((question: { name: string }) => question.name)).toEqual(
    questions.map((text) => text.replace(/\+$/, "").trim()),
  );
  expect(questions.filter((text) => text.includes("formation au prompt engineering"))).toHaveLength(2);
  await expect(page.locator("article")).not.toContainText(/\b(?:CPF|FNE)\b/);
});

for (const path of ["/formation-ia", "/ressources/prompts-chatgpt-guide", "/ressources/comment-utiliser-chatgpt"]) {
  test(`contextual prompt engineering link on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('main p a[href="/ressources/prompt-engineering-guide"]')).toBeVisible();
  });
}

test("Paris shows the comparison and a booking link for the first meeting", async ({ page }) => {
  await page.goto("/conseil-ia/paris");
  await expect(page.getByRole("heading", { name: "Cabinet de conseil en IA à Paris ou consultant indépendant : que choisir ?", level: 2 })).toBeVisible();
  await expect(page.getByRole("table").getByRole("columnheader")).toHaveText(["Critère", "Cabinet de conseil", "Consultant indépendant"]);
  const meeting = page.locator("section", { has: page.getByRole("heading", { name: "Premier rendez-vous avec un consultant IA : comment il se déroule", level: 2 }) });
  await expect(meeting).toContainText("est gratuit et dure 30 minutes");
  await expect(meeting.locator('a[data-cta="milieu"]')).toHaveAttribute("href", /rdv\.jeromeiavarone\.fr\/\?.*\bpage=%2Fconseil-ia%2Fparis/);
  await page.goto("/conseil-ia");
  await expect(page.getByRole("link", { name: "consultant IA à Paris", exact: true })).toHaveAttribute("href", "/conseil-ia/paris");
});

for (const { slug, metaDescription } of BRANDS) {
  test(`complete search description for ${slug}`, async ({ page }) => {
    await page.goto(`/marques/${slug}`);
    expect(metaDescription.length).toBeLessThanOrEqual(155);
    expect(metaDescription).toMatch(/\.$/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", metaDescription);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", metaDescription);
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute("content", metaDescription);
  });
}
