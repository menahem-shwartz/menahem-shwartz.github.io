// המדף שלי: על מה הספר. נושאים מהקטלוג של הספרייה הלאומית, ותקציר מדף הספר ב"עברית". לא נוגע בבסיס הנתונים.
//   ?b=שם|סופר   אפשר כמה ספרים, מופרדים בירידת שורה
// פונקציות העזר זהות לאלה שב-book-lookup.
const MAP = "https://www.e-vrit.co.il/sitemaps/product/sitemap/0.xml";
const ORIGINS = ["https://menahem-shwartz.github.io"];
const UA = { "User-Agent": "MyShelf/1.0 (personal reading log; +https://menahem-shwartz.github.io/books)" };
type Item = { url: string; n: string; b?: string };
const index = { items: [] as Item[], at: 0 };
export const norm = (s: string) => s.normalize("NFKD").replace(/[\u0591-\u05C7]/g, "").toLowerCase().replace(/["'`׳״’‘”“]/g, "").replace(/[^0-9a-z\u05D0-\u05EA]+/g, " ").trim();
const ent = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

export function meta(html: string, key: string) {
  for (const t of html.match(/<meta\b[^>]*>/gi) || []) {
    if (new RegExp(`(?:property|name)=["']${key}["']`, "i").test(t)) return ent((t.match(/content="([^"]*)"/i) || t.match(/content='([^']*)'/i) || [])[1] || "");
  }
  return "";
}
export function parseSitemap(xml: string): Item[] {
  const out: Item[] = [];
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+\/product\/\d+\/[^<\s]+)\s*<\/loc>/g)) try { const u = ent(m[1]); out.push({ url: u, n: norm(decodeURIComponent(u.split("/").pop()!)) }); } catch { /* כתובת פגומה */ }
  return out;
}
const get = async (u: string, ms = 12000) => {
  const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error("site " + r.status);
  return r;
};
async function loadIndex() {
  if (!index.items.length || Date.now() - index.at > 864e5) { const next = parseSitemap(await (await get(MAP, 30000)).text()); if (next.length) { index.items = next; index.at = Date.now(); } }
  return index.items;
}
const tidy = (t: string) => t.replace(/[\s\/:;,.=]+$/, "").trim();
const sub = (field: string, code: string) => { const m = field.match(new RegExp(`<subfield code="${code}">([\\s\\S]*?)</subfield>`)); return m ? ent(m[1]).trim() : ""; };
const subs = (field: string) => [...field.matchAll(/<subfield code="([axyzvtbq])">([\s\S]*?)<\/subfield>/g)].map((m) => tidy(ent(m[2])));
export function parseMarc(xml: string) {
  return xml.split(/<recordData>/).slice(1).map((rec) => {
    const f = (tag: string) => [...rec.matchAll(new RegExp(`<datafield[^>]*tag="${tag}"[^>]*>([\\s\\S]*?)</datafield>`, "g"))].map((m) => m[1]);
    const t = f("245")[0] || "", people = [...f("100"), ...f("700")].map((x) => sub(x, "a")).join(" ") + " " + sub(t, "c");
    return { main: tidy(sub(t, "a")), rest: tidy(sub(t, "b")), people, book: ((rec.match(/<leader>([\s\S]*?)<\/leader>/) || [])[1] || "").slice(6, 8) === "am", note: f("520").map((x) => sub(x, "a")).join(" ").slice(0, 900),
      about: ["600", "610", "611", "630", "648", "650", "651", "653", "655"].flatMap((k) => f(k).map((x) => subs(x).join(" -- "))).filter(Boolean) };
  });
}
// השוואה סלחנית לכתיב מלא וחסר ("בולגקוב" ו"בולגאקוב")
const bones = (t: string) => norm(t).split(" ").map((w) => w.length > 2 ? w[0] + w.slice(1).replace(/[אוי]/g, "") : w).join(" ");
const mainPart = (t: string) => t.split(/\s*[:(]\s*|\s+[-–—]\s+/)[0];
export function sameTitle(a: string, m: { main: string; rest: string }) {
  const full = m.rest ? m.main + " " + m.rest : m.main, x = bones(a), xm = bones(mainPart(a)), y = bones(m.main), z = bones(full);
  if (x === y || x === z || (xm.length > 2 && (xm === y || xm === bones(mainPart(m.main))))) return true;
  return x.length > 7 && (z.startsWith(x + " ") || x.startsWith(y + " ") && y.length > 7);
}
export function samePerson(author: string, people: string) {
  const p = new Set(bones(people).split(" ")), w = bones(author.split(/[,&]| ו(?=[א-ת]+ )/)[0]).split(" ").filter((x) => x.length > 1);
  if (!w.length) return true;
  return p.has(w[w.length - 1]) || w.filter((x) => p.has(x)).length > 1;
}
const NLI = "https://nli.alma.exlibrisgroup.com/view/sru/972NNL_INST?version=1.2&operation=searchRetrieve&recordSchema=marcxml&maximumRecords=";
const clean = (t: string) => t.replace(/["“”״<>=\\\/()]/g, " ").replace(/\s+/g, " ").trim();
const sru = async (q: string, max = 30) => parseMarc(await (await get(NLI + max + "&query=" + encodeURIComponent(q))).text());
const noVol = (t: string) => t.replace(/[\s,:–-]+(?:(?:חלק|כרך)\s+\S+|[א-ו]['׳]?)$/, "");
export function near(items: Item[], title: string, max = 3) {
  const x = bones(title), y = bones(noVol(title)), m = bones(mainPart(noVol(title))), out: { it: Item; s: number }[] = [];
  for (const it of items) {
    if (it.n[0] !== x[0]) continue;
    const b = it.b ??= bones(it.n);
    const s = b === x ? 5 : b === y ? 4 : b === m && m.length > 2 ? 3 : (m.length > 3 && b.startsWith(m + " ")) ? 2 : (b.length > 5 && x.startsWith(b + " ")) ? 1 : 0;
    if (s) out.push({ it, s: s - b.length / 1000 });
  }
  return out.sort((a, b) => b.s - a.s).slice(0, max);
}
async function subjects(title: string, author: string) {
  const last = clean(author.split(",")[0]).split(" ").pop() || "", tries = [clean(title)], m = clean(mainPart(title)); if (m !== tries[0] && m.length > 2) tries.push(m);
  for (const t of tries) for (const q of last ? [`alma.title="${t}" and alma.creator="${last}"`, `alma.title="${t}"`] : [`alma.title="${t}"`]) {
    const l = (await sru(q, 15)).filter((r) => r.book && sameTitle(title, r) && samePerson(author, r.people)); if (l.length) return { about: [...new Set(l.flatMap((r) => r.about))].slice(0, 40), note: l.map((r) => r.note).sort((a, b) => b.length - a.length)[0] || "" };
  }
  return { about: [] as string[], note: "" };
}
// התקציר: התיאור המלא מהנתונים המובנים של הדף, ואם אין, מתיאור השיתוף
export function blurb(html: string) {
  const j = [...html.matchAll(/"description"\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => { try { return JSON.parse('"' + m[1] + '"') as string; } catch { return m[1]; } });
  return [...j, meta(html, "og:description"), meta(html, "description")].map((t) => ent(t.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()).sort((a, b) => b.length - a.length)[0] || "";
}
async function shop(title: string, author: string) {
  for (const x of near(await loadIndex(), title, 3)) { const html = await (await get(x.it.url)).text(), head = meta(html, "og:title"); if (author && !samePerson(author, head)) continue; const crumbs = [...(html.match(/"@type":"BreadcrumbList"[\s\S]*?<\/script>/) || [""])[0].matchAll(/"name":"((?:[^"\\]|\\.)*)"/g)].map((m) => ent(m[1])); return { text: blurb(html).slice(0, 1500), cat: crumbs.slice(1, -1).join(", ").slice(0, 200) }; }
  return { text: "", cat: "" };
}
export async function handler(req: Request) {
  const o = req.headers.get("origin") || "", h: Record<string, string> = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin", "Access-Control-Allow-Headers": "content-type" };
  const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...h, "Content-Type": "application/json; charset=utf-8", "Cache-Control": status === 200 ? "public, max-age=604800" : "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "GET") return json({ error: "method" }, 405);
  if (o && !ORIGINS.includes(o)) return json({ error: "origin" }, 403);
  const rows = (new URL(req.url).searchParams.get("b") || "").slice(0, 3000).split("\n").filter(Boolean).slice(0, 8).map((x) => x.split("|")); if (!rows.length) return json({ error: "missing query" }, 400);
  const out = await Promise.all(rows.map(async ([t, a = ""]) => {
    const [n, s] = await Promise.allSettled([subjects(t.slice(0, 200), a.slice(0, 120)), shop(t.slice(0, 200), a.slice(0, 120))]);
    return { q: t, about: n.status === "fulfilled" ? n.value.about : [], note: n.status === "fulfilled" ? n.value.note : "", text: s.status === "fulfilled" ? s.value.text : "", cat: s.status === "fulfilled" ? s.value.cat : "", bad: n.status === "rejected" && s.status === "rejected" };
  }));
  return json({ results: out }, out.some((x) => x.bad) ? 206 : 200);
}
if (typeof Deno !== "undefined") Deno.serve(handler);
