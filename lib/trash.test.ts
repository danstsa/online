import assert from "node:assert/strict";
import test from "node:test";
import { TRASH_TTL } from "./catalog";
import { dropTrash, freshTrash, stashPlans } from "./trash";
import type { Plan, TrashEntry } from "./types";

function plan(id: string): Plan {
  return { id, name: "腾龙", type: "ar", code: "ABC1234567890XYZ", price: "22w", note: "马振", favorite: false, createdAt: 1 };
}

test("stash replaces the same plan and keeps the newest deletion first", () => {
  const now = 1_000_000;
  const first = stashPlans([], [{ item: plan("a"), index: 3 }], now);
  const second = stashPlans(first, [{ item: { ...plan("a"), note: "新" }, index: 1 }], now + 5);
  assert.equal(second.length, 1);
  assert.equal(second[0]?.item.note, "新");
  assert.equal(second[0]?.deletedAt, now + 5);
  assert.equal(second[0]?.index, 1);
});

test("entries older than seven days are dropped", () => {
  const now = 10_000_000;
  const entries: TrashEntry[] = [
    { item: plan("old"), deletedAt: now - TRASH_TTL - 1, index: 0 },
    { item: plan("new"), deletedAt: now - TRASH_TTL + 1000, index: 2 },
  ];
  const fresh = freshTrash(entries, now);
  assert.deepEqual(fresh.map((entry) => entry.item.id), ["new"]);
});

test("drop removes only the requested plans", () => {
  const entries = stashPlans([], [{ item: plan("a"), index: 0 }, { item: plan("b"), index: 1 }], 10);
  assert.deepEqual(dropTrash(entries, ["a"]).map((entry) => entry.item.id), ["b"]);
});
