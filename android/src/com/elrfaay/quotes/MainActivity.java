package com.elrfaay.quotes;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.KeyguardManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import java.io.FileOutputStream;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceResponse;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.OutputStream;
import org.json.JSONObject;

/** WebView shell. The page talks to it through window.Android (save, call). */
public class MainActivity extends Activity {
    static final int REQ_SAVE = 1, REQ_FILE = 2, REQ_AUTH = 3, REQ_PERM = 4, REQ_CAM = 6;
    private WebView web;
    private byte[] pending;
    private ValueCallback<Uri[]> filecb;
    private Uri camUri;
    private int authId = -1;
    private int locId = -1;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (filecb != null) filecb.onReceiveValue(null);
                filecb = cb;
                if (p.isCaptureEnabled() && wantsImage(p.getAcceptTypes()) && startCamera()) return true;
                try { startActivityForResult(p.createIntent(), REQ_FILE); }
                catch (Exception e) { filecb = null; cb.onReceiveValue(null); return false; }
                return true;
            }
        });
        /* Offline OCR lives in assets/ocr and is served on a virtual https origin so Web Workers and fetch work
           (the main page stays on file:///android_asset so saved data keeps its origin). */
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, String url) {
                String pre = "https://appassets.questra/";
                if (url == null || !url.startsWith(pre)) return null;
                String path = url.substring(pre.length());
                int q = path.indexOf('?'); if (q >= 0) path = path.substring(0, q);
                if (path.length() == 0) path = "ocr.html";
                if (path.contains("..")) return null;
                try {
                    java.io.InputStream in = getAssets().open("ocr/" + path);
                    String mime = path.endsWith(".js") ? "text/javascript" : path.endsWith(".html") ? "text/html" : "application/octet-stream";
                    WebResourceResponse r = new WebResourceResponse(mime, "utf-8", in);
                    if (Build.VERSION.SDK_INT >= 21) {
                        java.util.HashMap<String, String> h = new java.util.HashMap<String, String>();
                        h.put("Access-Control-Allow-Origin", "*");
                        r.setResponseHeaders(h);
                    }
                    return r;
                } catch (Exception e) { return null; }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w, String url) {
                if (url != null && (url.startsWith("file:///android_asset") || url.startsWith("https://appassets.questra/"))) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { }
                return true;   /* same as before: links leave the app */
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        web.loadUrl("file:///android_asset/index.html");
        setContentView(web);
        AlarmReceiver.rescheduleAll(this);
    }

    private static boolean wantsImage(String[] types) {
        if (types == null) return false;
        for (String t : types) if (t != null && t.startsWith("image")) return true;
        return false;
    }

    /** Takes a photo with the system camera; the picture is written through PhotoProvider. */
    private boolean startCamera() {
        try {
            java.io.File dir = new java.io.File(getCacheDir(), "cam");
            dir.mkdirs();
            String name = "p" + System.currentTimeMillis() + ".jpg";
            camUri = Uri.parse("content://" + PhotoProvider.AUTH + "/" + name);
            Intent i = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
            i.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, camUri);
            i.setClipData(android.content.ClipData.newRawUri("", camUri));
            i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(i, REQ_CAM);
            return true;
        } catch (Exception e) { camUri = null; return false; }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.__back?window.__back():false", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"true".equals(v)) MainActivity.super.onBackPressed(); }
        });
    }

    /* ---------- bridge ---------- */
    public class Bridge {
        /** True when the phone is in dark mode (the WebView does not pass this to CSS by itself). */
        @JavascriptInterface public boolean night() {
            return (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        }
        @JavascriptInterface public void save(final String name, final String data) {
            runOnUiThread(new Runnable() { public void run() {
                pending = Base64.decode(data, Base64.DEFAULT);
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime(name));
                i.putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, REQ_SAVE); } catch (Exception e) { toast("مش قادر أفتح شاشة الحفظ"); }
            }});
        }
        /** History of made files: a private copy under files/docs (stays until the user deletes it). */
        private java.io.File docFile(String name) {
            java.io.File d = new java.io.File(getFilesDir(), "docs"); d.mkdirs();
            return new java.io.File(d, String.valueOf(name).replaceAll("[\\\\/:*?\"<>|]", " "));
        }
        @JavascriptInterface public boolean keep(String name, String data) {
            try { FileOutputStream o = new FileOutputStream(docFile(name)); o.write(Base64.decode(data, Base64.DEFAULT)); o.close(); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public String docB64(String name) {
            try {
                java.io.File f = docFile(name); java.io.FileInputStream in = new java.io.FileInputStream(f);
                byte[] b = new byte[(int) f.length()]; int n = 0; while (n < b.length) { int r = in.read(b, n, b.length - n); if (r < 0) break; n += r; } in.close();
                return Base64.encodeToString(b, Base64.NO_WRAP);
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void dropDoc(String name) { docFile(name).delete(); }
        /** Opens a kept file in the phone's viewer (PDF/Word/Excel apps). */
        @JavascriptInterface public void view(final String name, final String mime) {
            try {
                java.io.File src = docFile(name); java.io.File dir = new java.io.File(getCacheDir(), "cam"); dir.mkdirs();
                java.io.File dst = new java.io.File(dir, src.getName());
                java.io.FileInputStream in = new java.io.FileInputStream(src); FileOutputStream o = new FileOutputStream(dst);
                byte[] b = new byte[8192]; int r; while ((r = in.read(b)) > 0) o.write(b, 0, r); in.close(); o.close();
                final android.net.Uri uri = new android.net.Uri.Builder().scheme("content").authority("com.elrfaay.quotes.photos").appendPath(src.getName()).build();
                runOnUiThread(new Runnable() { public void run() {
                    Intent i = new Intent(Intent.ACTION_VIEW); i.setDataAndType(uri, mime); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try { startActivity(i); } catch (Exception e) { toast("مفيش برنامج يفتح الملف ده"); }
                }});
            } catch (Exception e) { toast("الملف مش موجود"); }
        }
        /** Share sheet (WhatsApp etc.) for a PDF given as base64. */
        @JavascriptInterface public void share(final String name, final String data) {
            try {
                final String fn = (name == null ? "document.pdf" : name).replaceAll("[\\\\/:*?\"<>|]", " ");
                java.io.File dir = new java.io.File(getCacheDir(), "cam"); dir.mkdirs();
                java.io.File f = new java.io.File(dir, fn);
                FileOutputStream o = new FileOutputStream(f); o.write(Base64.decode(data, Base64.DEFAULT)); o.close();
                final android.net.Uri uri = new android.net.Uri.Builder().scheme("content").authority("com.elrfaay.quotes.photos").appendPath(fn).build();
                runOnUiThread(new Runnable() { public void run() {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("application/pdf"); i.putExtra(Intent.EXTRA_STREAM, uri); i.putExtra(Intent.EXTRA_SUBJECT, fn);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(i, "مشاركة"));
                }});
            } catch (Exception e) { toast("المشاركة مش متاحة"); }
        }
        /** Opens the phone's print screen (printers list) for a PDF given as base64. */
        @JavascriptInterface public void print(final String name, final String data) {
            final byte[] pdf = Base64.decode(data, Base64.DEFAULT);
            final String title = name == null ? "document" : name;
            runOnUiThread(new Runnable() { public void run() {
                try {
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    pm.print(title, new PrintDocumentAdapter() {
                        @Override public void onLayout(PrintAttributes o, PrintAttributes n, CancellationSignal c, LayoutResultCallback cb, Bundle b) {
                            if (c.isCanceled()) { cb.onLayoutCancelled(); return; }
                            cb.onLayoutFinished(new PrintDocumentInfo.Builder(title).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN).build(), true);
                        }
                        @Override public void onWrite(PageRange[] pages, ParcelFileDescriptor dest, CancellationSignal c, WriteResultCallback cb) {
                            try {
                                OutputStream out = new FileOutputStream(dest.getFileDescriptor());
                                out.write(pdf); out.flush();
                                cb.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
                            } catch (Exception e) { cb.onWriteFailed(e.getMessage()); }
                        }
                    }, null);
                } catch (Exception e) { toast("الطباعة مش متاحة"); }
            }});
        }
        /** Async call from the page: result comes back through window.__nat(id, json). */
        @JavascriptInterface public void call(final int id, final String name, final String arg) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    if ("auth".equals(name)) auth(id, arg);
                    else if ("location".equals(name)) location(id);
                    else if ("alarms".equals(name)) alarms(id, arg);
                    else if ("update".equals(name)) update(id, arg);
                    else reply(id, err("أمر غير معروف"));
                } catch (Exception e) { reply(id, err(String.valueOf(e.getMessage()))); }
            }});
        }
    }

    static String mime(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        if (n.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        if (n.endsWith(".json")) return "application/json";
        return "application/pdf";
    }
    /* Self-update from the public GitHub release "latest": check = read version.json; install = download the APK and open the system installer. */
    static final String REL = "https://github.com/ELRFAAY/Quotes/releases/download/latest/";
    static String httpText(String u) throws Exception {
        java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(u).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(20000); c.setRequestProperty("User-Agent", "AlamTabreed");
        java.io.InputStream in = c.getInputStream(); java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
        byte[] b = new byte[4096]; int r; while ((r = in.read(b)) > 0) o.write(b, 0, r); in.close();
        return o.toString("UTF-8");
    }
    void update(final int id, final String arg) {
        new Thread(new Runnable() { public void run() {
            String res;
            try {
                if ("check".equals(arg)) {
                    JSONObject o = new JSONObject(httpText(REL + "version.json?t=" + System.currentTimeMillis()));
                    android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                    res = new JSONObject().put("ok", true).put("code", o.getInt("versionCode")).put("name", o.optString("versionName")).put("cur", pi.versionCode).put("curName", pi.versionName).toString();
                } else {
                    java.io.File dir = new java.io.File(getCacheDir(), "cam"); dir.mkdirs();
                    java.io.File f = new java.io.File(dir, "update.apk");
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(REL + "AlamTabreed-android.apk").openConnection();
                    c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setRequestProperty("User-Agent", "AlamTabreed");
                    java.io.InputStream in = c.getInputStream(); FileOutputStream o = new FileOutputStream(f);
                    byte[] b = new byte[16384]; int r; long n = 0; while ((r = in.read(b)) > 0) { o.write(b, 0, r); n += r; } in.close(); o.close();
                    if (n < 1000000) throw new Exception("الملف ناقص");
                    final boolean[] ok = {true};
                    runOnUiThread(new Runnable() { public void run() {
                        try {
                            if (android.os.Build.VERSION.SDK_INT >= 26 && !((Boolean) PackageManager.class.getMethod("canRequestPackageInstalls").invoke(getPackageManager()))) {
                                ok[0] = false;
                                startActivity(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", android.net.Uri.parse("package:" + getPackageName())));
                            } else {
                                android.net.Uri uri = new android.net.Uri.Builder().scheme("content").authority("com.elrfaay.quotes.photos").appendPath("update.apk").build();
                                Intent i = new Intent(Intent.ACTION_VIEW); i.setDataAndType(uri, "application/vnd.android.package-archive");
                                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i);
                            }
                        } catch (Exception e) { ok[0] = false; }
                    }});
                    Thread.sleep(600);
                    res = ok[0] ? new JSONObject().put("ok", true).toString() : err("perm");
                }
            } catch (Exception e) { res = err(String.valueOf(e.getMessage())); }
            final String out = res;
            runOnUiThread(new Runnable() { public void run() { reply(id, out); } });
        }}).start();
    }
    static String err(String m) { try { return new JSONObject().put("err", m).toString(); } catch (Exception e) { return "{\"err\":\"error\"}"; } }
    void reply(int id, String json) { web.evaluateJavascript("window.__nat&&window.__nat(" + id + "," + json + ")", null); }
    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }

    /* ---------- face / lock-screen check ---------- */
    void auth(int id, String title) {
        KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        if (km == null || !km.isKeyguardSecure()) { reply(id, err("فعّل قفل للموبايل (وش أو بصمة أو رقم سري) الأول")); return; }
        /* The system confirm screen offers face / fingerprint when enrolled, with PIN as fallback. */
        Intent i = km.createConfirmDeviceCredentialIntent(title == null || title.length() == 0 ? "تأكيد الهوية" : title, null);
        if (i == null) { reply(id, err("مفيش قفل شاشة")); return; }
        authId = id;
        try { startActivityForResult(i, REQ_AUTH); } catch (Exception e) { authId = -1; reply(id, err("مش قادر أفتح شاشة التحقق")); }
    }

    /* ---------- location ---------- */
    void location(final int id) {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            locId = id;
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_PERM);
            return;
        }
        final LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        final boolean gps = lm.isProviderEnabled(LocationManager.GPS_PROVIDER), net = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
        if (!gps && !net) { reply(id, err("شغّل الموقع (GPS) في الموبايل")); return; }
        final boolean[] done = {false};
        final LocationListener[] ls = new LocationListener[2];
        final Runnable[] timeout = new Runnable[1];
        final Runnable finishNone = new Runnable() { public void run() {
            if (done[0]) return; done[0] = true;
            for (LocationListener l : ls) if (l != null) lm.removeUpdates(l);
            Location best = null;
            for (String p : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
                try { Location l = lm.getLastKnownLocation(p); if (l != null && System.currentTimeMillis() - l.getTime() < 120000 && (best == null || l.getAccuracy() < best.getAccuracy())) best = l; } catch (SecurityException e) { }
            }
            if (best == null) reply(id, err("مقدرتش أحدد موقعك. اطلع مكان مفتوح وجرب تاني"));
            else reply(id, loc(best));
        }};
        timeout[0] = finishNone;
        String[] provs = {gps ? LocationManager.GPS_PROVIDER : null, net ? LocationManager.NETWORK_PROVIDER : null};
        for (int k = 0; k < 2; k++) {
            if (provs[k] == null) continue;
            ls[k] = new LocationListener() {
                public void onLocationChanged(Location l) {
                    if (done[0]) return; done[0] = true; ui.removeCallbacks(timeout[0]);
                    for (LocationListener x : ls) if (x != null) lm.removeUpdates(x);
                    reply(id, loc(l));
                }
                public void onStatusChanged(String p, int s, Bundle b) { }
                public void onProviderEnabled(String p) { }
                public void onProviderDisabled(String p) { }
            };
            try { lm.requestSingleUpdate(provs[k], ls[k], Looper.getMainLooper()); } catch (SecurityException e) { ls[k] = null; }
        }
        ui.postDelayed(timeout[0], 20000);
    }
    static String loc(Location l) {
        try {
            boolean mock = Build.VERSION.SDK_INT >= 18 && l.isFromMockProvider();
            return new JSONObject().put("lat", l.getLatitude()).put("lon", l.getLongitude()).put("acc", l.getAccuracy()).put("mock", mock).toString();
        } catch (Exception e) { return err("location"); }
    }

    /* ---------- reminders ---------- */
    void alarms(int id, String json) {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_PERM + 1);
        AlarmReceiver.save(this, json);
        AlarmReceiver.rescheduleAll(this);
        reply(id, "{\"ok\":true}");
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_PERM && locId >= 0) {
            int id = locId; locId = -1;
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) location(id);
            else reply(id, err("لازم تسمح للتطبيق بالموقع"));
        }
    }

    /* ---------- activity results ---------- */
    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE) {
            if (filecb != null) { filecb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data)); filecb = null; }
        } else if (req == REQ_CAM) {
            if (filecb != null) {
                filecb.onReceiveValue(res == RESULT_OK && camUri != null ? new Uri[]{camUri} : null);
                filecb = null;
            }
        } else if (req == REQ_AUTH) {
            int id = authId; authId = -1;
            if (id >= 0) reply(id, res == RESULT_OK ? "{\"ok\":true}" : err("التحقق اتلغى"));
        } else if (req == REQ_SAVE && res == RESULT_OK && data != null && pending != null) {
            final Uri uri = data.getData();
            try { OutputStream o = getContentResolver().openOutputStream(uri); o.write(pending); o.close(); }
            catch (Exception e) { toast("الحفظ فشل، جرب تاني"); return; }
            new AlertDialog.Builder(this).setMessage("اتحفظ الملف")
                .setPositiveButton("مشاركة", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { send(Intent.ACTION_SEND, uri); } })
                .setNeutralButton("فتح", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { send(Intent.ACTION_VIEW, uri); } })
                .setNegativeButton("تمام", null).show();
        }
    }

    void send(String action, Uri uri) {
        ContentResolver cr = getContentResolver();
        String t = cr.getType(uri);
        if (t == null) t = "application/pdf";
        Intent i = new Intent(action);
        if (Intent.ACTION_SEND.equals(action)) { i.setType(t); i.putExtra(Intent.EXTRA_STREAM, uri); }
        else i.setDataAndType(uri, t);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { startActivity(Intent.createChooser(i, null)); } catch (Exception e) { toast("مفيش تطبيق يفتح الملف"); }
    }
}
