import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const OUT = "docs/screenshots";
const PASS = "Ponte@2026";

const browser = await chromium.launch();
const mob = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
});
const m = await mob.newPage();

// visitor menu
await m.goto(`${BASE}/`, { waitUntil: "networkidle" });
await m.locator("#menu-mobile > summary").click();
await m.waitForTimeout(500);
await m.screenshot({ path: `${OUT}/m05-menu-visitante.png` });
console.log("ok m05");

// logged-in menu (maria, mentorada)
await m.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await m.locator("input[name=email]").fill("maria@email.com");
await m.locator("input[name=password]").fill(PASS);
await m.locator("button[type=submit]").first().click();
await m.waitForTimeout(2500);
const boxes = m.locator("input[type=checkbox][name^=accept_]");
if (await boxes.count()) {
  await m.evaluate(() => document.querySelectorAll("input[type=checkbox][name^=accept_]").forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }));
  await m.getByRole("button", { name: "Aceitar e continuar" }).click().catch(() => {});
  await m.waitForTimeout(2000);
}
await m.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await m.locator("#menu-mobile > summary").click();
await m.waitForTimeout(500);
await m.screenshot({ path: `${OUT}/m15-menu-logado.png` });
console.log("ok m15");

// desktop logged-in dropdown ("Ana"/user menu) for completeness
const desk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p = await desk.newPage();
await p.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await p.locator("input[name=email]").fill("ana@ponte.dev");
await p.locator("input[name=password]").fill(PASS);
await p.locator("button[type=submit]").first().click();
await p.waitForTimeout(2500);
const boxes2 = p.locator("input[type=checkbox][name^=accept_]");
if (await boxes2.count()) {
  await p.evaluate(() => document.querySelectorAll("input[type=checkbox][name^=accept_]").forEach((el) => { el.disabled = false; if (!el.checked) el.click(); }));
  await p.getByRole("button", { name: "Aceitar e continuar" }).click().catch(() => {});
  await p.waitForTimeout(2000);
}
await p.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await p.locator("#menu-usuario > summary, details.group > summary").first().click().catch(async () => {
  await p.getByText("Ana").first().click().catch(() => {});
});
await p.waitForTimeout(500);
await p.screenshot({ path: `${OUT}/d31-dropdown-conta.png` });
console.log("ok d31");

await browser.close();
console.log("PRONTO");
