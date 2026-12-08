# Questra (كويسترا)

Android WebView app, package `com.elrfaay.quotes` (kept so existing installs update in place), v1.1 (versionCode 3), minSdk 24.
Fills Word templates (Intercool / United) with client, date and items, saves a .docx.

New in 1.1: import items from PDF / Word (.docx) / Excel (.xlsx/.xls/.csv). Extracted lines land in the paste box (`بيان | عدد | سعر`) for review, then "إضافة البنود".

- `www/` web app (`extract.js` = import logic, `lib/` = pdf.js, mammoth, SheetJS, bundled offline)
- `android/` native side (apktool/smali, incl. the file chooser in `MainActivity$4`)
- `build.sh` builds the APK (debug key by default, or pass keystore, alias, storepass, keypass)
- `releases/` built APKs. Signing key is NOT in the repo.
