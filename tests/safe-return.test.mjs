import assert from "node:assert/strict";
import test from "node:test";
import { safeReturn } from "../src/lib/session.ts";

test("safeReturn aceita caminhos internos", () => {
  assert.equal(safeReturn("/eventos/1", "/dashboard"), "/eventos/1");
  assert.equal(safeReturn("/mensagens?c=2", "/dashboard"), "/mensagens?c=2");
});

test("safeReturn recusa destinos externos", () => {
  assert.equal(safeReturn("//x.com", "/dashboard"), "/dashboard");
  assert.equal(safeReturn("/\\x.com", "/dashboard"), "/dashboard");
  assert.equal(safeReturn("https://x.com", "/dashboard"), "/dashboard");
  assert.equal(safeReturn("javascript:alert(1)", "/dashboard"), "/dashboard");
});
