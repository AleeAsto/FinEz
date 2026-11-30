begin;
create function public.complete_business_registration(request_key uuid,expected_owner jsonb,expected_store jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.store; owner_record auth.users;
begin
 if not private.global_admin() then raise exception 'Acceso denegado.' using errcode='42501'; end if;
 select * into s from public.store where registration_key=request_key for update;
 if not found then raise exception 'No se pudo confirmar el negocio creado. Reintenta la misma solicitud.' using errcode='22023'; end if;
 select a.* into owner_record from auth.users a join public.store_memberships m on m.user_id=a.id
  where m.store_id=s.id and a.raw_user_meta_data->>'registration_key'=request_key::text
  order by m.created_at limit 1;
 if not found or owner_record.raw_app_meta_data->>'provisioned_by' is distinct from auth.uid()::text
  or lower(owner_record.email) is distinct from lower(expected_owner->>'email')
  or owner_record.raw_user_meta_data->>'first_name' is distinct from expected_owner->>'first_name'
  or owner_record.raw_user_meta_data->>'last_name' is distinct from expected_owner->>'last_name'
  or owner_record.raw_user_meta_data->>'phone' is distinct from expected_owner->>'phone'
  or owner_record.raw_user_meta_data->'initial_store' is distinct from expected_store then
   raise exception 'La clave de solicitud pertenece a otra alta.' using errcode='22023';
 end if;
 if s.status='PENDING_APPROVAL' then perform public.admin_update_store(s.id,null,true); end if;
 -- A later manual deactivation must never be undone by retrying an old registration.
 select * into s from public.store where id=s.id;
 return jsonb_build_object('id',s.id,'status',s.status);
end $$;
revoke all on function public.complete_business_registration(uuid,jsonb,jsonb) from public,anon;
grant execute on function public.complete_business_registration(uuid,jsonb,jsonb) to authenticated;
commit;
