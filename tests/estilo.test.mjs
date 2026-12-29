import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const SRC = path.resolve(import.meta.dirname, "../src");

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full);
    return full.endsWith(".tsx") ? [full] : [];
  });
}

const sources = files(SRC).map((file) => ({ file, code: readFileSync(file, "utf8") }));

test("so existem as opacidades /10 e /40 nas classes de cor", () => {
  const bad = [];
  for (const { file, code } of sources) {
    for (const m of code.matchAll(/\b(?:bg|text|border|ring)-[a-z0-9-]+\/(\d+)\b/g)) {
      if (m[1] !== "10" && m[1] !== "40") bad.push(`${path.relative(SRC, file)}: ${m[0]}`);
    }
  }
  assert.deepEqual(bad, [], `Use /10 para fundo e /40 para borda:\n${bad.join("\n")}`);
});

test("nenhum texto apagado (text-muted) sobre vidro", () => {
  const bad = [];
  for (const { file, code } of sources) {
    for (const m of code.matchAll(/className=[{`"][^`"]*ponte-glass[^`"]*[`"]/g)) {
      if (m[0].includes("text-muted")) bad.push(`${path.relative(SRC, file)}: ${m[0].slice(0, 90)}`);
    }
  }
  assert.deepEqual(bad, [], `Sobre vidro use text-fg ou text-accent:\n${bad.join("\n")}`);
});

test("hover muda uma propriedade so (sem elevar nem sombrear card)", () => {
  const bad = [];
  for (const { file, code } of sources) {
    if (/(?:group-)?hover:-translate-y/.test(code)) bad.push(`${path.relative(SRC, file)}: hover:-translate-y`);
    if (/(?:group-)?hover:shadow-/.test(code)) bad.push(`${path.relative(SRC, file)}: hover:shadow-`);
  }
  assert.deepEqual(bad, [], `Hover deve mudar so a borda:\n${bad.join("\n")}`);
});

test("sem valores magicos de raio", () => {
  const bad = sources
    .filter(({ code }) => /rounded-\[/.test(code))
    .map(({ file }) => path.relative(SRC, file));
  assert.deepEqual(bad, [], `Use rounded-md/xl/2xl/full:\n${bad.join("\n")}`);
});
