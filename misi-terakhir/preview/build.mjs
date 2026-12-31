// Packs the app into static files for a private preview. Run after `npm run build`:
//   node preview/build.mjs [output folder]
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
const out = resolve(process.argv[2] ?? join(root, "out"));
const router = join(here, "shims/router.jsx");

// Things the preview host blocks. A pattern that no longer matches stops the build.
const SWAPS = {
  "ruang-sutradara/page.tsx": [[
    `<button className="btn mt-4 w-full" onClick={() => void make()}>Make Zahra&apos;s invite link</button>`,
    `<div className="panel mt-4 grid gap-4"><p>Invite links only work from the deployed site. Here you can open the invitation the way Zahra will see it.</p><button className="btn" onClick={async () => { s.patch({ role: "zahra", accepted: null, content: await sealDraft(d), hasContent: true }); window.location.hash = ""; }}>Open the invitation as Zahra</button></div>`,
  ]],
  "components/Voice.tsx": [[`typeof MediaRecorder === "undefined"`, `true`]],
  "lib/envelope.ts": [[
    `await (await fetch(url)).blob()`,
    `new Blob([Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0))], { type: url.slice(5, url.search(/[;,]/)) })`,
  ]],
};

rmSync(out, { recursive: true, force: true });
await build({
  configFile: false, root: here, logLevel: "warn", publicDir: false,
  define: { "process.env.NEXT_PUBLIC_UNLOCK_AT": JSON.stringify(process.env.NEXT_PUBLIC_UNLOCK_AT ?? ""), "process.env.NODE_ENV": '"production"' },
  resolve: { alias: [
    { find: /^next\/(link|navigation)$/, replacement: router },
    { find: "@/lib/share", replacement: join(here, "shims/share.js") },
    { find: "@", replacement: join(root, "src") },
  ] },
  plugins: [{
    name: "preview", enforce: "pre",
    load: (id) => (id.endsWith(".css") ? "" : null),
    transform(code, id) {
      const key = Object.keys(SWAPS).find((k) => id.endsWith(k));
      if (!key) return null;
      for (const [a, b] of SWAPS[key]) {
        if (!code.includes(a)) throw new Error(`${key} changed: update SWAPS`);
        code = code.replace(a, () => b);
      }
      return code;
    },
  }],
  build: { outDir: out, target: "es2020", chunkSizeWarningLimit: 4000,
    lib: { entry: join(here, "main.jsx"), formats: ["iife"], name: "MisiTerakhir", fileName: () => "app.js" } },
});

// Reuse the stylesheet and fonts Next already built.
const chunks = join(root, ".next/static/chunks");
const css = readdirSync(chunks).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(chunks, f), "utf8")).join("\n");
mkdirSync(join(out, "css"), { recursive: true });
writeFileSync(join(out, "css/app.css"), css);
cpSync(join(root, ".next/static/media"), join(out, "media"), { recursive: true, filter: (f) => !/\.\w+$/.test(f) || f.endsWith(".woff2") });
const fonts = [...new Set([...css.matchAll(/\.([\w-]+_variable)\s*\{/g)].map((m) => m[1]))].join(" ");
writeFileSync(join(out, "index.html"), `<!DOCTYPE html>
<html lang="en" class="${fonts}">
<head>
<meta charset="utf-8">
<title>Misi Terakhir 2026</title>
<meta name="claude:search" content="Private preview of a playful year-end adventure for two, set in a filing cabinet with a tear-off calendar. Solve missions, build a photo archive, vote in the 2026 Awards, pin Surabaya wishes and open the last page at midnight.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="css/app.css">
</head>
<body><div id="root" role="status">Opening the cabinet…</div><script src="app.js"></script></body>
</html>
`);
