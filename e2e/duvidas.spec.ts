import { expect, test, type Page } from "@playwright/test";
import { adminLogin, expectFitsMobile, login, MAIL, MAIN, sql } from "./helpers";

type GeminiCall = { prompt: string; system: string };
const geminiCalls = async () => (await (await fetch(`${MAIL}/gemini`)).json()) as GeminiCall[];
const mailsTo = async (to: string) =>
  ((await (await fetch(`${MAIL}/mails`)).json()) as Record<string, unknown>[]).filter((m) => JSON.stringify(m.to).includes(to));

async function ask(page: Page, text: string) {
  await page.getByLabel("Sua dúvida").fill(text);
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
}

test("chat: visitante recebe resposta com fonte, 'nao sei' com as 2 opcoes e o e-mail preenchido", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await page.goto("/eventos");
  await sql("main", "DELETE FROM auth_attempts WHERE action LIKE 'help_%'");
  await page.goto("/sobre");
  await page.getByRole("button", { name: "? Tire sua dúvida" }).click();
  const chat = page.getByRole("dialog", { name: "Dúvidas sobre a Ponte" });
  await expect(chat).toBeVisible();

  await ask(page, "Como peço uma mentoria?");
  await expect(chat.getByText("Abra Mentores, escolha a pessoa e clique em Solicitar mentoria.")).toBeVisible();
  await expect(chat.getByRole("link", { name: "Sou Mentorado" })).toHaveAttribute("href", "/sou-mentorado");
  await expect(chat.getByText("Como usar a Ponte")).toBeVisible();
  const call = (await geminiCalls()).at(-1)!;
  expect(call.prompt).toContain('<fonte id="sobre" titulo="Sobre">');
  expect(call.prompt).toContain("Conexão entre gerações");
  expect(call.prompt).toContain("# Como usar a Ponte");
  expect(call.prompt).toContain('<fonte id="duvidas-frequentes" titulo="Dúvidas frequentes">');
  expect(call.prompt).toContain("Esqueci minha senha. E agora?");
  expect(call.prompt).not.toContain("Administracao");
  expect(call.prompt.endsWith("PERGUNTA:\nComo peço uma mentoria?")).toBe(true);
  expect(call.system).toContain("nao invente nada");

  await ask(page, "Me inventa uma resposta?");
  await expect(chat.getByText(/Não encontrei essa informação no site da Ponte/)).toHaveCount(1);

  await ask(page, "Quanto custa usar a Ponte?");
  await expect(chat.getByText(/Não encontrei essa informação no site da Ponte/)).toHaveCount(2);
  await expect(chat.getByRole("link", { name: "Entrar para esperar a resposta da equipe" }).last()).toHaveAttribute("href", "/login?next=/duvidas");
  await chat.getByRole("link", { name: "Enviar por e-mail" }).last().click();
  await expect(page).toHaveURL(/\/contatos\?tipo=/);
  await expect(page.getByLabel("Tipo")).toHaveValue("Dúvida");
  await expect(page.getByLabel("Descrição")).toHaveValue("Quanto custa usar a Ponte?");
  await expect(page.getByRole("link", { name: "Tire sua dúvida no chat" })).toHaveAttribute("href", "/duvidas");

  await page.getByRole("navigation", { name: "Rodape" }).getByRole("link", { name: "Dúvidas", exact: true }).click();
  await expect(page).toHaveURL(/\/duvidas$/);
  await expect(page.getByRole("heading", { level: 1, name: "Pergunte para a Ponte" })).toBeVisible();
  await expect(page.getByRole("button", { name: "? Tire sua dúvida" })).toHaveCount(0);
  await expectFitsMobile(page, "/duvidas");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "? Tire sua dúvida" }).click();
  await expect(page.getByRole("dialog", { name: "Dúvidas sobre a Ponte" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("chat: limite de 20 perguntas por hora", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await page.goto("/eventos");
  await sql("main", "DELETE FROM auth_attempts WHERE action LIKE 'help_%'");
  await page.goto("/duvidas");
  await ask(page, "Como peço uma mentoria?");
  await expect(page.getByText("Abra Mentores, escolha a pessoa e clique em Solicitar mentoria.")).toBeVisible();
  const [row] = await sql<{ subject: string; attempted_at: number }>("main", "SELECT subject, attempted_at FROM auth_attempts WHERE action = 'help_ai'");
  for (let i = 0; i < 19; i++) await sql("main", "INSERT INTO auth_attempts (action, subject, attempted_at) VALUES ('help_ai', ?, ?)", [row.subject, Number(row.attempted_at)]);
  const before = (await geminiCalls()).length;
  await ask(page, "Como peço uma mentoria?");
  await expect(page.getByText(/Você fez muitas perguntas em pouco tempo/)).toBeVisible();
  expect((await geminiCalls()).length).toBe(before);
  await sql("main", "DELETE FROM auth_attempts WHERE action LIKE 'help_%'");
});

test("chat: esperar a equipe, aviso ao admin, resposta no Admin e aviso no sino e por e-mail", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await login(page, "maria@email.com");
  await sql("main", "DELETE FROM auth_attempts WHERE action LIKE 'help_%'");
  const question = `Vocês têm aplicativo para celular? ${Date.now()}`;
  const alertsBefore = (await mailsTo("alertas@e2e.test")).length;
  await page.goto("/duvidas");
  await ask(page, question);
  await page.getByRole("button", { name: "Esperar a resposta da equipe" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Pergunta enviada para a equipe" })).toBeVisible();
  await expect.poll(async () => (await mailsTo("alertas@e2e.test")).length).toBe(alertsBefore + 1);
  const alert = JSON.stringify((await mailsTo("alertas@e2e.test")).at(-1));
  expect(alert).toContain("Nova duvida no chat de Maria");
  expect(alert).not.toContain("aplicativo");

  await page.reload();
  const mine = page.locator("#minhas-perguntas");
  await expect(mine.getByText(question)).toBeVisible();
  await expect(mine.getByText("Aguardando a equipe").first()).toBeVisible();

  const admin = await (await browser.newContext({ baseURL: MAIN })).newPage();
  await adminLogin(admin);
  await admin.getByRole("navigation", { name: "Administracao" }).getByRole("link", { name: "Dúvidas", exact: true }).click();
  await expect(admin).toHaveURL(/\/admin\/duvidas$/);
  const card = admin.locator("div").filter({ hasText: question }).filter({ has: admin.getByRole("button", { name: "Responder" }) }).last();
  await card.getByRole("textbox").fill("Ainda não, mas o site funciona bem no celular.");
  const userMailsBefore = (await mailsTo("maria@email.com")).length;
  await card.getByRole("button", { name: "Responder" }).click();
  await expect(admin.getByText("Resposta enviada.")).toBeVisible();
  await admin.goto("/admin/duvidas?situacao=answered");
  await expect(admin.getByText(question)).toBeVisible();

  await expect.poll(async () => (await mailsTo("maria@email.com")).length).toBe(userMailsBefore + 1);
  expect(JSON.stringify((await mailsTo("maria@email.com")).at(-1))).toContain("a equipe respondeu a sua duvida");
  const [n] = await sql<{ body: string; link: string }>("main", "SELECT body, link FROM notifications WHERE user_id = (SELECT id FROM users WHERE email = 'maria@email.com') ORDER BY id DESC LIMIT 1");
  expect(n).toEqual({ body: "A equipe da Ponte respondeu a sua duvida.", link: "/duvidas#minhas-perguntas" });
  await page.goto("/notificacoes");
  await page.goto("/duvidas#minhas-perguntas");
  await expect(mine.getByText("Ainda não, mas o site funciona bem no celular.")).toBeVisible();
  await expect(page.getByRole("button", { name: "? Tire sua dúvida" })).toHaveCount(0);
  await admin.goto("/admin");
  await expect(admin.getByRole("button", { name: "? Tire sua dúvida" })).toHaveCount(0);
});
