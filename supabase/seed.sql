-- Public seed: catalogue structure for THE LAST SIGNAL.
-- Dates are placeholders: set real starts_at before launch. The case must stay
-- 'upcoming' and unpaid until the final solution is sealed (solution_sealed_at)
-- and all 60 days are written and play-tested.
insert into cases (slug, kind, status, title_en, title_ar, synopsis_en, synopsis_ar, difficulty, starts_at, ends_at, is_free)
values ('the-last-signal','seasonal','upcoming','THE LAST SIGNAL','الإشارة الأخيرة',
  'A recording from the fictional Nadir Relay station surfaces decades after it closed.',
  'تسجيل من محطة نادِر الخيالية يظهر بعد عقود من إغلاقها.',
  3, now() + interval '30 days', now() + interval '90 days', false)
on conflict (slug) do nothing;

insert into products (apple_product_id, kind, title_en, title_ar, is_active) values
  ('com.sultan509.aivrr.season.lastsignal','season_pass','THE LAST SIGNAL — Season Pass','الإشارة الأخيرة — تذكرة الموسم', false),
  ('com.sultan509.aivrr.premium.monthly','premium','AIVRR Premium Monthly','AIVRR المميزة شهرياً', false),
  ('com.sultan509.aivrr.premium.yearly','premium','AIVRR Premium Yearly','AIVRR المميزة سنوياً', false)
on conflict (apple_product_id) do nothing;

insert into achievements (slug, title_en, title_ar) values
  ('first-solve','First Solution','أول حل'),
  ('pattern-finder','Pattern Finder','مكتشف الأنماط'),
  ('week-one','Week One Complete','إكمال الأسبوع الأول')
on conflict (slug) do nothing;
