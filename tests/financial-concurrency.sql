-- Dedicated committed fixtures in a disposable local database, for two independent connections.
insert into auth.users(id,email) values ('a0000000-0000-4000-8000-000000000001','concurrent-global@example.test'),('a0000000-0000-4000-8000-000000000002','concurrent-merchant@example.test');
update public."user" set is_global_admin=true where user_id='a0000000-0000-4000-8000-000000000001';
insert into public.store(id,commercial_name,ruc,business_type,phone,status,registration_key,created_by)
 values('b0000000-0000-4000-8000-000000000001','Concurrencia','20000000013','Otro','999888777','ACTIVE','b0000000-0000-4000-8000-000000000099','a0000000-0000-4000-8000-000000000001');
insert into public.store_memberships values('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000002','STORE_ADMIN','ACTIVE',now(),now());
insert into public.rate_cap(id,currency,valid_from,valid_until,max_compensatory_tea,max_moratory_tea,source_url,source_reference,created_by)
 values('c0000000-0000-4000-8000-000000000001','PEN','2026-01-01','2028-01-01',1,0.15,'https://example.test','SOLO PRUEBA CONCURRENCIA','a0000000-0000-4000-8000-000000000001');
insert into public.customer(id,store_id,full_name,document_type,document_number) values('d0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000001','Cliente concurrente','DNI','12345678');
insert into public.credit_conditions(store_id,customer_id,version,valid_from,currency,credit_limit,max_installments,cutoff_day,cutoff_time,payment_day,
 comp_rate_type,comp_rate_value,comp_period_days,mora_rate_type,mora_rate_value,mora_period_days,created_by,rate_cap_id,cap_validated_at)
 values('b0000000-0000-4000-8000-000000000001','d0000000-0000-4000-8000-000000000001',1,'2026-01-01','PEN',100,3,15,'23:59',25,'EFFECTIVE',0,360,'EFFECTIVE',0,360,'a0000000-0000-4000-8000-000000000002','c0000000-0000-4000-8000-000000000001','2026-01-01');
insert into public.product_service(id,store_id,item_type,name,unit,cash_price,credit_price,allow_single_payment,allow_installments)
 values('e0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000001','PRODUCT','Producto concurrente','Unidad',60,60,true,true);
