package ar.nico.adondetrabajo;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

public class ShareProvider extends ContentProvider {
  static final String AUTH = "ar.nico.adondetrabajo.files";
  @Override public boolean onCreate() { return true; }
  private File file(Uri u) throws FileNotFoundException {
    String name = u.getLastPathSegment();
    if (name == null || name.contains("/") || name.contains("..")) throw new FileNotFoundException();
    File f = new File(new File(getContext().getCacheDir(), name.endsWith(".apk") ? "upd" : "share"), name);
    if (!f.exists()) throw new FileNotFoundException();
    return f;
  }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
    return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public String getType(Uri u) {
    String n = u.getLastPathSegment();
    if (n != null && n.endsWith(".apk")) return "application/vnd.android.package-archive";
    return n != null && n.endsWith(".pdf") ? "application/pdf" : "image/png";
  }
  @Override public Cursor query(Uri u, String[] proj, String sel, String[] args, String sort) {
    try {
      File f = file(u);
      MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
      c.addRow(new Object[]{f.getName(), f.length()});
      return c;
    } catch (Exception e) { return null; }
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
