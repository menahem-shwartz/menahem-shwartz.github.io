package io.github.menahemshwartz.myshelf;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import java.io.File;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

public class MainActivity extends Activity {
  private static final int FILE = 1, CAM = 2, CAM_FILE = 3, NOTE = 4;
  private WebView web; private Web www; private Store store; private View top, bottom;
  private ValueCallback<Uri[]> fileCb; private WebChromeClient.FileChooserParams fileParams; private Uri photo; private PermissionRequest camReq; private String shared = ""; private long left;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);   // רק בגרסת הבדיקה
    store = new Store(this); www = new Web(this);
    LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(0xFF38208F);
    top = new View(this); bottom = new View(this); top.setBackgroundColor(0xFF38208F); bottom.setBackgroundColor(0xFF38208F);
    web = new WebView(this); web.setBackgroundColor(0xFF38208F); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    root.addView(top, new LinearLayout.LayoutParams(-1, 0)); root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1)); root.addView(bottom, new LinearLayout.LayoutParams(-1, 0));
    setContentView(root);
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false); getWindow().setStatusBarColor(Color.TRANSPARENT); getWindow().setNavigationBarColor(Color.TRANSPARENT); getWindow().setNavigationBarContrastEnforced(false);
      root.setOnApplyWindowInsetsListener((v, in) -> {
        Insets s = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), k = in.getInsets(WindowInsets.Type.ime());
        height(top, s.top); height(bottom, Math.max(s.bottom, k.bottom)); v.setPadding(s.left, 0, s.right, 0); return WindowInsets.CONSUMED;
      });
    }
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMediaPlaybackRequiresUserGesture(false); s.setSupportMultipleWindows(false);
    web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
    web.addJavascriptInterface(new Bridge(), "ShelfNative");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); String p = u.getPath();
        if (!"https".equals(u.getScheme()) || !Web.HOST.equals(u.getHost()) || p == null || !p.startsWith("/books/") || !"GET".equals(r.getMethod())) return null;
        String n = p.substring(7); InputStream in = www.open(n); if (in == null) return null;
        Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-store");
        String m = Web.mime(n); return new WebResourceResponse(m, m.startsWith("text") || m.endsWith("json") ? "utf-8" : null, 200, "OK", h, in);
      }
      // רק דפי האפליקציה נפתחים כאן, כי יש להם גישה לאחסון. כל קישור אחר נפתח בדפדפן
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); if (!r.isForMainFrame() || "https".equals(u.getScheme()) && Web.HOST.equals(u.getHost()) && String.valueOf(u.getPath()).startsWith("/books/")) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* אין מי שיפתח */ } return true;
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { ((ViewGroup) v.getParent()).removeView(v); v.destroy(); web = null; recreate(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (fileCb != null) fileCb.onReceiveValue(null); fileCb = cb; fileParams = p;
        if (images(p) && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] { Manifest.permission.CAMERA }, CAM_FILE); else choose();
        return true;
      }
      @Override public void onPermissionRequest(PermissionRequest r) {
        for (String x : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x) && Web.HOST.equals(r.getOrigin().getHost())) {
          if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(new String[] { x }); else { camReq = r; requestPermissions(new String[] { Manifest.permission.CAMERA }, CAM); }
          return;
        }
        r.deny();
      }
    });
    web.loadUrl(Web.BASE + take(getIntent(), b == null)); www.update();
  }
  private static void height(View v, int h) { if (v.getLayoutParams().height != h) { v.getLayoutParams().height = h; v.requestLayout(); } }

  /* שיתוף מאפליקציה אחרת וקיצורי דרך */
  private String take(Intent i, boolean fresh) {
    if (i == null || !fresh || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return "";
    if (Intent.ACTION_VIEW.equals(i.getAction()) && i.getData() != null && "shelf".equals(i.getData().getScheme())) { String x = i.getData().getSchemeSpecificPart(); return x.matches("progress|add|scan") ? "?" + x + "=1" : ""; }
    if (!Intent.ACTION_SEND.equals(i.getAction())) return "";
    try {
      JSONObject o = new JSONObject(); o.put("title", String.valueOf(i.getStringExtra(Intent.EXTRA_SUBJECT) == null ? "" : i.getStringExtra(Intent.EXTRA_SUBJECT))); o.put("text", i.getStringExtra(Intent.EXTRA_TEXT) == null ? "" : i.getStringExtra(Intent.EXTRA_TEXT)); o.put("url", "");
      Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
      if (u != null && "content".equals(u.getScheme()) && !ShareProvider.AUTH.equals(u.getAuthority())) { byte[] d = Store.read(getContentResolver().openInputStream(u)); if (d.length < 25000000) { o.put("type", String.valueOf(getContentResolver().getType(u))); o.put("image", Base64.encodeToString(d, Base64.NO_WRAP)); } }
      shared = o.toString(); return "?shared=1";
    } catch (Exception e) { return ""; }
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); String q = take(i, true); if (!q.isEmpty() && web != null) web.loadUrl(Web.BASE + q); }

  /* בחירת קבצים וצילום */
  private static boolean images(WebChromeClient.FileChooserParams p) { String[] a = p.getAcceptTypes(); return a.length > 0 && a[0].startsWith("image"); }
  private void choose() {
    boolean img = images(fileParams); photo = null;
    Intent g = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(img ? "image/*" : "*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, fileParams.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE), c = Intent.createChooser(g, img ? "תמונת כריכה" : "בחירת קובץ");
    if (img && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) try {
      ContentValues v = new ContentValues(); v.put(MediaStore.Images.Media.DISPLAY_NAME, "book-cover-" + System.currentTimeMillis() + ".jpg"); v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
      photo = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
      Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo); cam.setClipData(ClipData.newRawUri("", photo)); cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
      c.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[] { cam });
    } catch (Exception e) { photo = null; }
    try { startActivityForResult(c, FILE); } catch (Exception e) { fileCb.onReceiveValue(null); fileCb = null; }
  }
  @Override protected void onActivityResult(int q, int res, Intent d) {
    super.onActivityResult(q, res, d); if (q != FILE || fileCb == null) return; Uri[] out = null; boolean took = false;
    if (res == RESULT_OK) {
      if (d != null && d.getClipData() != null && d.getClipData().getItemCount() > 0 && d.getData() == null) { out = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < out.length; i++) out[i] = d.getClipData().getItemAt(i).getUri(); }
      else if (d != null && d.getData() != null) out = new Uri[] { d.getData() };
      else if (photo != null) { out = new Uri[] { photo }; took = true; }
    }
    if (photo != null && !took) try { getContentResolver().delete(photo, null, null); } catch (Exception e) { /* נשארת תמונה ריקה */ }
    photo = null; fileCb.onReceiveValue(out); fileCb = null;
  }
  @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) {
    super.onRequestPermissionsResult(q, p, r); boolean ok = r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED;
    if (q == CAM && camReq != null) { if (ok) camReq.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }); else camReq.deny(); camReq = null; }
    if (q == CAM_FILE && fileCb != null) choose();
  }

  @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
  @Override protected void onPause() { super.onPause(); if (web != null) web.evaluateJavascript("window.nativeSave&&nativeSave(true)", null); }
  // חוזרים לאפליקציה אחרי הפסקה: בודקים עדכון, ואם כבר ירד וכלום לא פתוח באמצע, עוברים אליו
  @Override protected void onStop() { super.onStop(); left = System.currentTimeMillis(); }
  @Override protected void onStart() {
    super.onStart(); if (web == null || left == 0) return; www.update();
    if (www.newer() && System.currentTimeMillis() - left > 60000) web.evaluateJavascript("$('#sheet').hidden&&(!J||J.done)", r -> { if ("true".equals(r)) recreate(); });
  }
  @Override protected void onDestroy() { stopService(new Intent(this, JobService.class)); if (web != null) web.destroy(); super.onDestroy(); }

  /** מה שהאפליקציה יכולה לבקש מהטלפון. */
  class Bridge {
    @JavascriptInterface public String version() { return "1.0/" + www.version(); }
    @JavascriptInterface public void ready() { www.ok(); }
    @JavascriptInterface public boolean saveState(String j) { return store.save(j); }
    @JavascriptInterface public String loadState() { return store.load(); }
    @JavascriptInterface public String coverNames() { return store.names(); }
    @JavascriptInterface public boolean saveCover(String h, String b) { return store.saveCover(h, Base64.decode(b, Base64.DEFAULT)); }
    @JavascriptInterface public String loadCover(String h) { byte[] b = store.loadCover(h); return b == null ? "" : Base64.encodeToString(b, Base64.NO_WRAP); }
    @JavascriptInterface public void keepCovers(String csv) { store.keepOnly(csv); }
    @JavascriptInterface public String takeShared() { String s = shared; shared = ""; return s; }
    @JavascriptInterface public void bars(String t, String b) { runOnUiThread(() -> { try {
      int x = Color.parseColor(t), y = Color.parseColor(b); top.setBackgroundColor(x); bottom.setBackgroundColor(y);
      if (Build.VERSION.SDK_INT >= 30) { int st = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, nv = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS; getWindow().getInsetsController().setSystemBarsAppearance((light(x) ? st : 0) | (light(y) ? nv : 0), st | nv); }
      else { getWindow().setStatusBarColor(x); getWindow().setNavigationBarColor(y); getWindow().getDecorView().setSystemUiVisibility((light(x) ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0) | (light(y) ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0)); }
    } catch (IllegalArgumentException e) { /* צבע לא מוכר */ } }); }
    @JavascriptInterface public void copy(String t) { runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("", t))); }
    @JavascriptInterface public void shareText(String t) { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null)); }
    @JavascriptInterface public boolean shareFile(String name, String mime, String b) {
      try {
        File d = new File(getCacheDir(), "share"); d.mkdirs(); File[] old = d.listFiles(); if (old != null) for (File f : old) f.delete();
        File f = new File(d, new File(name).getName()); Store.write(f, Base64.decode(b, Base64.DEFAULT));
        Uri u = new Uri.Builder().scheme("content").authority(ShareProvider.AUTH).appendPath(f.getName()).build();
        Intent i = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_SUBJECT, f.getName()).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("", u));
        startActivity(Intent.createChooser(i, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); return true;
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public boolean download(String name, String mime, String b) {
      try {
        ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.DISPLAY_NAME, new File(name).getName()); v.put(MediaStore.Downloads.MIME_TYPE, mime);
        Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(Base64.decode(b, Base64.DEFAULT)); } return true;
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public void buzz(int ms) { Vibrator v = getSystemService(Vibrator.class); if (v != null) v.vibrate(VibrationEffect.createOneShot(Math.max(1, Math.min(ms, 200)), VibrationEffect.DEFAULT_AMPLITUDE)); }
    @JavascriptInterface public void awake(boolean on) { runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }); }
    @JavascriptInterface public void job(String text, int pct) { runOnUiThread(() -> { try {
      if (JobService.on) { getSystemService(NotificationManager.class).notify(1, JobService.note(MainActivity.this, text, pct)); return; }
      if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED && !getPreferences(0).getBoolean("asked", false)) { getPreferences(0).edit().putBoolean("asked", true).apply(); requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, NOTE); }
      startForegroundService(new Intent(MainActivity.this, JobService.class).putExtra("text", text).putExtra("pct", pct));
    } catch (Exception e) { /* ברקע אסור להפעיל שירות חדש. התהליך ימשיך כשהאפליקציה תיפתח */ } }); }
    @JavascriptInterface public void jobEnd() { runOnUiThread(() -> stopService(new Intent(MainActivity.this, JobService.class))); }
  }
  private static boolean light(int c) { return Color.luminance(c) > 0.45f; }
}
