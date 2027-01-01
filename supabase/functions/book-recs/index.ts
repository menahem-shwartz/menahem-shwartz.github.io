// המדף שלי: ספרים מומלצים מהקטלוג של הספרייה הלאומית. לא נוגע בבסיס הנתונים.
//   ?s=Holocaust, Jewish (1939-1945)   ספרים בעברית על הנושא. מדורגים לפי מספר המהדורות, ולפי מה שנמכר גם היום
//   ?by=שם הסופר                       ספרים של סופר בעברית
//   ?verify=קומיט&from=0&n=40         בדיקה של רשימת היסוד (canon.txt) מול הקטלוג
// פונקציות העזר זהות לאלה שב-book-about.
const MAP = "https://www.e-vrit.co.il/sitemaps/product/sitemap/0.xml";
const ORIGINS = ["https://menahem-shwartz.github.io"];
const UA = { "User-Agent": "MyShelf/1.0 (personal reading log; +https://menahem-shwartz.github.io/books)" };
type Item = { url: string; n: string; b?: string };
const index = { items: [] as Item[], at: 0 };
export const norm = (s: string) => s.normalize("NFKD").replace(/[\u0591-\u05C7]/g, "").toLowerCase().replace(/["'`׳״’‘”“]/g, "").replace(/[^0-9a-z\u05D0-\u05EA]+/g, " ").trim();
const ent = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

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
export function pagesOf(extent: string) {
  if (/כרכים|volumes|v\./i.test(extent) && !/עמ|pages|p\./i.test(extent)) return 0;
  const n = (extent.match(/\d+/g) || []).map(Number).filter((x) => x >= 16 && x <= 3000);
  return n.length ? Math.max(...n) : 0;
}
export function parseMarc(xml: string) {
  return xml.split(/<recordData>/).slice(1).map((rec) => {
    const f = (tag: string) => [...rec.matchAll(new RegExp(`<datafield[^>]*tag="${tag}"[^>]*>([\\s\\S]*?)</datafield>`, "g"))].map((m) => m[1]);
    const t = f("245")[0] || "", c8 = (rec.match(/tag="008">([^<]*)/) || [])[1] || "", pub = [...f("264"), ...f("260")][0] || "", by1 = f("100").map((x) => sub(x, "a"));
    return { main: tidy(sub(t, "a")), rest: tidy(sub(t, "b")), people: [...f("100"), ...f("700")].map((x) => sub(x, "a")).join(" ") + " " + sub(t, "c"), by: tidy(sub(t, "c").split(/[;\/]/)[0]).replace(/^(?:מאת|כתב[הו]?)[:\s]+/, ""), solo: by1.length > 0,
      book: ((rec.match(/<leader>([\s\S]*?)<\/leader>/) || [])[1] || "").slice(6, 8) === "am", lang: c8.slice(35, 38), lit: c8.slice(33, 34), young: /[abcdj]/.test(c8.slice(22, 23)), pages: pagesOf(f("300").map((x) => sub(x, "a")).join(" ")),
      year: +((sub(pub, "c").match(/(?:1[89]|20)\d\d/) || [])[0] || (c8.match(/^.{7}(\d{4})/) || [])[1] || 0), isbn: f("020").map((x) => sub(x, "a").replace(/[^\dX]/g, "")).find((x) => x.length > 9) || "",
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

type Rec = ReturnType<typeof parseMarc>[number];
const HEB = " and alma.mms_material_type=BK and alma.language=heb";
const isHeb = (r: Rec) => r.book && /[\u05d0-\u05ea]/.test(r.main) && (!r.lang.trim() || r.lang === "heb");
const LIT = (r: Rec) => /[1fjpdhc]/.test(r.lit) || r.about.some((a) => / -- Fiction|^Fiction|סיפורת|novels|Hebrew fiction/i.test(a)) ? 1 : 0;
// מהדורות שונות של אותו ספר הן שורה אחת
function group(recs: Rec[]) {
  const out: { title: string; author: string; pages: number; year: number; first: number; isbn: string; n: number; lit: number; about: string[] }[] = [];
  for (const r of recs) {
    const same = out.find((x) => bones(mainPart(x.title)) === bones(mainPart(r.main)) && samePerson(r.by || x.author, x.author));
    if (!same) { out.push({ title: r.main, author: r.by, pages: r.pages, year: r.year, first: r.year, isbn: r.isbn, n: 1, lit: LIT(r), about: r.about.slice(0, 12) }); continue; }
    same.n++; same.lit ||= LIT(r); if (r.year && r.year < same.first || !same.first) same.first = r.year; if (r.year > same.year) { same.year = r.year; same.pages = r.pages || same.pages; same.isbn = r.isbn || same.isbn; } if (!same.pages) same.pages = r.pages;
  }
  return out;
}
const DULL = /קטלוג|אנציקלופדיה|לקסיקון|ספר זיכרון|ספר זכרון|יזכור|חוברת|מדריך למורה|מקראה|יחידת לימוד|לבגרות|מבחר מאמרים|כנס|קובץ מאמרים|ביבליוגרפיה|דין וחשבון|דו״ח|דוח|עבודת גמר|עבודת דוקטור/;
async function topic(q: string, by: boolean) {
  const c = by ? `alma.creator all "${clean(q)}"${HEB}` : `alma.subjects all "${clean(q).replace(/[,\d-]+/g, " ").replace(/\s+/g, " ").trim()}"${HEB}`, now = new Date().getFullYear();
  const r = await Promise.allSettled([sru(c, 50), sru(c + " sortBy alma.main_pub_date/sort.descending", 50), loadIndex()]), recs = [r[0], r[1]].flatMap((x) => x.status === "fulfilled" ? x.value as Rec[] : []); if (r[0].status === "rejected" && r[1].status === "rejected") throw new Error("library");
  const items = r[2].status === "fulfilled" ? r[2].value as Item[] : [], ids = new Set<string>(), uniq = recs.filter((x) => { const k = x.main + x.year + x.by; if (ids.has(k)) return false; ids.add(k); return true; });
  return group(uniq.filter((x) => isHeb(x) && x.solo && !x.young && (!x.pages || x.pages >= 90) && !DULL.test(x.main + " " + x.rest))).map((b) => { const sale = near(items, b.title, 1).length ? 1 : 0; return { ...b, sale, s: Math.min(4, b.n) * 1.2 + sale * 3 + (b.year > now - 12 ? 1 : 0) }; })
    .filter((b) => by || b.sale || b.n > 1).sort((a, b) => b.s - a.s || b.year - a.year).slice(0, 30);
}
// בדיקה של רשימת היסוד. מה שלא נמצא חוזר עם השמות בעברית של אותו סופר, כדי לתקן
async function verify(sha: string, from: number, n: number) {
  const src = await (await get(`https://raw.githubusercontent.com/menahem-shwartz/menahem-shwartz.github.io/${sha}/supabase/functions/book-recs/canon.txt`)).text(), rows = src.split("\n").filter((x) => x && !/^[#*]/.test(x)).slice(from, from + n), out: string[] = [];
  let i = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (i < rows.length) { const k = i++, [t, a] = rows[k].split("|"), last = clean(a).split(" ").pop() || ""; try {
    let l: Rec[] = []; for (const q of [`alma.title="${clean(t)}" and alma.creator="${last}"${HEB}`, `alma.title all "${clean(t)}"${HEB}`]) { l = (await sru(q, 25)).filter((r) => isHeb(r) && sameTitle(t, r) && samePerson(a, r.people)); if (l.length) break; }
    if (l.length) { const g = group(l).sort((x, y) => y.n - x.n)[0]; out[k] = `${from + k},${g.pages},${g.first},${l.length}${g.lit ? "f" : ""}`; }
    else { const o = group((await sru(`alma.creator="${last}"${HEB}`, 40)).filter((r) => isHeb(r) && samePerson(a, r.people) && bones(r.people).includes(bones(a.split(" ")[0])))).sort((x, y) => y.n - x.n).slice(0, 5), w = (await sru(`alma.title="${clean(t)}"${HEB}`, 20)).filter((r) => isHeb(r) && sameTitle(t, r)).slice(0, 2); out[k] = `\n-${from + k}|${t}|${a}|${o.map((x) => x.title.slice(0, 40)).join(";")}|${w.map((x) => "T " + x.by.slice(0, 30)).join(";")}\n`; }
  } catch (e) { out[k] = `?${from + k}|${t}|${String(e).slice(0, 40)}`; } } }));
  return out.join(" ");
}
export async function handler(req: Request) {
  const o = req.headers.get("origin") || "", h: Record<string, string> = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin", "Access-Control-Allow-Headers": "content-type" };
  const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...h, "Content-Type": "application/json; charset=utf-8", "Cache-Control": status === 200 ? "public, max-age=604800" : "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "GET") return json({ error: "method" }, 405);
  if (o && !ORIGINS.includes(o)) return json({ error: "origin" }, 403);
  const p = new URL(req.url).searchParams, v = p.get("verify") || "";
  try {
    if (/^[0-9a-f]{40}$/.test(v)) return json(await verify(v, Math.max(0, +(p.get("from") || 0) || 0), Math.min(60, +(p.get("n") || 40) || 40)));
    const s = (p.get("s") || "").slice(0, 120), by = (p.get("by") || "").slice(0, 80); if (clean(s || by).length < 3) return json({ error: "missing query" }, 400);
    return json({ books: await topic(s || by, !s) });
  } catch { return json({ error: "source" }, 502); }
}
if (typeof Deno !== "undefined") Deno.serve(handler);
