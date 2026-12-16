import { expect, test } from "bun:test";
import { pathProxyTarget, rewriteHtml, rewriteScript, unwrapTarget } from "../src/tor/rewrite";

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

test("reads a path address into a target", () => {
  expect(pathProxyTarget(new URL("https://app.test/p/https/metrics.torproject.org/rs.html"))).toEqual({
    target: "https://metrics.torproject.org/rs.html",
    safe: true,
  });
});

test("keeps the query but drops the safe flag", () => {
  expect(
    pathProxyTarget(new URL("https://app.test/p/https/onionoo.torproject.org/details?search=x&safe=0")),
  ).toEqual({ target: "https://onionoo.torproject.org/details?search=x", safe: false });
});

test("uses a root path when the address has none", () => {
  expect(pathProxyTarget(new URL("https://app.test/p/http/example.com"))).toEqual({
    target: "http://example.com/",
    safe: true,
  });
});

test("rejects a path with no scheme, a bad scheme or a bare host name", () => {
  expect(pathProxyTarget(new URL("https://app.test/p/metrics.torproject.org/rs.html"))).toBeNull();
  expect(pathProxyTarget(new URL("https://app.test/p/ftp/example.com/file"))).toBeNull();
  expect(pathProxyTarget(new URL("https://app.test/p/https/localhost/x"))).toBeNull();
});

test("lifts an inner address out of a joined path", () => {
  expect(
    unwrapTarget("https://onionoo.torproject.org//p/https/metrics.torproject.org/details?lookup=A"),
  ).toBe("https://metrics.torproject.org/details?lookup=A");
});

test("lifts an inner address when the join used one slash", () => {
  expect(unwrapTarget("https://example.com/p/https/other.test/a/b?x=1")).toBe("https://other.test/a/b?x=1");
});

test("leaves an ordinary address alone", () => {
  expect(unwrapTarget("https://metrics.torproject.org/rs.html")).toBe("https://metrics.torproject.org/rs.html");
});

test("keeps a template placeholder in a root path", () => {
  const html = "<img class=\"tip\" src=\"/images/cc/<%= relay.get('country') %>.png\" alt=\"<%= relay.get('countryname') %>\">";
  expect(rewriteHtml(html, "https://metrics.torproject.org/templates/rs/search/do.html", { safe: false })).toBe(
    "<img class=\"tip\" src=\"/p/https/metrics.torproject.org/images/cc/<%= relay.get('country') %>.png?safe=0\" alt=\"<%= relay.get('countryname') %>\">",
  );
});

test("keeps a template placeholder when safe mode is on", () => {
  const html = '<img src="https://metrics.torproject.org/images/flags/<%= flag[1] %>.png">';
  expect(rewriteHtml(html, "https://metrics.torproject.org/rs.html", { safe: true })).toBe(
    '<img src="/p/https/metrics.torproject.org/images/flags/<%= flag[1] %>.png">',
  );
});
