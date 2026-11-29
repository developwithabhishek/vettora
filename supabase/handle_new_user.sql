-- =============================================================================
-- REFERENCE ONLY: not applied automatically.
-- Creates the profiles row on signup from auth user metadata (options.data).
--
-- If you already have a trigger, make sure it does the same role check:
-- anyone with the public key can call signUp() directly with
-- { role: 'admin' } in the metadata, so the trigger must never trust it.
-- =============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    case
      when new.raw_user_meta_data ->> 'role' in ('candidate', 'hr')
        then new.raw_user_meta_data ->> 'role'
      else 'candidate'   -- never 'admin'; admins are promoted manually
    end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- To make someone an admin (run in the SQL editor, which bypasses RLS):
-- update public.profiles set role = 'admin' where id = '<user uuid>';
