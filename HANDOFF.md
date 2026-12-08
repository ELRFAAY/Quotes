# HANDOFF — Questra (كويسترا)

Last updated: 2026-12-08. Repo: ELRFAAY/Quotes (user should rename it to `Questra` in GitHub Settings; the proxy returns 403 on repo-settings writes). Package ID deliberately kept as `com.elrfaay.quotes` so installs update in place.

## v1.2
- Saves PDF instead of Word. `www/pdfout.js` draws both layouts on canvas (A4), so Arabic no longer depends on the phone's Word viewer (WPS broke RTL order and kashida in the Intercool docx). Intercool terms are four stacked lines.
- Layout/text changes now happen in `pdfout.js`; the .docx templates are no longer used by the app.
- Tested in headless Chromium only (1 and multi-page). APK not yet verified on a device.

## Done (earlier)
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
