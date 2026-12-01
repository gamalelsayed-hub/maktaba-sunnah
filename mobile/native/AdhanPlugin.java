package org.waqf.maktabasunnah;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import android.content.Intent;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** الأذان الحقيقي: منبّه دقيق من النظام يشغّل الأذان كاملاً على صوت المنبّه مع زر إيقاف */
@CapacitorPlugin(name = "Adhan")
public class AdhanPlugin extends Plugin {
    @PluginMethod
    public void schedule(PluginCall call) {
        Context ctx = getContext();
        JSArray items = call.getArray("items");
        AdhanScheduler.cancelAll(ctx);
        AdhanScheduler.save(ctx, items != null ? items.toString() : "[]");
        int n = AdhanScheduler.scheduleAll(ctx);
        JSObject r = new JSObject();
        r.put("count", n);
        r.put("exact", AdhanScheduler.canExact(ctx));
        call.resolve(r);
    }

    /** مواقيت الصلاة لودجت شاشة الجوال: items = [{n: اسم الصلاة, at: بالمللي ثانية}] */
    @PluginMethod
    public void widgetTimes(PluginCall call) {
        JSArray items = call.getArray("items");
        PrayerWidget.save(getContext(), items != null ? items.toString() : "[]", call.getString("place", ""), call.getBoolean("times", true), call.getBoolean("buttons", true), call.getBoolean("notif", false));
        getContext().getSharedPreferences("adhan", Context.MODE_PRIVATE).edit().putBoolean("screen", call.getBoolean("screen", true)).putBoolean("flip", call.getBoolean("flip", true)).apply();
        call.resolve();
    }

    /** فحص الأذونات التي يحتاجها الأذان وشاشته على هذا الجوال */
    @PluginMethod
    public void diagnose(PluginCall call) {
        Context ctx = getContext();
        JSObject r = new JSObject();
        r.put("sdk", Build.VERSION.SDK_INT);
        r.put("maker", Build.MANUFACTURER == null ? "" : Build.MANUFACTURER);
        r.put("model", Build.MODEL == null ? "" : Build.MODEL);
        r.put("notif", NotificationManagerCompat.from(ctx).areNotificationsEnabled());
        boolean fs = true;
        try { if (Build.VERSION.SDK_INT >= 34) fs = ((android.app.NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE)).canUseFullScreenIntent(); } catch (Exception ignored) { }
        r.put("fullscreen", fs);
        r.put("exact", AdhanScheduler.canExact(ctx));
        boolean ov = true;
        try { if (Build.VERSION.SDK_INT >= 23) ov = Settings.canDrawOverlays(ctx); } catch (Exception ignored) { }
        r.put("overlay", ov);
        boolean bat = false;
        try { bat = ((PowerManager) ctx.getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(ctx.getPackageName()); } catch (Exception ignored) { }
        r.put("battery", bat);
        String mk = (Build.MANUFACTURER == null ? "" : Build.MANUFACTURER).toLowerCase();
        r.put("oem", mk.contains("huawei") || mk.contains("honor") || mk.contains("xiaomi") || mk.contains("redmi") || mk.contains("oppo") || mk.contains("realme") || mk.contains("vivo") || mk.contains("samsung") || mk.contains("infinix") || mk.contains("tecno"));
        call.resolve(r);
    }

    /** يفتح الإعداد المناسب: notif | fullscreen | alarm | battery | oem | app */
    @PluginMethod
    public void openSetting(PluginCall call) {
        Context ctx = getContext();
        String k = call.getString("kind", "app"), pk = ctx.getPackageName();
        try {
            Intent i = null;
            if ("notif".equals(k)) i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pk);
            else if ("fullscreen".equals(k) && Build.VERSION.SDK_INT >= 34) i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + pk));
            else if ("alarm".equals(k) && Build.VERSION.SDK_INT >= 31) i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + pk));
            else if ("overlay".equals(k) && Build.VERSION.SDK_INT >= 23) i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + pk));
            else if ("battery".equals(k)) i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            else if ("oem".equals(k)) {
                String[][] cs = { { "com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity" }, { "com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity" }, { "com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity" }, { "com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity" }, { "com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity" }, { "com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity" } };
                for (String[] c : cs) {
                    Intent t = new Intent().setComponent(new ComponentName(c[0], c[1])).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    if (ctx.getPackageManager().resolveActivity(t, 0) != null) { try { ctx.startActivity(t); call.resolve(); return; } catch (Exception ignored) { } }
                }
            }
            if (i == null) i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pk));
            ctx.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (Exception e) {
            try { ctx.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pk)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); call.resolve(); } catch (Exception e2) { call.reject(e2.getMessage()); }
        }
    }

    @PluginMethod
    public void test(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent(ctx, AdhanService.class);
        i.putExtra("title", "🕌 تجربة الأذان");
        i.putExtra("body", "اضغط «إيقاف» لإيقافه");
        i.putExtra("fajr", call.getBoolean("fajr", false));
        i.putExtra("direct", true);
        i.putExtra("name", call.getBoolean("fajr", false) ? "الفجر" : "الظهر");
        i.putExtra("time", new java.text.SimpleDateFormat("h:mm a", new java.util.Locale("ar", "SA")).format(new java.util.Date()));
        if (call.getString("voice") != null) i.putExtra("voice", call.getString("voice"));
        try { ContextCompat.startForegroundService(ctx, i); call.resolve(); }
        catch (Exception e) { call.reject(e.getMessage()); }
    }

    /** اختيار صوت الأذان: afasy | makkah | shayba | custom */
    @PluginMethod
    public void setVoice(PluginCall call) {
        boolean fajr = call.getBoolean("fajr", false);
        getContext().getSharedPreferences("adhan", Context.MODE_PRIVATE).edit()
            .putString(fajr ? "voice_fajr" : "voice", call.getString("voice", fajr ? "shayba" : "afasy")).apply();
        call.resolve();
    }

    /** حفظ ملف أذان من جهاز المستخدم (base64) داخل التطبيق */
    @PluginMethod
    public void setCustom(PluginCall call) {
        boolean fajr = call.getBoolean("fajr", false);
        String data = call.getString("data");
        if (data == null) { call.reject("no data"); return; }
        try {
            byte[] bytes = android.util.Base64.decode(data, android.util.Base64.DEFAULT);
            java.io.File f = new java.io.File(getContext().getFilesDir(), fajr ? "adhan_custom_fajr.mp3" : "adhan_custom.mp3");
            try (java.io.FileOutputStream o = new java.io.FileOutputStream(f)) { o.write(bytes); }
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent(ctx, AdhanService.class);
        i.setAction(AdhanService.STOP);
        try { ctx.startService(i); } catch (Exception ignored) { }
        call.resolve();
    }

    /** الأذكار المسموعة تلقائياً: items = [{id, at, kind, title}] و urls = {sabah:[...], masa:[...], sleep:[...]} */
    @PluginMethod
    public void scheduleAdhkar(PluginCall call) {
        Context ctx = getContext();
        JSArray items = call.getArray("items");
        com.getcapacitor.JSObject urls = call.getObject("urls");
        AdhkarScheduler.cancelAll(ctx);
        android.content.SharedPreferences.Editor ed = AdhkarScheduler.prefs(ctx).edit();
        ed.putString("items", items != null ? items.toString() : "[]");
        if (urls != null) {
            java.util.Iterator<String> it = urls.keys();
            while (it.hasNext()) { String k = it.next(); org.json.JSONArray a = urls.optJSONArray(k); if (a != null) ed.putString("urls_" + k, a.toString()); }
        }
        ed.apply();
        int n = AdhkarScheduler.scheduleAll(ctx);
        JSObject r = new JSObject();
        r.put("count", n);
        call.resolve(r);
    }

    @PluginMethod
    public void testAdhkar(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent(ctx, AdhkarService.class);
        i.putExtra("kind", call.getString("kind", "sabah"));
        i.putExtra("title", call.getString("title", "📿 الأذكار"));
        try { ContextCompat.startForegroundService(ctx, i); call.resolve(); }
        catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void stopAdhkar(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent(ctx, AdhkarService.class).setAction(AdhkarService.CTL).putExtra("cmd", "stop");
        try { ctx.startService(i); } catch (Exception ignored) { }
        call.resolve();
    }

    /** الإذاعات: تشغيل البث بمشغّل أندرويد (يتعامل مع تحويلات الخوادم ويستمر والتطبيق مغلق) */
    @PluginMethod
    public void playRadio(PluginCall call) {
        Context ctx = getContext();
        Intent i = new Intent(ctx, RadioService.class);
        i.putExtra("url", call.getString("url"));
        i.putExtra("title", call.getString("title", "إذاعة القرآن الكريم"));
        try { ContextCompat.startForegroundService(ctx, i); call.resolve(); }
        catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void stopRadio(PluginCall call) {
        Context ctx = getContext();
        if (RadioService.nowUrl != null) {
            Intent i = new Intent(ctx, RadioService.class).setAction(RadioService.CTL).putExtra("cmd", "stop");
            try { ctx.startService(i); } catch (Exception ignored) { }
        }
        call.resolve();
    }

    // إضافة الودجت للشاشة الرئيسية بنافذة تأكيد من النظام (أندرويد 8+)
    @PluginMethod
    public void canPinWidget(PluginCall call) {
        JSObject r = new JSObject();
        boolean ok = false;
        try {
            if (Build.VERSION.SDK_INT >= 26) ok = getContext().getSystemService(AppWidgetManager.class).isRequestPinAppWidgetSupported();
        } catch (Exception ignored) { }
        r.put("supported", ok);
        call.resolve(r);
    }

    @PluginMethod
    public void pinWidget(PluginCall call) {
        JSObject r = new JSObject();
        boolean ok = false;
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                Context ctx = getContext();
                AppWidgetManager m = ctx.getSystemService(AppWidgetManager.class);
                if (m.isRequestPinAppWidgetSupported()) ok = m.requestPinAppWidget(new ComponentName(ctx, PrayerWidget.class), null, null);
            }
        } catch (Exception ignored) { }
        r.put("requested", ok);
        call.resolve(r);
    }

    @PluginMethod
    public void radioState(PluginCall call) {
        JSObject r = new JSObject();
        r.put("url", RadioService.nowUrl == null ? "" : RadioService.nowUrl);
        call.resolve(r);
    }
}
