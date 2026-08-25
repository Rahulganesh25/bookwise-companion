create schema if not exists extensions;
alter extension vector set schema extensions;

revoke execute on function public.handle_new_user() from anon, authenticated, public;