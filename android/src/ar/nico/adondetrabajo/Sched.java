package ar.nico.adondetrabajo;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

public final class Sched {
  static final String PREFS = "adt", KEY = "events", COUNT = "count";
  static final String CH_N = "avisos", CH_A = "alarma2", CH_F = "fin", CH_C = "cierre", CH_B = "basura", CH_Q = "notas", CH_H = "horarios", CH_S = "cambios", CH_E = "emergencia", CH_E2 = "emergencia-fin";
  static final int MAX = 100;

  static void save(Context c, String json) {
    c.getSharedPreferences(PREFS, 0).edit().putString(KEY, json).apply();
    apply(c);
  }

  static void apply(Context c) {
    SharedPreferences sp = c.getSharedPreferences(PREFS, 0);
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    int old = sp.getInt(COUNT, 0);
    for (int i = 0; i < Math.max(old, MAX); i++) {
      PendingIntent pi = PendingIntent.getBroadcast(c, 1000 + i, new Intent(c, AlarmReceiver.class), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
      if (pi != null) { am.cancel(pi); pi.cancel(); }
    }
    int n = 0;
    try {
      JSONArray a = new JSONArray(sp.getString(KEY, "[]"));
      long now = System.currentTimeMillis();
      for (int i = 0; i < a.length() && n < MAX; i++) {
        JSONObject e = a.getJSONObject(i);
        long at = e.optLong("at");
        if (at <= now) continue;
        Intent it = new Intent(c, AlarmReceiver.class);
        it.putExtra("type", e.optString("type", "n"));
        it.putExtra("title", e.optString("title"));
        it.putExtra("text", e.optString("text"));
        it.putExtra("ch", e.optString("ch", ""));
        it.putExtra("act", e.optString("act", ""));
        it.putExtra("sid", e.optString("sid", ""));
        it.putExtra("av", e.optString("av", ""));
        it.putExtra("avt", e.optString("avt", ""));
        it.putExtra("avto", e.optString("avto", ""));
        it.putExtra("nid", 2000 + n);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1000 + n, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        if ("a".equals(e.optString("type")) && exact) {
          PendingIntent show = PendingIntent.getActivity(c, 3, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
          am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), pi);
        } else if (exact) {
          am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } else {
          am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
        n++;
      }
    } catch (Exception ex) { /* datos inválidos: no se programa nada */ }
    sp.edit().putInt(COUNT, n).apply();
  }

  static void channels(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    NotificationManager nm = c.getSystemService(NotificationManager.class);
    NotificationChannel n = new NotificationChannel(CH_N, "Avisos antes de entrar", NotificationManager.IMPORTANCE_HIGH);
    n.setDescription("Te avisa antes de cada turno");
    nm.createNotificationChannel(n);
    NotificationChannel a = new NotificationChannel(CH_A, "Alarma antes de entrar", NotificationManager.IMPORTANCE_HIGH);
    a.setDescription("Suena con el tono de alarma del celular");
    Uri snd = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
    if (snd == null) snd = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
    a.setSound(snd, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
    a.enableVibration(true);
    a.setVibrationPattern(new long[]{0, 800, 400, 800, 400, 800});
    a.setBypassDnd(true);
    a.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
    nm.createNotificationChannel(a);
    ch(nm, CH_F, "¿Terminaste?", "Al terminar el turno, para marcarlo como realizado");
    ch(nm, CH_C, "Cierre del kiosco", "Empezar el cierre y fichar la salida");
    ch(nm, CH_B, "Basura", "Aviso para sacar la basura");
    ch(nm, CH_Q, "Notas rápidas", "Avisos de tus notas");
    ch(nm, CH_H, "Horarios y fletes", "Cuando te asignan o te cambian un turno o una ruta");
  }
  /* canales que se crean recién con el primer aviso de ese tipo */
  static void channel(Context c, String id) {
    if (Build.VERSION.SDK_INT < 26) return;
    NotificationManager nm = c.getSystemService(NotificationManager.class);
    if (CH_S.equals(id)) ch(nm, CH_S, "Cambios de turno", "Pedidos de tus compañeros y respuestas");
    else if (CH_E2.equals(id)) ch(nm, CH_E2, "Emergencia terminada", "Cuando el empleado avisa que está bien");
    else if (CH_E.equals(id)) {
      NotificationChannel e = new NotificationChannel(CH_E, "Emergencias", NotificationManager.IMPORTANCE_HIGH);
      e.setDescription("Cuando un empleado aprieta el botón de emergencia");
      e.enableVibration(true);
      e.setVibrationPattern(new long[]{0, 700, 300, 700, 300, 700});
      e.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
      nm.createNotificationChannel(e);
    }
  }
  private static void ch(NotificationManager nm, String id, String name, String desc) {
    if (Build.VERSION.SDK_INT < 26) return;
    NotificationChannel c = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH);
    c.setDescription(desc);
    nm.createNotificationChannel(c);
  }
}
