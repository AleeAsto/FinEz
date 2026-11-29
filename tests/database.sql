begin;

create function pg_temp.assert_true(ok boolean, label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; end;
$$;

insert into auth.users(id,email) values
 ('10000000-0000-4000-8000-000000000001','global@example.test'),
 ('10000000-0000-4000-8000-000000000002','a@example.test'),
 ('10000000-0000-4000-8000-000000000003','b@example.test'),
 ('10000000-0000-4000-8000-000000000004','client@example.test');
update public."user" set is_global_admin=true where user_id='10000000-0000-4000-8000-000000000001';

insert into auth.users(id,email,raw_user_meta_data) values (
 '10000000-0000-4000-8000-000000000005','pending@example.test',
 '{"first_name":"Solicitante","is_global_admin":true,"role":"SYSTEM_ADMIN","status":"ACTIVE","registration_key":"20000000-0000-4000-8000-000000000005","initial_store":{"commercialName":"Pendiente","ruc":"20000000005","businessType":"Bodega / Abarrotes","phone":"987654321","status":"ACTIVE"}}');
select pg_temp.assert_true((select not is_global_admin from public."user" where user_id='10000000-0000-4000-8000-000000000005'),'metadata no concede rol global');
select pg_temp.assert_true((select status='PENDING_APPROVAL' from public.store where registration_key='20000000-0000-4000-8000-000000000005'),'alta pública pendiente');

do $$ begin
  begin
    insert into auth.users(id,email,raw_user_meta_data) values ('10000000-0000-4000-8000-000000000006','failed@example.test',
      '{"registration_key":"20000000-0000-4000-8000-000000000006","initial_store":{"commercialName":"Duplicado","ruc":"20000000005","businessType":"Otro","phone":"987654321"}}');
    raise exception 'FAIL: RUC duplicado aceptado';
  exception when unique_violation then null; end;
end $$;
select pg_temp.assert_true(not exists(select 1 from auth.users where email='failed@example.test'),'rollback incluye identidad');
select pg_temp.assert_true(not exists(select 1 from public."user" where user_id='10000000-0000-4000-8000-000000000006'),'rollback incluye perfil');

do $$ begin
  begin
    insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values ('10000000-0000-4000-8000-000000000007','invalid-reviewer@example.test',
      '{"registration_key":"20000000-0000-4000-8000-000000000007","initial_store":{"commercialName":"Sin autorización","businessType":"Otro","phone":"987654321"}}',
      '{"provisioned_by":"10000000-0000-4000-8000-000000000002"}');
    raise exception 'FAIL: revisor no global';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.assert_true(not exists(select 1 from auth.users where email='invalid-reviewer@example.test'),'revisor inválido revierte identidad');

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
set role authenticated;
select public.request_store('{"commercialName":"Tienda A","ruc":"20000000002","businessType":"Otro","phone":"987654321"}','20000000-0000-4000-8000-000000000002');
select public.request_store('{"commercialName":"Tienda A","ruc":"20000000002","businessType":"Otro","phone":"987654321"}','20000000-0000-4000-8000-000000000002');
select pg_temp.assert_true((select count(*)=1 from public.store),'reintento sin duplicados y aislamiento de pendientes');
select pg_temp.assert_true(public.access_contexts()='[]'::jsonb,'pendiente sin contexto operativo');
do $$ begin
  begin perform public.admin_registrations(); raise exception 'FAIL: listado global abierto'; exception when insufficient_privilege then null; end;
  begin update public."user" set is_global_admin=true where user_id=auth.uid(); raise exception 'FAIL: elevación de rol'; exception when insufficient_privilege then null; end;
  begin perform public.admin_update_store((select id from public.store limit 1),null,true); raise exception 'FAIL: autoactivación'; exception when insufficient_privilege then null; end;
end $$;
reset role;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
set role authenticated;
select public.request_store('{"commercialName":"Tienda B","ruc":"20000000003","businessType":"Otro","phone":"987654321"}','20000000-0000-4000-8000-000000000003');
reset role;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
set role authenticated;
select pg_temp.assert_true((public.access_contexts()->0->>'role')='SYSTEM_ADMIN','global independiente de tienda');
select pg_temp.assert_true(jsonb_array_length(public.admin_registrations())=3,'solicitudes visibles desde identidad independiente');
select public.admin_update_store(id,null,true) from public.store;
select public.admin_update_store(id,'{"commercialName":"Tienda A editada","ruc":"20000000002","businessType":"Otro","phone":"987654321"}',null) from public.store where ruc='20000000002';
reset role;

insert into public.store_memberships(store_id,user_id,status)
  select id,'10000000-0000-4000-8000-000000000002','ACTIVE' from public.store where ruc='20000000005';
insert into public.customer(store_id,user_id,full_name,email)
  select id,'10000000-0000-4000-8000-000000000002','Persona A','a@example.test' from public.store where ruc='20000000003';
insert into public.customer(store_id,user_id,full_name,email)
  select id,'10000000-0000-4000-8000-000000000004','Cliente verificado','client@example.test' from public.store where ruc='20000000002';
insert into public.customer(store_id,full_name,email)
  select id,'Sin vínculo','client@example.test' from public.store where ruc='20000000003';

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
set role authenticated;
select pg_temp.assert_true(jsonb_array_length(public.access_contexts())=3,'dos contextos administrador y uno cliente');
select pg_temp.assert_true((select count(*)=2 from public.customer),'administrador ve su tienda y solo su ficha en otra');
select pg_temp.assert_true((select commercial_name='Tienda A editada' from public.store where ruc='20000000002'),'edición persistida');
do $$ begin
  begin insert into public.store_memberships(store_id,user_id,status) select id,auth.uid(),'ACTIVE' from public.store where ruc='20000000003'; raise exception 'FAIL: asignar membresía'; exception when insufficient_privilege then null; end;
  begin update public.customer set user_id=auth.uid(); raise exception 'FAIL: vincular cliente'; exception when insufficient_privilege then null; end;
end $$;
reset role;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
set role authenticated;
select pg_temp.assert_true((select count(*)=1 from public.store),'usuario B no ve A ni pendiente ajeno');
select pg_temp.assert_true((select count(*)=2 from public.customer),'B solo ve clientes de B');
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
set role authenticated;
select pg_temp.assert_true((select count(*)=1 from public.customer),'cliente solo ficha vinculada; correo compartido no vincula');
select pg_temp.assert_true(jsonb_array_length(public.access_contexts())=1,'correo compartido no crea contextos');
reset role;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
set role authenticated;
select pg_temp.assert_true((select count(*)=0 from public.customer),'global no obtiene acceso a clientes');
select public.admin_update_store(id,null,false) from public.store where ruc='20000000002';
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
set role authenticated;
select pg_temp.assert_true(jsonb_array_length(public.access_contexts())=2,'baja revoca contexto administrador de tienda A');
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
set role authenticated;
select pg_temp.assert_true(jsonb_array_length(public.access_contexts())=1,'cliente mantiene historia de tienda inactiva');
reset role;
update public."user" set status='INACTIVE' where user_id='10000000-0000-4000-8000-000000000004';
set role authenticated;
select pg_temp.assert_true(public.access_contexts()='[]'::jsonb,'perfil inactivo sin contexto');
select pg_temp.assert_true((select count(*)=0 from public.customer),'perfil inactivo no puede consultar');
reset role;

insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values ('10000000-0000-4000-8000-000000000008','provisioned@example.test',
 '{"first_name":"Nuevo","registration_key":"20000000-0000-4000-8000-000000000008","initial_store":{"commercialName":"Alta global","businessType":"Otro","phone":"987654321"}}',
 '{"provisioned_by":"10000000-0000-4000-8000-000000000001"}');
select pg_temp.assert_true((select s.status='ACTIVE' and m.status='ACTIVE' from public.store s join public.store_memberships m on m.store_id=s.id where s.registration_key='20000000-0000-4000-8000-000000000008'),'alta global atómica activa');
insert into public.customer(store_id,user_id,full_name) select id,'10000000-0000-4000-8000-000000000002','Misma identidad, otro rol' from public.store where ruc='20000000005';
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
set role authenticated;
select pg_temp.assert_true(jsonb_array_length(public.access_contexts())=3,'administrador y cliente del mismo negocio son contextos distintos');
reset role;
update public.store_memberships set status='INACTIVE' where user_id='10000000-0000-4000-8000-000000000002';
set role authenticated;
select pg_temp.assert_true(jsonb_array_length(public.access_contexts())=2,'revocar membresías no elimina asociaciones cliente');
reset role;

select set_config('request.jwt.claim.sub','',false);
set role anon;
do $$ begin
  begin perform public.access_contexts(); raise exception 'FAIL: anónimo obtiene contextos'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.store; raise exception 'FAIL: anónimo lee tiendas'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
