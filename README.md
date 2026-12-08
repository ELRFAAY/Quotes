# awhsb — Quotes (عروض الأسعار)

Android WebView app (package `com.elrfaay.quotes`, v1.0, minSdk 23).
Fills Word templates (Intercool / United) with a client name, date and line items, then saves a .docx.

- `www/` — app source (index.html, app.js, tpl.js = base64 Word templates). Taken from Quotes_v2.apk assets.
- `releases/Quotes_v2.apk` — current build.
- Signing key is NOT stored in the repo.

Note: native side (MainActivity with `Android.save`) exists only inside the APK's classes.dex; Java source not recovered yet.
