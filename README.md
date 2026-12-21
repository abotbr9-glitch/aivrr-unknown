# AIVRR — THE UNKNOWN

منصة تحقيقات غامضة تفاعلية لـ iOS: قضايا تتكشف يوماً بعد يوم، أدلة مجدولة بوقت الخادم،
ألغاز، لوحة تحقيق، نظريات ومجتمع وفرق، نقاط وإنجازات، مشتريات Apple، ولوحة إدارة.
الموسم الأول: **THE LAST SIGNAL / الإشارة الأخيرة** (60 يوماً، 8 فصول، عربي/إنجليزي).

> **الحالة بصراحة:** هذه مرحلة تأسيسية حقيقية قابلة للبناء عليها، وليست المشروع المكتمل.
> ما يعمل الآن محلياً وما ينتظر حسابات خارجية موثق في [docs/STATUS.md](docs/STATUS.md).
> لا يُقدَّم أي شيء وهمي كحقيقي: بيانات البذرة مسماة seed/demo في الكود والواجهة.

## البنية

```
App.tsx                  نقطة دخول Expo
src/
  App.tsx                موجّه الشاشات الأربعين + شريط تنقل سفلي
  theme.ts               هوية الألوان حرفياً من الوثيقة
  i18n.ts                عربي/إنجليزي + RTL/LTR
  store.tsx              حالة محلية محفوظة (AsyncStorage) + تنقل
  data/season.ts         محتوى الموسم المدمج (بدون حلول؛ تجزئات فقط)
  screens/               Auth / Home / Evidence / Board / Community / Profile+Store+System
  services/              supabase.ts (عميل)، api.ts (خادم)، storekit.ts (مشتريات)
  lib/logic.ts           منطق نقي قابل للاختبار
content/the-last-signal/ season.json: 8 فصول، 60 يوماً مكتوبة كلها (نص النهاية خادمي مختوم، لا يُشحن)
supabase/
  migrations/            0001 مخطط 30+ جدولاً، 0002 RLS، 0003 دوال/حماية
  functions/             unlock-evidence, submit-puzzle, verify-purchase,
                         delete-account, send-notification
  seed.sql               بذرة عامة (قضية/منتجات/إنجازات) — غير مفعّلة للبيع
  seed-private/          حلول الألغاز — خادم فقط، لا تُشحن في التطبيق أبداً
admin/                   لوحة إدارة ويب (Supabase REST/Auth + RLS)
assets/                  أيقونة/شعار/أغلفة مولّدة برمجياً + صوت مورس حقيقي
scripts/                 توليد المحتوى/الأصول + validate.mjs
tests/                   اختبارات محتوى وحلول ومنطق (node --test)
```

## التشغيل محلياً (وضع demo بدون خادم)

```bash
npm install
cp .env.example .env   # اختياري الآن؛ بدون قيم حقيقية يعمل وضع demo المحلي
npm start              # Expo — يحتاج جهاز/محاكي iOS أو Expo Go
```

في وضع demo: الشاشات الأربعون تعمل بوظائف محلية حقيقية (تقدم، نقاط، لوحة سحب وربط،
نظريات، تعليقات، فرق، إعدادات، لغة)، وكل ما يحتاج خادماً يقول ذلك صراحة ولا يُزيَّف.

## الفحوص

```bash
npm run validate   # شاشات/ألوان/جداول/RLS/أسرار
npm test           # 66 اختباراً: بنية الموسم، صحة الحلول، اشتقاقها من الأدلة، ختم النهاية
npm run typecheck  # tsc عبر tsconfig.check.json (stubs محلية دون تنزيل RN كاملاً)
npm run check      # الكل
```

## ربط الخادم (عند إنشاء حساب Supabase)

1. أنشئ مشروع Supabase، ثم طبّق `supabase/migrations/*.sql` بالترتيب ثم `seed.sql`.
2. انشر Edge Functions الخمس، واضبط أسرارها (Apple/APNs) في بيئة الدوال فقط.
3. أنشئ bucket خاصاً `evidence` لملفات الأدلة.
4. ضع `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_ANON_KEY` في `.env`.
5. عيّن دور حسابك `admin` في جدول `profiles` لتشغيل لوحة الإدارة.
6. حمّل تجزئات إجابات الألغاز إلى `puzzle_answers` بصلاحية service role.

## ما لا يوجد بعد

المحتوى النصي للموسم اكتمل 60/60 والنهاية مكتوبة ومختومة بتجزئة SHA-256
(2026-12-21، خادمية فقط). ما لا يوجد بعد: وسائط أدلة إنتاجية، اختبار لعب بشري،
تحقق Apple الفعلي، APNs فعلي، حسابات Supabase/GitHub/Apple، بناء TestFlight.
التفاصيل مرتبة في docs/STATUS.md.
