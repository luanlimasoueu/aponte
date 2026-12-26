import { expect, test } from "@playwright/test";
import { expectFitsMobile, MAIN } from "./helpers";

test("duvidas frequentes: menu e rodape, assuntos, busca e envio por e-mail", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: MAIN, viewport: { width: 1280, height: 800 } })).newPage();
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("/sobre");
  await page.locator("#menu-mobile summary").click();
  await page.locator("#menu-mobile").getByRole("link", { name: "Dúvidas frequentes" }).click();
  await expect(page).toHaveURL(/\/duvidas-frequentes$/);
  await expect(page.getByRole("heading", { level: 1, name: "Dúvidas frequentes" })).toBeVisible();
  await page.goto("/eventos");
  await page.getByRole("navigation", { name: "Rodape" }).getByRole("link", { name: "Dúvidas frequentes" }).click();
  await expect(page).toHaveURL(/\/duvidas-frequentes$/);

  const subjects = page.getByRole("navigation", { name: "Assuntos" });
  await expect(page.locator("main details")).toHaveCount(29);
  await subjects.getByRole("button", { name: "Eventos e certificados" }).click();
  await expect(subjects.getByRole("button", { name: "Eventos e certificados" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main details")).toHaveCount(6);
  await expect(page.getByRole("heading", { level: 2, name: "Conta e cadastro" })).toHaveCount(0);
  await page.getByText("Como recebo meu certificado?").click();
  await expect(page.getByText("Quem fez check-in no evento pode emitir o certificado até 1 ano depois do fim do evento.")).toBeVisible();

  await subjects.getByRole("button", { name: "Todas" }).click();
  await page.getByRole("searchbox").fill("SENHA");
  await expect(page.locator("main details summary")).toHaveText(["Como crio minha conta?", "Esqueci minha senha. E agora?"]);
  await page.getByRole("searchbox").fill("xyzabc");
  await expect(page.getByText("Nenhuma pergunta encontrada.")).toBeVisible();

  await page.getByRole("link", { name: "Enviar minha dúvida por e-mail" }).click();
  await expect(page).toHaveURL(/\/contatos\?tipo=/);
  await expect(page.getByLabel("Tipo")).toHaveValue("Dúvida");

  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("/duvidas-frequentes");
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeHidden();
  await page.locator("#menu-mobile summary").click();
  await expect(page.locator("#menu-mobile").getByRole("link", { name: "Dúvidas frequentes" })).toBeVisible();
  await expectFitsMobile(page, "/duvidas-frequentes");
});
