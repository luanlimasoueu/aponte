import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const OUT = "docs/screenshots";
const PASS = "Ponte@2026";

const shot = async (page, name) => {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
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

async function go(page, path, name) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" }).catch(() => {});
  await shot(page, name);
}

// ---------- VISITANTE (desktop) ----------
const visit = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p = await visit.newPage();
await go(p, "/", "d01-home");
await go(p, "/sobre", "d02-sobre");
await go(p, "/quem-somos", "d03-quem-somos");
await go(p, "/contatos", "d04-contatos");
await go(p, "/duvidas-frequentes", "d05-duvidas");
await go(p, "/login", "d06-login");
await go(p, "/signup", "d07-signup");
await go(p, "/mentores", "d08-mentores");
await go(p, "/projetos", "d09-projetos");
await go(p, "/eventos", "d10-eventos-timeline");
await go(p, "/eventos/2", "d11-evento-detalhe");
await go(p, "/conduta", "d12-conduta");
await visit.close();

// ---------- MENTOR (ana) ----------
const ana = await persona("ana@ponte.dev");
await go(ana.page, "/dashboard", "d20-dash-mentor");
await go(ana.page, "/minha-rede", "d21-minha-rede-mentor");
await go(ana.page, "/minha-rede?aba=mentorados", "d22-mentorados");
await go(ana.page, "/meus-eventos", "d23-meus-eventos-org");
await go(ana.page, "/eventos/novo", "d24-evento-novo");
await go(ana.page, "/encontros", "d25-encontros");
await go(ana.page, "/mensagens", "d26-mensagens");
await go(ana.page, "/notificacoes", "d27-notificacoes");
await go(ana.page, "/perfil", "d28-perfil-mentor");
await go(ana.page, "/meus-dados", "d29-meus-dados");
await go(ana.page, "/meus-eventos?msg=Evento%20atualizado.", "d30-toast");
await ana.ctx.close();

// ---------- MENTORADA (maria) ----------
const maria = await persona("maria@email.com");
await go(maria.page, "/dashboard", "d40-dash-mentorada");
await go(maria.page, "/minha-rede", "d41-minha-rede-mentorada");
await go(maria.page, "/minha-evolucao", "d42-minha-evolucao");
await go(maria.page, "/aprendizado", "d43-aprendizado");
await go(maria.page, "/meus-eventos", "d44-meus-eventos-inscricoes");
await go(maria.page, "/meus-projetos", "d45-meus-projetos");
await go(maria.page, "/perfil", "d46-perfil-mentorada");
await go(maria.page, "/mensagens", "d47-mensagens-mentorada");
await maria.ctx.close();

// ---------- EMPRESA (techcorp) ----------
const corp = await persona("contato@techcorp.dev");
await go(corp.page, "/dashboard", "d60-dash-empresa");
await go(corp.page, "/talentos", "d61-talentos");
await go(corp.page, "/encontros", "d62-encontros-empresa");
await go(corp.page, "/oportunidades", "d63-oportunidades");
await go(corp.page, "/perfil", "d64-perfil-empresa");
await corp.ctx.close();

// ---------- MOBILE / PWA ----------
const visitM = await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
});
const m = await visitM.newPage();
await go(m, "/", "m01-home");
await go(m, "/login", "m02-login");
await go(m, "/eventos", "m03-eventos-timeline");
await go(m, "/eventos/2", "m04-evento-detalhe");
await m.goto(`${BASE}/`, { waitUntil: "networkidle" });
await m.locator("#menu-mobile > summary").click().catch(() => {});
await m.waitForTimeout(500);
await shot(m, "m05-menu-visitante");
await visitM.close();

const mariaM = await persona("maria@email.com", { mobile: true });
await go(mariaM.page, "/dashboard", "m10-dash-mentorada");
await go(mariaM.page, "/minha-rede", "m11-minha-rede");
await go(mariaM.page, "/minha-evolucao", "m12-evolucao");
await go(mariaM.page, "/meus-eventos", "m13-meus-eventos");
await go(mariaM.page, "/perfil", "m14-perfil");
await mariaM.page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await mariaM.page.locator("#menu-mobile > summary").click().catch(() => {});
await mariaM.page.waitForTimeout(500);
await shot(mariaM.page, "m15-menu-logado");
await mariaM.ctx.close();

// ---------- dropdown conta (desktop) ----------
const ana2 = await persona("ana@ponte.dev");
await ana2.page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await ana2.page.locator("#menu-usuario > summary, details.group > summary").first().click().catch(async () => {
  await ana2.page.getByText("Ana").first().click().catch(() => {});
});
await ana2.page.waitForTimeout(500);
await shot(ana2.page, "d31-dropdown-conta");
await ana2.ctx.close();

await browser.close();
console.log("PRONTO");
