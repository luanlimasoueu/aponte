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

// ===== D. rita aceita pedido de mentoria do joao (no dashboard) =====
const rita = await persona("rita@ponte.dev");
await rita.page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await shot(rita.page, "f20-pedido-joao");
const aceitar = rita.page.locator("form").filter({ hasText: /Aceitar/ }).filter({ hasText: /Jo|Joao|João/ }).getByRole("button", { name: "Aceitar" }).first();
const altRow = rita.page.locator("li, div, tr", { hasText: /Jo/ }).filter({ hasText: /Aceitar/ }).first();
if (await aceitar.count()) {
  await aceitar.click();
} else if (await altRow.count()) {
  await altRow.getByRole("button", { name: "Aceitar" }).first().click();
} else {
  // fallback: qualquer Aceitar na pagina
  const anyAcc = rita.page.getByRole("button", { name: "Aceitar" }).first();
  console.log("aceitar count:", await rita.page.getByRole("button", { name: "Aceitar" }).count());
  if (await anyAcc.count()) await anyAcc.click();
}
await rita.page.waitForTimeout(2500);
await shot(rita.page, "f21-mentoria-aceita");

// ===== F. mensagens: maria -> ana, ana responde =====
const maria = await persona("maria@email.com");
await maria.page.goto(`${BASE}/pessoas/1`, { waitUntil: "networkidle" });
await shot(maria.page, "f40-perfil-ana-msg");
// abre o details "Enviar mensagem" / "Pedir contato", ou segue "Abrir conversa"
const openConv = maria.page.getByRole("link", { name: /Abrir conversa/ });
const msgSummary = maria.page.locator("summary", { hasText: /Enviar mensagem|Pedir contato/ });
if (await openConv.count()) {
  await openConv.first().click();
  await maria.page.waitForTimeout(1500);
} else if (await msgSummary.count()) {
  await msgSummary.first().click();
  await maria.page.waitForTimeout(400);
}
await shot(maria.page, "f41-form-mensagem", false);
const msgBox = maria.page.locator("textarea[name=body]").first();
if (await msgBox.count()) {
  await msgBox.fill("Oi Ana! Consegue revisar meu projeto de indicadores antes da apresentacao?");
  await maria.page.getByRole("button", { name: /Enviar|enviar/ }).first().click();
  await maria.page.waitForTimeout(2500);
  await shot(maria.page, "f42-mensagem-enviada");
} else {
  // ja em thread: caixa de resposta na conversa
  const reply = maria.page.locator("textarea").first();
  if (await reply.count()) {
    await reply.fill("Oi Ana! Consegue revisar meu projeto de indicadores antes da apresentacao?");
    await maria.page.getByRole("button", { name: /Enviar|enviar/ }).first().click();
    await maria.page.waitForTimeout(2500);
    await shot(maria.page, "f42-mensagem-enviada");
  } else console.log("!! form de mensagem nao achado");
}
await maria.page.goto(`${BASE}/mensagens`, { waitUntil: "networkidle" });
await shot(maria.page, "f43-caixa-maria");

const ana = await persona("ana@ponte.dev");
await ana.page.goto(`${BASE}/mensagens`, { waitUntil: "networkidle" });
await shot(ana.page, "f44-caixa-ana");
const thread = ana.page.locator("a", { hasText: /Maria/ }).first();
if (await thread.count()) {
  await thread.click();
  await ana.page.waitForTimeout(1500);
  await shot(ana.page, "f45-thread-ana");
  const reply = ana.page.locator("textarea").first();
  if (await reply.count()) {
    await reply.fill("Claro, Maria! Manda o link do projeto que eu olho hoje a noite.");
    await ana.page.getByRole("button", { name: /Enviar|enviar/ }).first().click();
    await ana.page.waitForTimeout(2000);
    await shot(ana.page, "f46-resposta-ana");
  }
}

// ===== G. empresa convida maria para a rede =====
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

// ===== H. signup novo usuario + primeiro acesso =====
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
