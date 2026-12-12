# HANDOFF — Questra (كويسترا)

Last updated: 2026-12-08 21:15 Cairo. Repo: ELRFAAY/Quotes, branch `main`. User writes Egyptian Arabic; answer short and to the point.

**Standing rules:** everything goes to GitHub right away (no work left only local, to save credit); push every finished step, even a small one; every new APK is committed under `releases/` and the user downloads it from GitHub: https://github.com/ELRFAAY/Quotes/blob/main/releases/Questra_v7-debug-signed.apk (GitHub Releases can't be created from Claude sessions: HTTP 403).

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

## Current state (v1.4, versionCode 7)
- APK: `releases/Questra_v7-debug-signed.apk` (v1.4). Debug-signed with uber-apk-signer's embedded key, same as v3, so it installs over it. Package `com.elrfaay.quotes`.
- Saves PDF or Word. `www/pdfout.js` draws both layouts on canvas (A4); `www/img.js` holds logos and stamps. Intercool terms are four stacked lines.
- Import from PDF / Word / Excel: `www/extract.js` (NFKC, skips date/meta and total lines, expands merged cells, folds جنيه/قرش). Result goes to the paste box, then "إضافة البنود".
- Build: `./build.sh` (java, apksigner/zipalign; downloads apktool + uber-apk-signer). Then delete `out/`, `android/build/`, `android/assets/`. Bump versionCode in `android/apktool.yml`.
- Test: `python3 tests/test_pdf.py`, then look at the PDFs (`pdftoppm`).

## Open
- Not verified on a real device by us (v4 PDF layout, file chooser import).
- Scanned (image-only) PDFs: no OCR.
- Repo is still named Quotes; he may rename it to Questra in GitHub Settings.
