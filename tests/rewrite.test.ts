import { expect, test } from "bun:test";
import { rewriteScript } from "../src/tor/rewrite";

const scriptUrl = "https://metrics.torproject.org/js/rs/app.js?v31";

test("leaves the prism.js regex literal alone", () => {
  const source = 'x.replace(/"/g, "&quot;")';
  expect(rewriteScript(source, "https://metrics.torproject.org/js/prism.js", false)).toBe(source);
});

test("points a real root path at the path proxy", () => {
  expect(rewriteScript('var a = "/js/rs/x";', scriptUrl, false)).toBe(
    'var a = "/p/https/metrics.torproject.org/js/rs/x";',
  );
});

test("points an absolute address at the path proxy", () => {
  expect(rewriteScript('var b = "https://onionoo.torproject.org/details?search=x";', scriptUrl, false)).toBe(
    'var b = "/p/https/onionoo.torproject.org/details?search=x";',
  );
});
