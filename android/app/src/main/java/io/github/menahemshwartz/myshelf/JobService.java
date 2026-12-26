package io.github.menahemshwartz.myshelf;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.IBinder;

/** התראה עם התקדמות. בזכותה אנדרואיד לא מקפיא את האפליקציה באמצע תהליך ארוך. */
public class JobService extends Service {
  static boolean on = false;
  static Notification note(Context c, String text, int pct) {
    NotificationManager m = c.getSystemService(NotificationManager.class);
    NotificationChannel ch = new NotificationChannel("jobs", "תהליכים ברקע", NotificationManager.IMPORTANCE_LOW); ch.setShowBadge(false); m.createNotificationChannel(ch);
    PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    return new Notification.Builder(c, "jobs").setSmallIcon(R.drawable.ic_note).setContentTitle("המדף שלי").setContentText(text).setProgress(100, pct, false).setOngoing(true).setOnlyAlertOnce(true).setColor(0xFF38208F).setContentIntent(open).build();
  }
  @Override public int onStartCommand(Intent i, int f, int id) {
    String t = i == null ? "" : i.getStringExtra("text"); int p = i == null ? 0 : i.getIntExtra("pct", 0);
    startForeground(1, note(this, t, p), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC); on = true;
    if (i == null) stopSelf();
    return START_NOT_STICKY;
  }
  // אנדרואיד 15 מגביל את משך השירות. התהליך עצמו שמור וימשיך בפתיחה הבאה
  public void onTimeout(int startId, int type) { stopSelf(); }
  @Override public void onTaskRemoved(Intent i) { stopSelf(); }
  @Override public void onDestroy() { on = false; super.onDestroy(); }
  @Override public IBinder onBind(Intent i) { return null; }
}
