// אליפות המוחות · שליחת התראת Web Push לכל הטלפונים של המנהל.
// נקרא רק מבסיס הנתונים (טריגר על sessions), עם מפתח שנשמר בטבלה push_config.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("no", { status: 405 });
  const { data: cfgRows } = await db.from("push_config").select("k,v");
  const cfg = Object.fromEntries((cfgRows || []).map((r) => [r.k, r.v]));
  if (!cfg.notify_key || req.headers.get("x-notify-key") !== cfg.notify_key) return new Response("no", { status: 401 });

  const msg = await req.json().catch(() => ({}));
  const payload = JSON.stringify({
    title: String(msg.title || "אליפות המוחות").slice(0, 80),
    body: String(msg.body || "").slice(0, 240),
    tag: String(msg.tag || "").slice(0, 60),
    url: String(msg.url || "./admin.html").slice(0, 120),
  });

  const { data: subs } = await db.from("push_subs").select("endpoint,sub");
  let sent = 0, gone = 0;
  await Promise.all((subs || []).map(async (s) => {
    try {
      const d = webpush.generateRequestDetails(s.sub, payload, {
        vapidDetails: { subject: cfg.vapid_subject, publicKey: cfg.vapid_public, privateKey: cfg.vapid_private },
        TTL: 3600, urgency: "high",
      });
      const r = await fetch(d.endpoint, { method: d.method, headers: d.headers as Record<string, string>, body: d.body });
      if (r.status === 404 || r.status === 410) { gone++; await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
      else if (r.ok) sent++;
      else console.log("push failed", r.status, await r.text());
    } catch (e) { console.log("push error", String(e)); }
  }));
  return new Response(JSON.stringify({ sent, gone }), { headers: { "Content-Type": "application/json" } });
});
