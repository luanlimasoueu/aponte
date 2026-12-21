import { expect, test } from "@playwright/test";
import { adminLogin, expectFitsMobile, login, MAIN, sql, unique } from "./helpers";

test("minha evolucao: so o proprio mentorado ve, e o admin ve a mesma evolucao", async ({ browser }) => {
  const anon = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await anon.goto("/minha-evolucao");
  await expect(anon).toHaveURL(/\/login/);
  const [{ id: pedro }] = await sql<{ id: number }>("main", "SELECT id FROM users WHERE email = ?", ["pedro@email.com"]);
  const goal = unique("Meta evolucao");
  await sql("main", "INSERT INTO learning_goals (mentee_id, title) VALUES (?,?)", [pedro, goal]);
  try {
    const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
    await login(page, "pedro@email.com");
    await page.goto("/dashboard");
    await page.getByRole("link", { name: "Ver minha evolucao →" }).click();
    await expect(page).toHaveURL(/\/minha-evolucao$/);
    await expect(page.getByRole("heading", { name: "Minha evolucao" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Numeros da evolucao" }).locator("li")).toHaveCount(7);
    await expect(page.getByRole("img", { name: "Evolucao nos ultimos 12 meses" })).toBeVisible();
    await expect(page.getByText(goal)).toBeVisible();
    await page.getByText("Ver em tabela").click();
    await expect(page.locator("table tbody tr")).toHaveCount(12);
    await expectFitsMobile(page);

    const admin = await (await browser.newContext({ baseURL: MAIN })).newPage();
    await adminLogin(admin);
    await admin.goto(`/admin/usuarios/${pedro}`);
    await expect(admin.getByRole("heading", { name: "Evolucao", exact: true })).toBeVisible();
    await expect(admin.getByRole("region", { name: "Evolucao" }).getByText(goal)).toBeVisible();
    await expectFitsMobile(admin);
  } finally {
    await sql("main", "DELETE FROM learning_goals WHERE title = ?", [goal]);
  }
});

test("minha evolucao do mentor: propria evolucao e mentorados, e o admin ve a mesma", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(page, "carlos@ponte.dev");
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Ver minha evolucao →" }).click();
  await expect(page).toHaveURL(/\/minha-evolucao$/);
  await expect(page.getByRole("list", { name: "Numeros da evolucao" }).locator("li")).toHaveCount(7);
  const mentored = page.getByRole("region", { name: /Meus mentorados/ });
  await expect(mentored.getByRole("list", { name: "Mentorados" }).getByRole("listitem").filter({ hasText: "Maria Clara" })).toHaveCount(1);
  await expect(mentored.getByText("Joao Pedro")).toHaveCount(0);
  await mentored.getByRole("combobox").selectOption({ label: "Maria Clara" });
  await expect(mentored.getByRole("img", { name: "Evolucao dos mentorados nos ultimos 12 meses" })).toBeVisible();
  await expectFitsMobile(page);

  const [{ id: carlos }] = await sql<{ id: number }>("main", "SELECT id FROM users WHERE email = ?", ["carlos@ponte.dev"]);
  const admin = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await adminLogin(admin);
  await admin.goto(`/admin/usuarios/${carlos}`);
  const evo = admin.getByRole("region", { name: "Evolucao" });
  await expect(evo.getByRole("region", { name: /Meus mentorados/ }).getByRole("list", { name: "Mentorados" }).getByRole("listitem").filter({ hasText: "Maria Clara" })).toHaveCount(1);
  await admin.setViewportSize({ width: 390, height: 844 });
  expect(await evo.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});

test("minha evolucao da empresa: propria evolucao e rede, e o admin ve a mesma", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(page, "contato@techcorp.dev");
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Ver minha evolucao →" }).click();
  await expect(page).toHaveURL(/\/minha-evolucao$/);
  await expect(page.getByRole("list", { name: "Numeros da evolucao" }).locator("li")).toHaveCount(7);
  await expect(page.getByRole("img", { name: "Evolucao nos ultimos 12 meses" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Suas oportunidades/ })).toBeVisible();
  await expect(page.getByRole("region", { name: /Minha rede/ })).toBeVisible();
  await expectFitsMobile(page);

  const [{ id: company }] = await sql<{ id: number }>("main", "SELECT id FROM users WHERE email = ?", ["contato@techcorp.dev"]);
  const admin = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await adminLogin(admin);
  await admin.goto(`/admin/usuarios/${company}`);
  const evo = admin.getByRole("region", { name: "Evolucao" });
  await expect(evo.getByRole("region", { name: /Minha rede/ })).toBeVisible();
  await expect(evo.getByRole("heading", { name: /Suas oportunidades/ })).toBeVisible();
  await admin.setViewportSize({ width: 390, height: 844 });
  expect(await evo.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});
