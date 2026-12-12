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
    SharedPreferences sp = c.getSharedPreferences(Sched.PREFS, 0);
    try {
      JSONArray a = new JSONArray(sp.getString(KEY, "[]"));
      a.put(sid);
      sp.edit().putString(KEY, a.toString()).apply();
    } catch (Exception e) { sp.edit().putString(KEY, "[\"" + sid.replace("\"", "") + "\"]").apply(); }
    Toast.makeText(c, "Turno marcado como realizado", Toast.LENGTH_SHORT).show();
  }
  static synchronized String take(Context c) {
    SharedPreferences sp = c.getSharedPreferences(Sched.PREFS, 0);
    String v = sp.getString(KEY, "[]");
    sp.edit().remove(KEY).apply();
    return v;
  }
}
