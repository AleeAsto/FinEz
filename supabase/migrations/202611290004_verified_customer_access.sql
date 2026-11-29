begin;
-- Only the server's service role can redeem a signed, authenticated two-party handoff.
-- Knowing an email never authorizes an association.
create function public.link_customer_verified(sid uuid,cid uuid,target_user uuid,issuer uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.store where id=sid and status='ACTIVE' for share;
 if not found then raise exception 'Negocio inactivo.' using errcode='42501'; end if;
 perform 1 from public.store_memberships m join public."user" u on u.user_id=m.user_id
  where m.store_id=sid and m.user_id=issuer and m.status='ACTIVE' and u.status='ACTIVE' for share of m,u;
 if not found then raise exception 'El emisor ya no administra el negocio.' using errcode='42501'; end if;
 perform 1 from public."user" where user_id=target_user and status='ACTIVE' for share;
 if not found then raise exception 'Identidad no disponible.' using errcode='42501'; end if;
 perform 1 from public.customer where id=cid and store_id=sid and status='ACTIVE' and (user_id is null or user_id=target_user) for update;
 if not found then raise exception 'Ficha no disponible para vinculación.' using errcode='42501'; end if;
 update public.customer set user_id=target_user,updated_at=clock_timestamp() where id=cid;
end $$;
revoke all on function public.link_customer_verified(uuid,uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.link_customer_verified(uuid,uuid,uuid,uuid) to service_role;
commit;
