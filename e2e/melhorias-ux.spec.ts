import { expect, test } from "@playwright/test";
import { APROV, brt, DEMO_PASSWORD, expectFitsMobile, login, MAIN, openFold, sql, unique } from "./helpers";

const id = async (email: string) => (await sql<{ id: number }>("main", "SELECT id FROM users WHERE email = ?", [email]))[0].id;

test("evento encerrado nao aparece na lista nem aceita inscricao", async ({ browser }) => {
  const maria = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(maria, "maria@email.com");
  const carlosId = await id("carlos@ponte.dev");
  const title = unique("Encontro encerrado");
  await sql("main", "INSERT INTO events (owner_id, title, modality, starts_at, ends_at, capacity, status) VALUES (?, ?, 'online', ?, ?, 5, 'published')", [carlosId, title, brt(-180), brt(-60)]);
  await maria.goto("/eventos");
  await expect(maria.locator("main")).not.toContainText(title);
  const [{ id: eventId }] = await sql<{ id: number }>("main", "SELECT id FROM events WHERE title = ?", [title]);
  await maria.goto(`/eventos/${eventId}`);
  await expect(maria.getByText("Este evento já terminou e não recebe mais inscrições.")).toBeVisible();
  await expect(maria.locator("form").filter({ has: maria.getByRole("button", { name: /inscri|espera|participar/ }) })).toHaveCount(0);
});

test("visitante faz login e volta para o mesmo evento", async ({ browser }) => {
  const rows = await sql<{ id: number }>("main", "SELECT id FROM events WHERE status = 'published' AND ends_at > ? LIMIT 1", [brt(0)]);
  if (!rows.length) test.skip();
  const eventId = rows[0].id;
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await page.goto(`/eventos/${eventId}`);
  await page.getByRole("link", { name: "Entre para se inscrever" }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.locator("input[name=email]").fill("maria@email.com");
  await page.locator("input[name=password]").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(new RegExp(`/eventos/${eventId}$`));
});

test("botao do Google nao aparece sem configuracao", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await page.goto("/login");
  await expect(page.getByRole("link", { name: /Google/ })).toHaveCount(0);
});

test("barra inferior e menu no celular", async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: MAIN, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await login(page, "maria@email.com");
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Painel" }).last()).toBeVisible();
  await page.locator("#menu-mobile summary").click();
  await expect(page.locator("#menu-mobile a:visible").first()).toBeVisible();
  await page.locator("#menu-mobile summary").click();
  await expectFitsMobile(page);
});

test("desconectar pede confirmacao e notificacao marca so uma", async ({ browser }) => {
  const maria = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(maria, "maria@email.com");
  const mariaId = await id("maria@email.com");
  const carlosId = await id("carlos@ponte.dev");
  await sql("main", "INSERT OR IGNORE INTO mentorships (mentor_id, mentee_id, status) VALUES (?, ?, 'active')", [carlosId, mariaId]);
  await sql("main", "INSERT INTO notifications (user_id, body, link) VALUES (?, ?, ?), (?, ?, ?)", [
    mariaId, unique("aviso um"), "/eventos", mariaId, unique("aviso dois"), "/eventos",
  ]);
  await maria.goto("/dashboard");
  await maria.locator("summary").filter({ hasText: "Desconectar" }).first().click();
  await expect(maria.getByRole("button", { name: "Sim, desconectar" })).toBeVisible();
  const [ativo] = await sql<{ n: number }>("main", "SELECT COUNT(*) AS n FROM mentorships WHERE mentor_id = ? AND mentee_id = ? AND status = 'active'", [carlosId, mariaId]);
  expect(ativo.n).toBe(1);
  await maria.goto("/notificacoes");
  await maria.getByRole("button", { name: /Abrir/ }).first().click();
  const unread = await sql<{ n: number }>("main", "SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL", [mariaId]);
  expect(unread[0].n).toBeGreaterThanOrEqual(1);
});

test("mostrar senha nao vaza para o sessionStorage", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await page.goto("/login");
  const pwd = page.locator("input[name=password]");
  await pwd.fill("segredo123");
  await page.getByRole("button", { name: /Mostrar senha/ }).click();
  await expect(pwd).toHaveAttribute("type", "text");
  const stored = await page.evaluate(() => JSON.stringify(sessionStorage));
  expect(stored).not.toContain("segredo123");
});

test("tela offline com service worker", async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: MAIN });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
  await ctx.setOffline(true);
  await page.goto("/perfil").catch(() => {});
  await expect(page.locator("body")).toContainText(/conex|offline/i);
});

test("cadastro com aprovacao nao promete liberacao na hora", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: APROV })).newPage();
  await page.goto("/signup");
  await expect(page.locator("body")).not.toContainText("liberada na hora");
});
