// המדף שלי: חיפוש ספרים בעברית. קורא רק דפים ציבוריים של "עברית", ולא נוגע בבסיס הנתונים.
//   ?q=שם ספר    חיפוש לפי מפת האתר הציבורית
//   ?url=...     פרטי ספר מתוך קישור לדף ספר
//   ?img=...     תמונת כריכה, כדי שהאפליקציה תוכל לשמור אותה במכשיר
const SITE = "https://www.e-vrit.co.il";
const ORIGINS = ["https://menahem-shwartz.github.io"];
const UA = { "User-Agent": "MyShelf/1.0 (personal reading log; +https://menahem-shwartz.github.io/books)" };
type Item = { url: string; n: string };
let index: Item[] = [], indexAt = 0;

export const norm = (s: string) => s.normalize("NFKD").replace(/[\u0591-\u05C7]/g, "").toLowerCase().replace(/["'`׳״’‘”“]/g, "").replace(/[^0-9a-z\u05D0-\u05EA]+/g, " ").trim();
const ent = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

export function meta(html: string, key: string) {
  for (const t of html.match(/<meta\b[^>]*>/gi) || []) {
    if (new RegExp(`(?:property|name)=["']${key}["']`, "i").test(t)) return ent((t.match(/content="([^"]*)"/i) || t.match(/content='([^']*)'/i) || [])[1] || "");
  }
  return "";
}
export function parseBook(html: string, url: string) {
  const full = meta(html, "og:title").replace(/\s*\|\s*עברית.*$/, "").trim();
  const alt = meta(html, "og:image:alt").trim();
  let title = alt && full.startsWith(alt) ? alt : "", author = "";
  if (title) author = full.slice(title.length).replace(/^\s*-\s*/, "");
  else { const i = full.lastIndexOf(" - "); title = i > 0 ? full.slice(0, i) : full; author = i > 0 ? full.slice(i + 3) : ""; }
  const text = ent(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
  const pages = +((text.match(/מס['׳’]?\s*עמודים\s*:?\s*(\d{1,5})/) || [])[1] || 0);
  const year = +((text.match(/תאריך הוצאה\s*:?\s*(?:[א-ת]+\s+)?(\d{4})/) || [])[1] || 0);
  return { title, author, pages, year, cover: meta(html, "og:image"), url, source: "עברית" };
}
export function parseSitemap(xml: string): Item[] {
  const out: Item[] = [];
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+\/product\/\d+\/[^<\s]+)\s*<\/loc>/g)) {
    try { const u = ent(m[1]); out.push({ url: u, n: norm(decodeURIComponent(u.split("/").pop()!)) }); } catch { /* כתובת פגומה */ }
  }
  return out;
}
export function search(items: Item[], q: string, max = 6) {
  const nq = norm(q), qs = nq.split(" ").filter(Boolean);
  if (!qs.length) return [];
  return items.map((it) => {
    const w = it.n.split(" "), hit = qs.filter((x) => w.some((y) => y === x || (x.length > 2 && y.startsWith(x)))).length;
    let s = 0;
    if (it.n === nq) s = 100;
    else if (it.n.startsWith(nq)) s = 80 - Math.min(20, w.length - qs.length);
    else if ((" " + it.n + " ").includes(" " + nq + " ")) s = 60 - Math.min(20, w.length - qs.length);
    else if (hit === qs.length) s = 40 - Math.min(20, w.length - qs.length);
    // "שם הספר + שם הסופר": כל מילות הכותרת מופיעות בחיפוש
    else if (w.length > 0 && it.n.length > 2 && w.every((y) => qs.includes(y))) s = 20 + 10 * w.length / qs.length;
    return { it, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, max).map((x) => x.it);
}
const get = async (u: string) => {
  const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error("site " + r.status);
  return r;
};
async function loadIndex() {
  if (index.length && Date.now() - indexAt < 864e5) return index;
  const next = parseSitemap(await (await get(SITE + "/sitemaps/product/sitemap/0.xml")).text());
  if (next.length) { index = next; indexAt = Date.now(); }
  return index;
}
const book = async (u: string) => parseBook(await (await get(u)).text(), u);

export async function handler(req: Request) {
  const o = req.headers.get("origin") || "";
  const h: Record<string, string> = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin", "Access-Control-Allow-Headers": "content-type" };
  const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...h, "Content-Type": "application/json; charset=utf-8", "Cache-Control": status === 200 ? "public, max-age=86400" : "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "GET") return json({ error: "method" }, 405);
  if (!ORIGINS.includes(o)) return json({ error: "origin" }, 403);
  const p = new URL(req.url).searchParams;
  try {
    const q = (p.get("q") || "").slice(0, 120), url = p.get("url"), img = p.get("img");
    if (q) {
      const hits = search(await loadIndex(), q);
      const books = (await Promise.allSettled(hits.map((x) => book(x.url)))).flatMap((r) => r.status === "fulfilled" && r.value.title ? [r.value] : []);
      return json({ books });
    }
    if (url) {
      const u = new URL(url);
      if (u.protocol !== "https:" || !["www.e-vrit.co.il", "e-vrit.co.il"].includes(u.hostname) || !/^\/product\/\d+/i.test(u.pathname)) return json({ error: "unsupported" }, 400);
      return json({ books: [await book(SITE + u.pathname)] });
    }
    if (img) {
      const u = new URL(img);
      if (u.protocol !== "https:" || !["images.e-vrit.co.il", "books.google.com"].includes(u.hostname)) return json({ error: "unsupported" }, 400);
      const r = await get(u.href), t = r.headers.get("content-type") || "";
      if (!t.startsWith("image/") || +(r.headers.get("content-length") || 0) > 6e6) return json({ error: "not image" }, 415);
      return new Response(r.body, { headers: { ...h, "Content-Type": t, "Cache-Control": "public, max-age=604800" } });
    }
    return json({ error: "missing query" }, 400);
  } catch (e) { return json({ error: String((e as Error).message || e) }, 502); }
}
if (typeof Deno !== "undefined") Deno.serve(handler);
