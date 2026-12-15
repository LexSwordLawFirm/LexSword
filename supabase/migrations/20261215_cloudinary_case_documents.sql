-- LexSword: secure, Admin-only case document storage metadata.
-- Run this script once in Supabase Dashboard > SQL Editor.

alter table public.documents
  add column if not exists storage_provider text not null default 'link',
  add column if not exists cloudinary_public_id text,
  add column if not exists cloudinary_resource_type text,
  add column if not exists cloudinary_format text,
  add column if not exists cloudinary_bytes bigint,
  add column if not exists cloudinary_mime_type text,
  add column if not exists cloudinary_original_name text,
  add column if not exists cloudinary_delivery_type text not null default 'authenticated',
  add column if not exists cloudinary_version text,
  add column if not exists cloudinary_uploaded_at timestamptz;

create index if not exists documents_case_id_created_at_idx
  on public.documents (case_id, created_at desc);

-- This SECURITY DEFINER helper reads the signed-in user's own profile role
-- without depending on the caller having broad SELECT access to profiles.
create or replace function public.lexsword_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and lower(trim(coalesce(p.role::text, ''))) = 'admin'
  );
$$;

revoke all on function public.lexsword_is_admin() from public;
grant execute on function public.lexsword_is_admin() to authenticated;

-- Remove previous documents policies so no older permissive policy can
-- accidentally grant Client users access to case-file metadata.
do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'documents'
  loop
    execute format(
      'drop policy if exists %I on public.documents',
      existing_policy.policyname
    );
  end loop;
end
$$;

alter table public.documents enable row level security;

grant select, insert, update, delete on public.documents to authenticated;

create policy documents_admin_only
  on public.documents
  for all
  to authenticated
  using (public.lexsword_is_admin())
  with check (public.lexsword_is_admin());
