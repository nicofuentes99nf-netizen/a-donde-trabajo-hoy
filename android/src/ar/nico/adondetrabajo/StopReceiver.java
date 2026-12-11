package ar.nico.adondetrabajo;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class StopReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent in) {
    ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(in.getIntExtra("nid", 0));
  }
}
