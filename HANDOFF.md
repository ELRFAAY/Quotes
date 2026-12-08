# Handoff (Quotes / awhsb)

## Rules from the user (standing)
- Default working branch: **r-00-5313**. Everything stays on GitHub (ELRFAAY/awhsb).
- Push every finished step to r-00-5313, even a small one, so the next account continues from it.
- User writes Egyptian Arabic; keep replies short. Android phone, no Chrome (has Sol Browser). Claude app preview cannot save files, so the work is the APK.

## State (2026-12-08)
- Android WebView app `com.elrfaay.quotes`, v1.1 (versionCode 3). Builds with `./build.sh` (needs java; debug key).
- Saving: native `CREATE_DOCUMENT` picker (user chooses where the .docx goes), then dialog with share/open.
- Import already exists: `www/extract.js` reads PDF / Word / Excel and puts lines `بيان | عدد | سعر` in the paste box for review.
- Built APK on this branch: `releases/Quotes_v1.1-debug-signed.apk`. Not yet tested on a real phone.

## NEXT STEP (asked by the user)
Make the extraction from PDF / Word / Excel pull ONLY: the items (البيان), the quantity (العدد), and the total price (الإجمالي). Today it guesses unit price / quantity from the numbers in each row (`pick()` in extract.js) and reads the header columns `H_Q`, `H_P`; `H_T` (total) columns are currently skipped.
- Read the total column per row (header match `H_T`) and use it as the price.
- Open question to confirm with the user: the Word templates need a unit price and a line total. If only the total is extracted, unit price = total / qty (check how app.js `read()` / `fill()` treat the price field before changing).
- Test with the user's real PDF / Excel / Word files (ask for samples), then rebuild, add the APK to `releases/`, push to r-00-5313, update this file.
