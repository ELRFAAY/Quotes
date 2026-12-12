package com.elrfaay.quotes;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Re-creates the daily reminders after a reboot or an app update. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { AlarmReceiver.rescheduleAll(c); }
}
