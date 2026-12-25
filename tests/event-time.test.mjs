import assert from "node:assert/strict";
import test from "node:test";
import { eventEnded, eventNow } from "../src/lib/event-time.ts";

test("eventNow usa o horario de Brasilia: evento 18h-20h nao terminou as 17h30", () => {
  // 17:30 em Brasilia = 20:30 UTC
  const now = new Date("2026-03-10T20:30:00Z").getTime();
  assert.equal(eventEnded("2026-03-10T20:00", now), false);
  assert.ok(eventNow(now) < "2026-03-10T20:00");
});

test("eventNow: evento 18h-20h terminou as 20h01 de Brasilia", () => {
  const now = new Date("2026-03-10T23:01:00Z").getTime();
  assert.equal(eventEnded("2026-03-10T20:00", now), true);
});

test("eventNow formata no padrao dos campos datetime-local", () => {
  const now = new Date("2026-03-10T20:30:00Z").getTime();
  assert.match(eventNow(now), /^2026-03-10T17:30$/);
});
