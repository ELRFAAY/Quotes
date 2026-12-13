# HANDOFF — Questra (كويسترا)

Last updated: 2026-12-12 Cairo. Repo: ELRFAAY/Quotes, branch `main`. User writes Egyptian Arabic; answer short and to the point.

**Standing rules:** log every step, however small, in the "Work log" at the bottom and leave a comment for the next account; everything goes to GitHub right away (no work left only local, to save credit); push every finished step, even a small one; every new APK is committed under `releases/` and the user downloads it from GitHub: https://github.com/ELRFAAY/Quotes/blob/main/releases/Questra_v7-debug-signed.apk (GitHub Releases can't be created from Claude sessions: HTTP 403).

## Attendance module (requested 2026-12-12 18:24 Cairo) — BUILT in v2.0 (versionCode 8), account/backup added in v2.1 (versionCode 9), not yet tried on a real phone
Status: done as described below (menu, check-in/out with face check + location, reminders, month table, PDF). See Work log.
App gets a 3-line menu (hamburger) at the top corner (right or left depending on app direction) to switch between two sections: **عروض سعر** (current app) and **حضور وانصراف** (new).

Decisions the user already made (do not re-ask):
- Workplace location: a "this is my workplace" button; user stands at work, taps, app stores lat/lon. Check-in/out allowed only within ~100 m.
- Storage: on the phone only (no server, no internet).
- Identity check: **face unlock** via the phone's own biometric (Android BiometricPrompt, prefer class-3/face). The app does not store his face.
- Check-in: user logs in, picks the check-in time (e.g. 09:00). Check-out time is also chosen in the app. Each log needs: biometric success AND location inside the workplace radius.
- Reminder: **notification 5 minutes before** the chosen work time (use AlarmManager exact alarm; Android 13+ needs POST_NOTIFICATIONS, Android 12+ SCHEDULE_EXACT_ALARM).
- Reports: table + statistics inside the app, and a button to export a **PDF** at month end: hours worked, days absent, total lateness, number of late days.
- Also wanted: the APK built in **GitHub Actions** (done, see `.github/workflows/build-apk.yml`).

His reference sheet (the xlsx he sent, "حضور و انصراف"): official check-in 09:00, check-out 17:00, weeks run Saturday to Friday, per day: حضور / انصراف / الساعات (= out − in, 0 if either missing), per week: hours + number of late arrivals + lateness duration, month view with employee name and totals, hourly rate = 2000/26/8 (for amount due; optional). Build the in-app table and PDF from this layout. PDF drawing: reuse the canvas approach in `www/pdfout.js` (the WebView shapes Arabic correctly; Word/WPS did not).

Open details for the next account (ask him short if it matters): grace period for lateness (assume none), what counts as "absent" (a working day with no log; ask which weekdays are off, probably Friday), whether one person only (assume yes).

### Technical note (was the plan, now done: Java shell)
The app is a WebView in apktool/smali (`android/smali`). Biometric, location, permissions and alarms need native code. Writing them in smali is slow and error-prone. Recommended: replace `android/smali` with plain Java source (`android/src/...`), build with `javac` + `d8`/dalvik + `aapt` (as in session 1, see git history `v1.0`), or Gradle, inside the Actions workflow. Keep package `com.elrfaay.quotes` and the same debug key so installs update in place. Expose a JS bridge (`Android.*`): `authenticate()`, `getLocation()`, `setWorkplace()`, `scheduleReminder(ts)`; the page keeps its data in localStorage and draws the PDF itself.

## Done in v1.3 (versionCode 5) — 2026-12-08
1. PDF and Word no longer pad empty rows (`list(data,0)` in `www/pdfout.js`; `count=data.items.length` in `www/docxout.js`). Empty price columns are NOT hidden (not confirmed with the user; rows only).
2. Save format selector (PDF / Word) in the app. Word is `www/docxout.js` + `www/tpl.js` (templates as base64). WPS fix: every Arabic body paragraph gets `<w:bidi/>` and `jc=right` is removed (`fixRtl`). Checked only in LibreOffice, NOT in WPS on his phone.
   Native: file type follows the file name (`.docx` or `.pdf`) in `MainActivity$1`; open/share use `ContentResolver.getType`.
3. Price-difference: checkbox "فرق سعر", percent box (default 1.5, user-typed), and a list for the higher company (Intercool / United; default Intercool). Applied to each unit price (`Math.round(cents*(10000+pct*100)/10000)`), line totals and grand total follow. Both company totals show on screen. Settings are saved in localStorage (`opts`).

## v1.3.1 (versionCode 6)
- Saved file name = client name + " عرض سعر" (e.g. "هوبا لالا عرض سعر.pdf"); a leading "شركة" is dropped, bad file-name characters removed; empty client falls back to `Intercool_quote_DATE` / `United_quote_DATE` (`fileBase()` in `www/app.js`). The user does not want files sent in chat: everything is delivered through GitHub only.

## v1.4 (versionCode 7) — third company "عالم التبريد" (2026-12-12)
- Built from the user's `عرض_سعر_عالم_التبريد.xlsx` (template parts in `www/tplx.js`, images added to `www/img.js` as atLogo/atStamp/atSign).
- It is the ONLY quote with a unit column ("الوحده"). Each item has a unit drop-down (default list متر / لفه / اسطوانه / قطعة, from the xlsx) and "＋ وحدة جديدة..." adds a unit (saved in localStorage `units`). The other two companies ignore the unit.
- Save: PDF (`alam()` in `www/pdfout.js`) or Excel (`qxlsxMake` in `www/xlsxout.js`: fills the original sheet, keeps formulas for total/net, moves the rows below the items, unit drop-down inside the sheet). The format list is "PDF" or "Word / Excel" (Word for Intercool/United, Excel for عالم التبريد). Native mime by extension (.pdf/.docx/.xlsx) in `MainActivity$1.smali`.
- Same rules as the others: file name = client + " عرض سعر", no empty rows, price-difference can target any of the three companies (list "الشركة الأغلى").
- Discount row ("الخصم") is left empty; net = total. Not tested on a real phone.

## Next
- Real-phone check of v5: save as PDF and Word, WPS Arabic order, price-difference on both companies.
- Maybe hide a price column when no item has a price (needs the user's OK).

## Current state (v2.1, versionCode 9 — see Work log; older notes below are v1.4)
- APK: `releases/Questra_v7-debug-signed.apk` (v1.4). Debug-signed with uber-apk-signer's embedded key, same as v3, so it installs over it. Package `com.elrfaay.quotes`.
- Saves PDF or Word. `www/pdfout.js` draws both layouts on canvas (A4); `www/img.js` holds logos and stamps. Intercool terms are four stacked lines.
- Import from PDF / Word / Excel: `www/extract.js` (NFKC, skips date/meta and total lines, expands merged cells, folds جنيه/قرش). Result goes to the paste box, then "إضافة البنود".
- Build: `./build.sh` (java, aapt, dalvik-exchange; downloads uber-apk-signer). Output in `out/` (delete it afterwards). Bump versionCode/versionName in `android/AndroidManifest.xml`.
- Test: `python3 tests/test_pdf.py`, then look at the PDFs (`pdftoppm`).

## Open
- Not verified on a real device by us (v4 PDF layout, file chooser import).
- Scanned (image-only) PDFs: no OCR.
- Repo is still named Quotes; he may rename it to Questra in GitHub Settings.

## Work log (newest last; add a line per step)
- 2026-12-12 (session 3): found v1.4 (versionCode 7) already on `main`, rebased onto it. Read the attendance xlsx (sheets: عرض الشهر, 2026..2029; layout in the spec above). Asked the user 4 questions, answers recorded in the spec. Added `.github/workflows/build-apk.yml` (runs `./build.sh` on every push to main, artifact `Questra-apk` under Actions; first run not yet seen, check it is green). No app code changed. Comment for next account: first the Java/native decision, then the menu + attendance screen, then the monthly PDF; bump versionCode in `android/apktool.yml` (now 7) and commit the APK under `releases/`.
- 2026-12-12 19:31 (session 3, step 1): replaced the smali shell with Java (`android/src/com/elrfaay/quotes/`: MainActivity, AlarmReceiver, BootReceiver). New `android/AndroidManifest.xml` (versionCode 8, versionName 2.0, permissions: location, notifications, exact alarm, boot). New `build.sh` = javac + dalvik-exchange + aapt + uber-apk-signer (no apktool; same debug key, so installs update in place). Workflow installs aapt/dalvik-exchange/android-sdk-platform-23 first. Page <-> native bridge: `Android.save(name,b64)` (as before) and `Android.call(id,name,arg)` with names `auth`, `location`, `alarms`; answer arrives in `window.__nat(id,json)`. Face check = system confirm-credential screen (face/fingerprint/PIN), via KeyguardManager (compiles on API 23 jar; BiometricPrompt would need a newer android.jar). Next: web side (menu, attendance page).
- 2026-12-12 19:50 (session 3, step 2): web side. `www/attendance.js` (new) + menu in `www/index.html`: three-line button top-right opens a drawer (عروض الأسعار / الحضور والانصراف); back button closes drawer or returns to quotes (`window.__back`). Attendance screen: today card (time pickers for check-in and check-out, two buttons), month picker + 5 stats (hours, present days, absent days, late count, total lateness) + day table (✕ deletes a day), "تصدير PDF للشهر" (canvas to PDF, one A4 page), settings (name, official in/out, radius m, grace min, days off [default Friday], "ده مكان الشغل" button). Check-in/out = `auth` then `location`; rejected if mock location or farther than radius. Data in localStorage `att` (`logs[YYYY-MM-DD]={in,out,inAt,inDist,...}`, `start` = first log date so earlier days are not counted absent; today is never counted absent). Reminders: two daily alarms (official in/out minus 5 min) pushed with `alarms`; days off respected. Tests: `python3 tests/test_attendance.py` (fake Android bridge; all pass) and `tests/test_pdf.py`.
- Built `releases/Questra_v8-debug-signed.apk` (same debug key: installs over v7). Not tried on a real phone: face check screen, GPS accuracy indoors, notification permission on Android 13+, exact alarms, save/share of the monthly PDF.
- Ideas not done: edit a day's times by hand, overtime/early-leave stats, per-week table like his xlsx (weeks Sat to Fri, hourly rate 2000/26/8), Excel export, real BiometricPrompt (needs newer android.jar; Actions runner has it under $ANDROID_HOME/platforms).
- 2026-12-12 20:05 (session 3, step 3): v2.1 / versionCode 9. New section "حسابي والنسخ الاحتياطي" in the drawer (`#account` in `www/index.html`, code at the end of `www/attendance.js`). Username: saved in localStorage `username`, shown at the top of the drawer, also written to the attendance employee name (`ATT.setName`). Backup: "حفظ نسخة احتياطية" writes `كويسترا نسخة احتياطية YYYY-MM-DD.json` through `Android.save` (mime for .json added in MainActivity), content `{app:'questra',v:1,at,data:{username,att,draft,opts,units}}`; the save dialog's "مشاركة" lets him send it to himself. Restore: file picker (`#bfile`, no accept filter on purpose), checks `app==='questra'`, asks for confirmation, replaces those keys, reloads. `ATT.init()` now always runs at startup so the reminders are re-created after a restore or on a new phone. Tests: `python3 tests/test_backup.py` (all pass) + `tests/test_attendance.py`. APK `releases/Questra_v9-debug-signed.apk`. Not tried on a real phone (file picker for .json, share of the backup file). Not included in the backup: the app's own alarm list (rebuilt from `att`), notification/location permissions (asked again on the new phone).
- 2026-12-13 11:55 (session 3, step 4): **iPhone version.** `ios/` = native Swift shell, same job as MainActivity: `ios/Sources/AppDelegate.swift`, `WebViewController.swift` (WKWebView loading `www/index.html` from the app bundle; injects `window.Android.save/call`, so the web code is unchanged; `auth` = LocalAuthentication deviceOwnerAuthentication (Face ID, passcode fallback), `location` = CoreLocation requestLocation (+ simulated-location flag on iOS 15+), `alarms` = weekly repeating UNCalendarNotificationTrigger for each working weekday (weekday numbers from the page, Sunday=1), save = temp file + share sheet ("Save to Files"), alert/confirm via UIAlertController), `ios/Info.plist` (bundle id com.elrfaay.quotes, version 2.1 / build 9: update by hand with the Android manifest; Face ID, location, camera, photo strings), `ios/icons/` (made from the Android icon), `ios/build.sh` (swiftc for arm64 iOS 15 + zip into an unsigned .ipa; no Xcode project, no Mac needed locally). Workflow `.github/workflows/build-ios.yml` (macos-latest) runs it on pushes touching `ios/**` or `www/**`.
- GitHub Actions artifact storage quota is FULL for his account (upload-artifact failed with "Artifact storage quota has been hit"), so both workflows now publish to the release tag `latest` ("Latest build"): assets `Questra-android.apk` and `Questra-ios.ipa`, replaced on every push. Download page: https://github.com/ELRFAAY/Quotes/releases/tag/latest . A copy of the first IPA is in `releases/Questra_v9-ios-unsigned.ipa`.
- iPhone install (no App Store): the IPA is unsigned. He must sign it with his Apple ID using Sideloadly (Windows/Mac) or AltStore: free Apple ID = app expires after 7 days and must be re-signed (data stays if re-signed in place); paid developer account ($99/yr) removes that (TestFlight). Tell him this plainly: iOS has no way to install an app without signing.
- The Swift code compiled on the runner (build succeeded) but has NEVER run on an iPhone. Things to check first on a real device: page loads and the menu works, localStorage survives closing the app (file:// WKWebView), pdf.js worker from file:// (pdf.js falls back to a fake worker; import from PDF may be slow), Face ID prompt, location permission flow, reminders arrive, share sheet for PDF/JSON, file picker for import/restore.
- Ideas: for a stable origin/localStorage use a WKURLSchemeHandler instead of file://.
