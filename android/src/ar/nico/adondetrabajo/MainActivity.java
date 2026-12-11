package ar.nico.adondetrabajo;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import android.app.NotificationManager;
import android.provider.AlarmClock;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

public class MainActivity extends Activity {
  private static final int PICK = 41;
  private static final int SAVE = 42;
  private byte[] saveBytes;
  private WebView web;
  private ValueCallback<Uri[]> pending;
  private boolean ready = false;
  private String pendingFile = null;

  private void takeFile(Intent in) {
    if (in == null) return;
    Uri u = null;
    if (Intent.ACTION_VIEW.equals(in.getAction())) u = in.getData();
    else if (Intent.ACTION_SEND.equals(in.getAction())) u = in.getParcelableExtra(Intent.EXTRA_STREAM);
    if (u == null) return;
    try {
      InputStream is = getContentResolver().openInputStream(u);
      ByteArrayOutputStream bo = new ByteArrayOutputStream();
      byte[] buf = new byte[16384]; int n, total = 0;
      while ((n = is.read(buf)) > 0) { bo.write(buf, 0, n); total += n; if (total > 15 * 1024 * 1024) break; }
      is.close();
      pendingFile = Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
      deliverFile();
    } catch (Exception e) { Toast.makeText(this, "No pude abrir ese archivo", Toast.LENGTH_LONG).show(); }
  }

  private void deliverFile() {
    if (!ready || pendingFile == null || web == null) return;
    String b = pendingFile; pendingFile = null;
    web.evaluateJavascript("window.__adtImport&&window.__adtImport('" + b + "')", null);
  }

  @Override protected void onNewIntent(Intent in) { super.onNewIntent(in); setIntent(in); takeFile(in); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setAllowFileAccess(true);
    s.setAllowContentAccess(true);
    s.setTextZoom(100);
    s.setSupportMultipleWindows(false);
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        return openOutside(r.getUrl());
      }
      @Override public void onPageFinished(WebView v, String url) { ready = true; deliverFile(); }
      @SuppressWarnings("deprecation")
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
        return openOutside(Uri.parse(url));
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (pending != null) pending.onReceiveValue(null);
        pending = cb;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "application/vnd.ms-excel", "text/csv", "text/comma-separated-values", "application/octet-stream"});
        try { startActivityForResult(Intent.createChooser(i, "Elegí tu Excel de horarios"), PICK); }
        catch (Exception e) { pending = null; Toast.makeText(MainActivity.this, "No hay app para elegir archivos", Toast.LENGTH_LONG).show(); return false; }
        return true;
      }
    });
    Sched.channels(this);
    web.addJavascriptInterface(new Bridge(), "Android");
    if (b != null) web.restoreState(b);
    else web.loadUrl("file:///android_asset/index.html");
    takeFile(getIntent());
  }

  private boolean openOutside(Uri u) {
    String sc = u.getScheme();
    if ("file".equals(sc) || "about".equals(sc) || "data".equals(sc) || "blob".equals(sc)) return false;
    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
    catch (Exception e) { Toast.makeText(this, "No se pudo abrir el enlace", Toast.LENGTH_SHORT).show(); }
    return true;
  }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    if (req == SAVE) {
      if (res == RESULT_OK && data != null && data.getData() != null && saveBytes != null) {
        try { OutputStream os = getContentResolver().openOutputStream(data.getData()); os.write(saveBytes); os.close(); Toast.makeText(this, "Archivo guardado", Toast.LENGTH_SHORT).show(); }
        catch (Exception e) { Toast.makeText(this, "No se pudo guardar el archivo", Toast.LENGTH_LONG).show(); }
      }
      saveBytes = null;
      return;
    }
    if (req == PICK) {
      Uri[] r = null;
      if (res == RESULT_OK && data != null) {
        if (data.getClipData() != null && data.getClipData().getItemCount() > 0) r = new Uri[]{ data.getClipData().getItemAt(0).getUri() };
        else if (data.getData() != null) r = new Uri[]{ data.getData() };
      }
      if (pending != null) pending.onReceiveValue(r);
      pending = null;
      return;
    }
    super.onActivityResult(req, res, data);
  }

  @Override protected void onResume() {
    super.onResume();
    if (web != null) web.evaluateJavascript("window.__adtResume&&window.__adtResume()", null);
  }

  final class Bridge {
    @JavascriptInterface public String platform() { return "android"; }
    @JavascriptInterface public void vibrate(int ms) {
      try {
        android.os.Vibrator v = (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
        if (v == null || !v.hasVibrator()) return;
        long d = Math.max(10, Math.min(ms, 300));
        if (Build.VERSION.SDK_INT >= 26) v.vibrate(android.os.VibrationEffect.createOneShot(d, android.os.VibrationEffect.DEFAULT_AMPLITUDE));
        else v.vibrate(d);
      } catch (Exception e) {}
    }
    @JavascriptInterface public void updateWidget(String json) { TurnoWidget.save(getApplicationContext(), json == null ? "[]" : json); }
    @JavascriptInterface public boolean setAlarm(int hour, int minute, String msg) {
      Intent i = new Intent(AlarmClock.ACTION_SET_ALARM);
      i.putExtra(AlarmClock.EXTRA_HOUR, hour);
      i.putExtra(AlarmClock.EXTRA_MINUTES, minute);
      i.putExtra(AlarmClock.EXTRA_MESSAGE, msg == null ? "Trabajo" : msg);
      i.putExtra(AlarmClock.EXTRA_SKIP_UI, false);
      try { startActivity(i); return true; } catch (Exception e) { return false; }
    }
    @JavascriptInterface public void schedule(String json) { Sched.save(getApplicationContext(), json == null ? "[]" : json); }
    @JavascriptInterface public String notifState() {
      NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
      return nm.areNotificationsEnabled() ? "granted" : "denied";
    }
    @JavascriptInterface public void requestNotifications() {
      if (Build.VERSION.SDK_INT >= 33) runOnUiThread(new Runnable() { @Override public void run() {
        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7);
      }});
    }
    @JavascriptInterface public void shareFile(final String b64, final String name, final String mime) {
      runOnUiThread(new Runnable() { @Override public void run() {
        try {
          File dir = new File(getCacheDir(), "share"); dir.mkdirs();
          File[] old = dir.listFiles(); if (old != null) for (File o : old) o.delete();
          String safe = name.replaceAll("[\\\\/:*?\"<>|]", "");
          File f = new File(dir, safe);
          FileOutputStream fo = new FileOutputStream(f); fo.write(Base64.decode(b64, Base64.DEFAULT)); fo.close();
          Uri u = new Uri.Builder().scheme("content").authority(ShareProvider.AUTH).appendPath(safe).build();
          Intent i = new Intent(Intent.ACTION_SEND);
          i.setType(mime);
          i.putExtra(Intent.EXTRA_STREAM, u);
          i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
          Intent ch = Intent.createChooser(i, "Compartir reporte");
          ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
          startActivity(ch);
        } catch (Exception e) { Toast.makeText(MainActivity.this, "No se pudo compartir el archivo", Toast.LENGTH_LONG).show(); }
      }});
    }
    @JavascriptInterface public void saveFile(final String b64, final String name, final String mime) {
      runOnUiThread(new Runnable() { @Override public void run() {
        try {
          saveBytes = Base64.decode(b64, Base64.DEFAULT);
          Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
          i.addCategory(Intent.CATEGORY_OPENABLE);
          i.setType(mime);
          i.putExtra(Intent.EXTRA_TITLE, name);
          startActivityForResult(i, SAVE);
        } catch (Exception e) { Toast.makeText(MainActivity.this, "No se pudo guardar el archivo", Toast.LENGTH_LONG).show(); }
      }});
    }
    @JavascriptInterface public void share(final String text) {
      runOnUiThread(new Runnable() { @Override public void run() {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_SUBJECT, "Respaldo - A donde trabajo hoy");
        i.putExtra(Intent.EXTRA_TEXT, text);
        try { startActivity(Intent.createChooser(i, "Guardar o enviar respaldo")); }
        catch (Exception e) { Toast.makeText(MainActivity.this, "No se pudo compartir", Toast.LENGTH_SHORT).show(); }
      }});
    }
  }

  @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    if (web.canGoBack()) web.goBack(); else super.onBackPressed();
  }
}
