package io.github.menahemshwartz.myshelf;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/** העותק הקבוע של הספרים, בתיקייה הפרטית של האפליקציה (files/data). אנדרואיד לא מפנה אותה כשהמקום נגמר. */
class Store {
  final File dir, covers;
  Store(Context c) { dir = new File(c.getFilesDir(), "data"); covers = new File(dir, "covers"); covers.mkdirs(); }

  static byte[] read(InputStream in) throws IOException { try (InputStream i = in) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); return o.toByteArray(); } }
  // כתיבה לקובץ זמני והחלפה: כיבוי באמצע לא משאיר קובץ חצי כתוב
  static void write(File f, byte[] b) throws IOException {
    File t = new File(f.getParentFile(), f.getName() + ".tmp");
    try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); o.getFD().sync(); }
    Files.move(t.toPath(), f.toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
  }
  synchronized boolean save(String json) {
    try {
      File f = new File(dir, "state.json"), day = new File(dir, "state-" + new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date()) + ".json");
      if (f.exists() && !day.exists()) {   // המצב בתחילת כל יום נשמר בצד, שבוע אחורה
        Files.copy(f.toPath(), day.toPath());
        File[] old = dir.listFiles((d, n) -> n.matches("state-\\d{8}\\.json"));
        if (old != null) { Arrays.sort(old); for (int i = 0; i < old.length - 7; i++) old[i].delete(); }
      }
      write(f, json.getBytes(StandardCharsets.UTF_8)); return true;
    } catch (IOException e) { return false; }
  }
  synchronized String load() {
    File[] all = dir.listFiles((d, n) -> n.matches("state(-\\d{8})?\\.json")); if (all == null) return "";
    Arrays.sort(all, (a, b) -> a.getName().equals("state.json") ? -1 : b.getName().equals("state.json") ? 1 : b.getName().compareTo(a.getName()));
    for (File f : all) try { String s = new String(read(new FileInputStream(f)), StandardCharsets.UTF_8); if (s.startsWith("{") && s.endsWith("}")) return s; } catch (IOException e) { /* הקובץ הבא */ }
    return "";
  }
  private File cover(String h) { return h.matches("[0-9a-f]{64}") ? new File(covers, h) : null; }
  boolean saveCover(String h, byte[] b) { File f = cover(h); if (f == null) return false; if (f.exists()) return true; try { write(f, b); return true; } catch (IOException e) { return false; } }
  byte[] loadCover(String h) { File f = cover(h); try { return f != null && f.exists() ? read(new FileInputStream(f)) : null; } catch (IOException e) { return null; } }
  String names() { String[] l = covers.list(); return l == null ? "" : String.join(",", l); }
  void keepOnly(String csv) { Set<String> k = new HashSet<>(Arrays.asList(csv.split(","))); File[] l = covers.listFiles(); if (l != null && !csv.isEmpty()) for (File f : l) if (!k.contains(f.getName()) && System.currentTimeMillis() - f.lastModified() > 7L * 86400000) f.delete(); }
}
