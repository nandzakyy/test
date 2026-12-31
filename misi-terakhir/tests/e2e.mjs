// Full journey on a phone-sized screen. Needs the app running and Playwright:
//   npm run build && npm start -- -p 3100   then   node tests/e2e.mjs
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const URL_ = process.env.BASE_URL ?? "http://localhost:3100";
const OUT = process.env.SHOTS;
if (OUT) mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const errors = [];
const passed = [];
const step = (n) => { passed.push(n); console.log("ok  ", n); };

async function phone(opts = {}) {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], acceptDownloads: true, permissions: ["microphone"], ...opts });
  // Tiles and searches are stubbed so the run doesn't depend on other people's servers.
  const px = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mM8c+bMfwAGfgLyK3n5/wAAAABJRU5ErkJggg==", "base64");
  await ctx.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ contentType: "image/png", body: px }));
  await ctx.route("https://nominatim.openstreetmap.org/**", (r) => r.fulfill({ json: [{ display_name: "Test Place, Surabaya", name: "Test Place", lat: "-7.2458", lon: "112.7378" }], headers: { "access-control-allow-origin": "*" } }));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${page.url()} ${m.text()}`); });
  await page.addInitScript(() => { navigator.canShare = undefined; navigator.share = undefined; });
  return { ctx, page };
}
const shot = async (page, name, fullPage = false) => {
  if (OUT) await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  // Not window.innerWidth: phones widen it to fit content that overflows.
  const over = (await page.evaluate(() => Math.max(document.documentElement.scrollWidth, window.innerWidth))) - page.viewportSize().width;
  assert.ok(over <= 0, `${name} scrolls sideways by ${over}px`);
};
const go = (page, path) => page.goto(URL_ + path);

// Test photos are drawn in the browser: there are no stock pictures in this project.
const maker = await (await browser.newContext()).newPage();
const jpg = async (name, a, b, w = 1800, h = 1400) => ({
  name, mimeType: "image/jpeg",
  buffer: Buffer.from(await maker.evaluate(([a, b, w, h]) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(255,255,255,.75)"; x.beginPath(); x.arc(w * 0.62, h * 0.4, h * 0.22, 0, 7); x.fill();
    return c.toDataURL("image/jpeg", 0.9).split(",")[1];
  }, [a, b, w, h]), "base64"),
});
const A = await jpg("a.jpg", "#d9643a", "#3b2a63");
const B = await jpg("b.jpg", "#2d8f8a", "#f0c75e");
const C = await jpg("c.jpg", "#7a3f8f", "#e98a9a", 1200, 1800);

// Ananda prepares the mission.
const an = await phone();
let p = an.page;
await go(p, "/ruang-sutradara");
const openBlock = (t) => p.locator("summary", { hasText: t }).click();
await openBlock("WhatsApp");
await p.getByLabel("Your WhatsApp number").fill("0812 3456 7890");
await p.getByLabel("Code at the end of your voice note").fill("Test Code");
await p.locator("details[open]").getByLabel("Hint after two wrong tries").fill("TEST HINT");
await openBlock("WhatsApp");
await openBlock("Google Maps");
await p.getByLabel("The place").fill("-7.2458, 112.7378");
await p.locator("details[open]").getByLabel("Answer", { exact: true }).fill("Test Place");
await openBlock("Google Maps");
await openBlock("Your side of the story");
await p.getByRole("button", { name: "Add an event" }).click();
await p.getByLabel("Event 1").fill("Test event");
await p.getByLabel("How you remember it").fill("ANANDA VERSION");
await p.getByText("3 missions ready").waitFor();
await p.getByRole("button", { name: "Make Zahra's invite link" }).click();
const invite = (await p.locator("p.select-all").textContent()).trim();
await p.getByAltText(/QR code/).waitFor();
await p.getByRole("button", { name: "This is Ananda's phone" }).click();
await shot(p, "director");
await go(p, "/surabaya");
await p.getByRole("button", { name: "Add a place" }).click();
await p.getByLabel("Find a place").fill("-7.30, 112.75");
await p.getByRole("button", { name: "Search" }).click();
await p.getByLabel("Name", { exact: true }).fill("Ananda place");
await p.getByRole("button", { name: "Scenic views" }).click();
await p.getByRole("button", { name: "Pin it" }).click();
await go(p, "/awards/best-food");
await p.locator('input[type="file"]').setInputFiles(B);
await p.getByLabel("Nominee title").fill("Other dish");
await p.getByRole("button", { name: "Present the award" }).click();
await p.getByRole("button", { name: "Take a bow" }).click({ timeout: 10000 });
await go(p, "/envelope");
await p.getByRole("button", { name: "Seal my envelope" }).click();
let dl = p.waitForEvent("download");
await p.getByRole("button", { name: /Send the envelope/ }).click();
const envA = await (await dl).path();
step("director's room builds an invite and an envelope");

// Zahra opens the invitation.
const za = await phone();
p = za.page;
await go(p, "/awards");
await p.getByRole("heading", { name: "This drawer is locked" }).waitFor();
step("locked chapters can't be opened by address");
await p.goto(invite);
await p.waitForTimeout(3300);
await shot(p, "invitation-running");
await p.getByRole("button", { name: "Accept the mission" }).waitFor({ timeout: 9000 });
await p.getByText("3 classified memories detected").waitFor();
assert.ok(!p.url().includes("#m="), "invite text stays in the address bar");
await shot(p, "invitation");
await p.getByRole("button", { name: "Accept the mission" }).click();
await p.waitForURL("**/hq");
await shot(p, "hq-start");
await p.getByRole("button", { name: /Memory archive/ }).click();
await p.getByText("Recover 2 more memories to open.").waitFor();
step("invitation leads to headquarters with locked drawers");

await go(p, "/missions/message");
const wa = await p.getByRole("link", { name: /Report on WhatsApp/ }).getAttribute("href");
assert.match(wa, /^https:\/\/wa\.me\/6281234567890\?text=Mission%2001/);
const code = p.getByLabel("Enter the code");
for (const wrong of ["nope", "still no"]) {
  await code.fill(wrong);
  await p.getByRole("button", { name: "Unlock this memory" }).click();
  await p.getByText("That isn't it").waitFor();
  await p.waitForTimeout(80);
}
await p.getByText("Hint: TEST HINT").waitFor();
await shot(p, "mission");
await code.fill("sebentar lagi");
await p.getByRole("button", { name: "Unlock this memory" }).click();
await p.getByText("most quoted sentence").waitFor();
await code.fill(" test-code ");
await p.getByRole("button", { name: "Unlock this memory" }).click();
await p.getByRole("status").filter({ hasText: "Recovered" }).waitFor();
await go(p, "/missions/location");
assert.match(await p.getByRole("link", { name: /Follow the coordinates/ }).getAttribute("href"), /query=-7\.2458,112\.7378$/);
await p.getByLabel("Enter the code").fill("TEST PLACE");
await p.getByRole("button", { name: "Unlock this memory" }).click();
await p.getByRole("status").filter({ hasText: "Recovered" }).waitFor();
await go(p, "/missions/gallery");
await p.getByRole("button", { name: "A memorable meal" }).click();
const [chooser] = await Promise.all([p.waitForEvent("filechooser"), p.getByText("Search my gallery").click()]);
await chooser.setFiles(A);
await p.getByAltText("The photo you chose").waitFor();
await p.getByRole("button", { name: "Remove this photo" }).click();
await p.locator('input[type="file"]').setInputFiles({ name: "x.heic", mimeType: "image/heic", buffer: Buffer.from("not a photo") });
await p.getByText("couldn't be opened").waitFor();
await p.locator('input[type="file"]').setInputFiles(A);
await p.getByLabel("What's the story behind it?").fill("Test story");
await p.getByRole("button", { name: "File it as evidence" }).click();
await p.getByRole("status").filter({ hasText: "Recovered" }).waitFor();
step("missions check answers, give hints and open the photo picker");

await go(p, "/missions");
await shot(p, "missions", true);
await p.getByRole("link", { name: /The twin key/ }).click();
await an.page.goto(`${URL_}/ruang-sutradara`);
const live = (await an.page.locator("p.text-7xl").textContent()).trim();
await p.getByLabel("The four digits").fill(live);
await p.getByRole("button", { name: "Unlock this memory" }).click();
await p.getByText("only opens with your voice").waitFor();
step("the live code on Ananda's phone opens Zahra's hidden mission");

await go(p, "/archive");
assert.equal(await p.getByText("ANANDA VERSION").count(), 0);
await p.getByRole("button", { name: "Write my version" }).first().click();
await p.getByLabel("What do you remember?").fill("ZAHRA VERSION");
await p.locator('dialog input[type="file"]').setInputFiles([A, C]);
await p.getByLabel("Caption for photo 2").fill("second");
await p.getByRole("button", { name: "Move photo 2 earlier" }).click();
assert.equal(await p.getByLabel("Caption for photo 1").inputValue(), "second");
await p.getByRole("button", { name: "Record a voice note" }).click();
await p.waitForTimeout(1300);
await p.getByRole("button", { name: /Stop at/ }).click();
await p.locator("dialog audio").waitFor();
await shot(p, "archive-composer");
await p.getByRole("button", { name: "Put it in the archive" }).click();
await p.getByText("ANANDA VERSION").waitFor();
const print = p.locator(".print").first();
await print.scrollIntoViewIfNeeded();
const box = await print.boundingBox();
await p.mouse.move(box.x + 40, box.y + 40);
await p.mouse.down();
await p.waitForTimeout(1700);
await p.mouse.up();
assert.equal(await print.getAttribute("data-state"), "done");
await shot(p, "archive");
step("archive reveals the other version only after hers, and photos develop");

await go(p, "/awards");
await shot(p, "awards");
const present = async (id, files, title, why) => {
  await go(p, `/awards/${id}`);
  await p.locator('input[type="file"]').setInputFiles(files);
  await p.getByLabel("Nominee title").first().fill(title);
  if (files.length > 1) {
    await p.getByLabel("Nominee title").nth(1).fill("Runner-up");
    await p.getByRole("button", { name: "Crown this one" }).first().click();
  }
  await p.getByLabel(/Why this one/).fill(why);
  if (id === "best-food") await shot(p, "ballot", true);
  await p.getByRole("button", { name: "Present the award" }).click();
  await p.getByText("And the award goes to").waitFor();
  await p.getByRole("button", { name: "Take a bow" }).waitFor({ timeout: 10000 });
  await p.waitForTimeout(1700);
  await shot(p, `reveal-${id}`);
  await p.getByRole("button", { name: "Take a bow" }).click();
};
await present("best-food", [A, B], "Test dish", "Test reason");
dl = p.waitForEvent("download");
await p.getByRole("button", { name: "Share the certificate" }).click();
await (await dl).saveAs(`${OUT ?? "/tmp"}/certificate.jpg`);
await present("date-spot", [B], "Test spot", "Test reason");
await present("funniest", [C], "Test moment", "Test reason");
await present("romantic", [C], "Test evening", "Test reason");
await go(p, "/awards/sebentar");
await p.getByRole("button", { name: "Nominate without a photo" }).click();
await p.getByLabel("Nominee title").fill("Test person");
await p.getByRole("button", { name: "Present the award" }).click();
await p.getByRole("button", { name: "Take a bow" }).click({ timeout: 10000 });
await p.reload();
await p.getByRole("heading", { name: "Test person" }).waitFor();
step("awards run from gallery to certificate and survive a refresh");

await go(p, "/envelope");
await p.locator('input[type="file"]').setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
await p.getByText("isn't an envelope").waitFor();
await p.locator('input[type="file"]').setInputFiles(envA);
await p.getByText("Ananda's envelope is open").waitFor();
await go(p, "/hall");
await p.getByText("The jury is split").waitFor();
await p.getByText("You two agreed on 0 of 1.").waitFor();
await p.getByRole("button", { name: "Bind it into a PDF" }).click();
dl = p.waitForEvent("download");
await p.getByRole("button", { name: "Save or share the PDF" }).click({ timeout: 30000 });
await (await dl).saveAs(`${OUT ?? "/tmp"}/hall.pdf`);
await shot(p, "hall");
step("envelopes merge both juries, and the PDF is produced");

await go(p, "/surabaya");
await p.getByRole("button", { name: "I want this too" }).click();
await p.getByRole("button", { name: "Add a place" }).click();
await p.getByLabel("Find a place").fill("test place");
await p.getByRole("button", { name: "Search" }).click();
await p.getByRole("button", { name: /Test Place, Surabaya/ }).click();
await p.getByRole("button", { name: "Sunset & night" }).click();
await p.locator('dialog input[type="file"]').setInputFiles(B);
await p.getByAltText("Reference photo").waitFor();
await p.getByRole("button", { name: "Pin it" }).click();
await p.locator(".pin-both").waitFor();
await p.locator(".pin-zahra").waitFor();
await p.getByRole("group", { name: undefined }).first().waitFor();
await p.locator("section", { hasText: "Our dream itinerary" }).getByRole("button", { name: "Test Place" }).click();
await p.locator("section", { hasText: "Our dream itinerary" }).getByRole("button", { name: "Ananda place" }).click();
await p.getByRole("button", { name: "Suggest a sensible order" }).click();
const dir = await p.getByRole("link", { name: "Get directions" }).getAttribute("href");
assert.ok(dir.includes("origin=-7.3%2C112.75") && dir.includes("destination=-7.2458"), dir);
await p.getByRole("button", { name: "Somewhere unexpected" }).click();
await p.getByLabel("Describe the photo").fill("Test concept");
await p.getByLabel(/Dear Zahra/).fill("Test postcard");
await p.reload();
assert.equal(await p.getByLabel(/Dear Zahra/).inputValue(), "Test postcard");
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(700);
await shot(p, "surabaya");
await shot(p, "surabaya-full", true);
step("Surabaya: search, pins for both people, itinerary, postcard");

await go(p, "/hq");
const num = p.getByRole("button", { name: /Hold to slip the calendar/ });
const nb = await num.boundingBox();
await p.mouse.move(nb.x + 80, nb.y + 60);
await p.mouse.down();
await p.waitForTimeout(1600);
await p.mouse.up();
await p.getByRole("heading", { name: "The day machine" }).waitFor();
await shot(p, "day-machine");
await p.keyboard.press("Escape");
const st = p.getByRole("button", { name: /^Agent/ });
for (let i = 0; i < 7; i++) await st.click();
await p.getByText("You kept stamping").waitFor();
await p.getByRole("button", { name: "Close" }).click();
await p.waitForTimeout(300);
await shot(p, "hq-open", true);
step("hidden discoveries work");

// The finale, two seconds before midnight in Jakarta.
const state = await za.ctx.storageState({ indexedDB: true });
const mid = await phone({ storageState: state });
p = mid.page;
await p.clock.install({ time: new Date("2026-12-31T16:59:50Z") });
await go(p, "/finale");
await p.getByText("Don't look away.").waitFor();
await shot(p, "finale-countdown");
await p.clock.runFor(12000);
await p.getByRole("heading", { name: "It's time. Pull the page down." }).waitFor();
step("the page comes loose at 00:00 Asia/Jakarta");

p = za.page;
await p.clock.setFixedTime(new Date("2026-12-31T14:00:00Z"));
await go(p, "/finale");
await p.getByRole("timer").waitFor();
await shot(p, "finale-wait");
const hold = p.getByRole("button", { name: /Hold for three seconds/ });
const hb = await hold.boundingBox();
await p.mouse.move(hb.x + 30, hb.y + 20);
await p.mouse.down();
await p.waitForTimeout(3300);
await p.mouse.up();
await p.getByRole("button", { name: "Tear off the page" }).waitFor();
await p.waitForTimeout(400);
const lf = await p.locator(".leaf").last().boundingBox();
await p.mouse.move(lf.x + 150, lf.y + 120);
await p.mouse.down();
for (let i = 1; i <= 12; i++) await p.mouse.move(lf.x + 150 + i * 4, lf.y + 120 + i * 20);
await shot(p, "finale-tear");
await p.mouse.up();
await p.getByRole("heading", { name: "Selamat tahun baru." }).waitFor({ timeout: 6000 });
await p.getByText("“Test dish”").waitFor();
await p.waitForTimeout(900);
await shot(p, "finale-morning");
await p.getByRole("button", { name: /Turn it over/ }).click();
await p.getByLabel("Maret").click();
await p.getByLabel(/In Maret 2027/).fill("Test wish");
await p.waitForTimeout(900);
await shot(p, "finale-full", true);
await p.reload();
await p.getByRole("heading", { name: "Selamat tahun baru." }).waitFor();
await p.getByRole("button", { name: "Tear the page again" }).click();
await p.getByRole("button", { name: "Tear off the page" }).click();
await p.getByRole("heading", { name: "Selamat tahun baru." }).waitFor({ timeout: 6000 });
step("finale opens early, tears by hand, quotes her choices and replays");

// Every room on a small phone and in landscape, side by side to save time.
// Same browser context, because a copied one loses the stored photos.
await Promise.all([["small", { width: 320, height: 568 }], ["landscape", { width: 780, height: 360 }]].map(async ([name, viewport]) => {
  const page = await za.ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
  await page.setViewportSize(viewport);
  for (const path of ["/", "/hq", "/missions", "/missions/gallery", "/archive", "/awards", "/awards/best-food", "/awards/wfo", "/hall", "/surabaya", "/finale", "/envelope", "/ruang-sutradara"]) {
    await go(page, path);
    await page.waitForTimeout(250);
    await shot(page, `${name}${path.replaceAll("/", "-")}`);
  }
  await page.close();
}));
step("no sideways scrolling at 320 px or in landscape");

const calm = await phone({ reducedMotion: "reduce" });
await calm.page.goto(URL_);
await calm.page.getByRole("button", { name: "Accept the mission" }).waitFor({ timeout: 1500 });
step("reduced motion skips the opening sequence");

await browser.close();
assert.deepEqual(errors, [], "browser errors");
console.log(`\n${passed.length} checks passed, no browser errors`);
