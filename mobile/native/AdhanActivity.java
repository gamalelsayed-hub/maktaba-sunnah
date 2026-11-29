package org.waqf.maktabasunnah;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

/** شاشة الأذان: تظهر فوق القفل بخلفيات المساجد ونص الأذان، وتُغلق بزر الإيقاف أو بقلب الجوال على وجهه */
public class AdhanActivity extends Activity implements SensorEventListener {
    private WebView web;
    private SensorManager sm;
    private boolean flipOn = true, wasUp = false;
    private long downSince = 0;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD);
        flipOn = getSharedPreferences("adhan", MODE_PRIVATE).getBoolean("flip", true);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(false);
        web.setBackgroundColor(0xFF06151A);
        web.addJavascriptInterface(new Bridge(), "Native");
        setContentView(web);
        Intent in = getIntent();
        Uri.Builder u = Uri.parse("file:///android_asset/public/adhan/screen.html").buildUpon()
            .appendQueryParameter("n", nz(in.getStringExtra("name")))
            .appendQueryParameter("t", nz(in.getStringExtra("time")))
            .appendQueryParameter("p", nz(in.getStringExtra("place")))
            .appendQueryParameter("f", in.getBooleanExtra("fajr", false) ? "1" : "0")
            .appendQueryParameter("flip", flipOn ? "1" : "0");
        web.loadUrl(u.build().toString());
    }

    private static String nz(String s) { return s == null ? "" : s; }

    @Override protected void onResume() {
        super.onResume();
        if (flipOn) {
            sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
            Sensor a = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (a != null) sm.registerListener(this, a, SensorManager.SENSOR_DELAY_NORMAL);
        }
    }

    @Override protected void onPause() { super.onPause(); if (sm != null) sm.unregisterListener(this); }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); }

    /** الوجه للأسفل = المحور z سالب. نشترط انتقالاً من «وجه للأعلى/مائل» إلى «وجه للأسفل» ثم ثباتاً قصيراً */
    @Override public void onSensorChanged(SensorEvent e) {
        float z = e.values[2];
        if (z > 3f) { wasUp = true; downSince = 0; return; }
        if (z < -7.5f && wasUp) {
            long now = System.currentTimeMillis();
            if (downSince == 0) downSince = now;
            else if (now - downSince > 500) { stopAdhan(); finish(); }
        } else if (z > -5f) downSince = 0;
    }

    @Override public void onAccuracyChanged(Sensor s, int a) { }

    private void stopAdhan() {
        try { startService(new Intent(this, AdhanService.class).setAction(AdhanService.STOP)); } catch (Exception ignored) { }
    }

    @Override protected void onDestroy() { if (web != null) { web.removeJavascriptInterface("Native"); web.destroy(); } super.onDestroy(); }

    class Bridge {
        @JavascriptInterface public String pos() { return AdhanService.posInfo(); }
        @JavascriptInterface public void stop() { stopAdhan(); }
        @JavascriptInterface public void close() { runOnUiThread(AdhanActivity.this::finish); }
    }
}
