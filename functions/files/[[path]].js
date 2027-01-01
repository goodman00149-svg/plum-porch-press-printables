// Plum Porch Press download tracking.
// Runs on every GET under /files/ on Cloudflare Pages. Serves the file as
// usual and records one event per download in the DOWNLOADS KV namespace:
// file name, time (UTC), and referrer. No cookies, no visitor data stored.
// Each event is stored under its own unique key ("evt:<time>:<random>"),
// so there is no cap and no read-modify-write race between downloads.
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
      const key = "evt:" + event.t + ":" + crypto.randomUUID();
      context.waitUntil(context.env.DOWNLOADS.put(key, JSON.stringify(event)));
    }
  } catch (e) {
    // Tracking must never break a download.
  }
  return response;
}
