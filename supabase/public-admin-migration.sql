-- SIPLOG PUBLIC READ / PRIVATE ADMIN MIGRATION
-- Existing records are preserved. Run this in Supabase SQL Editor.
-- IMPORTANT: replace the UUID below with your own Supabase Auth user ID.

-- 1) Replace the old policies that allowed every authenticated user to write.
drop policy if exists "Users manage own brands" on public.brands;
drop policy if exists "Users manage own variants" on public.variants;
drop policy if exists "Users manage own entries" on public.entries;
drop policy if exists "Public can read brands" on public.brands;
drop policy if exists "Public can read variants" on public.variants;
drop policy if exists "Public can read entries" on public.entries;
drop policy if exists "Admin manages brands" on public.brands;
drop policy if exists "Admin manages variants" on public.variants;
drop policy if exists "Admin manages entries" on public.entries;

-- 2) Allow visitors (anon) and signed-in users to read the public archive.
create policy "Public can read brands" on public.brands
  for select to anon, authenticated using (true);
create policy "Public can read variants" on public.variants
  for select to anon, authenticated using (true);
create policy "Public can read entries" on public.entries
  for select to anon, authenticated using (true);

-- 3) Grant writes only to your own admin account.
-- Find your user UUID in Supabase: Authentication > Users.
-- Replace b8e96782-b4bb-46a7-bdeb-52ea9427f94d in all three policies.
create policy "Admin manages brands" on public.brands
  for all to authenticated
  using (auth.uid() = 'b8e96782-b4bb-46a7-bdeb-52ea9427f94d'::uuid)
  with check (
    auth.uid() = 'b8e96782-b4bb-46a7-bdeb-52ea9427f94d'::uuid
    and user_id = auth.uid()
  );

create policy "Admin manages variants" on public.variants
  for all to authenticated
  using (auth.uid() = 'b8e96782-b4bb-46a7-bdeb-52ea9427f94d'::uuid)
  with check (
    auth.uid() = 'b8e96782-b4bb-46a7-bdeb-52ea9427f94d'::uuid
    and user_id = auth.uid()
  );

create policy "Admin manages entries" on public.entries
  for all to authenticated
  using (auth.uid() = 'b8e96782-b4bb-46a7-bdeb-52ea9427f94d'::uuid)
  with check (
    auth.uid() = 'b8e96782-b4bb-46a7-bdeb-52ea9427f94d'::uuid
    and user_id = auth.uid()
  );

grant usage on schema public to anon, authenticated;
grant select on public.brands, public.variants, public.entries to anon, authenticated;
grant insert, update, delete on public.brands, public.variants, public.entries to authenticated;
