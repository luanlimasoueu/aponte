import { expect, test } from "@playwright/test";
import { login, MAIL, MAIN, sql, unique } from "./helpers";

test("oportunidade: avisa no sino quem tem skill em comum, e-mail so para quem quer, e limita o titulo", async ({ browser }) => {
  const ana = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(ana, "ana@ponte.dev");
  const id = async (email: string) => Number((await sql<{ id: number }>("main", "SELECT id FROM users WHERE email = ?", [email]))[0].id);
  const [maria, pedro, joao] = [await id("maria@email.com"), await id("pedro@email.com"), await id("joao@email.com")];
  await sql("main", "UPDATE users SET email_network = 1 WHERE id = ?", [maria]);
  await sql("main", "UPDATE users SET email_network = 0 WHERE id = ?", [pedro]);
  try {
    await ana.goto("/oportunidades");
    await ana.locator("summary").filter({ hasText: "Publicar oportunidade" }).click();
    const form = ana.locator("form").filter({ has: ana.getByPlaceholder("Skills desejadas (vírgula)") });

    await form.locator("input[name=title]").fill("x".repeat(151));
    await form.getByRole("button", { name: "Publicar" }).click();
    await expect(ana.getByText("Titulo da oportunidade: use no maximo 150 caracteres")).toBeVisible();

    await ana.goto("/oportunidades");
    await ana.locator("summary").filter({ hasText: "Publicar oportunidade" }).click();
    const title = unique("Vaga de dados");
    await form.locator("input[name=title]").fill(title);
    await form.locator("select[name=type]").selectOption("vaga");
    await form.locator("input[name=skills]").fill("sql, python");
    await form.getByRole("button", { name: "Publicar" }).click();
    await expect(ana.getByText("Oportunidade publicada.")).toBeVisible();

    const [{ id: oppId }] = await sql<{ id: number }>("main", "SELECT id FROM opportunities WHERE title = ?", [title]);
    const link = `/oportunidades#oportunidade-${oppId}`;
    const sent = async (userId: number) => (await sql("main", "SELECT 1 FROM notifications WHERE user_id = ? AND link = ?", [userId, link])).length;
    expect(await sent(maria)).toBe(1);
    expect(await sent(pedro)).toBe(1);
    expect(await sent(joao)).toBe(0);

    await expect.poll(async () => JSON.stringify(await (await fetch(`${MAIL}/mails`)).json()).includes(title), { timeout: 15_000 }).toBe(true);
    const mails = ((await (await fetch(`${MAIL}/mails`)).json()) as unknown[]).map((m) => JSON.stringify(m)).filter((m) => m.includes(title));
    expect(mails.some((m) => m.includes("maria@email.com"))).toBe(true);
    expect(mails.some((m) => m.includes("pedro@email.com"))).toBe(false);

    const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
    await login(page, "maria@email.com");
    await page.goto("/notificacoes");
    const item = page.locator("li").filter({ hasText: `Nova oportunidade compativel: ${title}` });
    await expect(item).toContainText("SQL");
    await item.getByRole("button", { name: /Abrir/ }).click();
    await expect(page).toHaveURL(new RegExp(`/oportunidades#oportunidade-${oppId}$`));
    await expect(page.locator(`#oportunidade-${oppId}`)).toContainText(title);
  } finally {
    await sql("main", "UPDATE users SET email_network = 1 WHERE id IN (?, ?)", [maria, pedro]);
  }
});

test("projeto: avisa no sino quem domina uma ferramenta, uma vez, e nao avisa rascunho", async ({ browser }) => {
  const ana = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(ana, "ana@ponte.dev");
  const id = async (email: string) => Number((await sql<{ id: number }>("main", "SELECT id FROM users WHERE email = ?", [email]))[0].id);
  const [maria, joao] = [await id("maria@email.com"), await id("joao@email.com")];
  await sql("main", "UPDATE notifications SET created_at = '2000-01-01 00:00:00' WHERE user_id = ? AND (link LIKE '/oportunidades#%' OR link LIKE '/projetos/%#projeto-compativel')", [maria]);
  const create = async (title: string, draft: boolean) => {
    await ana.goto("/projetos/novo");
    await ana.locator("input[name=title]").fill(title);
    await ana.locator("textarea[name=description]").fill("Projeto criado pelo teste de avisos.");
    await ana.locator("input[name=kind][value=educacional]").check();
    await ana.locator("input[name=visibility][value=public]").check();
    await ana.locator("input[name=tools][value=SQL]").check();
    if (draft) await ana.locator("input[name=draft]").check();
    await ana.getByRole("button", { name: "Criar projeto" }).click();
    await expect(ana).toHaveURL(/\/projetos\/\d+/);
    return Number(ana.url().match(/\/projetos\/(\d+)/)![1]);
  };
  const sent = async (userId: number, projectId: number) =>
    (await sql("main", "SELECT 1 FROM notifications WHERE user_id = ? AND link = ?", [userId, `/projetos/${projectId}#projeto-compativel`])).length;

  const draftId = await create(unique("Rascunho de dados"), true);
  expect(await sent(maria, draftId)).toBe(0);

  const title = unique("Projeto de dados");
  const projectId = await create(title, false);
  expect(await sent(maria, projectId)).toBe(1);
  expect(await sent(joao, projectId)).toBe(0);
  await expect.poll(async () => JSON.stringify(await (await fetch(`${MAIL}/mails`)).json()).includes(`Novo projeto: ${title}`), { timeout: 15_000 }).toBe(true);

  await ana.goto(`/projetos/${draftId}`);
  await ana.locator("select#status").selectOption("aberto");
  await ana.locator("form").filter({ has: ana.locator("select#status") }).getByRole("button", { name: "Salvar" }).click();
  await expect(ana.getByText('Status atualizado para "Aberto para participacao"')).toBeVisible();
  expect(await sent(maria, draftId)).toBe(1);
  await ana.locator("select#status").selectOption("andamento");
  await ana.locator("form").filter({ has: ana.locator("select#status") }).getByRole("button", { name: "Salvar" }).click();
  await expect(ana.getByText('Status atualizado para "Em andamento"')).toBeVisible();
  await ana.locator("select#status").selectOption("aberto");
  await ana.locator("form").filter({ has: ana.locator("select#status") }).getByRole("button", { name: "Salvar" }).click();
  await expect(ana.getByText('Status atualizado para "Aberto para participacao"')).toBeVisible();
  expect(await sent(maria, draftId)).toBe(1);

  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(page, "maria@email.com");
  await page.goto("/notificacoes");
  const item = page.locator("li").filter({ hasText: `Novo projeto compativel: ${title}` });
  await expect(item).toContainText("SQL");
  await item.getByRole("button", { name: /Abrir/ }).click();
  await expect(page).toHaveURL(new RegExp(`/projetos/${projectId}#projeto-compativel$`));
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});
