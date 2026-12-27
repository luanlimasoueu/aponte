// Verificacao dos fixes: erro inline no login + avatar sobre capa + glass nas barras.
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const OUT = "docs/screenshots";

const browser = await chromium.launch();

// --- Fix 1: erro de senha inline no card de login ---
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await page.fill('input[name="email"]', "ana@ponte.dev");
  await page.fill('input[name="password"]', "senha-errada-123");
  await page.click('button:has-text("Entrar")');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/h01-login-erro-inline.png` });
  await ctx.close();
}

// --- Fix 2: avatar sobre a capa no perfil do mentor ---
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/pessoas/1`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/h02-mentor-capa-avatar.png` });
  await ctx.close();
}

// --- Fix 2 mobile ---
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/pessoas/1`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/h03-mobile-mentor-capa-avatar.png` });
  await ctx.close();
}

// --- Glass: consent bar no evento (mobile) + sidebar rail (desktop) ---
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await page.fill('input[name="email"]', "pedro@email.com");
  await page.fill('input[name="password"]', "Ponte@2026");
  await page.click('button:has-text("Entrar")');
  await page.waitForURL(/dashboard|novos-termos/, { timeout: 15000 });
  if (page.url().includes("novos-termos")) {
    await page.evaluate(() => { document.querySelectorAll('input[type="checkbox"]').forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }); });
    await page.click('button:has-text("Aceitar e continuar")');
    await page.waitForURL(/dashboard/, { timeout: 15000 });
  }
  // evento que nao tem inscricao — consent bar sticky aparece
  await page.goto(`${BASE}/eventos/1`);
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/h04-mobile-consent-bar-vidro.png` });
  await ctx.close();
}

// sidebar rail desktop (ana logada)
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await page.fill('input[name="email"]', "ana@ponte.dev");
  await page.fill('input[name="password"]', "Ponte@2026");
  await page.click('button:has-text("Entrar")');
  await page.waitForURL(/dashboard|novos-termos/, { timeout: 15000 });
  if (page.url().includes("novos-termos")) {
    await page.evaluate(() => { document.querySelectorAll('input[type="checkbox"]').forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }); });
    await page.click('button:has-text("Aceitar e continuar")');
    await page.waitForURL(/dashboard/, { timeout: 15000 });
  }
  await page.evaluate(() => window.scrollTo(0, 150));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/h05-desktop-sidebar-rail.png` });
  await ctx.close();
}

await browser.close();
console.log("ok");
