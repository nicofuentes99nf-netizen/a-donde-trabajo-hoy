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
import android.graphics.Color;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
  private static final int PICK = 41;
  private static final int SAVE = 42;
  private static final int CONTACT = 43;
  private static final int PERM_LOC = 8, PERM_SMS = 9;
  private android.location.LocationManager lm;
  private android.location.LocationListener locL;
  private boolean locWanted = false;
  private byte[] saveBytes;
  private WebView web;
  private ValueCallback<Uri[]> pending;
  private boolean ready = false;
  private String pendingFile = null;
  private boolean pendingInstall = false;
  static final String REPO = "https://raw.githubusercontent.com/nicofuentes99nf-netizen/a-donde-trabajo-hoy/";
  static final String VERSION_URL = REPO + "main/version.json";
  // ID de cliente web del proyecto de Firebase "turnito-e881b" (no es secreto).
  static final String GOOGLE_WEB_CLIENT = "45098128020-u71mtvup09ot88gvn4bs4h32gjkn7cmu.apps.googleusercontent.com";

  /* avisos con la app cerrada (PushService) */
  static volatile boolean visible = false;
  private static java.lang.ref.WeakReference<MainActivity> self;
  private String pendingGo = null;
  static void pushFid(String fid) {
    MainActivity a = self == null ? null : self.get();
    if (a != null && fid != null) a.js("window.__adtPush&&window.__adtPush(" + org.json.JSONObject.quote(fid) + ")");
  }
  private void takeGo(Intent in) {
    String g = in == null ? null : in.getStringExtra("adtGo");
    if (g == null) return;
    in.removeExtra("adtGo"); pendingGo = g; deliverGo();
  }
  private void deliverGo() {
    if (!ready || pendingGo == null) return;
    String g = pendingGo; pendingGo = null;
    js("window.__adtGo&&window.__adtGo(" + org.json.JSONObject.quote(g) + ")");
  }

  private int sbh = 0;
  private boolean darkIcons = true;
  @SuppressWarnings("deprecation")
  private void applyBars() {
    int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN;
    if (darkIcons) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
    getWindow().getDecorView().setSystemUiVisibility(f);
  }
  private void pushSbh() { js("document.documentElement.style.setProperty('--sbh','" + sbh + "px')"); }
  void js(final String code) {
    runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript(code, null); } });
  }
  private File updFile() { File d = new File(getCacheDir(), "upd"); d.mkdirs(); return new File(d, "update.apk"); }
  private int myCode() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; } }
  private void installUpdate() {
    File f = updFile();
    if (!f.exists()) return;
    if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
      pendingInstall = true;
      js("window.__adtUpdP&&window.__adtUpdP(-2)");
      try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception e) {}
      return;
    }
    pendingInstall = false;
    Uri u = new Uri.Builder().scheme("content").authority(ShareProvider.AUTH).appendPath("update.apk").build();
    Intent i = new Intent(Intent.ACTION_VIEW);
    i.setDataAndType(u, "application/vnd.android.package-archive");
    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
    try { startActivity(i); } catch (Exception e) { js("window.__adtUpdP&&window.__adtUpdP(-1)"); }
  }
  private static java.net.HttpURLConnection open(String url) throws Exception {
    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
    c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setUseCaches(false); c.setInstanceFollowRedirects(true);
    return c;
  }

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

  @Override protected void onNewIntent(Intent in) { super.onNewIntent(in); setIntent(in); takeFile(in); takeDoneIntent(in); takeGo(in); }
  @Override protected void onPause() { super.onPause(); visible = false; locOff(); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    // Barra de estado invisible: la app se dibuja por debajo y deja el alto de la barra libre (--sbh).
    FrameLayout root = new FrameLayout(this);
    root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
    setContentView(root);
    getWindow().setStatusBarColor(Color.TRANSPARENT);
    darkIcons = (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK) != android.content.res.Configuration.UI_MODE_NIGHT_YES;
    applyBars();
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @SuppressWarnings("deprecation")
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets ins) {
        // Abajo: el teclado (y lo que el sistema ocupe); arriba: lo pinta la página con --sbh.
        v.setPadding(0, 0, 0, ins.getSystemWindowInsetBottom());
        int dp = Math.round(ins.getSystemWindowInsetTop() / getResources().getDisplayMetrics().density);
        if (dp != sbh) { sbh = dp; pushSbh(); }
        return ins.consumeSystemWindowInsets();
      }
    });
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setAllowFileAccess(true);
    s.setAllowContentAccess(true);
    s.setTextZoom(100);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setSupportMultipleWindows(false);
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        return openOutside(r.getUrl());
      }
      @Override public void onPageFinished(WebView v, String url) { ready = true; pushSbh(); deliverFile(); deliverGo(); }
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
    self = new java.lang.ref.WeakReference<MainActivity>(this);
    web.addJavascriptInterface(new Bridge(), "Android");
    if (b != null) web.restoreState(b);
    else web.loadUrl("file:///android_asset/index.html");
    takeFile(getIntent());
    takeDoneIntent(getIntent());
    takeGo(getIntent());
  }

  /* abre el teléfono con el número marcado; llamar lo toca la persona (Android no deja que una app llame sola al 911) */
  private void dial(Uri u) {
    try { startActivity(new Intent(Intent.ACTION_DIAL, u)); }
    catch (Exception e) { Toast.makeText(this, "No pude abrir el teléfono. Llamá al 911 a mano.", Toast.LENGTH_LONG).show(); }
  }
  private boolean openOutside(Uri u) {
    String sc = u.getScheme();
    if ("file".equals(sc) || "about".equals(sc) || "data".equals(sc) || "blob".equals(sc)) return false;
    if ("tel".equals(sc)) { dial(u); return true; }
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
    if (req == CONTACT) {
      String name = null, num = null;
      if (res == RESULT_OK && data != null && data.getData() != null) {
        android.database.Cursor c = null;
        try {
          c = getContentResolver().query(data.getData(), new String[]{android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER}, null, null, null);
          if (c != null && c.moveToFirst()) { name = c.getString(0); num = c.getString(1); }
        } catch (Exception e) {} finally { if (c != null) c.close(); }
      }
      js("window.__adtContact&&window.__adtContact(" + (name == null ? "null" : org.json.JSONObject.quote(name)) + "," + (num == null ? "null" : org.json.JSONObject.quote(num)) + ")");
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
    visible = true;
    if (locWanted) locOn();
    if (web != null) web.evaluateJavascript("window.__adtResume&&window.__adtResume()", null);
    if (pendingInstall) {
      if (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls()) installUpdate();
      else { pendingInstall = false; js("window.__adtUpdP&&window.__adtUpdP(-3)"); }
    }
  }

  /* ---- 2.5: ubicación (solo mientras estás en Kioscos; se usa en el celu para calcular distancias) ---- */
  private boolean hasLoc() {
    return Build.VERSION.SDK_INT < 23 || checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == android.content.pm.PackageManager.PERMISSION_GRANTED
      || checkSelfPermission("android.permission.ACCESS_COARSE_LOCATION") == android.content.pm.PackageManager.PERMISSION_GRANTED;
  }
  private void sendLoc(android.location.Location l) {
    if (l == null) return;
    js("window.__adtLoc&&window.__adtLoc(" + l.getLatitude() + "," + l.getLongitude() + "," + (l.hasAccuracy() ? l.getAccuracy() : 0) + ")");
  }
  @SuppressWarnings("MissingPermission")
  private void locOn() {
    if (!hasLoc()) return;
    if (lm == null) lm = (android.location.LocationManager) getSystemService(LOCATION_SERVICE);
    if (lm == null) return;
    locOff();
    android.location.Location best = null;
    for (String pr : new String[]{"gps", "network", "passive"}) {
      try { android.location.Location l = lm.getLastKnownLocation(pr); if (l != null && (best == null || l.getTime() > best.getTime())) best = l; } catch (Exception e) {}
    }
    if (best != null && System.currentTimeMillis() - best.getTime() < 30 * 60000L) sendLoc(best);
    locL = new android.location.LocationListener() {
      @Override public void onLocationChanged(android.location.Location l) { sendLoc(l); }
      @Override public void onStatusChanged(String p, int st, Bundle b) {}
      @Override public void onProviderEnabled(String p) {}
      @Override public void onProviderDisabled(String p) {}
    };
    for (String pr : new String[]{"network", "gps"}) {
      try { if (lm.isProviderEnabled(pr)) lm.requestLocationUpdates(pr, 4000, 10, locL, getMainLooper()); } catch (Exception e) {}
    }
  }
  private void locOff() { if (lm != null && locL != null) { try { lm.removeUpdates(locL); } catch (Exception e) {} } locL = null; }
  private String smsState() {
    if (Build.VERSION.SDK_INT < 23 || checkSelfPermission("android.permission.SEND_SMS") == android.content.pm.PackageManager.PERMISSION_GRANTED) return "granted";
    return getSharedPreferences(Sched.PREFS, 0).getBoolean("askSms", false) && !shouldShowRequestPermissionRationale("android.permission.SEND_SMS") ? "blocked" : "ask";
  }
  @Override public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
    boolean ok = res != null && res.length > 0;
    if (ok) for (int r : res) if (r != android.content.pm.PackageManager.PERMISSION_GRANTED) { ok = false; }
    if (req == PERM_LOC) {
      ok = hasLoc();
      js("window.__adtLocPerm&&window.__adtLocPerm('" + (ok ? "granted" : "denied") + "')");
      if (ok && locWanted) locOn();
    } else if (req == PERM_SMS) js("window.__adtSmsPerm&&window.__adtSmsPerm('" + (ok ? "granted" : "denied") + "')");
  }
  /* "Marcar realizado" de la notificación con aviso por WhatsApp: marca el turno y abre WhatsApp con el mensaje */
  private void takeDoneIntent(Intent in) {
    if (in == null) return;
    String sid = in.getStringExtra("adtDone");
    if (sid == null) return;
    in.removeExtra("adtDone");
    DoneReceiver.add(this, sid);
    ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(in.getIntExtra("nid", 0));
    String u = in.getStringExtra("adtUrl");
    if (u != null && u.startsWith("https://wa.me/")) {
      try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception e) { Toast.makeText(this, "No encontré WhatsApp", Toast.LENGTH_LONG).show(); }
    }
    if (ready) js("window.__adtResume&&window.__adtResume()");
  }

  final class Bridge {
    @JavascriptInterface public String platform() { return "android"; }
    @JavascriptInterface public int statusBarHeight() { return sbh; }
    @JavascriptInterface public void statusIcons(final boolean dark) { runOnUiThread(new Runnable() { @Override public void run() { if (darkIcons != dark) { darkIcons = dark; applyBars(); } } }); }
    @JavascriptInterface public void googleSignIn() { runOnUiThread(new Runnable() { @Override public void run() { GoogleLogin.start(MainActivity.this, GOOGLE_WEB_CLIENT); } }); }
    @JavascriptInterface public String locState() {
      if (hasLoc()) return "granted";
      return getSharedPreferences(Sched.PREFS, 0).getBoolean("askLoc", false) && !shouldShowRequestPermissionRationale("android.permission.ACCESS_FINE_LOCATION") ? "blocked" : "ask";
    }
    @JavascriptInterface public void locStart() {
      runOnUiThread(new Runnable() { @Override public void run() {
        locWanted = true;
        if (hasLoc()) { locOn(); return; }
        if (Build.VERSION.SDK_INT >= 23) {
          getSharedPreferences(Sched.PREFS, 0).edit().putBoolean("askLoc", true).apply();
          requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, PERM_LOC);
        }
      }});
    }
    @JavascriptInterface public void locStop() { runOnUiThread(new Runnable() { @Override public void run() { locWanted = false; locOff(); } }); }
    @JavascriptInterface public void openAppSettings() {
      try { startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception e) {}
    }
    @JavascriptInterface public void openUrl(final String url) {
      runOnUiThread(new Runnable() { @Override public void run() { if (url != null && url.startsWith("https://")) openOutside(Uri.parse(url)); } });
    }
    @JavascriptInterface public void dial911() {
      runOnUiThread(new Runnable() { @Override public void run() { dial(Uri.parse("tel:911")); } });
    }
    @JavascriptInterface public void pickContact() {
      runOnUiThread(new Runnable() { @Override public void run() {
        try { startActivityForResult(new Intent(Intent.ACTION_PICK, android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI), CONTACT); }
        catch (Exception e) { js("window.__adtContact&&window.__adtContact(null,null)"); Toast.makeText(MainActivity.this, "No pude abrir tus contactos", Toast.LENGTH_SHORT).show(); }
      }});
    }
    @JavascriptInterface public String smsState() { return MainActivity.this.smsState(); }
    @JavascriptInterface public void requestSms() {
      if (Build.VERSION.SDK_INT >= 23) runOnUiThread(new Runnable() { @Override public void run() {
        if ("blocked".equals(MainActivity.this.smsState())) { Toast.makeText(MainActivity.this, "Activá el permiso de SMS en los ajustes del celular", Toast.LENGTH_LONG).show(); new Bridge().openAppSettings(); return; }
        getSharedPreferences(Sched.PREFS, 0).edit().putBoolean("askSms", true).apply();
        requestPermissions(new String[]{"android.permission.SEND_SMS"}, PERM_SMS);
      }});
    }
    /* devuelve cuántos SMS salieron, o -1 si falta el permiso */
    @JavascriptInterface public int sendSms(String numsJson, String text) {
      if (!"granted".equals(MainActivity.this.smsState())) return -1;
      return DoneReceiver.sms(getApplicationContext(), numsJson, text);
    }
    /* la cuenta abierta en este celu: desde acá recibe sus avisos (la instalación vuelve por __adtPush) */
    @JavascriptInterface public void pushOn(String uid) {
      android.content.SharedPreferences sp = getSharedPreferences(Sched.PREFS, 0);
      sp.edit().putString(PushService.UID, uid == null ? "" : uid).apply();
      try { com.google.firebase.messaging.FirebaseMessaging.getInstance().register(); } catch (Exception e) { android.util.Log.w("Turnito", "avisos", e); }
      pushFid(sp.getString(PushService.FID, null));
    }
    @JavascriptInterface public void pushOff() { getSharedPreferences(Sched.PREFS, 0).edit().remove(PushService.UID).apply(); }
    @JavascriptInterface public int versionCode() { return myCode(); }
    @JavascriptInterface public void checkUpdate() {
      new Thread(new Runnable() { @Override public void run() {
        String out = null;
        try {
          java.net.HttpURLConnection c = open(VERSION_URL + "?t=" + System.currentTimeMillis());
          if (c.getResponseCode() == 200) {
            InputStream is = c.getInputStream(); ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] b = new byte[8192]; int n; while ((n = is.read(b)) > 0 && bo.size() < 65536) bo.write(b, 0, n);
            is.close(); out = new String(bo.toByteArray(), "UTF-8");
          }
          c.disconnect();
        } catch (Exception e) {}
        js("window.__adtUpd&&window.__adtUpd(" + (out == null ? "null" : org.json.JSONObject.quote(out)) + ")");
      }}).start();
    }
    @JavascriptInterface public void downloadUpdate(final String url) {
      if (url == null || !url.startsWith(REPO)) { js("window.__adtUpdP&&window.__adtUpdP(-1)"); return; }
      new Thread(new Runnable() { @Override public void run() {
        File f = updFile(); File tmp = new File(f.getPath() + ".part");
        try {
          java.net.HttpURLConnection c = open(url);
          if (c.getResponseCode() != 200) throw new Exception("http");
          long len = c.getContentLength(), got = 0; int last = -1;
          InputStream is = c.getInputStream(); FileOutputStream fo = new FileOutputStream(tmp);
          byte[] b = new byte[32768]; int n;
          while ((n = is.read(b)) > 0) {
            fo.write(b, 0, n); got += n;
            if (got > 80L * 1024 * 1024) throw new Exception("big");
            int p = len > 0 ? (int) (got * 99 / len) : -4;
            if (p != last) { last = p; js("window.__adtUpdP&&window.__adtUpdP(" + p + ")"); }
          }
          fo.close(); is.close(); c.disconnect();
          android.content.pm.PackageInfo pi = getPackageManager().getPackageArchiveInfo(tmp.getPath(), 0);
          if (pi == null || !getPackageName().equals(pi.packageName) || pi.versionCode <= myCode()) throw new Exception("bad");
          f.delete(); if (!tmp.renameTo(f)) throw new Exception("mv");
          js("window.__adtUpdP&&window.__adtUpdP(100)");
          runOnUiThread(new Runnable() { @Override public void run() { installUpdate(); } });
        } catch (Exception e) { tmp.delete(); js("window.__adtUpdP&&window.__adtUpdP(-1)"); }
      }}).start();
    }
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
    @JavascriptInterface public String takeDone() { return DoneReceiver.take(getApplicationContext()); }
    @JavascriptInterface public boolean silent() {
      try { android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE); return am.getRingerMode() != android.media.AudioManager.RINGER_MODE_NORMAL; } catch (Exception e) { return false; }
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
        i.putExtra(Intent.EXTRA_SUBJECT, "Respaldo - Turnito");
        i.putExtra(Intent.EXTRA_TEXT, text);
        try { startActivity(Intent.createChooser(i, "Guardar o enviar respaldo")); }
        catch (Exception e) { Toast.makeText(MainActivity.this, "No se pudo compartir", Toast.LENGTH_SHORT).show(); }
      }});
    }
  }

  @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    web.evaluateJavascript("(window.__back&&window.__back())?1:0", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) {
        if ("1".equals(v)) return;
        if (web.canGoBack()) web.goBack(); else MainActivity.super.onBackPressed();
      }
    });
  }
}
