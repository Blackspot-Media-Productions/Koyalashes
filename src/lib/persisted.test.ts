import { describe, expect, it } from "vitest";
import { readPersisted, writePersisted } from "./persisted";

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
  };
}

const DAY = 24 * 60 * 60 * 1000;

describe("persisted store data", () => {
  it("returns what was saved, with when it was saved", () => {
    const storage = memoryStorage();
    writePersisted("k", "shop-a", [1, 2], 1000, storage);
    expect(readPersisted("k", "shop-a", 2000, storage)).toEqual({ data: [1, 2], savedAt: 1000 });
  });

  it("ignores copies saved for another store", () => {
    const storage = memoryStorage();
    writePersisted("k", "shop-a", [1], 1000, storage);
    expect(readPersisted("k", "shop-b", 2000, storage)).toBeUndefined();
  });

  it("ignores copies older than a week, or dated in the future", () => {
    const storage = memoryStorage();
    writePersisted("k", "shop-a", [1], 0, storage);
    expect(readPersisted("k", "shop-a", 8 * DAY, storage)).toBeUndefined();
    writePersisted("k", "shop-a", [1], 5000, storage);
    expect(readPersisted("k", "shop-a", 1000, storage)).toBeUndefined();
  });

  it("ignores copies from an older version of the site", () => {
    const storage = memoryStorage();
    storage.setItem("k", JSON.stringify({ version: 0, scope: "shop-a", savedAt: 0, data: [1] }));
    expect(readPersisted("k", "shop-a", 1000, storage)).toBeUndefined();
  });

  it("clears unreadable copies", () => {
    const storage = memoryStorage();
    storage.setItem("k", "{not json");
    expect(readPersisted("k", "shop-a", 1000, storage)).toBeUndefined();
    expect(storage.items.has("k")).toBe(false);
  });

  it("never throws when storage fails", () => {
    const broken = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("full"); },
      removeItem: () => { throw new Error("blocked"); },
    };
    expect(() => writePersisted("k", "s", [1], 0, broken)).not.toThrow();
    expect(readPersisted("k", "s", 0, broken)).toBeUndefined();
  });
});
