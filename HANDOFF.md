# HANDOFF — Questra (كويسترا)

Last updated: 2026-12-08. Repo: ELRFAAY/Quotes (user should rename it to `Questra` in GitHub Settings; the proxy returns 403 on repo-settings writes). Package ID deliberately kept as `com.elrfaay.quotes` so installs update in place.

## Done
- App display name -> كويسترا (strings.xml, index.html title/h1), README, apkFileName Questra.apk.
- APK: `releases/Questra_v3-debug-signed.apk` (debug-signed; real key is not in repo). Build: `./build.sh` (needs java; downloads apktool + uber-apk-signer). After building, delete `out/`, `android/build/`, `android/assets/`.
- Import extraction (`www/extract.js`, PDF/Word/Excel -> lines `بيان | عدد | سعر`), fixes this session:
  - NFKC normalization (PDF gives Arabic presentation forms; totals words weren't matching).
  - Skip date/meta lines (التاريخ, العميل, تليفون, ...).
  - Word tables: expand colspan/rowspan; fold جنيه/قرش sub-columns into one number (399 + 50 قرش = 399.5). Matches the app's own Intercool quote docx.
  - Totals matcher: only short cells (<=45 chars), whole-word `total|vat|subtotal` -> items like "Totaline" / "Innovative" are no longer dropped.

## Tested (headless Chrome via playwright, real pdf.js/mammoth/SheetJS)
Sample xlsx, docx, Chrome-printed Arabic PDF, the user's real Intercool docx, and a replica of the user's Excel screenshot (columns UOM | Qty | tag | Description | Ser, no price column, English headers) -> all correct after the Totaline fix. Test harness lived in /tmp (not in repo).

## Open / next
- Scanned (image-only) PDFs: no OCR -> "ملقيتش بنود".
- Excel screenshot format has no price column: output is `desc | qty | ` (price empty) — by design; the "كهرباء" tag column is ignored.
- Not yet verified on a real device (APK install + file chooser import).
- Release signing with the real keystore: user's key, pass as `./build.sh ks alias storepass keypass`.
- Old `releases/Quotes_v2.apk` kept for history.

## Rules from the user (standing)
- Default working branch: **r-00-5313**. Everything stays on GitHub (ELRFAAY/Quotes).
- Push every finished step to r-00-5313, even a small one, so the next account continues from it.
- User writes Egyptian Arabic; keep replies short. Android phone, no Chrome (has Sol Browser). Claude app preview cannot save files, so the work is the APK.

## NEXT STEP (asked by the user)
Make the extraction from PDF / Word / Excel pull ONLY: the items (البيان), the quantity (العدد), and the total price (الإجمالي). Today it guesses unit price / quantity from the numbers in each row (`pick()` in extract.js) and reads the header columns `H_Q`, `H_P`; `H_T` (total) columns are currently skipped.
- Read the total column per row (header match `H_T`) and use it as the price.
- Open question to confirm with the user: the Word templates need a unit price and a line total. If only the total is extracted, unit price = total / qty (check how app.js `read()` / `fill()` treat the price field before changing).
- Test with the user's real PDF / Excel / Word files (ask for samples), then rebuild, add the APK to `releases/`, push to r-00-5313, update this file.
