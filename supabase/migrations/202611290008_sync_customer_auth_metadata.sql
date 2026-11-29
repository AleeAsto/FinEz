begin;

-- Auth Admin persists custom app_metadata after inserting auth.users. Sync that
-- update as well as the INSERT handled by on_auth_user_created. An existing
-- identity/password is never reassigned or reset by a metadata update.
create function private.sync_customer_auth_metadata() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.raw_app_meta_data->>'customer_dni' is not null
  and (new.raw_app_meta_data->>'customer_dni' is distinct from old.raw_app_meta_data->>'customer_dni'
   or new.raw_app_meta_data->>'customer_provisioning_key' is distinct from old.raw_app_meta_data->>'customer_provisioning_key') then
  update public."user" set dni=new.raw_app_meta_data->>'customer_dni',must_change_password=true,
   customer_provisioning_key=(new.raw_app_meta_data->>'customer_provisioning_key')::uuid,
   customer_provisioned_by=(new.raw_app_meta_data->>'customer_provisioned_by')::uuid,updated_at=now()
  where user_id=new.id and dni is null and customer_provisioning_key is null;
 end if;
 return new;
end $$;
revoke all on function private.sync_customer_auth_metadata() from public,anon,authenticated;
create trigger finez_customer_auth_metadata after update of raw_app_meta_data on auth.users
 for each row execute function private.sync_customer_auth_metadata();

-- Repair only unambiguous interrupted registrations already created by this flow.
-- No customer files are linked here, and already established accounts are untouched.
with pending as (
 select a.id,a.raw_app_meta_data meta from auth.users a join public."user" u on u.user_id=a.id
 where u.dni is null and u.customer_provisioning_key is null
  and a.raw_app_meta_data->>'customer_dni' ~ '^[0-9]{8}$'
  and a.raw_app_meta_data->>'customer_provisioning_key' is not null
  and a.raw_app_meta_data->>'customer_provisioned_by' is not null
), unambiguous as (
 select p.* from pending p
 where not exists(select 1 from public."user" u where u.dni=p.meta->>'customer_dni')
  and (select count(*) from pending other where other.meta->>'customer_dni'=p.meta->>'customer_dni')=1
)
update public."user" u set dni=p.meta->>'customer_dni',must_change_password=true,
 customer_provisioning_key=(p.meta->>'customer_provisioning_key')::uuid,
 customer_provisioned_by=(p.meta->>'customer_provisioned_by')::uuid,updated_at=now()
from unambiguous p where u.user_id=p.id;

commit;
