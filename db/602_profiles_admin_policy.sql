-- provision-owner repair (admin Create owner login / Retry owner login)
-- links an existing login by inserting/updating its profiles row while
-- signed in as a platform admin. profiles RLS only had owner/self
-- policies, so that insert was denied. Tenants already has admin_all
-- (db/006); give profiles the same platform-admin policy.
drop policy if exists admin_all on profiles;
create policy admin_all on profiles for all
  using (is_platform_admin()) with check (is_platform_admin());
