import test from "node:test";
import assert from "node:assert/strict";
import { renderHtml } from "../src/generator/siteGenerator.js";

test("renders semantic static HTML", () => {
  const html = renderHtml({
    type: "store",
    businessName: "Sweet Crumbs",
    sections: ["hero", "products", "contact"],
    colorScheme: "green",
    style: "modern"
  });
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /Sweet Crumbs/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /<form name="contact"/);
});
