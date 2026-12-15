package ar.nico.adondetrabajo;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;

public class AlarmReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent in) {
    Sched.channels(c);
    boolean alarm = "a".equals(in.getStringExtra("type"));
    int nid = in.getIntExtra("nid", 2000);
    String title = in.getStringExtra("title"), text = in.getStringExtra("text");
    PendingIntent open = PendingIntent.getActivity(c, nid, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    String ch = in.getStringExtra("ch");
    if (ch == null || ch.length() == 0) ch = Sched.CH_N;
    Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, alarm ? Sched.CH_A : ch) : new Notification.Builder(c);
    b.setSmallIcon(R.drawable.ic_stat).setColor(0xFF6D28D9).setContentTitle(title).setContentText(text)
      .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true).setContentIntent(open)
      .setCategory(alarm ? Notification.CATEGORY_ALARM : Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC);
    if (Build.VERSION.SDK_INT < 26) {
      b.setPriority(Notification.PRIORITY_MAX).setDefaults(Notification.DEFAULT_VIBRATE);
      if (alarm) b.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
      else b.setDefaults(Notification.DEFAULT_ALL);
    }
    if (alarm) {
      Intent ai = new Intent(c, AlarmActivity.class).putExtra("title", title).putExtra("text", text).putExtra("nid", nid).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION);
      PendingIntent full = PendingIntent.getActivity(c, nid + 500, ai, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      b.setFullScreenIntent(full, true).setOngoing(true).setContentIntent(full);
      Intent stop = new Intent(c, StopReceiver.class).putExtra("nid", nid);
      PendingIntent sp = PendingIntent.getBroadcast(c, nid + 700, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      b.addAction(new Notification.Action.Builder(null, "Detener", sp).build());
    }
    String sid = in.getStringExtra("sid");
    if (!alarm && "done".equals(in.getStringExtra("act")) && sid != null && sid.length() > 0) {
      String av = in.getStringExtra("av"), avto = in.getStringExtra("avto");
      PendingIntent dp;
      if ("wa".equals(av) && avto != null && avto.startsWith("https://wa.me/")) {
        /* con aviso por WhatsApp: abre la app, marca el turno y abre WhatsApp con el mensaje */
        Intent d = new Intent(c, MainActivity.class).putExtra("adtDone", sid).putExtra("adtUrl", avto).putExtra("nid", nid).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        dp = PendingIntent.getActivity(c, nid + 900, d, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      } else {
        Intent d = new Intent(c, DoneReceiver.class).putExtra("sid", sid).putExtra("nid", nid);
        if ("sms".equals(av) && avto != null && avto.length() > 2) d.putExtra("smsTo", avto).putExtra("smsText", in.getStringExtra("avt"));
        dp = PendingIntent.getBroadcast(c, nid + 900, d, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      }
      b.addAction(new Notification.Action.Builder(null, "Marcar realizado", dp).build());
    }
    Notification n = b.build();
    if (alarm) n.flags |= Notification.FLAG_INSISTENT;
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    try { nm.notify(nid, n); } catch (SecurityException e) { /* sin permiso de notificaciones */ }
  }
}
