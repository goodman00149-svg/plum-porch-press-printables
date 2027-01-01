// Plum Porch Press download stats page.
// Open https://plumporchpress.pages.dev/stats?key=<STATS_KEY> to view.
// STATS_KEY is a secret environment variable on the Pages project.
// Without the correct key this returns 404.
//
// Events are stored one per KV key ("evt:<time>:<suffix>") in the
// DOWNLOADS namespace. This page lists all of them (paginated), so the
// history is never truncated and never lost to a write race.
// One-time migration: /stats?key=<STATS_KEY>&migrate=1 copies the old
// "events" array (kept in KV as a backup) into per-event keys. The
// migration keys are deterministic, so re-running it is harmless.
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

async function listEventKeys(kv) {
  const names = [];
  let cursor = undefined;
  do {
    const page = await kv.list({ prefix: "evt:", cursor: cursor, limit: 1000 });
    for (const k of page.keys) names.push(k.name);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return names;
}

async function readEvents(kv) {
  const names = await listEventKeys(kv);
  const events = [];
  const batchSize = 50;
  for (let i = 0; i < names.length; i += batchSize) {
    const batch = names.slice(i, i + batchSize);
    const values = await Promise.all(batch.map(function (n) { return kv.get(n); }));
    for (const raw of values) {
      if (!raw) continue;
      try {
        const e = JSON.parse(raw);
        if (e && e.f && e.t) events.push(e);
      } catch (err) { /* skip unreadable value */ }
    }
  }
  events.sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; });
  return events;
}

async function migrate(kv) {
  let old = [];
  try {
    const raw = await kv.get("events");
    old = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(old)) old = [];
  } catch (e) { old = []; }
  let written = 0;
  for (let i = 0; i < old.length; i++) {
    const e = old[i];
    if (!e || !e.f || !e.t) continue;
    const key = "evt:" + e.t + ":mig-" + i;
    await kv.put(key, JSON.stringify({ f: e.f, t: e.t, r: e.r || "" }));
    written++;
  }
  return written;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  if (!context.env.STATS_KEY || url.searchParams.get("key") !== context.env.STATS_KEY) {
    return new Response("Not found", { status: 404 });
  }
  const kv = context.env.DOWNLOADS;

  let note = "";
  if (url.searchParams.get("migrate") === "1") {
    const written = await migrate(kv);
    note = "<p>Migration ran: " + written + " events copied from the old array into per-event keys.</p>";
  }

  const events = await readEvents(kv);

  const counts = {};
  for (const e of events) counts[e.f] = (counts[e.f] || 0) + 1;
  const files = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
  const recent = events.slice(-50).reverse();

  let rows = "";
  for (const f of files) {
    rows += "<tr><td>" + esc(f) + "</td><td>" + counts[f] + "</td></tr>";
  }
  let evRows = "";
  for (const e of recent) {
    evRows += "<tr><td>" + esc(e.t) + "</td><td>" + esc(e.f) + "</td><td>" + esc(e.r || "") + "</td></tr>";
  }

  const html = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
    "<title>Plum Porch Press downloads</title>" +
    "<style>body{font-family:system-ui,sans-serif;margin:24px;color:#2b2b2b}" +
    "table{border-collapse:collapse;margin:12px 0}td,th{border:1px solid #ccc;padding:6px 10px;text-align:left}" +
    "h1{font-size:22px}h2{font-size:17px;margin-top:28px}</style></head><body>" +
    "<h1>Downloads: " + events.length + " total</h1>" + note +
    "<h2>By file</h2><table><tr><th>File</th><th>Downloads</th></tr>" + rows + "</table>" +
    "<h2>Most recent (times are UTC)</h2><table><tr><th>Time</th><th>File</th><th>Referrer</th></tr>" + evRows + "</table>" +
    "</body></html>";

  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
