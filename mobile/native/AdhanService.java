package org.waqf.maktabasunnah;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;

/** يشغّل الأذان كاملاً على صوت «المنبّه» (يُسمع حتى والجوال صامت) مع زر إيقاف في الإشعار */
public class AdhanService extends Service implements SensorEventListener {
    static final String STOP = "org.waqf.maktabasunnah.ADHAN_STOP";
    static final String CH = "adhan_live";
    static final int NID = 7001;
    private MediaPlayer mp;
    static volatile MediaPlayer cur;
    static volatile boolean ended = true;

    /** موضع الصوت لشاشة الأذان: «الموضع|المدة|الحالة» */
    static String posInfo() {
        MediaPlayer m = cur;
        try { if (m != null && !ended) return m.getCurrentPosition() + "|" + m.getDuration() + "|play"; } catch (Exception ignored) { }
        return "0|0|done";
    }
    private String title = "", body = "";
    private SensorManager sm;
    private boolean wasUp = false;
    private long downSince = 0;

    /** قلب الجوال على وجهه يوقف الأذان حتى لو لم تظهر شاشة الأذان (بعض الأجهزة تمنعها في الخلفية) */
    private void startFlip() {
        stopFlip();
        if (!getSharedPreferences("adhan", MODE_PRIVATE).getBoolean("flip", true)) return;
        try {
            sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
            Sensor a = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            wasUp = false; downSince = 0;
            if (a != null) sm.registerListener(this, a, SensorManager.SENSOR_DELAY_NORMAL);
        } catch (Exception ignored) { }
    }
    private void stopFlip() { try { if (sm != null) sm.unregisterListener(this); } catch (Exception ignored) { } sm = null; }
    @Override public void onSensorChanged(SensorEvent e) {
        float z = e.values[2];
        if (z > 3f) { wasUp = true; downSince = 0; return; }
        if (z < -7.5f && wasUp) {
            long now = System.currentTimeMillis();
            if (downSince == 0) downSince = now;
            else if (now - downSince > 500) { finish(false); }
        } else if (z > -5f) downSince = 0;
    }
    @Override public void onAccuracyChanged(Sensor s, int a) { }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && STOP.equals(intent.getAction())) { finish(false); return START_NOT_STICKY; }
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel c = new NotificationChannel(CH, "الأذان (تشغيل)", NotificationManager.IMPORTANCE_HIGH);
            c.setSound(null, null);
            c.enableVibration(true);
            c.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(c);
        }
        title = intent != null && intent.getStringExtra("title") != null ? intent.getStringExtra("title") : "🕌 الأذان";
        body = intent != null && intent.getStringExtra("body") != null ? intent.getStringExtra("body") : "";
        boolean fajr = intent != null && intent.getBooleanExtra("fajr", false);
        boolean screen = getSharedPreferences("adhan", MODE_PRIVATE).getBoolean("screen", true);
        Intent act = new Intent(this, AdhanActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra("name", intent != null && intent.getStringExtra("name") != null ? intent.getStringExtra("name") : title.replaceAll("^.*صلاة\\s*", "").replace("🕌", "").trim())
            .putExtra("time", intent != null && intent.getStringExtra("time") != null ? intent.getStringExtra("time") : (body.contains(" — ") ? body.substring(body.lastIndexOf(" — ") + 3) : ""))
            .putExtra("place", intent != null && intent.getStringExtra("place") != null ? intent.getStringExtra("place") : (body.contains(" — ") ? body.substring(0, body.lastIndexOf(" — ")) : getSharedPreferences("widget", MODE_PRIVATE).getString("place", "")))
            .putExtra("fajr", fajr);
        PendingIntent ap = PendingIntent.getActivity(this, 2, act, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        Intent stop = new Intent(this, AdhanService.class).setAction(STOP);
        PendingIntent sp = PendingIntent.getService(this, 1, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new NotificationCompat.Builder(this, CH)
            .setContentTitle(title).setContentText(body)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentIntent(screen ? ap : openApp()).setDeleteIntent(sp)
            .setFullScreenIntent(screen ? ap : null, screen)
            .addAction(0, "⏹ إيقاف الأذان", sp)
            .addAction(0, screen ? "🕌 شاشة الأذان" : "📱 فتح التطبيق", screen ? ap : openApp())
            .setOngoing(true).setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(NID, n);
        boolean ov = false;
        try { ov = Build.VERSION.SDK_INT < 23 || android.provider.Settings.canDrawOverlays(this); } catch (Exception ignored) { }
        if (screen && ((intent != null && intent.getBooleanExtra("direct", false)) || ov)) { try { startActivity(act); } catch (Exception ignored) { } }

        release();
        startFlip();
        try {
            // الصوت المختار: من الإعدادات (أو من طلب التجربة)، وملفات المستخدم تُحفظ داخل التطبيق
            String voice = intent != null && intent.getStringExtra("voice") != null ? intent.getStringExtra("voice")
                : getSharedPreferences("adhan", MODE_PRIVATE).getString(fajr ? "voice_fajr" : "voice", fajr ? "shayba" : "afasy");
            mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            java.io.File custom = new java.io.File(getFilesDir(), fajr ? "adhan_custom_fajr.mp3" : "adhan_custom.mp3");
            if ("custom".equals(voice) && custom.exists()) {
                mp.setDataSource(custom.getAbsolutePath());
            } else {
                String raw = "makkah".equals(voice) ? "adhan_makkah" : "shayba".equals(voice) ? "adhan_fajr" : "afasy".equals(voice) ? "adhan" : (fajr ? "adhan_fajr" : "adhan");
                int res = getResources().getIdentifier(raw, "raw", getPackageName());
                AssetFileDescriptor afd = getResources().openRawResourceFd(res);
                mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                afd.close();
            }
            mp.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            mp.setOnCompletionListener(m -> finish(true));
            mp.setOnErrorListener((m, w, x) -> { finish(true); return true; });
            mp.prepare();
            mp.start();
            cur = mp; ended = false;
        } catch (Exception e) { finish(true); }
        return START_NOT_STICKY;
    }

    private PendingIntent openApp() {
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        return PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** بعد انتهاء الأذان يبقى إشعار عادي صامت بدخول الوقت */
    private void finish(boolean keepNote) {
        release();
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        if (keepNote && title.length() > 0) {
            Notification n = new NotificationCompat.Builder(this, CH)
                .setContentTitle(title).setContentText(body)
                .setSmallIcon(R.drawable.ic_stat_notify)
                .setContentIntent(openApp()).setAutoCancel(true).setSilent(true).build();
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NID + 1, n);
        }
        stopSelf();
    }

    private void release() {
        stopFlip();
        ended = true; cur = null;
        if (mp != null) { try { mp.stop(); } catch (Exception ignored) { } mp.release(); mp = null; }
    }

    @Override public void onDestroy() { release(); super.onDestroy(); }
}
