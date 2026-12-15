package ar.nico.adondetrabajo;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

public class TurnoWidget extends AppWidgetProvider {
  static final String ACT = "ar.nico.adondetrabajo.WIDGET_TICK";

  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }
  @Override public void onReceive(Context c, Intent in) {
    super.onReceive(c, in);
    if (ACT.equals(in.getAction())) refresh(c);
  }

  static void save(Context c, String json) {
    c.getSharedPreferences(Sched.PREFS, 0).edit().putString("widget", json).apply();
    refresh(c);
  }

  static String day(long t) {
    SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
    f.setTimeZone(TimeZone.getTimeZone("America/Argentina/Buenos_Aires"));
    return f.format(new Date(t));
  }

  static void refresh(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    int[] ids = m.getAppWidgetIds(new ComponentName(c, TurnoWidget.class));
    if (ids == null || ids.length == 0) return;
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
    PendingIntent open = PendingIntent.getActivity(c, 9, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    v.setOnClickPendingIntent(R.id.w_root, open);
    long now = System.currentTimeMillis(), next = now + 30 * 60000L;
    JSONObject cur = null, nx = null;
    try {
      JSONArray a = new JSONArray(c.getSharedPreferences(Sched.PREFS, 0).getString("widget", "[]"));
      for (int i = 0; i < a.length(); i++) {
        JSONObject o = a.getJSONObject(i);
        long st = o.optLong("st"), en = o.optLong("en");
        if (st <= now && now < en && cur == null) cur = o;
        else if (st > now && nx == null) nx = o;
      }
    } catch (Exception e) { /* sin datos */ }
    JSONObject show = cur != null ? cur : nx;
    if (show == null) {
      v.setTextViewText(R.id.w_lbl, "Turnito");
      v.setViewVisibility(R.id.w_brand, View.GONE);
      v.setTextViewText(R.id.w_k, "Sin turnos");
      v.setTextViewText(R.id.w_h, "Abrí la app para cargar tus horarios");
      v.setViewVisibility(R.id.w_cd, View.GONE);
      v.setViewVisibility(R.id.w_far, View.GONE);
      v.setTextViewText(R.id.w_cl, "");
    } else {
      long target = cur != null ? show.optLong("en") : show.optLong("st");
      String lbl = cur != null ? "Ahora estás en" : day(show.optLong("st")).equals(day(now)) ? "Hoy te toca en" : "Próximo turno · " + show.optString("d");
      v.setTextViewText(R.id.w_lbl, lbl);
      v.setViewVisibility(R.id.w_brand, View.VISIBLE);
      v.setTextViewText(R.id.w_k, show.optString("k"));
      String addr = show.optString("a");
      v.setTextViewText(R.id.w_h, show.optString("h") + (addr.length() > 0 ? " · " + addr : ""));
      v.setTextViewText(R.id.w_cl, cur != null ? "Salís en" : "Entrás en");
      long left = target - now;
      if (left < 24 * 3600000L) {
        v.setViewVisibility(R.id.w_cd, View.VISIBLE);
        v.setViewVisibility(R.id.w_far, View.GONE);
        v.setChronometer(R.id.w_cd, SystemClock.elapsedRealtime() + left, null, true);
        v.setChronometerCountDown(R.id.w_cd, true);
      } else {
        long mins = left / 60000L, d = mins / 1440, h = (mins % 1440) / 60;
        v.setViewVisibility(R.id.w_cd, View.GONE);
        v.setViewVisibility(R.id.w_far, View.VISIBLE);
        v.setTextViewText(R.id.w_far, d + " d " + h + " h");
        next = Math.min(next, target - 24 * 3600000L + 1000);
      }
      next = Math.min(next, target + 1000);
    }
    m.updateAppWidget(ids, v);
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    PendingIntent tick = PendingIntent.getBroadcast(c, 8, new Intent(c, TurnoWidget.class).setAction(ACT), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC, Math.max(next, now + 5000), tick);
    else am.setAndAllowWhileIdle(AlarmManager.RTC, Math.max(next, now + 5000), tick);
  }
}
