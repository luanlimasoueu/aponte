import { expect, test, type Browser, type Page } from "@playwright/test";
import { brt, login, MAIN, sql, unique, openFold } from "./helpers";

test.describe.configure({ mode: "serial" });

async function as(browser: Browser, email: string): Promise<Page> {
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(page, email);
  return page;
}

async function publish(page: Page, title: string): Promise<number> {
  await page.goto("/dashboard");
  await openFold(page, "Criar evento");
  const form = page.locator("form").filter({ has: page.locator("input[name=starts_at]") });
  await form.locator("input[name=title]").fill(title);
  await form.locator("select[name=modality]").selectOption("online");
  await form.locator("input[name=starts_at]").fill(brt(60));
  await form.locator("input[name=ends_at]").fill(brt(120));
  await form.locator("input[name=online_url]").fill("https://meet.example.com/rede");
  await form.getByRole("button", { name: "Publicar evento" }).click();
  await expect(page.getByText("Evento publicado e pronto para receber inscricoes.")).toBeVisible();
  return Number((await sql<{ id: number }>("main", "SELECT id FROM events WHERE title = ?", [title]))[0].id);
}

const alerted = async (email: string, eventId: number) =>
  Number((await sql<{ n: number }>(
    "main",
    "SELECT COUNT(*) AS n FROM notifications n JOIN users u ON u.id = n.user_id WHERE u.email = ? AND n.link = ?",
    [email, `/eventos/${eventId}#evento-da-rede`]
  ))[0].n);

test("evento: avisa no sino a rede ativa de quem publicou, e nao avisa mentoria pendente", async ({ browser }) => {
  const title = unique("Evento da rede");
  const eventId = await publish(await as(browser, "ana@ponte.dev"), title);
  expect(await alerted("maria@email.com", eventId)).toBe(1);
  expect(await alerted("joao@email.com", eventId)).toBe(1);
  expect(await alerted("pedro@email.com", eventId)).toBe(0);
  expect(await alerted("ana@ponte.dev", eventId)).toBe(0);

  const ritaEvent = await publish(await as(browser, "rita@ponte.dev"), unique("Evento da Rita"));
  expect(await alerted("joao@email.com", ritaEvent)).toBe(0);

  const maria = await as(browser, "maria@email.com");
  await maria.goto("/notificacoes");
  const item = maria.locator("li").filter({ hasText: `Ana Souza publicou um evento: ${title}` });
  await item.getByRole("button", { name: /Abrir/ }).click();
  await expect(maria).toHaveURL(new RegExp(`/eventos/${eventId}#evento-da-rede$`));
  await expect(maria.getByRole("heading", { name: title })).toBeVisible();
});
