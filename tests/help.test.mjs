import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ponte-help-"));
process.env.DATABASE_PATH = path.join(dir, "test.db");

let db, help, retention, server, base, lastBody;
const calls = [];
before(async () => {
  db = await import("../src/lib/db.ts");
  help = await import("../src/lib/help.ts");
  retention = await import("../src/lib/retention.ts");
  await db.getDb().prepare("SELECT 1").get();
  server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.method === "POST" && req.url.includes("modelo-ocupado")) {
        calls.push(req.url);
        res.writeHead(503);
        res.end("{}");
        return;
      }
      if (req.method === "POST" && req.url.includes("modelo-invalido")) {
        calls.push(req.url);
        res.writeHead(404);
        res.end("{}");
        return;
      }
      if (req.method === "POST") {
        calls.push(req.url);
        lastBody = { url: req.url, key: req.headers["x-goog-api-key"], json: JSON.parse(body) };
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(reply({ found: true, answer: "Abra Mentores.", sources: ["sou-mentorado"] })));
        return;
      }
      if (req.url === "/sobre") {
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end('<header>Menu</header><main id="conteudo"><h1>Sobre</h1><p>Missão &amp; vis&#227;o</p><script>x()</script><svg><path/></svg></main><footer>Rodape</footer>');
        return;
      }
      res.writeHead(404);
      res.end();
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const reply = (out, finishReason = "STOP") => ({ candidates: [{ finishReason, content: { parts: [{ text: typeof out === "string" ? out : JSON.stringify(out) }] } }] });

test("pergunta vazia ou longa demais e recusada", () => {
  assert.equal(help.helpProblem(""), "Escreva sua dúvida.");
  assert.equal(help.helpProblem("x".repeat(help.HELP_MAX)), null);
  assert.match(help.helpProblem("x".repeat(help.HELP_MAX + 1)), /500/);
});

test("texto da pagina: so o conteudo principal, sem scripts, icones, menu e rodape", () => {
  const t = help.pageText('<header>Menu</header><main id="conteudo"><h1>Oi</h1><p>A &amp; B&nbsp;&#x43;</p><script>alert(1)</script><svg><text>icone</text></svg></main><footer>Rodape</footer>');
  assert.equal(t, "Oi\nA & B C");
  assert.equal(help.pageText("<p>sem main</p>"), "");
});

test("resposta so vale com found=true, texto e fonte conhecida", () => {
  const ok = help.parseHelpAnswer(reply({ found: true, answer: " Abra Mentores. ", sources: ["sou-mentorado", "inventada"] }));
  assert.deepEqual(ok, { kind: "answer", text: "Abra Mentores.", sources: [{ label: "Sou Mentorado", path: "/sou-mentorado" }] });
  const guide = help.parseHelpAnswer(reply({ found: true, answer: "Sim.", sources: ["como-usar"] }));
  assert.deepEqual(guide.sources, [{ label: "Como usar a Ponte", path: null }]);
  const unknown = { kind: "unknown", reason: "not_found" };
  assert.deepEqual(help.parseHelpAnswer(reply({ found: false, answer: "Talvez custe 10 reais", sources: ["termos"] })), unknown);
  assert.deepEqual(help.parseHelpAnswer(reply({ found: true, answer: "Custa 10 reais", sources: [] })), unknown);
  assert.deepEqual(help.parseHelpAnswer(reply({ found: true, answer: "Custa 10 reais", sources: ["site-falso"] })), unknown);
  assert.deepEqual(help.parseHelpAnswer(reply({ found: true, answer: "", sources: ["termos"] })), unknown);
  assert.deepEqual(help.parseHelpAnswer(reply({ found: true, answer: "x".repeat(help.HELP_ANSWER_MAX + 1), sources: ["termos"] })), unknown);
  assert.deepEqual(help.parseHelpAnswer(reply("nao e json")), unknown);
  assert.deepEqual(help.parseHelpAnswer(reply({ found: true, answer: "Corta", sources: ["termos"] }, "MAX_TOKENS")), unknown);
  assert.deepEqual(help.parseHelpAnswer({}), unknown);
});

test("prompt leva as regras, as fontes com id e a pergunta no fim", () => {
  const p = help.helpPrompt("Como peço mentoria?", { sobre: "Texto do Sobre", "como-usar": "Guia" });
  assert.match(p, /<fonte id="sobre" titulo="Sobre">\nTexto do Sobre\n<\/fonte>/);
  assert.match(p, /<fonte id="como-usar" titulo="Como usar a Ponte">\nGuia\n<\/fonte>/);
  assert.ok(p.endsWith("PERGUNTA:\nComo peço mentoria?"));
  assert.match(help.HELP_SYSTEM, /nao invente nada/);
  assert.match(help.HELP_SYSTEM, /found=false/);
});

test("base: le as paginas publicas e sempre inclui o guia", async () => {
  const texts = await help.loadKnowledge(base);
  assert.equal(texts.sobre, "Sobre\nMissão & visão");
  assert.match(texts["como-usar"], /# Como usar a Ponte/);
  assert.doesNotMatch(texts["como-usar"], /preço|gratuit/i);
  assert.equal(texts.termos, undefined, "pagina que falhou fica de fora");
});

test("sem chave, o chat diz que nao sabe; com chave, chama o Gemini sem expor a chave na URL", async () => {
  delete process.env.GEMINI_API_KEY;
  assert.deepEqual(await help.askGemini("Oi?", {}), { kind: "unknown", reason: "unavailable" });
  process.env.GEMINI_API_KEY = "chave-teste";
  process.env.GEMINI_API_URL = base;
  const r = await help.askGemini("Como peço mentoria?", { sobre: "Texto" });
  assert.equal(r.kind, "answer");
  assert.equal(lastBody.url, "/v1beta/models/gemini-3.8-flash:generateContent");
  assert.equal(lastBody.json.generationConfig.thinkingConfig, undefined);
  assert.equal(lastBody.key, "chave-teste");
  assert.equal(lastBody.json.generationConfig.temperature, 0);
  assert.match(lastBody.json.contents[0].parts[0].text, /PERGUNTA:\nComo peço mentoria\?$/);
  calls.length = 0;
  process.env.GEMINI_MODEL = "modelo-ocupado";
  assert.equal((await help.askGemini("Oi?", {})).kind, "answer", "modelo ocupado: tenta o mais leve");
  assert.deepEqual(calls, ["/v1beta/models/modelo-ocupado:generateContent", "/v1beta/models/gemini-flash-lite-latest:generateContent"]);
  calls.length = 0;
  process.env.GEMINI_MODEL = "modelo-invalido";
  assert.deepEqual(await help.askGemini("Oi?", {}), { kind: "unknown", reason: "unavailable" });
  assert.equal(calls.length, 1, "erro que nao e de sobrecarga nao tenta de novo");
  delete process.env.GEMINI_MODEL;
  process.env.GEMINI_API_URL = "http://127.0.0.1:1";
  assert.deepEqual(await help.askGemini("Oi?", {}), { kind: "unknown", reason: "unavailable" });
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_URL;
});

test("prazo: pergunta respondida ha mais de 1 ano e apagada; aguardando e recente ficam", async () => {
  const d = db.getDb();
  const u = Number((await d.prepare("INSERT INTO users (email, password_hash, name, role) VALUES ('help@x.test','x','Pessoa','mentee')").run()).lastInsertRowid);
  const utc = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 19).replace("T", " ");
  const add = async (status, answeredDaysAgo) =>
    Number((await d.prepare("INSERT INTO help_questions (user_id, question, status, answer, created_at, answered_at) VALUES (?,?,?,?,?,?)")
      .run(u, "Pergunta?", status, status === "answered" ? "Resposta" : "", utc(500), answeredDaysAgo === null ? null : utc(answeredDaysAgo))).lastInsertRowid);
  const old = await add("answered", 366);
  const fresh = await add("answered", 10);
  const open = await add("open", null);
  const result = await retention.runRetention();
  assert.equal(result.helpQuestions, 1);
  const ids = (await d.prepare("SELECT id FROM help_questions WHERE user_id = ?").all(u)).map((r) => Number(r.id));
  assert.deepEqual(ids.sort(), [fresh, open].sort());
  assert.ok(!ids.includes(old));
  await d.prepare("DELETE FROM users WHERE id = ?").run(u);
  assert.equal((await d.prepare("SELECT COUNT(*) AS n FROM help_questions WHERE user_id = ?").get(u)).n, 0, "excluir a conta apaga as perguntas");
});
