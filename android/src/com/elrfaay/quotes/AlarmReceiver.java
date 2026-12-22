package com.elrfaay.quotes;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Daily reminders. The page sends [{id,hour,min,text,off:[Calendar.DAY_OF_WEEK,...]}].
 * Each alarm fires once; when it fires we show the notification and set the next day's alarm.
 */
public class AlarmReceiver extends BroadcastReceiver {
    static final String PREFS = "alarms", KEY = "list", CHANNEL = "attendance";

    static void save(Context c, String json) { c.getSharedPreferences(PREFS, 0).edit().putString(KEY, json).apply(); }
    static JSONArray load(Context c) {
        try { return new JSONArray(c.getSharedPreferences(PREFS, 0).getString(KEY, "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    static PendingIntent pi(Context c, JSONObject a, boolean create) {
        Intent i = new Intent(c, AlarmReceiver.class).putExtra("id", a.optInt("id")).putExtra("text", a.optString("text")).putExtra("hour", a.optInt("hour")).putExtra("min", a.optInt("min")).putExtra("off", a.optString("off", "[]"));
        i.setAction("alarm." + a.optInt("id"));
        return PendingIntent.getBroadcast(c, a.optInt("id"), i, (create ? PendingIntent.FLAG_UPDATE_CURRENT : PendingIntent.FLAG_NO_CREATE) | 0x04000000);
    }

    static long next(int hour, int min, boolean afterNow) {
        Calendar t = Calendar.getInstance();
        t.set(Calendar.HOUR_OF_DAY, hour); t.set(Calendar.MINUTE, min); t.set(Calendar.SECOND, 0); t.set(Calendar.MILLISECOND, 0);
        if (afterNow && t.getTimeInMillis() <= System.currentTimeMillis() + 1000) t.add(Calendar.DAY_OF_MONTH, 1);
        return t.getTimeInMillis();
    }

    static void set(Context c, JSONObject a, long when) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = pi(c, a, true);
        boolean exact = true;
        if (Build.VERSION.SDK_INT >= 31) {
            try { exact = (Boolean) AlarmManager.class.getMethod("canScheduleExactAlarms").invoke(am); } catch (Exception e) { exact = false; }
        }
        if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, p);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, p);
    }

    static void rescheduleAll(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        JSONArray l = load(c);
        for (int k = 0; k < l.length(); k++) {
            JSONObject a = l.optJSONObject(k);
            if (a == null) continue;
            am.cancel(pi(c, a, true));
            set(c, a, next(a.optInt("hour"), a.optInt("min"), true));
        }
    }

    @Override public void onReceive(Context c, Intent i) {
        int hour = i.getIntExtra("hour", 0), min = i.getIntExtra("min", 0);
        JSONObject a = new JSONObject();
        try { a.put("id", i.getIntExtra("id", 0)).put("hour", hour).put("min", min).put("text", i.getStringExtra("text")).put("off", i.getStringExtra("off")); } catch (Exception e) { }
        /* next day first, so a failure below never stops the chain */
        Calendar n = Calendar.getInstance(); n.setTimeInMillis(next(hour, min, true));
        set(c, a, n.getTimeInMillis());
        boolean off = false;
        try {
            JSONArray o = new JSONArray(i.getStringExtra("off"));
            int today = Calendar.getInstance().get(Calendar.DAY_OF_WEEK);
            for (int k = 0; k < o.length(); k++) if (o.getInt(k) == today) off = true;
        } catch (Exception e) { }
        if (!off) show(c, i.getStringExtra("text"), i.getIntExtra("id", 0));
    }

    @SuppressWarnings("deprecation")
    static void show(Context c, String text, int id) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b = new Notification.Builder(c);
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                Class<?> ch = Class.forName("android.app.NotificationChannel");
                Object chan = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance(CHANNEL, "الحضور والانصراف", 4);
                nm.getClass().getMethod("createNotificationChannel", ch).invoke(nm, chan);
                Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, CHANNEL);
            }
        } catch (Exception e) { }
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000);
        b.setSmallIcon(android.R.drawable.ic_popup_reminder).setContentTitle("عالم التبريد").setContentText(text).setContentIntent(open).setAutoCancel(true);
        try { nm.notify(1000 + id, b.build()); } catch (Exception e) { }
    }
}
