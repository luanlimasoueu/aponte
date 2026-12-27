// Verifica erro inline numa pagina nao-auth + sucesso ainda em toast.
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const OUT = "docs/screenshots";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: "dark" });
const page = await ctx.newPage();

// erro inline numa pagina qualquer (meus-eventos com ?error=)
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

await page.goto(`${BASE}/meus-eventos?error=Não foi possível excluir o evento.`);
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/h06-erro-inline-pagina.png` });

await page.goto(`${BASE}/meus-eventos?msg=Evento atualizado.`);
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/h07-toast-sucesso-flutuante.png` });

await browser.close();
console.log("ok");
