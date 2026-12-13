const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const site = path.resolve(__dirname, "..", "medical-project", "site");
const html = fs.readFileSync(path.join(site, "index.html"), "utf8");
const deck = JSON.parse(html.match(/<script id="slides" type="application\/json">([\s\S]*?)<\/script>/)[1]);

test("the overview presents five outcomes and offers an optional full case", () => {
  assert.equal(deck.length, 9);
  assert.deepEqual(deck.map(s => s.chapter), [1,2,3,4,5,6,7,8,9]);
  const intro = deck[0];
  assert.ok(intro.seconds >= 15 && intro.seconds <= 30);
  assert.deepEqual([...intro.html.matchAll(/data-section="(\d+)"/g)].map(m => m[1]), ["2","4","5","6","7"]);
  assert.match(intro.html, /id="continueCase"/);
  assert.match(intro.caption, /Play the full case.*below/);
  assert.match(intro.html, /differential diagnosis based on the lab findings/);
  assert.match(intro.html, /treatment plan built from the clinic’s own rules/);
  assert.match(intro.html, /reading level, in their preferred language/);
  assert.match(deck[2].caption, /prototyped/);
  assert.equal((deck[4].html.match(/>Public article</g) || []).length, 3);
  assert.equal((deck[4].html.match(/class="publicRef" href="https:\/\//g) || []).length, 3);
});

test("the live presentation includes all recordings, captions and the closing invitation", () => {
  const recordings = new Set();
  for (const {src, caption, seconds} of deck) {
    assert.ok(src.startsWith("data:audio/mpeg;base64,"));
    assert.ok(Buffer.from(src.split(",")[1], "base64").length > 10000);
    recordings.add(src);
    assert.ok(seconds > 0 && caption.trim().length > 30);
  }
  assert.equal(recordings.size, deck.length);
  assert.match(deck[8].html, /What might I be missing/);
  assert.match(deck[8].html, /latest research and best practices/);
  assert.match(deck[8].html, /Please leave out patient details/);
  assert.match(deck[8].html, /data-presentation-cta/);
});

test("the public page keeps the email address in the separate direct contact file", () => {
  assert.ok(html.includes("https://www.upwork.com/freelancers/mikelottridge"));
  assert.ok(!/mailto:|@productmanagementresources\.pro|noindex/i.test(html));
  assert.ok(html.includes("./direct-contact.js"));
  assert.ok(!/<script\b[^>]*\bsrc=/i.test(html));
  const contact = fs.readFileSync(path.join(site, "direct-contact.js"), "utf8");
  assert.match(contact, /mailto:[^?"]+@productmanagementresources\.pro/);
});
