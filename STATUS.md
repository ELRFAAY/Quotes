# STATUS

## Current Branch
`r-00-5313`

## Active Plan
- الاسم: نسخة الآيفون (ويب) لزميل في الشركة
- الحالة: IN PROGRESS
- المتبقي: رفع `questra-iphone.zip` على Cloudflare Pages، إضافة السر `APP_PASS`، إعادة رفع نفس الملف، التجربة على آيفون حقيقي.

## Completed Plans
| الخطة | الحالة | التاريخ | آخر Commit |
|---|---|---|---|
| خطوات PWA من 1 إلى 4 + قفل كلمة السر | COMPLETED | 2026-12-22 | 3e1ec13 |

## Build History
| نوع البيلد | المدة السابقة | نصف المدة للفحص | آخر مدة فعلية |
|---|---|---|---|
| Android (GitHub Actions) | 46 ثانية | 23 ثانية | 46 ثانية (2026-12-23، v3.10) |
| Android (GitHub Actions) | 46 ثانية | 23 ثانية | 55 ثانية (2026-12-23، v3.11، نجح، version.json اترفع) |
| Android (GitHub Actions) | 55 ثانية | 27 ثانية | 52 ثانية (2026-12-23، v3.12، نجح، version.json اترفع) |

## Last Completed
(2026-12-23 s8) يوم القبض يتحدد من حسابي + تذكير في اليوم ده + نقاط الأسابيع + زرار قبض سريع. بعده: التحديث من جوه التطبيق (GitHub release latest، العام).

السجل في عروض الأسعار، ترتيب الصفحات، بروفايل جديد، تغيير الأسماء لعالم التبريد. رقم النسخة 3.10.

## Build requested
v3.11 (versionCode 36) — اتبنى ونجح (commit 8748f15). الـAPK و version.json على release latest.

## Last Commit
45aefce (وبعده commit تحديث الحالة ورقم النسخة)

## Remaining Tasks
1. تجربة APK 3.10 على الموبايل (Build نجح من ad43bc0).
2. تحديث 6 اختبارات قديمة (attendance, files, history, v39, v39b, v39d).
3. الآيفون (اليوم): رفع ZIP جديد على Cloudflare + APP_PASS (الـZIP القديم لا يحتوي تعديلات اليوم).
4. التحديث من جوه التطبيق: اتكتب (GitHub release العام) ومش متجرب على موبايل. محتاج بيلد بكلمة "بيلد" وتثبيت يدوي مرة واحدة.

## Session Handoff Notes
- Credit Status: 94% (2026-12-23).
- كل الشغل مرفوع على r-00-5313. لا توجد خطوة مجازفة غير مكتملة.
- Build 3.10 نجح.
- اقرأ أيضاً `HANDOFF.md`.

(2026-12-23 s9) v3.12 (versionCode 37): الوحدة الجديدة اللي بتتكتب في خانة "وحدة جديدة" بتتحفظ في القائمة وتظهر في الـPDF حتى لو ما دوستش زرار الإضافة (commitUnit في app.js، اختبار tests/test_unit.py). مرفوع [skip ci] من غير بيلد — مستني كلمة "بيلد" لتجربة التحديث من جوه التطبيق (الموبايل لازم يكون عليه 3.11).
تنبيه: الاختبارات test_backup و test_files و test_history و test_v39 بتفشل بنفس الشكل قبل التعديل (مش بسببه) ومحتاجة تحديث.
v3.12 (versionCode 37) اتبنى ونجح (commit ea97cdc). الـAPK و version.json على release latest.
