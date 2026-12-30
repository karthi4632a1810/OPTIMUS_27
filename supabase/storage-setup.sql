-- Run once in the Supabase SQL editor (Storage is a Supabase-only schema, so this is not a migration).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('public-assets', 'public-assets', true, 5242880, array['image/png','image/jpeg','image/webp','application/pdf'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private-docs', 'private-docs', false, 5242880, array['image/png','image/jpeg','image/webp','application/pdf'])
on conflict (id) do nothing;
-- No storage policies are added: the app uploads/reads with the service-role key from the server only.
-- Payment screenshots and invoices (private-docs) are therefore never publicly readable.
