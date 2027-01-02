package ar.nico.adondetrabajo;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/** Avisos que manda el servidor (functions/avisos.js): llegan aunque la app esté cerrada. */
public class PushService extends FirebaseMessagingService {
  static final String UID = "pushUid", FID = "pushFid";

  /* Firebase avisa cuál es la instalación de este celu (al entrar y cuando cambia); la página la anota en la cuenta. */
  @Override public void onRegistered(String fid) {
    getSharedPreferences(Sched.PREFS, 0).edit().putString(FID, fid).apply();
    MainActivity.pushFid(fid);
  }

  @Override public void onMessageReceived(RemoteMessage m) { show(this, m.getData(), MainActivity.visible); }

  static void show(Context c, Map<String, String> d, boolean appOpen) {
    SharedPreferences sp = c.getSharedPreferences(Sched.PREFS, 0);
    String to = d.get("to"), title = d.get("title"), text = d.get("text"), tag = d.get("tag"), rep = d.get("rep");
    /* solo los avisos de la cuenta que está abierta en este celu */
    if (to == null || title == null || !to.equals(sp.getString(UID, ""))) return;
    boolean em = "emergencia".equals(d.get("ch"));
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (rep != null) nm.cancel(rep, 1);
    /* con la app a la vista ya aparece el cartel adentro; la emergencia suena igual */
    if (appOpen && !em) return;
    Sched.channels(c);
    String ch = em ? Sched.CH_E : "cambios".equals(d.get("ch")) ? Sched.CH_S : "emergencia-fin".equals(d.get("ch")) ? Sched.CH_E2 : Sched.CH_H;
    Sched.channel(c, ch);
    if (tag == null) tag = ch;
    Intent in = new Intent(c, MainActivity.class).putExtra("adtGo", d.get("go")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent open = PendingIntent.getActivity(c, 7000 + (tag.hashCode() & 0xFFFFF), in, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, ch) : new Notification.Builder(c);
    b.setSmallIcon(R.drawable.ic_stat).setColor(em ? 0xFFDC2626 : 0xFF6D28D9).setContentTitle(title).setContentText(text)
      .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true).setContentIntent(open)
      .setOnlyAlertOnce(true).setShowWhen(true)
      .setCategory(em ? Notification.CATEGORY_ALARM : Notification.CATEGORY_EVENT).setVisibility(Notification.VISIBILITY_PUBLIC);
    if (Build.VERSION.SDK_INT < 26) b.setPriority(em ? Notification.PRIORITY_MAX : Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
    try { nm.notify(tag, 1, b.build()); } catch (SecurityException e) { /* sin permiso de notificaciones */ }
  }
}
