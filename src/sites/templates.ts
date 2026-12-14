export type TemplatePage = { path: string; title: string; body: string; show_in_nav?: boolean; nav_order?: number };

export type SiteTemplate = {
  id: string;
  label: string;
  summary: string;
  accent: string;
  theme: string;
  pages: (name: string) => TemplatePage[];
};

export const TEMPLATES: SiteTemplate[] = [
  {
    id: "landing",
    label: "Landing page",
    summary: "Home, about and contact. The fast start.",
    accent: "#a78bfa",
    theme: "ink",
    pages: (name) => [
      {
        path: "/",
        title: "Home",
        nav_order: 10,
        body: `# ${name}

A small, quiet home on the Tor network. This page is reachable only through Tor, and it keeps no logs of who visits.

## What this is

Replace this text with your own. Every page here is plain Markdown, so you can write without wrestling with HTML.

- **Private by default.** The software stores no visitor IP address.
- **Yours to edit.** Change pages, theme and accent colour at any time.
- **Reachable only on Tor.** No clearnet address points here.

> If you can read this page, the onion service is working.

## Start here

Open the **About** page, or write to the contact shown there.
`,
      },
      {
        path: "/about",
        title: "About",
        nav_order: 20,
        body: `## About

Use this page to say who you are, what you publish and why.

### A short note on privacy

This site does not run analytics, and it does not store IP addresses. Requests pass through the Tor network, so the server sees an exit relay, never a visitor.

### How to reach me

Add an email address, a PGP key or a link. Keep it short.
`,
      },
      {
        path: "/contact",
        title: "Contact",
        nav_order: 30,
        body: `## Contact

Send a message to \`you@example.com\` with my PGP key.

\`\`\`
Key fingerprint: 0000 0000 0000 0000 0000  0000 0000 0000 0000 0000
\`\`\`

You can also add a page with a form, but a mail link is simpler and leaks less.
`,
      },
    ],
  },
  {
    id: "blog",
    label: "Blog",
    summary: "A journal with dated posts and an index.",
    accent: "#34d399",
    theme: "terminal",
    pages: (name) => [
      {
        path: "/",
        title: "Home",
        nav_order: 10,
        body: `# ${name}

Notes from a small onion service.

## Posts

- [The first post](/posts/first-post)
- [Why Tor still matters](/posts/why-tor)

Subscribe by bookmark. There is no tracking, so there is no newsletter.
`,
      },
      {
        path: "/posts/first-post",
        title: "The first post",
        nav_order: 20,
        body: `## The first post

This is a post. Use \`##\` for headings, \`**bold**\` for emphasis and lists for structure.

Set the page to **hidden from navigation** in the editor if you want a post to live at its own address without showing up in the menu.

\`\`\`bash
# nothing to install; just write
\`\`\`
`,
      },
      {
        path: "/posts/why-tor",
        title: "Why Tor still matters",
        nav_order: 30,
        body: `## Why Tor still matters

Anonymity is not a feature you bolt on. It is a property of the whole path.

Tor gives that path to people who cannot buy it: readers under censorship, sources who need to speak, and anyone who wants a private place to read.
`,
      },
    ],
  },
  {
    id: "links",
    label: "Link list",
    summary: "A curated directory of onion addresses.",
    accent: "#fbbf24",
    theme: "paper",
    pages: (name) => [
      {
        path: "/",
        title: "Links",
        nav_order: 10,
        body: `# ${name}

A short list of places worth a visit.

## Reading

- [DuckDuckGo](http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/) — search without a profile
- [ProPublica](http://p53lf57qovyuvwsc6xnrppyply3vtqm7l6pcobkmyqsiofyeznfu5uqd.onion/) — investigative journalism
- [BBC News](http://bbcnewsd73hkzno2ini43t4gblxvycyac5aw4gnv7t2rccijh7745uqd.onion/) — world news

## Tools

- [Tor Project](http://2gzyxa5ihm7nsggfxnu52rck2vv4rvmdlkiu3zzui5du4xyclen53wid.onion/) — download Tor Browser

> Verify every address from a second source before you trust it.
`,
      },
      {
        path: "/about",
        title: "About",
        nav_order: 20,
        body: `## About

This directory is maintained by hand. Every entry was checked from a clean Tor Browser.

Add a note about how readers can suggest a link.
`,
      },
    ],
  },
  {
    id: "docs",
    label: "Documentation",
    summary: "A guide with sections and a reference page.",
    accent: "#38bdf8",
    theme: "slate",
    pages: (name) => [
      {
        path: "/",
        title: "Overview",
        nav_order: 10,
        body: `# ${name} documentation

A small handbook for a tool or a project.

## Start here

1. Read the [getting started](/getting-started) page.
2. Keep the [reference](/reference) open.

## Status

| Area | State |
| --- | --- |
| Onion service | live |
| Search | none |
| Logs | none |
`,
      },
      {
        path: "/getting-started",
        title: "Getting started",
        nav_order: 20,
        body: `## Getting started

Explain the first five minutes. Use short steps.

1. Open Tor Browser.
2. Paste the onion address.
3. Wait for the page to load; the first request can take a few seconds.
`,
      },
      {
        path: "/reference",
        title: "Reference",
        nav_order: 30,
        body: `## Reference

Document the details here: options, limits and error messages.

\`\`\`
option      value
--------    -----------------
address     this onion service
transport   Tor, port 80
scripts     blocked on published pages
\`\`\`
`,
      },
    ],
  },
];

export function templateById(id: string): SiteTemplate {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0]!;
}
