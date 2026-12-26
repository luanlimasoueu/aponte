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

async function login(page, email) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(PASS);
  await page.locator("button[type=submit]").first().click();
  await page.waitForTimeout(2500);
  // aceita termos se pedir
  const boxes = page.locator("input[type=checkbox][name^=accept_]");
  if (await boxes.count()) {
    // scroll all scrollable boxes to bottom (unlocks React `read` state)
    await page.evaluate(() => document.querySelectorAll("[tabindex='0'], div, section").forEach((d) => { if (d.scrollHeight > d.clientHeight + 5) { d.scrollTop = d.scrollHeight; d.dispatchEvent(new Event("scroll")); } }));
    await page.waitForTimeout(800);
    // fallback: force-enable + check any still-disabled accept boxes
    await page.evaluate(() => document.querySelectorAll("input[type=checkbox][name^=accept_]").forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }));
    await page.getByRole("button", { name: "Aceitar e continuar" }).click().catch(() => {});
    await page.waitForTimeout(2000);
  }
  console.log("login", email, "->", page.url());
}

async function go(page, path, name) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" }).catch(() => {});
  await shot(page, name);
}

const browser = await chromium.launch();

// ---------- DESKTOP ----------
const desk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p = await desk.newPage();

// visitante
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
await go(p, "/eventos/1", "d11-evento-detalhe");
await go(p, "/conduta", "d12-conduta");

// MENTOR (ana)
await login(p, "ana@ponte.dev");
await go(p, "/dashboard", "d20-dash-mentor");
await go(p, "/minha-rede", "d21-minha-rede-mentor");
await go(p, "/minha-rede?aba=mentorados", "d22-mentorados");
await go(p, "/meus-eventos", "d23-meus-eventos-org");
await go(p, "/eventos/novo", "d24-evento-novo");
await go(p, "/encontros", "d25-encontros");
await go(p, "/mensagens", "d26-mensagens");
await go(p, "/notificacoes", "d27-notificacoes");
await go(p, "/perfil", "d28-perfil-mentor");
await go(p, "/meus-dados", "d29-meus-dados");
// toast em acao
await go(p, "/meus-eventos?msg=Evento%20atualizado.", "d30-toast");

// MENTORADO (maria)
const p2 = await desk.newPage();
await login(p2, "maria@email.com");
await go(p2, "/dashboard", "d40-dash-mentorada");
await go(p2, "/minha-rede", "d41-minha-rede-mentorada");
await go(p2, "/minha-evolucao", "d42-minha-evolucao");
await go(p2, "/aprendizado", "d43-aprendizado");
await go(p2, "/meus-eventos", "d44-meus-eventos-inscricoes");
await go(p2, "/meus-projetos", "d45-meus-projetos");
await go(p2, "/perfil", "d46-perfil-mentorada");
await go(p2, "/mensagens", "d47-mensagens-mentorada");

// EMPRESA (techcorp)
const p3 = await desk.newPage();
await login(p3, "contato@techcorp.dev");
await go(p3, "/dashboard", "d60-dash-empresa");
await go(p3, "/talentos", "d61-talentos");
await go(p3, "/encontros", "d62-encontros-empresa");
await go(p3, "/oportunidades", "d63-oportunidades");
await go(p3, "/perfil", "d64-perfil-empresa");

await desk.close();

// ---------- MOBILE / PWA ----------
const mob = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
});
const m = await mob.newPage();

await go(m, "/", "m01-home");
await go(m, "/login", "m02-login");
await go(m, "/eventos", "m03-eventos-timeline");
await go(m, "/eventos/1", "m04-evento-detalhe");
// menu visitante
await m.goto(`${BASE}/`, { waitUntil: "networkidle" });
await m.locator("#menu-mobile, button[aria-label*=menu], button[aria-label*=Menu]").first().click().catch(() => {});
await m.waitForTimeout(400);
await shot(m, "m05-menu-visitante");
await m.keyboard.press("Escape").catch(() => {});

await login(m, "maria@email.com");
await go(m, "/dashboard", "m10-dash-mentorada");
await go(m, "/minha-rede", "m11-minha-rede");
await go(m, "/minha-evolucao", "m12-evolucao");
await go(m, "/meus-eventos", "m13-meus-eventos");
await go(m, "/perfil", "m14-perfil");
// menu logado mobile
await m.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await m.locator("#menu-mobile, button[aria-label*=menu], button[aria-label*=Menu]").first().click().catch(() => {});
await m.waitForTimeout(400);
await shot(m, "m15-menu-logado");

await mob.close();
await browser.close();
console.log("PRONTO");
