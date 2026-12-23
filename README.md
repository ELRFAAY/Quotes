> **تنبيه:** الفرع الثابت المعتمد هو `r-00-5313`. انتقل إليه أولاً (راجع `BRANCH_REDIRECT.md`).

# عالم التبريد

Android WebView app, package `com.elrfaay.quotes` (kept so existing installs update in place), v1.2 (versionCode 4), minSdk 24.
Makes Intercool / United price quotes (client, date, items) and saves them as PDF.

Download: `releases/AlamTabreed_v13-debug-signed.apk` (v2.2: + search, hidden inventory, dark mode). Also built by GitHub Actions: Actions > latest run > Artifacts > Questra-apk.

New in 1.1: import items from PDF / Word (.docx) / Excel (.xlsx/.xls/.csv). Extracted lines land in the paste box (`بيان | عدد | سعر`) for review, then "إضافة البنود".

- `www/` web app (`pdfout.js` = draws the quote pages and builds the PDF, `img.js` = logos and stamps, `extract.js` = import logic, `lib/` = pdf.js, mammoth, SheetJS, bundled offline)
- `android/` native side (apktool/smali, incl. the file chooser in `MainActivity$4`)
- `build.sh` builds the APK (debug key by default, or pass keystore, alias, storepass, keypass)
- `releases/` built APKs. Signing key is NOT in the repo.

## iPhone
`releases/AlamTabreed_v9-ios-unsigned.ipa` (or Releases > "Latest build" > AlamTabreed-ios.ipa) is unsigned: install it with Sideloadly or AltStore using your Apple ID (re-sign every 7 days with a free account).


## v3.1
- Import items from a photo (offline OCR, Android only): pick an image, edit the grid (column roles, merge/delete rows and columns), add to the quote. See HANDOFF.md.
- Attendance: at most 2 work places. New app icon (عالم التبريد logo).

## v3.2
- One person, salary split over weeks, eye (hide amounts), settings gear, snowflake instead of the app name, logo icon on black, clock buttons, animations, theme auto fix. See HANDOFF.md.
