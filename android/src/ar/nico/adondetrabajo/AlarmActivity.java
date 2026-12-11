package ar.nico.adondetrabajo;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class AlarmActivity extends Activity {
  private int nid;
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
    else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    Intent in = getIntent();
    nid = in.getIntExtra("nid", 0);
    float d = getResources().getDisplayMetrics().density;
    LinearLayout l = new LinearLayout(this);
    l.setOrientation(LinearLayout.VERTICAL);
    l.setGravity(Gravity.CENTER);
    l.setBackgroundColor(0xFF6D28D9);
    int p = (int) (28 * d);
    l.setPadding(p, p, p, p);
    TextView t = new TextView(this);
    t.setText(in.getStringExtra("title"));
    t.setTextColor(Color.WHITE); t.setTextSize(30); t.setTypeface(Typeface.DEFAULT_BOLD); t.setGravity(Gravity.CENTER);
    TextView s = new TextView(this);
    s.setText(in.getStringExtra("text"));
    s.setTextColor(0xFFE9DDFF); s.setTextSize(19); s.setGravity(Gravity.CENTER); s.setPadding(0, (int) (14 * d), 0, (int) (36 * d));
    Button stop = new Button(this);
    stop.setText("Detener alarma"); stop.setTextSize(19); stop.setAllCaps(false); stop.setTextColor(0xFF5B21B6);
    GradientDrawable bg = new GradientDrawable(); bg.setColor(Color.WHITE); bg.setCornerRadius(16 * d); stop.setBackground(bg);
    stop.setPadding((int) (36 * d), (int) (14 * d), (int) (36 * d), (int) (14 * d));
    stop.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { finishAlarm(); } });
    l.addView(t); l.addView(s); l.addView(stop);
    setContentView(l);
  }
  private void finishAlarm() {
    ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancel(nid);
    finish();
  }
  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() { finishAlarm(); }
}
