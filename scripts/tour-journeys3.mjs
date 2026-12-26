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

// ===== ana responde a maria (thread aberta) =====
const ana = await persona("ana@ponte.dev");
await ana.page.goto(`${BASE}/mensagens`, { waitUntil: "networkidle" });
await shot(ana.page, "f44-caixa-ana");
const thread = ana.page.locator("a", { hasText: /Maria/ }).first();
if (await thread.count()) {
  await thread.click();
  await ana.page.waitForTimeout(1500);
  await shot(ana.page, "f45-thread-ana");
  const reply = ana.page.locator("textarea[name=body]").first();
  if (await reply.count()) {
    await reply.fill("Claro, Maria! Manda o link do projeto que eu olho hoje a noite.");
    await ana.page.getByRole("button", { name: /Enviar|enviar/ }).first().click();
    await ana.page.waitForTimeout(2000);
    await shot(ana.page, "f46-resposta-ana");
  } else console.log("!! reply box nao achado em", ana.page.url());
} else console.log("!! thread maria nao achada");

// ===== empresa convida maria para a rede =====
const corp = await persona("contato@techcorp.dev");
await corp.page.goto(`${BASE}/pessoas/6`, { waitUntil: "networkidle" });
await shot(corp.page, "f50-perfil-maria-convite");
const convite = corp.page.getByRole("button", { name: "Convidar para a rede" });
if (await convite.count()) {
  await corp.page.locator("textarea[name=message]").fill("Vimos seu projeto de indicadores — queremos conversar sobre um estagio.");
  await convite.click();
  await corp.page.waitForTimeout(2500);
  await shot(corp.page, "f51-convite-enviado");
} else console.log("!! convite nao achado (talvez ja na rede)");

// ===== signup novo usuario + primeiro acesso =====
const novo = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const np = await novo.newPage();
await np.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
await np.locator("label").filter({ hasText: /^Sou Mentorado$/ }).click().catch(() => {});
await np.locator("input[name=name]").fill("Tour Teste");
await np.locator("input[name=email]").fill(`tour-${Date.now()}@email.com`);
await np.locator("input[name=password]").fill(PASS);
await np.locator("input[name=confirmation]").fill(PASS);
await shot(np, "f60-signup-preenchido", false);
await np.evaluate(() => document.querySelectorAll("[tabindex='0'], div").forEach((d) => { if (d.scrollHeight > d.clientHeight + 5) { d.scrollTop = d.scrollHeight; d.dispatchEvent(new Event("scroll")); } }));
await np.waitForTimeout(600);
await np.evaluate(() => document.querySelectorAll("input[type=checkbox]").forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }));
await shot(np, "f61-signup-termos", false);
await np.getByRole("button", { name: "Criar minha conta" }).click();
await np.waitForTimeout(3500);
const nb = np.locator("input[type=checkbox][name^=accept_]");
if (await nb.count()) {
  await shot(np, "f62-novos-termos", false);
  await np.evaluate(() => document.querySelectorAll("input[type=checkbox][name^=accept_]").forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }));
  await np.getByRole("button", { name: "Aceitar e continuar" }).click().catch(() => {});
  await np.waitForTimeout(2500);
}
await shot(np, "f63-primeiro-dashboard");
await novo.close();

// ===== Mobile: joao inscreve no evento online (barra sticky) =====
const joao = await persona("joao@email.com", { mobile: true });
await joao.page.goto(`${BASE}/eventos/3`, { waitUntil: "networkidle" });
await shot(joao.page, "f70-evento-mobile");
await joao.page.locator("input[name=lgpd]").check();
await shot(joao.page, "f71-barra-sticky-mobile", false);
await joao.page.getByRole("button", { name: /Quero participar|Entrar na lista/ }).click();
await joao.page.waitForTimeout(2500);
await shot(joao.page, "f72-inscrito-mobile");
await joao.ctx.close();

await browser.close();
console.log("PRONTO");
