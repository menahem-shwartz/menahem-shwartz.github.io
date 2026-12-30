// המדף שלי: חיפוש ספרים בעברית. קורא דפים ציבוריים של "עברית", "אינדיבוק" ו"צומת ספרים" ואת הקטלוג הפתוח (SRU) של
// הספרייה הלאומית, ולא נוגע בבסיס הנתונים.
//   ?q=שם ספר או ISBN   חיפוש. מספר העמודים מגיע מאינדיבוק או מהספרייה הלאומית
//   ?lib=שם, סופר או שניהם   חיפוש חופשי בקטלוג הספרייה הלאומית, שיש בו כמעט כל ספר שיצא בארץ. בלי כריכות
//   ?pages=שם|סופר|עמודים ביומן   מהדורות הספר בספרייה הלאומית. אפשר כמה ספרים, מופרדים בירידת שורה
//   ?covers=שם|סופר   כריכות, בהתאמה סלחנית לכתיב
//   ?url=...     פרטי ספר מתוך קישור לדף ספר
//   ?img=...     תמונת כריכה, כדי שהאפליקציה תוכל לשמור אותה במכשיר
const SITES = [
  { map: "https://www.e-vrit.co.il/sitemaps/product/sitemap/0.xml", max: 6 },
  { map: "https://indiebook.co.il/sitemap.xml", max: 4 },
  { map: "https://www.booknet.co.il/images_sitemap.xml", max: 4 },
];
const PAGE = /^https:\/\/(?:www\.)?(?:e-vrit\.co\.il\/product\/\d+|indiebook\.co\.il\/shop\/[^\/]|booknet\.co\.il\/(?:מוצרים|%D7%9E%D7%95%D7%A6%D7%A8%D7%99%D7%9D)\/[^\/])/i;
const ORIGINS = ["https://menahem-shwartz.github.io"];
const UA = { "User-Agent": "MyShelf/1.0 (personal reading log; +https://menahem-shwartz.github.io/books)" };
type Item = { url: string; n: string; b?: string };
const index = SITES.map(() => ({ items: [] as Item[], at: 0 }));

export const norm = (s: string) => s.normalize("NFKD").replace(/[\u0591-\u05C7]/g, "").toLowerCase().replace(/["'`׳״’‘”“]/g, "").replace(/[^0-9a-z\u05D0-\u05EA]+/g, " ").trim();
const ent = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

export function meta(html: string, key: string) {
  for (const t of html.match(/<meta\b[^>]*>/gi) || []) {
    if (new RegExp(`(?:property|name)=["']${key}["']`, "i").test(t)) return ent((t.match(/content="([^"]*)"/i) || t.match(/content='([^']*)'/i) || [])[1] || "");
  }
  return "";
}
// צומת ספרים: הסופר הוא הקישור הראשון לדף מחבר אחרי הכותרת, והתמונה לפי המק"ט שבסוף הכתובת
function parseBooknet(html: string, url: string) {
  const at = html.search(/<h1\b/i), body = html.slice(Math.max(0, at)), txt = (x = "") => ent(x.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const path = (tag: string) => { const h = ent((tag.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i) || []).slice(1).find(Boolean) || ""); try { return decodeURIComponent(h); } catch { return h; } };
  const links = [...body.slice(0, 60000).matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a>/gi)].map((m) => ({ p: path(m[1]), t: txt(m[2]) || ent((m[1].match(/title="([^"]*)"/i) || [])[1] || "") }));
  const link = (dir: string) => links.filter((l) => l.t && l.p.includes("/" + dir + "/")).map((l) => l.t);
  const sku = (url.match(/-(\d{6,14})$/) || [])[1] || "", year = +((txt(body.slice(0, 20000)).match(/שנת הוצאה\s*:?\s*\D{0,6}(?:\d{1,2}\s+)?(\d{4})/) || [])[1] || 0);
  return { title: txt((body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]), author: link("מחברים")[0] || "", pages: 0, year, category: link("קטגוריות").slice(0, 3).join(", ").slice(0, 200),
    cover: sku ? `https://www.booknet.co.il/Images/Site/Products/${sku}.jpg` : "", url, source: "צומת ספרים" };
}
export function parseBook(html: string, url: string) {
  if (/booknet\.co\.il/.test(url)) return parseBooknet(html, url);
  const full = meta(html, "og:title").replace(/\s*\|\s*(?:עברית|אינדיבוק).*$/, "").trim();
  const alt = meta(html, "og:image:alt").trim();
  const indie = /indiebook\.co\.il/.test(url), by = full.lastIndexOf(" מאת ");
  let title = alt && full.startsWith(alt) ? alt : "", author = "";
  if (indie && by > 0) { title = full.slice(0, by).trim(); author = full.slice(by + 5).trim(); }
  else if (title) author = full.slice(title.length).replace(/^\s*-\s*/, "");
  else { const i = full.lastIndexOf(" - "); title = i > 0 ? full.slice(0, i) : full; author = i > 0 ? full.slice(i + 3) : ""; }
  const text = ent(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
  const pages = +((text.match(/(?:מס['׳’]?|מספר)\s*עמודים\s*:?\s*(\d{1,5})/) || [])[1] || 0);
  const year = +((text.match(/(?:תאריך|שנת) הוצאה\s*:?\s*(?:[א-ת]+\s+)?(\d{4})/) || [])[1] || 0);
  // הקטגוריה של הספר באתר ("עמוד הבית > פרוזה מקור > שם הספר"), כהצעה לז'אנר
  const crumbs = [...(html.match(/"@type":"BreadcrumbList"[\s\S]*?<\/script>/) || [""])[0].matchAll(/"name":"((?:[^"\\]|\\.)*)"/g)].map((m) => ent(m[1].replace(/\\"/g, '"')));
  const category = crumbs.slice(1).filter((c) => norm(c) !== norm(title)).join(", ").slice(0, 200);
  return { title, author, pages, year, category, cover: meta(html, "og:image"), url, source: indie ? "אינדיבוק" : "עברית" };
}
export function parseSitemap(xml: string): Item[] {
  const out: Item[] = [];
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+\/(?:product\/\d+|shop)\/[^<\s]+)\s*<\/loc>/g)) {
    if (/booknet\.co\.il/.test(m[1])) continue;
    try { const u = ent(m[1]); out.push({ url: u, n: norm(decodeURIComponent(u.split("/").pop()!)) }); } catch { /* כתובת פגומה */ }
  }
  // מפת התמונות של צומת ספרים: כתובת, תמונה ושם
  for (const m of xml.matchAll(/<loc>\s*(https:\/\/www\.booknet\.co\.il\/[^<\s]+-\d{6,14})\s*<\/loc>[\s\S]*?<image:title>([^<]*)<\/image:title>/g)) if (/[\u05d0-\u05ea]/.test(m[2])) out.push({ url: ent(m[1]), n: norm(ent(ent(m[2]))) });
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
const get = async (u: string, ms = 12000) => {
  const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error("site " + r.status);
  return r;
};
async function loadIndex(i: number) {
  const x = index[i];
  if (!x.items.length || Date.now() - x.at > 864e5) {
    const next = parseSitemap(await (await get(SITES[i].map, 30000)).text());
    if (next.length) { x.items = next; x.at = Date.now(); }
  }
  return x.items;
}
const book = async (u: string) => parseBook(await (await get(u)).text(), u);
type Book = ReturnType<typeof parseBook>;
const bare = (t: string) => norm(t).replace(/ \d+$/, "");
const words = (t: string) => norm(t).split(" ").filter((w) => w.length > 2);
// אותו ספר בשני האתרים: משלימים את מה שחסר ומציגים פעם אחת
export function merge(list: Book[]) {
  const out: Book[] = [];
  for (const b of list) {
    const same = out.find((x) => bare(x.title) === bare(b.title) && words(x.author).some((w) => words(b.author).includes(w)));
    if (!same) out.push({ ...b });
    else { same.pages ||= b.pages; same.year ||= b.year; same.cover ||= b.cover; same.category ||= b.category; }
  }
  return out;
}

/* ---------- הספרייה הלאומית ---------- */
export type Edition = { title: string; author: string; pages: number; year: number; publisher: string; isbn: string };
const tidy = (t: string) => t.replace(/[\s\/:;,.=]+$/, "").trim();
const sub = (field: string, code: string) => { const m = field.match(new RegExp(`<subfield code="${code}">([\\s\\S]*?)</subfield>`)); return m ? ent(m[1]).trim() : ""; };
export function pagesOf(extent: string) {
  if (/כרכים|volumes|v\./i.test(extent) && !/עמ|pages|p\./i.test(extent)) return 0;
  const n = (extent.match(/\d+/g) || []).map(Number).filter((x) => x >= 16 && x <= 3000);
  return n.length ? Math.max(...n) : 0;
}
export function parseMarc(xml: string) {
  return xml.split(/<recordData>/).slice(1).map((rec) => {
    const f = (tag: string) => [...rec.matchAll(new RegExp(`<datafield[^>]*tag="${tag}"[^>]*>([\\s\\S]*?)</datafield>`, "g"))].map((m) => m[1]);
    const t = f("245")[0] || "", pub = [...f("264"), ...f("260")][0] || "", main = tidy(sub(t, "a")), rest = tidy(sub(t, "b"));
    const people = [...f("100"), ...f("700")].map((x) => sub(x, "a")).join(" ") + " " + sub(t, "c");
    const leader = (rec.match(/<leader>([\s\S]*?)<\/leader>/) || [])[1] || "";
    return { main, rest, people, book: leader.slice(6, 8) === "am", by: tidy(sub(t, "c").split(/[;\/]/)[0]), extent: f("300").map((x) => sub(x, "a")).join(" "),
      year: +((sub(pub, "c").match(/(?:1[89]|20)\d\d/) || [])[0] || (rec.match(/tag="008">.{7}(\d{4})/) || [])[1] || 0), publisher: tidy(sub(pub, "b")), isbn: (f("020").map((x) => sub(x, "a").replace(/[^\dX]/g, "")).find((x) => x.length > 9) || "") };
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
export async function editions(title: string, author: string): Promise<Edition[]> {
  const last = clean(author.split(",")[0]).split(" ").pop() || "", tries = [clean(title)], m = clean(mainPart(title));
  if (m !== tries[0] && m.length > 2) tries.push(m);
  for (const t of tries) for (const q of last ? [`alma.title="${t}" and alma.creator="${last}"`, `alma.title="${t}"`] : [`alma.title="${t}"`]) {
    const l = (await sru(q)).filter((r) => r.book && sameTitle(title, r) && samePerson(author, r.people)).map((r) => ({ title: r.main + (r.rest ? ": " + r.rest : ""), author: r.by, pages: pagesOf(r.extent), year: r.year, publisher: r.publisher, isbn: r.isbn })).filter((r) => r.pages);
    if (l.length) return l.sort((a, b) => b.year - a.year);
  }
  return [];
}
// איזו מהדורה: זו שקרובה למה שנרשם ביומן, אם יש כזאת. אחרת מספר העמודים השכיח, ובשוויון החדש יותר
export function pick(l: Edition[], logged = 0) {
  if (!l.length) return null;
  const near = logged && l.map((e) => ({ e, d: Math.abs(e.pages - logged) / e.pages })).sort((a, b) => a.d - b.d)[0];
  if (near && near.d <= 0.06) return near.e;
  const ok = l.filter((e) => e.pages >= logged * 0.94), from = ok.length ? ok : near ? [near.e] : l, n = (e: Edition) => from.filter((x) => Math.abs(x.pages - e.pages) <= 8).length;
  return [...from].sort((a, b) => n(b) - n(a) || b.year - a.year)[0];
}
// כריכות: ההתאמה סלחנית לכתיב, לכותרת משנה ולציון כרך, והסופר מאומת בדף הספר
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
export async function covers(title: string, author: string) {
  const seen: unknown[] = [];
  const r = await Promise.allSettled(SITES.map(async (_, i) => {
    const l = near(await loadIndex(i), title, author ? 4 : 2).filter((x) => author || (x.s > 3.5 && norm(title).includes(" ")));
    const b = await Promise.allSettled(l.map((x) => book(x.it.url)));
    seen[i] = { items: index[i].items.length, found: b.map((x, k) => x.status === "fulfilled" ? x.value.title + " / " + x.value.author : String(x.reason).slice(0, 80) + " " + decodeURIComponent(l[k].it.url).slice(-40)) };
    return b.flatMap((x) => x.status === "fulfilled" && x.value.cover && x.value.author && (!author || samePerson(author, x.value.author)) ? [x.value] : []);
  }));
  const down = r.map((x, i) => x.status === "rejected" ? new URL(SITES[i].map).hostname : "").filter(Boolean);
  return { books: r.flatMap((x) => x.status === "fulfilled" ? x.value : []), down, seen };
}
// חיפוש חופשי: קודם כל המילים בכותרת, ואחר כך בכל הרשומה (כדי לתפוס "שם הספר ושם הסופר"). מהדורות של אותו ספר מוצגות פעם אחת
export function libPick(recs: ReturnType<typeof parseMarc>, q: string, max = 12) {
  const qs = bones(q).split(" ").filter((x) => x.length > 1), out: { title: string; author: string; pages: number; year: number; publisher: string; isbn: string; s: number }[] = [];
  for (const r of recs) {
    if (!r.book || !r.main || !/[\u05d0-\u05ea]/.test(r.main) && /[\u05d0-\u05ea]/.test(q)) continue;
    const t = bones(r.main + " " + r.rest).split(" "), p = bones(r.people).split(" "), it = qs.filter((x) => t.some((y) => y === x || x.length > 2 && y.startsWith(x))).length, hit = qs.filter((x) => t.some((y) => y === x || x.length > 2 && y.startsWith(x)) || p.includes(x)).length;
    if (hit < qs.length - (qs.length > 2 ? 1 : 0) || !it && qs.length > 2) continue;
    const e = { title: r.rest && r.rest.length < 60 ? r.main + ": " + r.rest : r.main, author: r.by.replace(/^(?:מאת|כתב[הו]?)\s+/, ""), pages: pagesOf(r.extent), year: r.year, publisher: r.publisher, isbn: r.isbn, s: (bones(r.main) === bones(q) ? 10 : 0) + (hit - qs.length) * 5 + it / Math.max(1, t.length) * 4 + (r.year > 1900 ? (r.year - 1900) / 200 : 0) };
    const same = out.find((x) => bones(mainPart(x.title)) === bones(mainPart(e.title)) && samePerson(e.author || x.author, x.author));
    if (!same) out.push(e); else { same.s = Math.max(same.s, e.s); if (!same.pages || e.pages && e.year > same.year) Object.assign(same, { pages: e.pages || same.pages, year: e.year, publisher: e.publisher, isbn: e.isbn || same.isbn }); }
  }
  return out.sort((a, b) => b.s - a.s).slice(0, max).map(({ s: _s, ...b }) => ({ ...b, category: "", cover: "", url: "", source: "הספרייה הלאומית" }));
}
// שלושה חיפושים יחד: הביטוי המדויק בכותרת, כל המילים בכותרת בכל סדר, וכל המילים בכל הרשומה (שם הספר ושם הסופר)
async function library(q: string) {
  const t = clean(q), heb = /[\u05d0-\u05ea]/.test(t) ? " and alma.language=heb" : "", bk = " and alma.mms_material_type=BK" + heb;
  const r = await Promise.allSettled([sru(`alma.title="${t}"${bk}`, 20), sru(`alma.title all "${t}"${bk}`, 50), sru(`alma.all_for_ui all "${t}"${bk}`, 50)]);
  if (r.every((x) => x.status === "rejected")) throw new Error("library");
  return libPick(r.flatMap((x) => x.status === "fulfilled" ? x.value : []), q);
}
async function byIsbn(isbn: string) {
  const r = (await sru(`alma.isbn="${isbn}"`, 3)).find((x) => x.main); if (!r) return null;
  return { title: r.main, author: r.by, pages: pagesOf(r.extent), year: r.year, category: "", cover: "", url: "", source: "הספרייה הלאומית", publisher: r.publisher, isbn };
}

export async function handler(req: Request) {
  const o = req.headers.get("origin") || "";
  const h: Record<string, string> = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin", "Access-Control-Allow-Headers": "content-type" };
  const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...h, "Content-Type": "application/json; charset=utf-8", "Cache-Control": status === 200 ? "public, max-age=86400" : "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "GET") return json({ error: "method" }, 405);
  const p = new URL(req.url).searchParams;
  if (!ORIGINS.includes(o) && !(o === "" && (p.has("pages") || p.has("covers")))) return json({ error: "origin" }, 403);
  try {
    const q = (p.get("q") || "").slice(0, 120), url = p.get("url"), img = p.get("img");
    const cov = p.get("covers");
    if (cov) {
      const [t, a = ""] = cov.slice(0, 300).split("|"), c = await covers(t, a);
      return json(c, c.down.length ? 206 : 200);
    }
    const lib = (p.get("lib") || "").slice(0, 120).trim();
    if (lib) return json({ books: await library(lib) });
    const list = p.get("pages");
    if (list) {
      const rows = list.slice(0, 6000).split("\n").filter(Boolean).slice(0, 12).map((x) => x.split("|"));
      const out = await Promise.all(rows.map(async ([t, a = "", n = "0"]) => {
        try { const l = await editions(t.slice(0, 200), a.slice(0, 120)), best = pick(l, +n || 0); return { q: t, pages: best?.pages || 0, title: best?.title || "", author: best?.author || "", year: best?.year || 0, all: [...new Set(l.map((e) => e.pages))].slice(0, 8) }; }
        catch (e) { return { q: t, error: String((e as Error).message || e) }; }
      }));
      return json({ results: out }, out.some((x) => "error" in x) ? 206 : 200);
    }
    if (q && /^(97[89]\d{10}|\d{9}[\dXx])$/.test(q.replace(/[\s-]/g, ""))) {
      const b = await byIsbn(q.replace(/[\s-]/g, "")).catch(() => null); if (!b) return json({ books: [] });
      // הברקוד נותן שם ועמודים. הכריכה והקטגוריה מגיעות מהחנויות
      const shop = await Promise.allSettled(SITES.map(async (x, i) => Promise.all(search(await loadIndex(i), b.title, 3).map((h) => book(h.url)))));
      const same = merge(shop.flatMap((r) => r.status === "fulfilled" ? r.value : [])).find((x) => sameTitle(b.title, { main: x.title, rest: "" }) && samePerson(b.author, x.author));
      return json({ books: [{ ...b, author: same?.author || b.author, cover: same?.cover || "", category: same?.category || "", pages: b.pages || same?.pages || 0 }] });
    }
    if (q) {
      const found = await Promise.allSettled(SITES.map(async (x, i) => {
        const pages = await Promise.allSettled(search(await loadIndex(i), q, x.max).map((h) => book(h.url)));
        return pages.flatMap((r) => r.status === "fulfilled" && r.value.title ? [r.value] : []);
      }));
      if (found.every((r) => r.status === "rejected")) throw new Error("sources unavailable");
      const books = merge(found.flatMap((r) => r.status === "fulfilled" ? r.value : []));
      await Promise.allSettled(books.filter((b) => !b.pages && b.author).slice(0, 5).map(async (b) => { const e = pick(await editions(b.title, b.author)); if (e) { b.pages = e.pages; b.year ||= e.year; } }));
      return json({ books });
    }
    if (url) {
      const u = new URL(url), clean = u.origin + u.pathname;
      if (!PAGE.test(clean)) return json({ error: "unsupported" }, 400);
      return json({ books: [await book(clean)] });
    }
    if (img) {
      const u = new URL(img);
      if (u.protocol !== "https:" || !["images.e-vrit.co.il", "indiebook.co.il", "www.booknet.co.il", "cdn.booknet.co.il", "books.google.com"].includes(u.hostname)) return json({ error: "unsupported" }, 400);
      const r = await get(u.href), t = r.headers.get("content-type") || "";
      if (!t.startsWith("image/") || +(r.headers.get("content-length") || 0) > 6e6) return json({ error: "not image" }, 415);
      return new Response(r.body, { headers: { ...h, "Content-Type": t, "Cache-Control": "public, max-age=604800" } });
    }
    return json({ error: "missing query" }, 400);
  } catch (e) { return json({ error: String((e as Error).message || e) }, 502); }
}
if (typeof Deno !== "undefined") Deno.serve(handler);
