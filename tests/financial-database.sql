begin;
create function pg_temp.assert_true(ok boolean,label text) returns void language plpgsql as $$ begin
 if ok is distinct from true then raise exception 'FAIL: %',label; end if; end $$;
create function pg_temp.reject(sql_text text,expected_state text) returns void language plpgsql as $$ begin
 begin execute sql_text; exception when others then
  if sqlstate=expected_state then return; end if;
  raise exception 'FAIL: estado esperado %, obtenido %: %',expected_state,sqlstate,sqlerrm;
 end;
 raise exception 'FAIL: operación aceptada: %',sql_text;
end $$;
insert into auth.users(id,email) values
 ('30000000-0000-4000-8000-000000000001','financial-global@example.test'),
 ('30000000-0000-4000-8000-000000000002','financial-a@example.test'),
 ('30000000-0000-4000-8000-000000000003','financial-b@example.test'),
 ('30000000-0000-4000-8000-000000000004','financial-client@example.test');
update public."user" set is_global_admin=true where user_id='30000000-0000-4000-8000-000000000001';
insert into public.store(id,commercial_name,ruc,business_type,phone,status,registration_key,created_by) values
 ('40000000-0000-4000-8000-000000000001','Tienda A','20000000011','Bodega','999999999','ACTIVE','40000000-0000-4000-8000-000000000011','30000000-0000-4000-8000-000000000001'),
 ('40000000-0000-4000-8000-000000000002','Tienda B','20000000012','Servicios','999999999','ACTIVE','40000000-0000-4000-8000-000000000012','30000000-0000-4000-8000-000000000001');
select pg_temp.reject($q$update public.store set ruc=null where id='40000000-0000-4000-8000-000000000001'$q$,'23514');
select pg_temp.reject($q$update public.store set ruc='' where id='40000000-0000-4000-8000-000000000001'$q$,'23514');
insert into public.store_memberships(store_id,user_id,status) values
 ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002','ACTIVE'),
 ('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003','ACTIVE');
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',false);
set role authenticated;
select public.financial_command(null,'rate_cap','{"currency":"PEN","valid_from":"2026-01-01","valid_until":"2028-01-01","max_compensatory_tea":"1.1413","max_moratory_tea":"0.171195","source_url":"https://example.test/academic-fixture","source_reference":"SOLO PRUEBA ACADÉMICA, NO TOPE REAL"}');
select pg_temp.reject($q$select public.financial_command(null,'rate_cap','{"currency":"PEN","valid_from":"2027-01-01","valid_until":"2029-01-01","max_compensatory_tea":"1","max_moratory_tea":"0.15","source_url":"https://example.test","source_reference":"superposición"}')$q$,'23P01');
reset role;
insert into public.customer(id,store_id,user_id,full_name,document_type,document_number) values
 ('50000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000004','Juan Pérez','DNI','45879632'),
 ('50000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002',null,'María Torres','DNI','70125486');
-- Historical academic fixtures, created only in this isolated test database.
insert into public.credit_conditions(store_id,customer_id,version,valid_from,currency,credit_limit,max_installments,cutoff_day,cutoff_time,payment_day,
 comp_rate_type,comp_rate_value,comp_period_days,comp_capitalization_days,mora_rate_type,mora_rate_value,mora_period_days,created_by,rate_cap_id,cap_validated_at)
select '40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001',1,'2026-01-01','PEN',1500,6,20,'23:59',26,'EFFECTIVE',0.24,360,null,'EFFECTIVE',0.12,360,
 '30000000-0000-4000-8000-000000000002',id,'2026-01-01' from public.rate_cap;
insert into public.credit_conditions(store_id,customer_id,version,valid_from,currency,credit_limit,max_installments,cutoff_day,cutoff_time,payment_day,
 comp_rate_type,comp_rate_value,comp_period_days,comp_capitalization_days,mora_rate_type,mora_rate_value,mora_period_days,created_by,rate_cap_id,cap_validated_at)
select '40000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002',1,'2026-01-01','PEN',600,3,15,'23:59',25,'NOMINAL',0.18,360,1,'EFFECTIVE',0.15,360,
 '30000000-0000-4000-8000-000000000003',id,'2026-01-01' from public.rate_cap;
insert into public.product_service(id,store_id,item_type,name,unit,cash_price,credit_price,allow_single_payment,allow_installments) values
 ('60000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','PRODUCT','Canasta familiar','Unidad',480,500,true,true),
 ('60000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002','SERVICE','Corte y tinturado','Servicio',230,250,true,false);
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',false);
set role authenticated;
select public.financial_command('40000000-0000-4000-8000-000000000001','sale','{"id":"70000000-0000-4000-8000-000000000001","customer_id":"50000000-0000-4000-8000-000000000001","purchased_at":"2026-09-15T10:30:00-05:00","payment_mode":"INSTALLMENTS","down_payment":"0","installments_count":3,"items":[{"product_id":"60000000-0000-4000-8000-000000000001","quantity":"1"}]}');
select public.financial_command('40000000-0000-4000-8000-000000000001','sale','{"id":"70000000-0000-4000-8000-000000000001","customer_id":"50000000-0000-4000-8000-000000000001","purchased_at":"2026-09-15T10:30:00-05:00","payment_mode":"INSTALLMENTS","down_payment":"0","installments_count":3,"items":[{"product_id":"60000000-0000-4000-8000-000000000001","quantity":"1"}]}');
select pg_temp.assert_true((select count(*)=1 from public.credit_sale),'reintento de venta no duplica');
select pg_temp.assert_true((select principal=480 and capitalized_principal=483.17 and price_basis='CASH' from public.credit_sale),'A: precio contado y gracia correcta');
select pg_temp.assert_true((select array_agg(due_date order by installment_number)=array['2026-10-26'::date,'2026-11-26','2026-12-26'] from public.payment_schedule),'A: fechas mensuales');
select pg_temp.assert_true((select sum(principal_amount)=483.17 and sum(installment_amount)=500.76 from public.payment_schedule),'A: total independiente y cierre por centavos');
select pg_temp.assert_true((select final_balance=0 from public.payment_schedule where installment_number=3),'A: saldo final cero');
select pg_temp.assert_true((public.financial_workspace('40000000-0000-4000-8000-000000000001')->'sales'->0->>'principal')='480.00','decimales transportados como texto');
select pg_temp.reject($q$select public.financial_command('40000000-0000-4000-8000-000000000002','sale','{}')$q$,'42501');
select pg_temp.reject($q$select public.financial_command('40000000-0000-4000-8000-000000000001','sale','{"id":"70000000-0000-4000-8000-000000000099","customer_id":"50000000-0000-4000-8000-000000000001","purchased_at":"2026-09-15T10:30:00-05:00","payment_mode":"SINGLE","down_payment":"0","installments_count":1,"items":[{"product_id":"60000000-0000-4000-8000-000000000001","quantity":"4"}]}')$q$,'22023');
select pg_temp.reject($q$select public.financial_command('40000000-0000-4000-8000-000000000001','sale','{"id":"70000000-0000-4000-8000-000000000099","customer_id":"50000000-0000-4000-8000-000000000001","purchased_at":"2026-09-15T10:30:00-05:00","payment_mode":"SINGLE","down_payment":"0","installments_count":1,"items":[{"product_id":"60000000-0000-4000-8000-000000000002","quantity":"1"}]}')$q$,'22023');
select pg_temp.reject($q$select public.financial_command('40000000-0000-4000-8000-000000000001','payment','{"customer_id":"50000000-0000-4000-8000-000000000001","payment_date":"2026-10-26","amount":"100","method":"CASH","idempotency_key":"80000000-0000-4000-8000-000000000001"}')$q$,'22023');
select pg_temp.assert_true((public.financial_quote('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','2026-10-26')->>'amount')='166.92','A: liquidación primera cuota');
select public.financial_command('40000000-0000-4000-8000-000000000001','payment','{"customer_id":"50000000-0000-4000-8000-000000000001","payment_date":"2026-10-26","amount":"166.92","method":"CASH","idempotency_key":"80000000-0000-4000-8000-000000000001"}');
select public.financial_command('40000000-0000-4000-8000-000000000001','payment','{"customer_id":"50000000-0000-4000-8000-000000000001","payment_date":"2026-10-26","amount":"166.92","method":"CASH","idempotency_key":"80000000-0000-4000-8000-000000000001"}');
select pg_temp.assert_true((select count(*)=1 from public.payment),'cobro idempotente');
select pg_temp.assert_true((select 1500-sum(principal_amount)=1175.01 from public.payment_schedule where status='PENDING'),'A: solo amortización libera cupo');
select pg_temp.reject($q$select public.financial_command('40000000-0000-4000-8000-000000000001','payment','{"customer_id":"50000000-0000-4000-8000-000000000001","payment_date":"2026-10-26","amount":"166.92","method":"CASH","idempotency_key":"80000000-0000-4000-8000-000000000099"}')$q$,'22023');
select pg_temp.reject($q$update public.credit_sale set principal=1$q$,'42501');
select pg_temp.reject($q$select private.create_sale('40000000-0000-4000-8000-000000000001','{}')$q$,'42501');
reset role;
-- Catch-up runs after a payment: October snapshot must still include the obligation unpaid at its cutoff.
select pg_temp.assert_true(private.generate_statements('40000000-0000-4000-8000-000000000001','2026-10-21')>0,'catch-up sin interfaz');
select pg_temp.assert_true((select total_snapshot=166.92 from public.payment_statement where cycle_month='2026-10-01'),'snapshot histórico conserva deuda previa al pago');
select pg_temp.assert_true(private.generate_statements('40000000-0000-4000-8000-000000000001','2026-10-21')=0,'cortes idempotentes');
select pg_temp.reject($q$update public.payment_statement set total_snapshot=0$q$,'22023');
-- B: independent store, nominal rate, late payment.
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000003',false);
set role authenticated;
select pg_temp.assert_true((select count(*)=0 from public.credit_sale),'B no ve ventas de A');
select public.financial_command('40000000-0000-4000-8000-000000000002','sale','{"id":"70000000-0000-4000-8000-000000000002","customer_id":"50000000-0000-4000-8000-000000000002","purchased_at":"2026-08-02T16:45:00-05:00","payment_mode":"SINGLE","down_payment":"0","installments_count":1,"items":[{"product_id":"60000000-0000-4000-8000-000000000002","quantity":"1"}]}');
select pg_temp.assert_true((select principal=230 and comp_ted=0.0005 from public.credit_sale),'B: tasa nominal diaria y contado');
select pg_temp.assert_true((public.financial_quote('40000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002','2026-08-30')->>'amount')='233.69','B: mora + compensatorio por cinco días');
select public.financial_command('40000000-0000-4000-8000-000000000002','payment','{"customer_id":"50000000-0000-4000-8000-000000000002","payment_date":"2026-08-30","amount":"233.69","method":"TRANSFER","idempotency_key":"80000000-0000-4000-8000-000000000002"}');
select pg_temp.assert_true((select sum(amount)=233.69 and sum(amount) filter(where concept='MORA')=0.45 and sum(amount) filter(where concept='COMPENSATORY')=3.24 and sum(amount) filter(where concept='PRINCIPAL')=230 from public.payment_allocations),'B: imputación separada');
select pg_temp.assert_true((select count(*)=0 from public.payment_schedule where status='PENDING'),'B: deuda cancelada');
reset role;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000004',false);
set role authenticated;
select pg_temp.assert_true((select count(*)=1 from public.credit_sale),'portal solo ve compras propias');
select pg_temp.assert_true(jsonb_array_length(public.financial_workspace('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001')->'sales')=1,'portal lectura autorizada');
select pg_temp.reject($q$select public.financial_workspace('40000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002')$q$,'42501');
select pg_temp.reject($q$select public.financial_command('40000000-0000-4000-8000-000000000001','customer_status','{}')$q$,'42501');
reset role;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',false);
set role authenticated;
select pg_temp.assert_true((select count(*)=0 from public.credit_sale),'global sin acceso financiero general');
reset role;
select set_config('request.jwt.claim.sub','',false);
set role anon;
select pg_temp.reject($q$select public.financial_workspace('40000000-0000-4000-8000-000000000001')$q$,'42501');
reset role;

-- Exercise CRUD through the same transaction RPC used by HTTP (not owner inserts).
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',false);
set role authenticated;
do $$ declare sid uuid:='40000000-0000-4000-8000-000000000001'; cid uuid; pid uuid; d jsonb; cfg jsonb; begin
 cfg:='{"currency":"PEN","credit_limit":"100","max_installments":3,"cutoff_day":10,"cutoff_time":"23:59","payment_day":25,"comp_rate_type":"EFFECTIVE","comp_rate_value":"0.1","comp_period_days":360,"comp_capitalization_days":null,"mora_rate_type":"EFFECTIVE","mora_rate_value":"0.05","mora_period_days":360,"mora_capitalization_days":null}';
 perform public.financial_command(sid,'defaults',cfg);
 d:='{"full_name":"Cliente CRUD","document_number":"11223344","phone":"999888777"}';
 cid:=(public.financial_command(sid,'customer',d)->>'id')::uuid;
 perform pg_temp.assert_true((select credit_limit=100 from public.credit_conditions where customer_id=cid),'defaults se copian al alta');
 perform public.financial_command(sid,'defaults',jsonb_set(cfg,'{credit_limit}','"200"'));
 perform pg_temp.assert_true((select credit_limit=100 from public.credit_conditions where customer_id=cid),'defaults nuevos no reescriben clientes');
 perform public.financial_command(sid,'customer',d||jsonb_build_object('id',cid,'conditions',cfg||'{"credit_limit":"150"}'));
 perform pg_temp.assert_true((select count(*)=2 from public.credit_conditions where customer_id=cid),'versionado histórico al editar condiciones');
 perform public.financial_command(sid,'customer_status',jsonb_build_object('id',cid,'active',false));
 perform pg_temp.assert_true((select status='INACTIVE' from public.customer where id=cid),'baja lógica del cliente');
 pid:=(public.financial_command(sid,'product','{"item_type":"SERVICE","code":"CRUD","name":"Servicio CRUD","unit":"hora","cash_price":"10","credit_price":"12","allow_single_payment":true,"allow_installments":false}')->>'id')::uuid;
 perform public.financial_command(sid,'product_status',jsonb_build_object('id',pid,'active',false));
 perform pg_temp.assert_true((select status='INACTIVE' from public.product_service where id=pid),'catálogo y baja lógica reales');
 perform pg_temp.reject(format('select public.financial_command(%L,''customer'',%L)',sid,d),'23505');
 perform pg_temp.reject(format('select public.financial_command(%L,''customer'',%L)',sid,(d||'{"document_number":"11223345","conditions":{"currency":"PEN","credit_limit":"100","max_installments":3,"cutoff_day":31,"cutoff_time":"23:59","payment_day":25,"comp_rate_type":"EFFECTIVE","comp_rate_value":"0.1","comp_period_days":360,"mora_rate_type":"EFFECTIVE","mora_rate_value":"0.05","mora_period_days":360}}')::text),'23514');
end $$;
reset role;
-- Service-only portal linking cannot be invoked by an ordinary merchant or customer.
set role authenticated;
select pg_temp.reject($q$select public.link_customer_verified('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000002')$q$,'42501');
reset role;
set role service_role;
select public.link_customer_verified('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000002');
reset role;
-- Completing a global registration verifies the original identity and request, then activates once.
insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values ('30000000-0000-4000-8000-000000000005','completion@example.test',
 '{"first_name":"Alta","last_name":"Global","phone":"","registration_key":"40000000-0000-4000-8000-000000000099","initial_store":{"commercialName":"Alta completa","businessType":"Otro","phone":"999888777"}}',
 '{"provisioned_by":"30000000-0000-4000-8000-000000000001"}');
update public.store set status='PENDING_APPROVAL' where registration_key='40000000-0000-4000-8000-000000000099';
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',false);
set role authenticated;
select pg_temp.assert_true((public.complete_business_registration('40000000-0000-4000-8000-000000000099','{"email":"completion@example.test","first_name":"Alta","last_name":"Global","phone":""}',
 '{"commercialName":"Alta completa","businessType":"Otro","phone":"999888777"}')->>'status')='ACTIVE','finalización activa el alta pendiente');
select pg_temp.reject($q$select public.complete_business_registration('40000000-0000-4000-8000-000000000099','{"email":"otra@example.test"}','{}')$q$,'22023');
select public.admin_update_store(id,null,false) from public.store where registration_key='40000000-0000-4000-8000-000000000099';
select pg_temp.assert_true((public.complete_business_registration('40000000-0000-4000-8000-000000000099','{"email":"completion@example.test","first_name":"Alta","last_name":"Global","phone":""}',
 '{"commercialName":"Alta completa","businessType":"Otro","phone":"999888777"}')->>'status')='INACTIVE','reintento no revierte una baja posterior');
reset role;

-- Exact cutoff hour, zero rate and the next cycle are checked in the authoritative engine too.
insert into public.customer(id,store_id,full_name,document_type,document_number) values
 ('50000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000001','Cliente tasa cero','DNI','12344321');
insert into public.credit_conditions(store_id,customer_id,version,valid_from,currency,credit_limit,max_installments,cutoff_day,cutoff_time,payment_day,
 comp_rate_type,comp_rate_value,comp_period_days,mora_rate_type,mora_rate_value,mora_period_days,created_by,rate_cap_id,cap_validated_at)
select '40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000003',1,'2026-01-01','PEN',100,36,15,'15:00',25,'EFFECTIVE',0,360,'EFFECTIVE',0,360,
 '30000000-0000-4000-8000-000000000002',id,'2026-01-01' from public.rate_cap;
insert into public.product_service(id,store_id,item_type,name,unit,cash_price,credit_price,allow_single_payment,allow_installments)
 values('60000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000001','PRODUCT','Producto tasa cero','Unidad',10,12,true,true);
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',false);
set role authenticated;
select public.financial_command('40000000-0000-4000-8000-000000000001','sale','{"id":"70000000-0000-4000-8000-000000000003","customer_id":"50000000-0000-4000-8000-000000000003","purchased_at":"2026-08-15T15:00:00-05:00","payment_mode":"SINGLE","down_payment":"0","installments_count":1,"items":[{"product_id":"60000000-0000-4000-8000-000000000003","quantity":"1"}]}');
select public.financial_command('40000000-0000-4000-8000-000000000001','sale','{"id":"70000000-0000-4000-8000-000000000004","customer_id":"50000000-0000-4000-8000-000000000003","purchased_at":"2026-08-15T15:00:01-05:00","payment_mode":"SINGLE","down_payment":"0","installments_count":1,"items":[{"product_id":"60000000-0000-4000-8000-000000000003","quantity":"1"}]}');
select public.financial_command('40000000-0000-4000-8000-000000000001','sale','{"id":"70000000-0000-4000-8000-000000000005","customer_id":"50000000-0000-4000-8000-000000000003","purchased_at":"2026-08-16T15:00:01-05:00","payment_mode":"INSTALLMENTS","down_payment":"0","installments_count":3,"items":[{"product_id":"60000000-0000-4000-8000-000000000003","quantity":"1"}]}');
select pg_temp.assert_true((select base_due_date='2026-08-25' from public.credit_sale where id='70000000-0000-4000-8000-000000000003'),'igualdad al corte incluida');
select pg_temp.assert_true((select base_due_date='2026-09-25' from public.credit_sale where id='70000000-0000-4000-8000-000000000004'),'segundo posterior al corte pasa al siguiente mes');
select pg_temp.assert_true((select array_agg(installment_amount order by installment_number)=array[3.33::numeric,3.33,3.34] from public.payment_schedule where sale_id='70000000-0000-4000-8000-000000000005'),'tasa cero y última cuota ajustada');
select pg_temp.assert_true((public.financial_quote('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000003','2026-08-30')->>'amount')='10.00','liquidación no fuerza cuotas futuras');
reset role;
select private.generate_statements('40000000-0000-4000-8000-000000000001','2026-08-16');
select pg_temp.assert_true((select total_snapshot=10 and principal_snapshot=10 and interest_snapshot=0 from public.payment_statement where customer_id='50000000-0000-4000-8000-000000000003' and cycle_month='2026-08-01'),'corte excluye compra posterior por un segundo');
select pg_temp.reject($q$update public.credit_conditions set comp_rate_value=0 where customer_id='50000000-0000-4000-8000-000000000001'$q$,'22023');
select pg_temp.reject($q$update public.rate_cap set max_moratory_tea=0$q$,'22023');

-- Existing identity-stage customer rows remain visible before conditions are configured.
insert into public.customer(id,store_id,full_name,document_type,document_number) values
 ('50000000-0000-4000-8000-000000000004','40000000-0000-4000-8000-000000000001','Cliente anterior a migración','DNI','98766789');
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',false);
set role authenticated;
select pg_temp.assert_true(exists(select 1 from jsonb_array_elements(public.financial_workspace('40000000-0000-4000-8000-000000000001')->'customers') c where c->>'id'='50000000-0000-4000-8000-000000000004' and c->>'limit'='0'),'migración conserva clientes todavía sin condiciones');
reset role;
-- Self-service operations stay within the authenticated identity and membership.
insert into public.store_memberships(store_id,user_id,status) values('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','INACTIVE');
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',false);
set role authenticated;
select pg_temp.assert_true(jsonb_array_length(public.merchant_stores())=1,'solo lista negocios propios con membresía no revocada');
select public.update_own_profile('{"firstName":"Nombre actualizado","lastName":"Apellido","phone":"987654321","is_global_admin":true,"status":"INACTIVE","user_id":"30000000-0000-4000-8000-000000000003"}');
select pg_temp.assert_true((select first_name='Nombre actualizado' and not is_global_admin and status='ACTIVE' from public."user" where user_id=auth.uid()),'perfil propio sin elevar privilegios');
select public.merchant_update_store('40000000-0000-4000-8000-000000000001','{"commercialName":"Negocio actualizado","legalName":"","ruc":"20000000011","businessType":"Otro","phone":"987654321","address":"Local","status":"INACTIVE","enabled":false}');
select pg_temp.assert_true((select commercial_name='Negocio actualizado' and status='ACTIVE' from public.store where id='40000000-0000-4000-8000-000000000001'),'edita datos comerciales sin cambiar habilitación');
select pg_temp.reject($q$select public.merchant_update_store('40000000-0000-4000-8000-000000000002','{}')$q$,'42501');
select pg_temp.assert_true((public.financial_workspace('40000000-0000-4000-8000-000000000001')->'sales'->0->'conditions'->>'comp_rate_type')='EFFECTIVE','detalle muestra condiciones históricas');
select pg_temp.assert_true(jsonb_array_length(public.financial_workspace('40000000-0000-4000-8000-000000000001')->'payments'->0->'allocations')>0,'detalle incluye asignaciones persistidas del pago');
reset role;
select pg_temp.assert_true((select first_name<>'Nombre actualizado' from public."user" where user_id='30000000-0000-4000-8000-000000000003'),'perfil ajeno intacto');
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',false);
set role authenticated;
select pg_temp.reject($q$select public.merchant_update_store('40000000-0000-4000-8000-000000000001','{}')$q$,'42501');
reset role;
rollback;
