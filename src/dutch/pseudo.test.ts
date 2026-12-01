import { describe, expect, it } from "vitest";
import { ALL_CODE_QUESTIONS, CODE_UNITS, conceptOf } from "./code";
import { CONCEPT_BY_ID } from "./concepts";
import { PSEUDO_QUESTIONS, PSEUDO_UNIT } from "./pseudo";
import { buildCodeLesson } from "./lesson";

describe("pseudocode reading", () => {
  it("is registered and every question has a pseudocode block", () => {
    expect(CODE_UNITS.find((u) => u.id === "code-pseudo")).toBe(PSEUDO_UNIT);
    expect(PSEUDO_QUESTIONS.length).toBeGreaterThanOrEqual(10);
    for (const q of PSEUDO_QUESTIONS) {
      expect(q.lang).toBe("pseudo");
      expect(q.code.trim().length).toBeGreaterThan(0);
      expect(ALL_CODE_QUESTIONS).toContain(q);
    }
  });

  it("uses Dutch pseudocode keywords and explains them, in both languages", () => {
    const code = PSEUDO_QUESTIONS.map((q) => q.code).join("\n");
    for (const kw of ["ALS", "DAN", "ANDERS", "ZOLANG", "VOOR", "SCHRIJF", "←"]) {
      expect(code, kw).toContain(kw);
    }
    for (const q of PSEUDO_QUESTIONS) {
      expect(q.questionEn.trim()).not.toBe("");
      expect(q.explain.length).toBeGreaterThan(30);
      expect(q.explainEn.length).toBeGreaterThan(20);
      expect(q.options.length).toBe(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
    }
  });

  it("tags every question with a concept the coach view knows", () => {
    for (const q of PSEUDO_QUESTIONS) {
      expect(CONCEPT_BY_ID.has(conceptOf(q)), `${q.id} -> ${conceptOf(q)}`).toBe(true);
    }
  });

  it("can be mixed with the theory set into one mock exam", () => {
    const lesson = buildCodeLesson(PSEUDO_QUESTIONS, { size: 8, seed: 5 });
    expect(lesson).toHaveLength(8);
  });
});
