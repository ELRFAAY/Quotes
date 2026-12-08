# HANDOFF — Questra (كويسترا)

Last updated: 2026-12-08 21:06 Cairo. Repo: ELRFAAY/Quotes, branch `main`. User writes Egyptian Arabic; answer short and to the point.

## Next task (requested, NOT started)
User's words, summarised:
1. **No extra rows/columns in the PDF.** Show only what is filled. Today `pdfout.js` pads to 4 rows (Intercool) / 5 rows (United) via `list(data,4|5)`: remove the padding. For "extra columns", our reading is: hide a column that is empty for every item (e.g. prices not entered; maybe قرش when all zero). Confirm the columns part with him.
2. **Choose PDF or Word** when saving. v1.2 dropped Word. The old docx code (`fill`, `zip` in `www/app.js`, and `www/tpl.js`) is in commit `5c298e1`. Blank templates are in `templates/`. That docx broke in WPS on his phone (RTL order, kashida, terms scrambled): header/terms paragraphs need `<w:bidi/>` and no `jc=right`, and must be checked for that. The Word output also needs rule 1 (it padded rows too).
   Native side: `android/smali` now hardcodes `application/pdf` for save/open/share (was the docx MIME). The MIME has to follow the chosen format.
3. **Price-difference button:** one company's quote is higher than the other, e.g. by 1.5%. The 1.5% is applied to **each item's unit price**, not to the grand total. Line totals and grand total follow from the raised prices.
   Ask him: which company is the higher one (or should he pick each time)? Should the percentage be editable? Suggested rounding: to the piaster, per unit price.

## Current state (v1.2, versionCode 4)
- APK: `releases/Questra_v4-debug-signed.apk`. Debug-signed with uber-apk-signer's embedded key, same as v3, so it installs over it. Package `com.elrfaay.quotes`.
- Saves PDF. `www/pdfout.js` draws both layouts on canvas (A4); `www/img.js` holds logos and stamps. Intercool terms are four stacked lines.
- Import from PDF / Word / Excel: `www/extract.js` (NFKC, skips date/meta and total lines, expands merged cells, folds جنيه/قرش). Result goes to the paste box, then "إضافة البنود".
- Build: `./build.sh` (java, apksigner/zipalign; downloads apktool + uber-apk-signer). Then delete `out/`, `android/build/`, `android/assets/`. Bump versionCode in `android/apktool.yml`.
- Test: `python3 tests/test_pdf.py`, then look at the PDFs (`pdftoppm`).

## Open
- Not verified on a real device by us (v4 PDF layout, file chooser import).
- Scanned (image-only) PDFs: no OCR.
- Repo is still named Quotes; he may rename it to Questra in GitHub Settings.
