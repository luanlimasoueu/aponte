import { test } from "node:test";
import assert from "node:assert/strict";
import { FAQ, filterFaq, normalize } from "../src/lib/faq.ts";

test("8 assuntos e 29 perguntas aprovadas, sem pergunta repetida", () => {
  assert.deepEqual(FAQ.map((c) => c.label), ["Conta e cadastro", "Para mentorados", "Para mentores", "Para empresas", "Mentorias", "Projetos", "Eventos e certificados", "Mensagens, privacidade e segurança"]);
  const qs = FAQ.flatMap((c) => c.items.map((i) => i.q));
  assert.equal(qs.length, 29);
  assert.equal(new Set(qs).size, 29);
  assert.ok(FAQ.every((c) => c.items.every((i) => i.q.endsWith("?") && i.a.length > 10)));
  assert.doesNotMatch(JSON.stringify(FAQ), /preço|gratuit|R\$/i);
});

test("busca ignora maiusculas e acentos e exige todas as palavras", () => {
  assert.equal(normalize("  Inscrição  NUM Evento "), "inscricao num evento");
  const qs = (r) => r.flatMap((c) => c.items.map((i) => i.q));
  assert.deepEqual(qs(filterFaq("SENHA")), ["Como crio minha conta?", "Esqueci minha senha. E agora?"]);
  assert.ok(qs(filterFaq("certificado verdadeiro")).includes("Como alguém confere se um certificado é verdadeiro?"));
  assert.deepEqual(filterFaq("palavra-que-nao-existe"), []);
});

test("assunto filtra so a categoria escolhida", () => {
  const r = filterFaq("", "eventos");
  assert.deepEqual(r.map((c) => c.id), ["eventos"]);
  assert.equal(r[0].items.length, 6);
  assert.deepEqual(filterFaq("senha", "eventos"), []);
  assert.equal(filterFaq("").length, 8);
});
