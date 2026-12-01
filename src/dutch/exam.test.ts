import { describe, expect, it } from "vitest";
import { ALL_CODE_QUESTIONS, CODE_UNITS, conceptOf } from "./code";
import { CONCEPT_BY_ID } from "./concepts";
import { EXAM_QUESTIONS, EXAM_UNIT } from "./exam";
import { buildCodeLesson } from "./lesson";

describe("the theory exam", () => {
  it("is registered as a code unit and covers a decent range", () => {
    expect(CODE_UNITS.find((u) => u.id === "code-examen")).toBe(EXAM_UNIT);
    expect(EXAM_QUESTIONS.length).toBeGreaterThanOrEqual(30);
    // Every exam question is reachable through the shared pool.
    for (const q of EXAM_QUESTIONS) expect(ALL_CODE_QUESTIONS).toContain(q);
  });

  it("asks and explains in Dutch and English, with four distinct options", () => {
    for (const q of EXAM_QUESTIONS) {
      expect(q.lang).toBe("theorie");
      expect(q.question.trim()).not.toBe("");
      expect(q.questionEn.trim()).not.toBe("");
      expect(q.explain.length).toBeGreaterThan(30);
      expect(q.explainEn.length).toBeGreaterThan(20);
      expect(q.options.length).toBe(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
    }
  });

  it("tags every question with a concept the coach view knows", () => {
    for (const q of EXAM_QUESTIONS) {
      expect(CONCEPT_BY_ID.has(conceptOf(q)), `${q.id} -> ${conceptOf(q)}`).toBe(true);
    }
  });

  it("covers both Java-leaning theory and Python specifics", () => {
    const text = EXAM_QUESTIONS.flatMap((q) => [q.question, q.explain]).join(" ").toLowerCase();
    expect(text).toMatch(/python/);
    expect(text).toMatch(/java/);
    // pure-concept questions carry no code block
    expect(EXAM_QUESTIONS.some((q) => q.code.trim() === "")).toBe(true);
  });

  it("includes the general-knowledge questions she struggles with", () => {
    const concepts = new Set(EXAM_QUESTIONS.map((q) => conceptOf(q)));
    expect(concepts.has("genkennis")).toBe(true);
    expect(EXAM_QUESTIONS.length).toBeGreaterThanOrEqual(45);
  });

  it("builds a mock exam of the requested length", () => {
    const lesson = buildCodeLesson(EXAM_QUESTIONS, { size: 15, seed: 3 });
    expect(lesson).toHaveLength(15);
    for (const ex of lesson) {
      expect(ex.kind).toBe("code");
      if (ex.kind === "code") expect(ex.q.lang).toBe("theorie");
    }
  });
});
