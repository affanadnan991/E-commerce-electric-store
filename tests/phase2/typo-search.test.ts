import { describe, expect, it } from "vitest";
import {
  editDistance,
  findTypoSuggestion,
  scoreSearchMatch,
} from "@/modules/catalog/typo";

describe("Typo-tolerant search engine", () => {
  it("computes Damerau-Levenshtein distance including transpositions", () => {
    expect(editDistance("logitech", "logitec")).toBe(1);
    expect(editDistance("keyboard", "keybaord")).toBe(1);
    expect(editDistance("microphone", "microfone")).toBe(2);
  });

  it("matches misspelled product queries against searchable text", () => {
    const haystack = "Logitech G304 Lightspeed Wireless Gaming Mouse 12000 DPI";
    expect(scoreSearchMatch("logitec", haystack)).toBeGreaterThan(0);
    expect(scoreSearchMatch("wireles mose", haystack)).toBeGreaterThan(0);
    expect(scoreSearchMatch("refrigerator", haystack)).toBe(0);
  });

  it("suggests closest vocabulary correction when a query returns zero matches", () => {
    const vocab = ["logitech", "keyboard", "microphone", "monitor", "headset"];
    expect(findTypoSuggestion("keybord", vocab)).toBe("keyboard");
    expect(findTypoSuggestion("moniter", vocab)).toBe("monitor");
    expect(findTypoSuggestion("keyboard", vocab)).toBeNull();
  });
});
