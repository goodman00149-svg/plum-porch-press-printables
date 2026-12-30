// Plum Porch Press download stats page.
// Open https://plumporchpress.pages.dev/stats?key=<STATS_KEY> to view.
// STATS_KEY is a secret environment variable on the Pages project.
// Without the correct key this returns 404.
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  if (!context.env.STATS_KEY || url.searchParams.get("key") !== context.env.STATS_KEY) {
    return new Response("Not found", { status: 404 });
  }
  let events = [];
  try {
    const raw = await context.env.DOWNLOADS.get("events");
    events = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(events)) events = [];
  } catch (e) { events = []; }

  const counts = {};
  for (const e of events) counts[e.f] = (counts[e.f] || 0) + 1;
  const files = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
  const recent = events.slice(-30).reverse();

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
    "<h1>Downloads: " + events.length + " total (last 500 kept)</h1>" +
    "<h2>By file</h2><table><tr><th>File</th><th>Downloads</th></tr>" + rows + "</table>" +
    "<h2>Most recent (times are UTC)</h2><table><tr><th>Time</th><th>File</th><th>Referrer</th></tr>" + evRows + "</table>" +
    "</body></html>";

  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
