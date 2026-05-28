import test from "node:test";
import assert from "node:assert/strict";
import { fallbackExtract } from "../src/ai/extractRequirements.js";

test("extracts restaurant requirements from plain text", () => {
  const result = fallbackExtract("I need a website for Bella Italia, a warm restaurant with menu, gallery and contact");
  assert.equal(result.type, "restaurant");
  assert.equal(result.businessName, "Bella Italia");
  assert.ok(result.sections.includes("menu"));
  assert.ok(result.sections.includes("gallery"));
  assert.ok(result.sections.includes("contact"));
});

test("extracts portfolio gallery defaults", () => {
  const result = fallbackExtract("Build a photography portfolio for Anaya Rao");
  assert.equal(result.type, "portfolio");
  assert.ok(result.sections.includes("gallery"));
});
