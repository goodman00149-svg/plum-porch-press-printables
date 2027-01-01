// Plum Porch Press book click tracking.
// GET /go/<book> records one event in the DOWNLOADS KV namespace (same
// event shape as the download tracker) and redirects to the book's
// Amazon page. No cookies, no visitor data stored.
// Each event is stored under its own unique key ("evt:<time>:<random>"),
// so there is no cap and no read-modify-write race between clicks.
const BOOKS = {
  "road-trip": "https://www.amazon.com/dp/B0HY22Q7NY",
  "country-trails": "https://www.amazon.com/dp/B0HXMM82JV",
  "two-pencils": "https://www.amazon.com/dp/B0HY5JYD8T",
  "author-page": "https://www.amazon.com/author/plumporchpress"
};
export async function onRequestGet(context) {
  const book = context.params.book;
  const target = BOOKS[book];
  if (!target) {
    return Response.redirect(new URL("/", context.request.url).toString(), 302);
  }
  try {
    if (context.env.DOWNLOADS) {
      const event = {
        f: "click-" + book,
        t: new Date().toISOString(),
        r: context.request.headers.get("referer") || ""
      };
      const key = "evt:" + event.t + ":" + crypto.randomUUID();
      context.waitUntil(context.env.DOWNLOADS.put(key, JSON.stringify(event)));
    }
  } catch (e) {
    // Tracking must never break the redirect.
  }
  return Response.redirect(target, 302);
}
