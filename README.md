# Questra (كويسترا)

Android WebView app, package `com.elrfaay.quotes` (kept so existing installs update in place), v1.2 (versionCode 4), minSdk 24.
Makes Intercool / United price quotes (client, date, items) and saves them as PDF.

Download: `releases/Questra_v9-debug-signed.apk` (v2.1: quotes + attendance + account/backup). Also built by GitHub Actions: Actions > latest run > Artifacts > Questra-apk.

New in 1.1: import items from PDF / Word (.docx) / Excel (.xlsx/.xls/.csv). Extracted lines land in the paste box (`بيان | عدد | سعر`) for review, then "إضافة البنود".

- `www/` web app (`pdfout.js` = draws the quote pages and builds the PDF, `img.js` = logos and stamps, `extract.js` = import logic, `lib/` = pdf.js, mammoth, SheetJS, bundled offline)
- `android/` native side (apktool/smali, incl. the file chooser in `MainActivity$4`)
- `build.sh` builds the APK (debug key by default, or pass keystore, alias, storepass, keypass)
- `releases/` built APKs. Signing key is NOT in the repo.
