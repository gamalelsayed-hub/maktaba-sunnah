package org.waqf.maktabasunnah;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** إشعار دائم في لوحة الإشعارات: الصلاة القادمة وعدّ تنازلي وأزرار الأذكار (اختياري، يفعّله المستخدم) */
public class PrayerNotif {
    static final String CH = "prayer_now";
    static final int NID = 4711;

    static void update(Context c) {
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (!PrayerWidget.prefs(c).getBoolean("notif", false)) { nm.cancel(NID); return; }
            long now = System.currentTimeMillis();
            JSONArray a = PrayerWidget.times(c);
            JSONObject nx = null;
            for (int k = 0; k < a.length(); k++) { JSONObject o = a.optJSONObject(k); if (o != null && o.optLong("at", 0) > now) { nx = o; break; } }
            if (nx == null) { nm.cancel(NID); return; }
            if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
                NotificationChannel ch = new NotificationChannel(CH, "الصلاة القادمة", NotificationManager.IMPORTANCE_LOW);
                ch.setShowBadge(false); ch.setSound(null, null); ch.enableVibration(false);
                nm.createNotificationChannel(ch);
            }
            long at = nx.optLong("at");
            String place = PrayerWidget.prefs(c).getString("place", "");
            String tm = new SimpleDateFormat("h:mm a", new Locale("ar", "SA")).format(new Date(at));
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH) : new Notification.Builder(c);
            b.setSmallIcon(R.drawable.ic_stat_notify)
                .setContentTitle("الصلاة القادمة: " + nx.optString("n") + " — " + tm)
                .setContentText(place.length() > 0 ? place : "مواقيت الصلاة")
                .setWhen(at).setShowWhen(true).setOngoing(true).setOnlyAlertOnce(true)
                .setContentIntent(PrayerWidget.open(c, 10, "#/prayer"));
            if (Build.VERSION.SDK_INT >= 24) { b.setUsesChronometer(true); }
            if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(true);
            if (Build.VERSION.SDK_INT >= 23) {
                b.addAction(new Notification.Action.Builder(null, "أذكار الصباح", PrayerWidget.open(c, 11, "#/adhkar/sabah")).build());
                b.addAction(new Notification.Action.Builder(null, "أذكار المساء", PrayerWidget.open(c, 12, "#/adhkar/masa")).build());
                b.addAction(new Notification.Action.Builder(null, "المسبحة", PrayerWidget.open(c, 13, "#/adhkar/tasbih")).build());
            }
            nm.notify(NID, b.build());
        } catch (Exception ignored) { }
    }
}
