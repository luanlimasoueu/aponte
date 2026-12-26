import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const OUT = "docs/screenshots";
const PASS = "Ponte@2026";

const shot = async (page, name, full = true) => {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
  console.log("ok", name);
};

const browser = await chromium.launch();

async function persona(email, { mobile = false } = {}) {
  const ctx = await browser.newContext(mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
        userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }
    : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(PASS);
  await page.locator("button[type=submit]").first().click();
  await page.waitForTimeout(3000);
  const boxes = page.locator("input[type=checkbox][name^=accept_]");
  if (await boxes.count()) {
    await page.evaluate(() => document.querySelectorAll("input[type=checkbox][name^=accept_]").forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }));
    await page.getByRole("button", { name: "Aceitar e continuar" }).click().catch(() => {});
    await page.waitForTimeout(2000);
  }
  const authed = await page.getByRole("button", { name: "Sair" }).count() || await page.locator("text=Sair").count();
  console.log("login", email, "->", page.url(), authed ? "[auth]" : "[NAO AUTH]");
  return { ctx, page };
}

// ===== A. pedro se inscreve no evento 1 (hibrido, auto-confirmacao) =====
const pedro = await persona("pedro@email.com");
await pedro.page.goto(`${BASE}/eventos/1`, { waitUntil: "networkidle" });
await shot(pedro.page, "f80-evento-hibrido");
await pedro.page.locator("input[name=lgpd]").check();
await pedro.page.locator("input[name=communications]").check().catch(() => {});
await shot(pedro.page, "f81-consentimentos", false);
await pedro.page.getByRole("button", { name: /Quero participar|Entrar na lista/ }).click();
await pedro.page.waitForTimeout(2500);
await shot(pedro.page, "f82-inscricao-confirmada");
await pedro.page.goto(`${BASE}/meus-eventos`, { waitUntil: "networkidle" });
await shot(pedro.page, "f83-meus-eventos-pedro");
await pedro.ctx.close();

// ===== B. carlos aceita o pedido de mentoria do pedro (dashboard) =====
const carlos = await persona("carlos@ponte.dev");
await carlos.page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await shot(carlos.page, "f84-pedido-pedro");
const acc = carlos.page.getByRole("button", { name: "Aceitar" }).first();
if (await acc.count()) {
  await acc.click();
  await carlos.page.waitForTimeout(2500);
  await shot(carlos.page, "f85-pedro-aceito");
} else console.log("!! pedido do pedro nao achado");

// ===== C. mensagens: maria -> carlos, carlos responde =====
const maria = await persona("maria@email.com");
await maria.page.goto(`${BASE}/pessoas/2`, { waitUntil: "networkidle" });
const openConv = maria.page.getByRole("link", { name: /Abrir conversa/ });
const msgSum = maria.page.locator("summary", { hasText: /Enviar mensagem|Pedir contato/ });
if (await openConv.count()) {
  await openConv.first().click();
  await maria.page.waitForTimeout(1500);
} else if (await msgSum.count()) {
  await msgSum.first().click();
  await maria.page.waitForTimeout(400);
}
await shot(maria.page, "f86-form-msg-carlos", false);
const body = maria.page.locator("textarea[name=body]").first();
if (await body.count()) {
  await body.fill("Carlos, posso te mostrar o notebook do projeto na oficina?");
  await maria.page.getByRole("button", { name: /Enviar|enviar/ }).first().click();
  await maria.page.waitForTimeout(2500);
  await shot(maria.page, "f87-msg-carlos-enviada");
}
await maria.ctx.close();

await carlos.page.goto(`${BASE}/mensagens`, { waitUntil: "networkidle" });
await shot(carlos.page, "f88-caixa-carlos");
const thr = carlos.page.locator("a", { hasText: /Maria/ }).first();
if (await thr.count()) {
  await thr.click();
  await carlos.page.waitForTimeout(1500);
  const rep = carlos.page.locator("textarea[name=body]").first();
  if (await rep.count()) {
    await rep.fill("Pode sim! Chega uns 15 min antes que a gente revisa junto.");
    await carlos.page.getByRole("button", { name: /Enviar|enviar/ }).first().click();
    await carlos.page.waitForTimeout(2000);
    await shot(carlos.page, "f89-resposta-carlos");
  }
}
await carlos.ctx.close();

// ===== D. signup como MENTOR + primeiro acesso =====
const novo = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const np = await novo.newPage();
await np.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
await np.locator("label").filter({ hasText: /^Sou Mentor$/ }).click().catch(() => {});
await np.locator("input[name=name]").fill("Mentor Tour");
await np.locator("input[name=email]").fill(`mentor-tour-${Date.now()}@email.com`);
await np.locator("input[name=password]").fill(PASS);
await np.locator("input[name=confirmation]").fill(PASS);
await np.evaluate(() => document.querySelectorAll("[tabindex='0'], div").forEach((d) => { if (d.scrollHeight > d.clientHeight + 5) { d.scrollTop = d.scrollHeight; d.dispatchEvent(new Event("scroll")); } }));
await np.waitForTimeout(600);
await np.evaluate(() => document.querySelectorAll("input[type=checkbox]").forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }));
await shot(np, "f90-signup-mentor", false);
const t0 = Date.now();
await np.waitForTimeout(Math.max(0, 4000 - (Date.now() - t0)));
await np.getByRole("button", { name: "Criar minha conta" }).click();
await np.waitForTimeout(4000);
const nb = np.locator("input[type=checkbox][name^=accept_]");
if (await nb.count()) {
  await np.evaluate(() => document.querySelectorAll("input[type=checkbox][name^=accept_]").forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }));
  await np.getByRole("button", { name: "Aceitar e continuar" }).click().catch(() => {});
  await np.waitForTimeout(2500);
}
await shot(np, "f91-primeiro-acesso-mentor");
await np.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await shot(np, "f92-dash-mentor-novo");
await novo.close();

// ===== E. mobile: pedro inscreve no evento 4 (online, do tour) =====
const pedroM = await persona("pedro@email.com", { mobile: true });
await pedroM.page.goto(`${BASE}/eventos/4`, { waitUntil: "networkidle" });
await shot(pedroM.page, "f93-evento-tour-mobile");
const lg = pedroM.page.locator("input[name=lgpd]");
if (await lg.count()) {
  await lg.check();
  await shot(pedroM.page, "f94-sticky-mobile", false);
  await pedroM.page.getByRole("button", { name: /Quero participar|Entrar na lista/ }).click();
  await pedroM.page.waitForTimeout(2500);
  await shot(pedroM.page, "f95-inscrito-tour-mobile");
} else {
  // ja inscrito ou outro estado
  console.log("sem lgpd — estado:", (await pedroM.page.locator("[class*=Badge], .badge, span.rounded").first().textContent().catch(() => "?")));
}
await pedroM.page.goto(`${BASE}/mensagens`, { waitUntil: "networkidle" });
await shot(pedroM.page, "f96-mensagens-mobile");
await pedroM.ctx.close();

await browser.close();
console.log("PRONTO");
