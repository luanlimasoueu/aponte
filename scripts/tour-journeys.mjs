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

// contexto isolado por persona — cookie de sessao nao vaza entre usuarios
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

// ===== B. carlos aprova a inscricao da maria (ja 'requested' no evento 2) =====
const carlos = await persona("carlos@ponte.dev");
await carlos.page.goto(`${BASE}/meus-eventos`, { waitUntil: "networkidle" });
await shot(carlos.page, "f10-aprovacao-pendente");
const mRow = carlos.page.locator("tr", { hasText: "maria@email.com" }).first();
if (await mRow.count()) {
  await mRow.getByRole("button", { name: "Aprovar" }).click();
  await carlos.page.waitForTimeout(2500);
  await shot(carlos.page, "f11-aprovada");
} else console.log("!! linha maria nao achada");

// ===== C. carlos cria evento novo =====
await carlos.page.goto(`${BASE}/eventos/novo`, { waitUntil: "networkidle" });
await shot(carlos.page, "f12-evento-novo-form");
await carlos.page.locator("input[name=title]").fill("Tour UX: sessao de mentoria ao vivo");
await carlos.page.locator("input[name=starts_at]").fill("2027-04-15T19:00");
await carlos.page.locator("input[name=ends_at]").fill("2027-04-15T20:30");
await carlos.page.locator("input[name=modality][value=online]").check().catch(() => {});
await carlos.page.locator("input[name=online_url]").fill("meet.google.com/tour-ux-demo").catch(() => {});
await shot(carlos.page, "f13-evento-novo-preenchido", false);
await carlos.page.getByRole("button", { name: "Publicar evento" }).click();
await carlos.page.waitForTimeout(2500);
await shot(carlos.page, "f14-evento-publicado-toast");
await carlos.page.goto(`${BASE}/meus-eventos`, { waitUntil: "networkidle" });
await shot(carlos.page, "f15-meus-eventos-novo");

// ===== D. rita aceita pedido de mentoria do joao =====
const rita = await persona("rita@ponte.dev");
await rita.page.goto(`${BASE}/minha-rede`, { waitUntil: "networkidle" });
await shot(rita.page, "f20-pedido-joao");
const joaoRow = rita.page.locator("li, tr", { hasText: "Jo" }).filter({ hasText: /Aceitar|aceitar|Recusar/ }).first();
if (await joaoRow.count()) {
  await joaoRow.getByRole("button", { name: /Aceitar|aceitar/ }).first().click();
  await rita.page.waitForTimeout(2500);
  await shot(rita.page, "f21-mentoria-aceita");
} else console.log("!! pedido joao nao achado — url:", rita.page.url());

// ===== E. pedro pede mentoria ao carlos =====
const pedro = await persona("pedro@email.com");
await pedro.page.goto(`${BASE}/pessoas/2`, { waitUntil: "networkidle" });
await shot(pedro.page, "f30-perfil-carlos");
const pedir = pedro.page.getByRole("button", { name: "Pedir mentoria" });
if (await pedir.count()) {
  await pedir.click();
  await pedro.page.waitForTimeout(2500);
  await shot(pedro.page, "f31-solicitacao-enviada");
  await pedro.page.goto(`${BASE}/minha-rede`, { waitUntil: "networkidle" });
  await shot(pedro.page, "f32-minha-rede-pendente");
} else console.log("!! botao pedir mentoria nao achado");

// ===== F. mensagens: maria -> ana, ana responde =====
const maria = await persona("maria@email.com");
await maria.page.goto(`${BASE}/pessoas/1`, { waitUntil: "networkidle" });
await shot(maria.page, "f40-perfil-ana-msg");
const msgBox = maria.page.locator("textarea[name=message], textarea[name=body], textarea").first();
if (await msgBox.count()) {
  await msgBox.fill("Oi Ana! Consegue revisar meu projeto de indicadores antes da apresentacao?");
  await maria.page.getByRole("button", { name: /Enviar|enviar|Mensagem|mensagem/ }).first().click();
  await maria.page.waitForTimeout(2500);
  await shot(maria.page, "f41-mensagem-enviada");
  await maria.page.goto(`${BASE}/mensagens`, { waitUntil: "networkidle" });
  await shot(maria.page, "f42-caixa-maria");
} else console.log("!! form de mensagem nao achado");

const ana = await persona("ana@ponte.dev");
await ana.page.goto(`${BASE}/mensagens`, { waitUntil: "networkidle" });
await shot(ana.page, "f43-caixa-ana");
const thread = ana.page.locator("a", { hasText: /Maria/ }).first();
if (await thread.count()) {
  await thread.click();
  await ana.page.waitForTimeout(1500);
  await shot(ana.page, "f44-thread-ana");
  const reply = ana.page.locator("textarea").first();
  if (await reply.count()) {
    await reply.fill("Claro, Maria! Manda o link do projeto que eu olho hoje a noite.");
    await ana.page.getByRole("button", { name: /Enviar|enviar/ }).first().click();
    await ana.page.waitForTimeout(2000);
    await shot(ana.page, "f45-resposta-ana");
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
