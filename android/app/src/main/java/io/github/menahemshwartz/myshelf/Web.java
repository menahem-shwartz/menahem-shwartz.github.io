package io.github.menahemshwartz.myshelf;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** קובצי האפליקציה: מגיעים עם ההתקנה, ומתעדכנים מהאתר ברקע. לעולם לא מחכים לרשת בפתיחה. */
class Web {
  static final String HOST = "menahem-shwartz.github.io", BASE = "https://" + HOST + "/books/";
  private static final Pattern VER = Pattern.compile("const V = 'books-v(\\d+)'");
  private final Context c; private final SharedPreferences p; private final File root; private File dir; private int version; private long checked;

  Web(Context c) {
    this.c = c; p = c.getSharedPreferences("web", 0); root = new File(c.getFilesDir(), "www");
    int bundled = 0; try { bundled = ver(new String(Store.read(c.getAssets().open("www/sw.js")), StandardCharsets.UTF_8)); } catch (IOException e) { /* תמיד קיים */ }
    int down = p.getInt("version", 0); version = bundled;
    if (down > bundled && down != p.getInt("bad", 0)) {
      int tries = p.getInt("tries", 0);
      // גרסה שלא הצליחה לעלות פעמיים ברצף: חוזרים לגרסה שהותקנה
      if (tries >= 2) p.edit().putInt("bad", down).putInt("tries", 0).commit();
      else { p.edit().putInt("tries", tries + 1).commit(); version = down; dir = new File(root, String.valueOf(down)); }
    }
  }
  void ok() { p.edit().putInt("tries", 0).apply(); }
  int version() { return version; }
  private static int ver(String sw) { Matcher m = VER.matcher(sw); return m.find() ? Integer.parseInt(m.group(1)) : 0; }

  InputStream open(String path) {
    if (path.isEmpty() || path.endsWith("/")) path += "index.html";
    if (path.contains("..") || path.startsWith("/")) return null;
    if (dir != null) { File f = new File(dir, path); if (f.isFile()) try { return new FileInputStream(f); } catch (IOException e) { /* מההתקנה */ } }
    try { return c.getAssets().open("www/" + path); } catch (IOException e) { return null; }
  }
  static String mime(String p) {
    return p.isEmpty() || p.endsWith("/") || p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".png") ? "image/png" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".webmanifest") || p.endsWith(".json") ? "application/json" : "application/octet-stream";
  }
  private static byte[] get(String path) throws IOException {
    HttpURLConnection h = (HttpURLConnection) new URL(BASE + path + "?app=" + System.currentTimeMillis()).openConnection(); h.setConnectTimeout(15000); h.setReadTimeout(30000); h.setInstanceFollowRedirects(false);
    try { if (h.getResponseCode() != 200) throw new IOException("http " + h.getResponseCode()); return Store.read(h.getInputStream()); } finally { h.disconnect(); }
  }
  private static void wipe(File f) { File[] l = f.listFiles(); if (l != null) for (File x : l) wipe(x); f.delete(); }

  /** ירדה גרסה חדשה מזו שפתוחה עכשיו */
  boolean newer() { int v = p.getInt("version", 0); return v > version && v != p.getInt("bad", 0); }
  void update() {
    if (System.currentTimeMillis() - checked < 1800000) return; checked = System.currentTimeMillis();
    new Thread(() -> {
      try {
        String sw = new String(get("sw.js"), StandardCharsets.UTF_8); int v = ver(sw);
        if (v <= version || v == p.getInt("bad", 0) || v == p.getInt("version", 0)) return;
        File t = new File(root, v + ".tmp"), d = new File(root, String.valueOf(v)); wipe(t); wipe(d); t.mkdirs();
        Matcher list = Pattern.compile("const CORE = \\[([\\s\\S]*?)\\]").matcher(sw); if (!list.find()) return;
        Matcher m = Pattern.compile("'\\./([^']*)'").matcher(list.group(1));
        while (m.find()) { String n = m.group(1).isEmpty() ? "index.html" : m.group(1); if (n.contains("..")) return; File f = new File(t, n); f.getParentFile().mkdirs(); Store.write(f, get(m.group(1))); }
        String html = new String(Store.read(new FileInputStream(new File(t, "index.html"))), StandardCharsets.UTF_8);
        if (!html.contains("app.js") || !html.contains("native.js") || !t.renameTo(d)) { wipe(t); return; }
        p.edit().putInt("version", v).putInt("tries", 0).commit();
        File[] old = root.listFiles(); if (old != null) for (File f : old) if (!f.getName().equals(String.valueOf(v)) && !f.equals(dir)) wipe(f);
      } catch (Exception e) { /* אין רשת: ננסה בפתיחה הבאה */ }
    }).start();
  }
}
