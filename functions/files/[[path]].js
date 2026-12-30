// Plum Porch Press download tracking.
// Runs on every GET under /files/ on Cloudflare Pages. Serves the file as
// usual and records one event per download in the DOWNLOADS KV namespace:
// file name, time (UTC), and referrer. No cookies, no visitor data stored.
export async function onRequestGet(context) {
  const response = await context.next();
  try {
    const url = new URL(context.request.url);
    const file = decodeURIComponent(url.pathname.split("/").pop() || "");
    if (file && context.env.DOWNLOADS) {
      const event = {
        f: file,
        t: new Date().toISOString(),
        r: context.request.headers.get("referer") || ""
      };
      context.waitUntil((async () => {
        let events = [];
        try {
          const raw = await context.env.DOWNLOADS.get("events");
          events = raw ? JSON.parse(raw) : [];
          if (!Array.isArray(events)) events = [];
        } catch (e) { events = []; }
        events.push(event);
        if (events.length > 500) events = events.slice(events.length - 500);
        await context.env.DOWNLOADS.put("events", JSON.stringify(events));
      })());
    }
  } catch (e) {
    // Tracking must never break a download.
  }
  return response;
}
