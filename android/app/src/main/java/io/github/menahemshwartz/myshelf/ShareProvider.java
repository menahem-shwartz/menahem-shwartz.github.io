package io.github.menahemshwartz.myshelf;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** מגיש לקריאה בלבד קבצים שהמשתמש בחר לשתף, מתוך cache/share. */
public class ShareProvider extends ContentProvider {
  static final String AUTH = "io.github.menahemshwartz.myshelf.share";
  private File file(Uri u) { return new File(new File(getContext().getCacheDir(), "share"), new File(String.valueOf(u.getLastPathSegment())).getName()); }
  @Override public boolean onCreate() { return true; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY); }
  @Override public String getType(Uri u) { String n = String.valueOf(u.getLastPathSegment()); return n.endsWith(".json") ? "application/json" : n.endsWith(".csv") ? "text/csv" : "text/plain"; }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
    String[] cols = p != null ? p : new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE };
    Object[] row = new Object[cols.length]; File f = file(u);
    for (int i = 0; i < cols.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? f.getName() : OpenableColumns.SIZE.equals(cols[i]) ? (Object) f.length() : null;
    MatrixCursor c = new MatrixCursor(cols); c.addRow(row); return c;
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
