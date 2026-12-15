package ar.nico.adondetrabajo;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.Toast;
import org.json.JSONArray;

/* Botón "Marcar realizado" del aviso "¿Terminaste?": guarda el turno y la app lo marca al abrirse. */
public class DoneReceiver extends BroadcastReceiver {
  static final String KEY = "done";
  @Override public void onReceive(Context c, Intent in) {
    String sid = in.getStringExtra("sid");
    ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(in.getIntExtra("nid", 0));
    if (sid == null) return;
    add(c, sid);
    String to = in.getStringExtra("smsTo"), txt = in.getStringExtra("smsText");
    if (to != null && txt != null) {
      int n = (android.os.Build.VERSION.SDK_INT < 23 || c.checkSelfPermission("android.permission.SEND_SMS") == android.content.pm.PackageManager.PERMISSION_GRANTED) ? sms(c, to, txt) : -1;
      Toast.makeText(c, n > 0 ? "Turno marcado como realizado y aviso enviado por SMS" : "Turno marcado. No se pudo mandar el SMS", Toast.LENGTH_LONG).show();
      return;
    }
    Toast.makeText(c, "Turno marcado como realizado", Toast.LENGTH_SHORT).show();
  }
  static synchronized void add(Context c, String sid) {
    SharedPreferences sp = c.getSharedPreferences(Sched.PREFS, 0);
    try {
      JSONArray a = new JSONArray(sp.getString(KEY, "[]"));
      a.put(sid);
      sp.edit().putString(KEY, a.toString()).apply();
    } catch (Exception e) { sp.edit().putString(KEY, "[\"" + sid.replace("\"", "") + "\"]").apply(); }
  }
  /* 2.5: aviso de fin de turno por SMS (hasta 3 números). Devuelve cuántos salieron. */
  @SuppressWarnings("deprecation")
  static int sms(Context c, String numsJson, String text) {
    int n = 0;
    try {
      android.telephony.SmsManager sm = android.os.Build.VERSION.SDK_INT >= 31 ? c.getSystemService(android.telephony.SmsManager.class) : android.telephony.SmsManager.getDefault();
      JSONArray a = new JSONArray(numsJson);
      java.util.ArrayList<String> parts = sm.divideMessage(text);
      for (int i = 0; i < a.length() && i < 3; i++) {
        String to = a.getString(i).replaceAll("[^0-9+]", "");
        if (to.length() < 6) continue;
        try { sm.sendMultipartTextMessage(to, null, parts, null, null); n++; } catch (Exception e) {}
      }
    } catch (Exception e) {}
    return n;
  }
  static synchronized String take(Context c) {
    SharedPreferences sp = c.getSharedPreferences(Sched.PREFS, 0);
    String v = sp.getString(KEY, "[]");
    sp.edit().remove(KEY).apply();
    return v;
  }
}
