// Capturas de verificacao do Liquid Glass — rodar com `node scripts/tour-glass.mjs`
// (servidor de producao em localhost:3000).
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const OUT = "docs/screenshots";

async function persona(browser, { width, height }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme: "dark",
  });
  return ctx;
}

async function login(page, email) {
  await page.goto(`${BASE}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "Ponte@2026");
  await page.click('button:has-text("Entrar")');
  await page.waitForURL(/dashboard|novos-termos/, { timeout: 15000 });
  // aceita termos se cair na tela de consentimento
  if (page.url().includes("novos-termos")) {
    await page.evaluate(() => {
      document.querySelectorAll('input[type="checkbox"]').forEach((el) => { el.disabled = false; if (!el.checked) el.click(); });
    });
    await page.click('button:has-text("Aceitar e continuar")');
    await page.waitForURL(/dashboard/, { timeout: 15000 });
  }
}

const browser = await chromium.launch();

// --- Mobile: pílula de vidro flutuante ---
{
  const ctx = await persona(browser, { width: 390, height: 844 });
  const page = await ctx.newPage();
  await login(page, "maria@email.com");
  await page.goto(`${BASE}/eventos`);
  await page.evaluate(() => window.scrollTo(0, 300));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/g01-mobile-pilula-vidro.png` });

  // menu mobile aberto sobre a pílula
  await page.click("#menu-mobile > summary");
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/g02-mobile-menu-vidro.png` });
  await ctx.close();
}

// --- Desktop: dropdown da conta + toast de vidro ---
{
  const ctx = await persona(browser, { width: 1280, height: 800 });
  const page = await ctx.newPage();
  await login(page, "ana@ponte.dev");
  await page.click("#menu-usuario > summary");
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/g03-desktop-dropdown-vidro.png` });
  await ctx.close();
}

// --- Toast vidro (sucesso) — desktop ---
{
  const ctx = await persona(browser, { width: 1280, height: 800 });
  const page = await ctx.newPage();
  await login(page, "maria@email.com");
  await page.goto(`${BASE}/meus-eventos?msg=Inscrição%20confirmada!`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/g04-toast-vidro.png` });
  await ctx.close();
}

// --- Header glass sobre conteúdo (scroll) ---
{
  const ctx = await persona(browser, { width: 1280, height: 800 });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/eventos`);
  await page.evaluate(() => window.scrollTo(0, 260));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/g05-header-vidro-scroll.png` });
  await ctx.close();
}

// --- Help widget botão vidro (mobile logada) ---
{
  const ctx = await persona(browser, { width: 390, height: 844 });
  const page = await ctx.newPage();
  await login(page, "maria@email.com");
  await page.goto(`${BASE}/aprendizado`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/g06-mobile-help-vidro.png` });
  await ctx.close();
}

await browser.close();
console.log("ok");
