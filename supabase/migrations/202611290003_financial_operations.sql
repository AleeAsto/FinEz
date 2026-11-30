begin;
-- Pure numeric/date functions; PostgreSQL numeric avoids binary floating point.
-- Force 50 fractional working digits for transcendental functions before monetary rounding.
-- Calcula el factor de crecimiento compuesto con precisión decimal.
create function private.growth(rate numeric,exponent numeric) returns numeric language sql immutable set search_path='' as $$
 select power((1+rate)::numeric(80,50),exponent);
$$;
-- Cuenta días comerciales con la convención 30E/360, sin valores negativos.
create function private.day360(a date,b date) returns integer language sql immutable set search_path='' as $$
 select greatest(0,(extract(year from b)::int-extract(year from a)::int)*360+(extract(month from b)::int-extract(month from a)::int)*30
 +least(extract(day from b)::int,30)-least(extract(day from a)::int,30));
$$;
-- Construye una fecha y limita el día al último disponible del mes.
create function private.month_day(month_date date,day_number integer) returns date language sql immutable set search_path='' as $$
 select date_trunc('month',month_date)::date + (least(day_number,extract(day from date_trunc('month',month_date)+interval '1 month - 1 day')::int)-1);
$$;
-- Comprueba que la cuenta, el negocio y la membresía estén activos.
create function private.assert_merchant(sid uuid) returns void language plpgsql set search_path='' as $$
begin
 perform 1 from public.store where id=sid and status='ACTIVE' for share;
 if not found then raise exception 'Negocio no autorizado o inactivo.' using errcode='42501'; end if;
 perform 1 from public.store_memberships where store_id=sid and user_id=auth.uid() and status='ACTIVE' for share;
 if not found then raise exception 'No administras este negocio.' using errcode='42501'; end if;
 perform 1 from public."user" where user_id=auth.uid() and status='ACTIVE' for share;
 if not found then raise exception 'Cuenta inactiva.' using errcode='42501'; end if;
end $$;
-- Valida ambas TEA contra el tope vigente de la moneda y devuelve su identificador.
create function private.checked_cap(cur text,comp numeric,mora numeric,at_time timestamptz) returns uuid language plpgsql set search_path='' as $$
declare cap public.rate_cap;
begin
 select * into cap from public.rate_cap where currency=cur and (at_time at time zone 'America/Lima')::date>=valid_from
   and (at_time at time zone 'America/Lima')::date<valid_until;
 if not found then raise exception 'Falta registrar el tope de tasas vigente para esta moneda.' using errcode='22023'; end if;
 if comp>cap.max_compensatory_tea or mora>cap.max_moratory_tea then raise exception 'La TEA pactada supera el tope vigente.' using errcode='22023'; end if;
 return cap.id;
end $$;

-- Guarda una versión de las condiciones sin alterar contratos ni cortes anteriores.
create function private.save_conditions(sid uuid,cid uuid,details jsonb) returns uuid language plpgsql set search_path='' as $$
declare c public.credit_conditions; old_c public.credit_conditions; cap uuid; now_at timestamptz:=clock_timestamp();
begin
 c:=jsonb_populate_record(null::public.credit_conditions,details);
 cap:=private.checked_cap(c.currency,private.rate_tea(c.comp_rate_type,c.comp_rate_value,c.comp_period_days,c.comp_capitalization_days),
  private.rate_tea(c.mora_rate_type,c.mora_rate_value,c.mora_period_days,c.mora_capitalization_days),now_at);
 select * into old_c from public.credit_conditions where customer_id=cid and store_id=sid and valid_until is null for update;
 if found then
  if c.currency<>old_c.currency and exists(select 1 from public.payment_schedule where customer_id=cid and status='PENDING') then
   raise exception 'No se puede cambiar la moneda con obligaciones pendientes.' using errcode='22023'; end if;
  if (c.cutoff_day<>old_c.cutoff_day or c.cutoff_time<>old_c.cutoff_time or c.payment_day<>old_c.payment_day)
   and (exists(select 1 from public.payment_schedule where customer_id=cid and status='PENDING')
    or exists(select 1 from public.payment_statement where customer_id=cid and cycle_month=date_trunc('month',now_at at time zone 'America/Lima')::date)) then
   raise exception 'No se puede cambiar el calendario con obligaciones pendientes o un corte del mes cerrado.' using errcode='22023';
  end if;
  -- Keep the exact old version when only personal details were edited.
  if (to_jsonb(c) - array['id','store_id','customer_id','version','valid_from','valid_until','created_by','created_at','rate_cap_id','cap_validated_at']) =
     (to_jsonb(old_c) - array['id','store_id','customer_id','version','valid_from','valid_until','created_by','created_at','rate_cap_id','cap_validated_at']) then return old_c.id; end if;
  update public.credit_conditions set valid_until=now_at where id=old_c.id;
 end if;
 insert into public.credit_conditions(id,store_id,customer_id,version,valid_from,currency,credit_limit,max_installments,cutoff_day,cutoff_time,payment_day,
   comp_rate_type,comp_rate_value,comp_period_days,comp_capitalization_days,mora_rate_type,mora_rate_value,mora_period_days,mora_capitalization_days,created_by,rate_cap_id,cap_validated_at)
 values(gen_random_uuid(),sid,cid,coalesce(old_c.version,0)+1,now_at,c.currency,c.credit_limit,c.max_installments,c.cutoff_day,c.cutoff_time,c.payment_day,
   c.comp_rate_type,c.comp_rate_value,c.comp_period_days,c.comp_capitalization_days,c.mora_rate_type,c.mora_rate_value,c.mora_period_days,c.mora_capitalization_days,auth.uid(),cap,now_at) returning id into cap;
 return cap;
end $$;

-- Crea o edita la ficha del cliente y guarda sus condiciones de crédito.
create function private.save_customer(sid uuid,details jsonb) returns uuid language plpgsql set search_path='' as $$
declare cid uuid:=coalesce((details->>'id')::uuid,gen_random_uuid()); conditions jsonb;
begin
 if length(trim(details->>'full_name')) not between 1 and 120 or coalesce(details->>'document_type','DNI')<>'DNI'
   or (details->>'document_number') !~ '^[0-9]{8}$' or details->>'document_number' is null then
   raise exception 'Nombre y DNI de ocho dígitos son obligatorios.' using errcode='22023'; end if;
 if details ? 'id' then
  perform 1 from public.customer where id=cid and store_id=sid for update;
  if not found then raise exception 'Cliente no encontrado.' using errcode='P0002'; end if;
  update public.customer set full_name=details->>'full_name',document_type='DNI',document_number=details->>'document_number',
   phone=details->>'phone',email=nullif(details->>'email',''),updated_at=clock_timestamp() where id=cid;
 else
  insert into public.customer(id,store_id,full_name,document_type,document_number,phone,email)
   values(cid,sid,details->>'full_name','DNI',details->>'document_number',details->>'phone',nullif(details->>'email',''));
 end if;
 conditions:=details->'conditions';
 if conditions is null then select to_jsonb(d) into conditions from public.store_defaults d where store_id=sid; end if;
 if conditions is null then raise exception 'Indica condiciones de crédito o configura los valores por defecto.' using errcode='22023'; end if;
 perform private.save_conditions(sid,cid,conditions);
 return cid;
end $$;

-- Crea o edita un producto del catálogo del negocio.
create function private.save_product(sid uuid,details jsonb) returns uuid language plpgsql set search_path='' as $$
declare p public.product_service; pid uuid:=coalesce((details->>'id')::uuid,gen_random_uuid());
begin
 p:=jsonb_populate_record(null::public.product_service,details);
 if details ? 'id' then
  perform 1 from public.product_service where id=pid and store_id=sid for update;
  if not found then raise exception 'Artículo no encontrado.' using errcode='P0002'; end if;
  update public.product_service set item_type=p.item_type,code=nullif(p.code,''),name=p.name,category=p.category,description=p.description,
    unit=p.unit,brand=p.brand,supplier=p.supplier,image_url=nullif(p.image_url,''),cash_price=p.cash_price,credit_price=p.credit_price,
    allow_single_payment=p.allow_single_payment,allow_installments=p.allow_installments,updated_at=clock_timestamp() where id=pid;
 else
  insert into public.product_service(id,store_id,item_type,code,name,category,description,unit,brand,supplier,image_url,cash_price,credit_price,allow_single_payment,allow_installments)
    values(pid,sid,p.item_type,nullif(p.code,''),p.name,p.category,p.description,p.unit,p.brand,p.supplier,nullif(p.image_url,''),p.cash_price,p.credit_price,p.allow_single_payment,p.allow_installments);
 end if;
 return pid;
end $$;

-- Registra la venta, valida el cupo y genera sus obligaciones de pago en una transacción.
create function private.create_sale(sid uuid, details jsonb)
returns uuid
language plpgsql
set search_path = '' as $$
declare
  cid uuid := (details->>'customer_id')::uuid;
  sale_id uuid := (details->>'id')::uuid;
  c public.credit_conditions;
  p public.product_service;

  purchased timestamptz := (details->>'purchased_at')::timestamptz;
  local_date date;
  cut date;
  cutoff timestamptz;
  due date;

  n integer := coalesce((details->>'installments_count')::int, 1);
  mode text := details->>'payment_mode';
  total numeric := 0;
  principal numeric;
  initial numeric := (details->>'down_payment')::numeric;
  comp numeric;
  mora numeric;
  monthly numeric;
  accrued numeric;
  committed numeric;
  pending numeric;

  opening numeric;
  interest numeric;
  amort numeric;
  amount numeric;
  fixed_amount numeric;
  i integer;
  line jsonb;
  qty numeric;
  cap uuid;
  old_request jsonb;
  now_at timestamptz := clock_timestamp();
begin
  if sale_id is null or purchased is null or purchased > now_at
    or mode is null or mode not in ('SINGLE', 'INSTALLMENTS')
    or initial is null or initial < 0 or initial <> round(initial, 2)
    or n not between 1 and 36 then
    raise exception 'Datos de venta inválidos.' using errcode = '22023';
  end if;

  perform 1
  from public.customer
  where id = cid and store_id = sid and status = 'ACTIVE'
  for update;

  if not found then
    raise exception 'Cliente no autorizado o inactivo.' using errcode = '42501';
  end if;

  select calculation_snapshot->'request' into old_request
  from public.credit_sale
  where id = sale_id and store_id = sid;

  if found then
    if old_request = details then
      return sale_id;
    end if;

    raise exception 'La clave de reintento pertenece a otra venta.' using errcode = '22023';
  end if;

  select * into c
  from public.credit_conditions
  where customer_id = cid and store_id = sid and valid_until is null;

  if not found or purchased < c.valid_from then
    raise exception 'La fecha debe pertenecer a las condiciones vigentes.' using errcode = '22023';
  end if;

  if exists(
    select 1 from public.payment_statement
    where customer_id = cid and cutoff_at >= purchased
  ) or exists(
    select 1 from public.payment
    where customer_id = cid
      and payment_date > (purchased at time zone 'America/Lima')::date
  ) then
    raise exception 'La compra retroactiva alteraría un corte o un pago cerrado.' using errcode = '22023';
  end if;

  if mode = 'SINGLE' then
    n := 1;
  elsif n > c.max_installments then
    raise exception 'Número de cuotas no autorizado.' using errcode = '22023';
  end if;

  if jsonb_typeof(details->'items') <> 'array'
    or jsonb_array_length(details->'items') not between 1 and 100 then
    raise exception 'Agrega entre uno y cien artículos.' using errcode = '22023';
  end if;

  -- Bloquea el catálogo en orden y calcula con los precios guardados.
  perform 1
  from public.product_service
  where store_id = sid and id in (
    select (x->>'product_id')::uuid
    from jsonb_array_elements(details->'items') x
  )
  order by id
  for share;

  for line in select * from jsonb_array_elements(details->'items') loop
    qty := (line->>'quantity')::numeric;

    if qty is null or qty <= 0 or qty >= 10000000 or qty <> round(qty, 3) then
      raise exception 'Cantidad inválida.' using errcode = '22023';
    end if;

    select * into p
    from public.product_service
    where id = (line->>'product_id')::uuid and store_id = sid and status = 'ACTIVE';

    if not found
      or (mode = 'SINGLE' and not p.allow_single_payment)
      or (mode = 'INSTALLMENTS' and not p.allow_installments) then
      raise exception 'Artículo no autorizado, inactivo o incompatible con la modalidad.' using errcode = '22023';
    end if;

    total := total + round(qty * p.cash_price, 2);
  end loop;

  if total >= 10000000000 then
    raise exception 'El importe total excede el tamaño admitido.' using errcode = '22023';
  end if;

  principal := total - initial;

  if principal <= 0 then
    raise exception 'La inicial debe ser menor al total al contado.' using errcode = '22023';
  end if;

  comp := private.rate_tea(
    c.comp_rate_type, c.comp_rate_value, c.comp_period_days, c.comp_capitalization_days
  );
  mora := private.rate_tea(
    c.mora_rate_type, c.mora_rate_value, c.mora_period_days, c.mora_capitalization_days
  );
  cap := private.checked_cap(c.currency, comp, mora, now_at);

  local_date := (purchased at time zone 'America/Lima')::date;
  cut := private.month_day(local_date, c.cutoff_day);
  cutoff := (cut + c.cutoff_time) at time zone 'America/Lima';

  if purchased > cutoff then
    cut := private.month_day((cut + interval '1 month')::date, c.cutoff_day);
    cutoff := (cut + c.cutoff_time) at time zone 'America/Lima';
  end if;

  due := private.month_day(cut, c.payment_day);

  if due <= cut then
    due := private.month_day((cut + interval '1 month')::date, c.payment_day);
  end if;

  accrued := round(
    principal * (private.growth(comp, private.day360(local_date, due)::numeric / 360) - 1),
    2
  );
  committed := principal + case when mode = 'INSTALLMENTS' then accrued else 0 end;

  select coalesce(sum(principal_amount), 0) into pending
  from public.payment_schedule
  where customer_id = cid and status = 'PENDING';

  if pending + committed > c.credit_limit then
    raise exception 'La venta supera el crédito disponible.' using errcode = '22023';
  end if;

  monthly := private.growth(comp, 1::numeric / 12) - 1;

  insert into public.credit_sale(
    id, store_id, customer_id, conditions_id, code, purchased_at, payment_mode,
    currency, total_sale_price, down_payment, principal, price_basis,
    purchase_cutoff_at, base_due_date, grace_days, grace_interest,
    capitalized_principal, installments_count, comp_tea, mora_tea,
    comp_ted, comp_tem, mora_ted, day_count_convention,
    calculation_version, calculation_snapshot, status, created_by,
    rate_cap_id, cap_validated_at
  )
  values(
    sale_id, sid, cid, c.id, 'V-' || sale_id, purchased, mode,
    c.currency, total, initial, principal, 'CASH',
    cutoff, due, private.day360(local_date, due),
    case when mode = 'INSTALLMENTS' then accrued else 0 end,
    committed, n, comp, mora, private.growth(comp, 1::numeric / 360) - 1,
    monthly, private.growth(mora, 1::numeric / 360) - 1,
    '30E/360', 'cash-30e360-v1',
    jsonb_build_object(
      'request', details, 'price_basis', 'CASH',
      'rounding', 'HALF_UP', 'precision', 'PostgreSQL numeric'
    ),
    'ACTIVE', auth.uid(), cap, now_at
  );

  i := 0;

  for line in select * from jsonb_array_elements(details->'items') loop
    i := i + 1;
    qty := (line->>'quantity')::numeric;

    select * into p
    from public.product_service
    where id = (line->>'product_id')::uuid and store_id = sid;

    insert into public.credit_sale_item(
      store_id, sale_id, product_id, line_number, name_snapshot,
      description_snapshot, unit_snapshot, brand_snapshot, supplier_snapshot,
      quantity, cash_unit_price, credit_unit_price, applied_unit_price, line_total
    )
    values(
      sid, sale_id, p.id, i, p.name, p.description, p.unit, p.brand, p.supplier,
      qty, p.cash_price, p.credit_price, p.cash_price, round(qty * p.cash_price, 2)
    );
  end loop;

  opening := committed;
  fixed_amount := case
    when monthly = 0 then round(committed / n, 2)
    else round(committed * monthly / (1 - private.growth(monthly, -n)), 2)
  end;

  for i in 1..n loop
    if mode = 'SINGLE' then
      interest := accrued;
      amount := principal + accrued;
      amort := principal;
    else
      interest := round(opening * monthly, 2);
      amount := case when i = n then opening + interest else fixed_amount end;
      amort := amount - interest;
    end if;

    if amort <= 0 or amort > opening then
      raise exception 'El cronograma no admite estas cuotas; reduce el plazo.' using errcode = '22023';
    end if;

    insert into public.payment_schedule(
      store_id, customer_id, sale_id, installment_number, due_date,
      initial_balance, ordinary_interest, principal_amount, installment_amount, final_balance
    )
    values(
      sid, cid, sale_id, i,
      case
        when mode = 'SINGLE' then due
        else private.month_day((due + make_interval(months => i))::date, c.payment_day)
      end,
      opening, interest, amort, amount, opening - amort
    );

    opening := opening - amort;
  end loop;

  return sale_id;
end $$;

-- Liquida cada obligación exigible con su saldo, vencimiento y tasas contractuales.
create function private.liquidation(sid uuid,cid uuid,effective_date date)
returns table(schedule_id uuid,capital numeric,ordinary numeric,extra numeric,mora numeric,days integer,comp_ted numeric,mora_ted numeric)
language sql stable set search_path='' as $$
 select q.id,q.principal_amount,q.ordinary_interest,
   round(q.installment_amount*(private.growth(s.comp_tea,private.day360(q.due_date,effective_date)::numeric/360)-1),2),
   round(q.installment_amount*(private.growth(s.mora_tea,private.day360(q.due_date,effective_date)::numeric/360)-1),2),
   private.day360(q.due_date,effective_date),s.comp_ted,s.mora_ted
 from public.payment_schedule q join public.credit_sale s on s.id=q.sale_id
 where q.store_id=sid and q.customer_id=cid and q.status='PENDING' and q.due_date<=effective_date
 order by q.due_date,s.purchased_at,s.code,q.installment_number;
$$;
-- Cobra el total exigible e imputa primero mora, luego compensatorio y finalmente capital.
create function private.create_payment(sid uuid,details jsonb) returns uuid language plpgsql set search_path='' as $$
declare cid uuid:=(details->>'customer_id')::uuid; effective date:=(details->>'payment_date')::date; pid uuid; previous public.payment;
 amount numeric:=(details->>'amount')::numeric; total numeric; c public.credit_conditions; r record; category text; portion numeric; base numeric; rate numeric;
begin
 perform 1 from public.customer where id=cid and store_id=sid for update;
 if not found then raise exception 'Cliente no autorizado.' using errcode='42501'; end if;
 select * into previous from public.payment where store_id=sid and idempotency_key=(details->>'idempotency_key')::uuid;
 if found then
  if previous.customer_id=cid and previous.payment_date=effective and previous.amount=amount and previous.method=details->>'method'
    and coalesce(previous.reference,'')=coalesce(details->>'reference','') then return previous.id; end if;
  raise exception 'La clave de reintento pertenece a otro cobro.' using errcode='22023';
 end if;
 if effective is null or effective>(clock_timestamp() at time zone 'America/Lima')::date or amount is null or amount<=0 or amount<>round(amount,2) then
  raise exception 'Fecha o importe de cobro inválido.' using errcode='22023'; end if;
 if exists(select 1 from public.payment where customer_id=cid and payment_date>effective) then
  raise exception 'El cobro retroactivo contradice un pago posterior.' using errcode='22023'; end if;
 -- A newly recorded backdated payment must not change a previously generated cutoff.
 if exists(select 1 from public.payment_statement where customer_id=cid and cutoff_at>=((effective+1)::timestamp at time zone 'America/Lima')) then
  raise exception 'La fecha de cobro alteraría un corte cerrado.' using errcode='22023'; end if;
 perform 1 from public.payment_schedule where store_id=sid and customer_id=cid and status='PENDING' order by id for update;
 select sum(capital+ordinary+extra+mora) into total from private.liquidation(sid,cid,effective);
 if total is null then raise exception 'No hay obligaciones exigibles en esta fecha. Prepago fuera del alcance.' using errcode='22023'; end if;
 if amount<>total then raise exception 'El pago debe ser igual al total exigible: %. No se permiten pagos parciales ni excedentes.',total using errcode='22023'; end if;
 select cc.* into c from public.credit_conditions cc join public.payment_schedule q on q.customer_id=cc.customer_id
   join public.credit_sale s on s.id=q.sale_id and s.conditions_id=cc.id
   where q.customer_id=cid and q.status='PENDING' and q.due_date<=effective limit 1;
 insert into public.payment(store_id,customer_id,code,payment_date,currency,amount,method,reference,idempotency_key,received_by)
 values(sid,cid,'P-'||gen_random_uuid(),effective,c.currency,amount,details->>'method',nullif(details->>'reference',''),(details->>'idempotency_key')::uuid,auth.uid()) returning id into pid;
 -- Global precedence across all due obligations: mora, compensatory, capital.
 foreach category in array array['MORA','COMPENSATORY','PRINCIPAL'] loop
  for r in select * from private.liquidation(sid,cid,effective) loop
   portion:=case category when 'MORA' then r.mora when 'COMPENSATORY' then r.ordinary+r.extra else r.capital end;
   base:=case category when 'PRINCIPAL' then r.capital else r.capital+r.ordinary end;
   rate:=case category when 'MORA' then r.mora_ted when 'COMPENSATORY' then r.comp_ted else 0 end;
   if portion>0 then insert into public.payment_allocations(store_id,customer_id,payment_id,schedule_id,concept,amount,base_amount,days_applied,applied_daily_rate)
     values(sid,cid,pid,r.schedule_id,category,portion,base,r.days,rate); end if;
  end loop;
 end loop;
 if (select sum(a.amount) from public.payment_allocations a where payment_id=pid)<>amount then raise exception 'Imputación inconsistente.'; end if;
 update public.payment_schedule set status='PAID' where id in (select schedule_id from public.payment_allocations where payment_id=pid);
 update public.credit_sale s set status='PAID' where s.customer_id=cid and s.store_id=sid and s.status='ACTIVE'
  and not exists(select 1 from public.payment_schedule q where q.sale_id=s.id and q.status='PENDING');
 return pid;
end $$;

-- Genera los listados de cortes pendientes y conserva sus importes históricos.
create function private.generate_statements(sid uuid,until_time timestamptz) returns integer language plpgsql set search_path='' as $$
declare customer_row record; c public.credit_conditions; m date; last_month date; cut date; cutoff timestamptz; due date; prev_due date;
 stid uuid; q record; count_rows integer:=0;
begin
 if until_time>clock_timestamp() then raise exception 'No se pueden generar cortes futuros.' using errcode='22023'; end if;
 for customer_row in select id from public.customer where store_id=sid order by id for update loop
  select date_trunc('month',min(valid_from) at time zone 'America/Lima')::date into m from public.credit_conditions where customer_id=customer_row.id;
  last_month:=date_trunc('month',until_time at time zone 'America/Lima')::date;
  while m<=last_month loop
   -- Resolve the version that was valid at its own cutoff, rather than today's version.
   select cc.* into c from public.credit_conditions cc where cc.customer_id=customer_row.id
    and cc.valid_from<=((private.month_day(m,cc.cutoff_day)+cc.cutoff_time) at time zone 'America/Lima')
    and (cc.valid_until is null or cc.valid_until>((private.month_day(m,cc.cutoff_day)+cc.cutoff_time) at time zone 'America/Lima'))
    order by cc.valid_from desc limit 1;
   if found then
    cut:=private.month_day(m,c.cutoff_day); cutoff:=(cut+c.cutoff_time) at time zone 'America/Lima';
    if cutoff<=until_time then
     due:=private.month_day(cut,c.payment_day);
     if due<=cut then due:=private.month_day((m+interval '1 month')::date,c.payment_day); end if;
     prev_due:=private.month_day((due-interval '1 month')::date,c.payment_day);
     stid:=null;
     insert into public.payment_statement(store_id,customer_id,cycle_month,cutoff_at,payment_date,currency,principal_snapshot,interest_snapshot,total_snapshot)
      select sid,c.customer_id,m,cutoff,due,c.currency,coalesce(sum(ps.principal_amount),0),coalesce(sum(ps.ordinary_interest),0),coalesce(sum(ps.installment_amount),0)
      from public.payment_schedule ps join public.credit_sale s on s.id=ps.sale_id
      where ps.store_id=sid and ps.customer_id=c.customer_id and ps.due_date<=due and s.purchased_at<=cutoff and s.currency=c.currency
       and not exists(select 1 from public.payment_allocations a join public.payment p on p.id=a.payment_id
         where a.schedule_id=ps.id and a.concept='PRINCIPAL' and (p.payment_date<cut or (p.payment_date=cut and p.created_at<=cutoff)))
      on conflict (store_id,customer_id,cycle_month) do nothing returning id into stid;
     if stid is not null then
      -- Snapshot rows retain original amounts; later payments do not rewrite history.
      for q in select ps.*,s.purchased_at,s.code,s.comp_ted,s.mora_ted,s.payment_mode,s.grace_days from public.payment_schedule ps join public.credit_sale s on s.id=ps.sale_id
       where ps.store_id=sid and ps.customer_id=c.customer_id and ps.due_date<=due and s.purchased_at<=cutoff and s.currency=c.currency
        and not exists(select 1 from public.payment_allocations a join public.payment p on p.id=a.payment_id
         where a.schedule_id=ps.id and a.concept='PRINCIPAL' and (p.payment_date<cut or (p.payment_date=cut and p.created_at<=cutoff)))
       order by s.purchased_at,s.code,ps.installment_number loop
       insert into public.statement_item(store_id,customer_id,statement_id,schedule_id,item_kind,due_date_snapshot,calculation_days,principal_snapshot,
        ordinary_interest_snapshot,total_snapshot,comp_ted_snapshot,mora_ted_snapshot)
       values(sid,c.customer_id,stid,q.id,case when q.due_date<=prev_due then 'ARREARS' else 'CYCLE' end,q.due_date,
        case when q.payment_mode='SINGLE' then q.grace_days else 30 end,q.principal_amount,q.ordinary_interest,q.installment_amount,q.comp_ted,q.mora_ted);
      end loop;
      count_rows:=count_rows+1;
     end if;
    end if;
   end if;
   m:=(m+interval '1 month')::date;
  end loop;
 end loop;
 return count_rows;
end $$;

-- JSON transport keeps database numeric precision; decimals never cross as JS floats.
-- Convierte números del JSON a texto para preservar su precisión al enviarlos.
create function private.decimal_json(value jsonb) returns jsonb language plpgsql immutable set search_path='' as $$
declare result jsonb;
begin
 case jsonb_typeof(value)
  when 'number' then return to_jsonb(value#>>'{}');
  when 'array' then select coalesce(jsonb_agg(private.decimal_json(x)),'[]') into result from jsonb_array_elements(value) x; return result;
  when 'object' then select coalesce(jsonb_object_agg(k,private.decimal_json(v)),'{}') into result from jsonb_each(value) as e(k,v); return result;
  else return value;
 end case;
end $$;

-- Devuelve los datos financieros que la cuenta puede consultar en el negocio.
create function public.financial_workspace(sid uuid,cid uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if cid is null then
  if not private.merchant(sid) then raise exception 'Acceso reservado al negocio autorizado.' using errcode='42501'; end if;
 elsif not private.financial_read(sid,cid) then raise exception 'No tienes acceso a esta cuenta.' using errcode='42501'; end if;
 select jsonb_build_object('version',1,'storeId',sid,
 'customers',coalesce((select jsonb_agg(jsonb_build_object('id',cu.id,'name',cu.full_name,'document',cu.document_number,'phone',coalesce(cu.phone,''),'active',cu.status='ACTIVE',
  'limit',coalesce(cc.credit_limit,0)::text,'maxInstallments',coalesce(cc.max_installments,1),'cutDay',coalesce(cc.cutoff_day,1),'payDay',coalesce(cc.payment_day,2),
  'annualRate',case when cc.id is null then '0' else (100*private.rate_tea(cc.comp_rate_type,cc.comp_rate_value,cc.comp_period_days,cc.comp_capitalization_days))::text end,
  'annualLateRate',case when cc.id is null then '0' else (100*private.rate_tea(cc.mora_rate_type,cc.mora_rate_value,cc.mora_period_days,cc.mora_capitalization_days))::text end,
  'currency',coalesce(cc.currency,st.default_currency),'cutoffTime',coalesce(cc.cutoff_time,'23:59'::time),'conditions',private.decimal_json(to_jsonb(cc)),
  'note',case when cc.id is null then 'Configura condiciones antes de registrar ventas' else 'Condiciones de crédito vigentes' end))
  from public.customer cu join public.store st on st.id=cu.store_id left join public.credit_conditions cc on cc.customer_id=cu.id and cc.valid_until is null
  where cu.store_id=sid and (cid is null or cu.id=cid)),'[]'),
 'products',case when cid is not null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'code',coalesce(p.code,''),'name',p.name,'type',p.item_type,
  'category',coalesce(p.category,''),'unit',p.unit,'cashPrice',p.cash_price::text,'creditPrice',p.credit_price::text,'installments',p.allow_installments,'single',p.allow_single_payment,
  'brand',p.brand,'description',p.description,'supplier',p.supplier,'imageUrl',p.image_url,'active',p.status='ACTIVE')) from public.product_service p where p.store_id=sid),'[]') end,
 'sales',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'code',s.code,'customerId',s.customer_id,'date',(s.purchased_at at time zone 'America/Lima')::date,
  'mode',s.payment_mode,'currency',s.currency,'total',s.total_sale_price::text,'downPayment',s.down_payment::text,'principal',s.principal::text,
  'graceInterest',s.grace_interest::text,'committed',s.capitalized_principal::text,'annualRate',(s.comp_tea*100)::text,'annualLateRate',(s.mora_tea*100)::text,
  'cutDate',(s.purchase_cutoff_at at time zone 'America/Lima')::date,'baseDueDate',s.base_due_date,'graceDays',s.grace_days,
  'items',(select jsonb_agg(jsonb_build_object('productId',i.product_id,'name',i.name_snapshot,'code',i.line_number::text,'quantity',i.quantity,
    'cashPrice',i.cash_unit_price::text,'creditPrice',i.credit_unit_price::text) order by i.line_number) from public.credit_sale_item i where i.sale_id=s.id),
  'schedule',(select jsonb_agg(jsonb_build_object('number',q.installment_number,'dueDate',q.due_date,'opening',q.initial_balance::text,
    'interest',q.ordinary_interest::text,'capital',q.principal_amount::text,'amount',q.installment_amount::text,'closing',q.final_balance::text) order by q.installment_number)
    from public.payment_schedule q where q.sale_id=s.id)) order by s.purchased_at,s.code) from public.credit_sale s where s.store_id=sid and (cid is null or s.customer_id=cid)),'[]'),
 'obligations',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'saleId',q.sale_id,'customerId',q.customer_id,'number',q.installment_number,'dueDate',q.due_date,
  'capital',q.principal_amount::text,'interest',q.ordinary_interest::text,'amount',q.installment_amount::text,'annualRate',(s.comp_tea*100)::text,'annualLateRate',(s.mora_tea*100)::text,
  'currency',s.currency,'paid',q.status='PAID')) from public.payment_schedule q join public.credit_sale s on s.id=q.sale_id where q.store_id=sid and (cid is null or q.customer_id=cid)),'[]'),
 'payments',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'customerId',p.customer_id,'date',p.payment_date,'amount',p.amount::text,'method',p.method,'receipt',p.code,
  'reference',coalesce(p.reference,''),'currency',p.currency,
  'obligationIds',(select jsonb_agg(distinct a.schedule_id) from public.payment_allocations a where a.payment_id=p.id),
  'capital',(select coalesce(sum(a.amount),0)::text from public.payment_allocations a where a.payment_id=p.id and a.concept='PRINCIPAL'),
  'interest',(select coalesce(sum(a.amount),0)::text from public.payment_allocations a where a.payment_id=p.id and a.concept='COMPENSATORY'),
  'lateInterest',(select coalesce(sum(a.amount),0)::text from public.payment_allocations a where a.payment_id=p.id and a.concept='MORA')) order by p.payment_date,p.code)
  from public.payment p where p.store_id=sid and (cid is null or p.customer_id=cid)),'[]'),
 'statements',coalesce((select jsonb_agg(private.decimal_json(to_jsonb(st))||jsonb_build_object('items',coalesce((select jsonb_agg(private.decimal_json(to_jsonb(i)) order by s.purchased_at,s.code,q.installment_number)
  from public.statement_item i join public.payment_schedule q on q.id=i.schedule_id join public.credit_sale s on s.id=q.sale_id where i.statement_id=st.id),'[]')) order by st.cutoff_at desc)
  from public.payment_statement st where st.store_id=sid and (cid is null or st.customer_id=cid)),'[]')) into result;
 return result;
end $$;

-- Verifica permisos y dirige cada escritura al servicio financiero correspondiente.
create function public.financial_command(sid uuid,action text,details jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result uuid; d public.store_defaults; cap public.rate_cap; cid uuid;
begin
 if action='rate_cap' then
  if not private.global_admin() then raise exception 'Solo el administrador global puede registrar topes.' using errcode='42501'; end if;
  cap:=jsonb_populate_record(null::public.rate_cap,details);
  insert into public.rate_cap(currency,valid_from,valid_until,max_compensatory_tea,max_moratory_tea,source_url,source_reference,published_at,created_by)
   values(cap.currency,cap.valid_from,cap.valid_until,cap.max_compensatory_tea,cap.max_moratory_tea,cap.source_url,cap.source_reference,cap.published_at,auth.uid()) returning id into result;
  return jsonb_build_object('id',result);
 end if;
 perform private.assert_merchant(sid);
 case action
  when 'customer' then result:=private.save_customer(sid,details);
  when 'product' then result:=private.save_product(sid,details);
  when 'sale' then result:=private.create_sale(sid,details);
  when 'payment' then result:=private.create_payment(sid,details);
  when 'customer_status' then
   update public.customer set status=case when (details->>'active')::boolean then 'ACTIVE' else 'INACTIVE' end,updated_at=clock_timestamp()
    where id=(details->>'id')::uuid and store_id=sid returning id into result;
   if not found then raise exception 'Cliente no encontrado.' using errcode='P0002'; end if;
  when 'product_status' then
   update public.product_service set status=case when (details->>'active')::boolean then 'ACTIVE' else 'INACTIVE' end,updated_at=clock_timestamp()
    where id=(details->>'id')::uuid and store_id=sid returning id into result;
   if not found then raise exception 'Artículo no encontrado.' using errcode='P0002'; end if;
  when 'defaults' then
   d:=jsonb_populate_record(null::public.store_defaults,details);
   perform private.checked_cap(d.currency,private.rate_tea(d.comp_rate_type,d.comp_rate_value,d.comp_period_days,d.comp_capitalization_days),
    private.rate_tea(d.mora_rate_type,d.mora_rate_value,d.mora_period_days,d.mora_capitalization_days),clock_timestamp());
   insert into public.store_defaults values(sid,d.currency,d.credit_limit,d.max_installments,d.cutoff_day,d.cutoff_time,d.payment_day,
    d.comp_rate_type,d.comp_rate_value,d.comp_period_days,d.comp_capitalization_days,d.mora_rate_type,d.mora_rate_value,d.mora_period_days,d.mora_capitalization_days,auth.uid(),clock_timestamp())
   on conflict(store_id) do update set currency=excluded.currency,credit_limit=excluded.credit_limit,max_installments=excluded.max_installments,
    cutoff_day=excluded.cutoff_day,cutoff_time=excluded.cutoff_time,payment_day=excluded.payment_day,comp_rate_type=excluded.comp_rate_type,comp_rate_value=excluded.comp_rate_value,
    comp_period_days=excluded.comp_period_days,comp_capitalization_days=excluded.comp_capitalization_days,mora_rate_type=excluded.mora_rate_type,mora_rate_value=excluded.mora_rate_value,
    mora_period_days=excluded.mora_period_days,mora_capitalization_days=excluded.mora_capitalization_days,updated_by=excluded.updated_by,updated_at=excluded.updated_at;
  when 'statements' then return jsonb_build_object('generated',private.generate_statements(sid,clock_timestamp()));
  else raise exception 'Operación desconocida.' using errcode='22023';
 end case;
 return jsonb_build_object('id',result);
end $$;

-- Completa los cortes de todos los negocios, incluidos los inactivos con deuda histórica.
create function private.run_statement_job() returns integer language plpgsql security definer set search_path='' as $$
declare sid uuid; generated integer:=0;
begin
 for sid in select id from public.store order by id loop
  generated:=generated+private.generate_statements(sid,clock_timestamp());
 end loop;
 return generated;
end $$;
-- Enable pg_cron in Supabase to install the job; migration remains testable on plain PostgreSQL.
do $$ begin
 if exists(select 1 from pg_extension where extname='pg_cron') then
  perform cron.schedule('finez-cutoffs','* * * * *','select private.run_statement_job()');
 else
  raise notice 'pg_cron no habilitado: ejecutar supabase/setup_statement_cron.sql tras habilitar Cron.';
 end if;
end $$;
revoke all on all functions in schema private from public, anon, authenticated;
-- Existing identity policies still need these predicates. Transaction helpers stay private.
grant execute on function private.active_user(),private.global_admin(),private.merchant(uuid),private.can_read_store(uuid),private.financial_read(uuid,uuid) to authenticated;
revoke all on function public.financial_command(uuid,text,jsonb),public.financial_workspace(uuid,uuid) from public,anon;
grant execute on function public.financial_command(uuid,text,jsonb),public.financial_workspace(uuid,uuid) to authenticated;

-- Consulta un recurso financiero y limita los resultados según los permisos de la cuenta.
create function public.financial_records(sid uuid,resource text,cid uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if resource='rate_cap' then
  if not private.active_user() then raise exception 'Acceso denegado.' using errcode='42501'; end if;
  select coalesce(jsonb_agg(private.decimal_json(to_jsonb(t)) order by valid_from desc),'[]') into result from public.rate_cap t;
  return result;
 end if;
 if cid is null then
  if not private.merchant(sid) then raise exception 'Acceso denegado.' using errcode='42501'; end if;
 elsif not private.financial_read(sid,cid) then raise exception 'Acceso denegado.' using errcode='42501'; end if;
 if resource in ('product_service','store_defaults') and cid is null then
  execute format('select coalesce(jsonb_agg(private.decimal_json(to_jsonb(t))),''[]'') from public.%I t where store_id=$1',resource) into result using sid;
 elsif resource in ('credit_conditions','credit_sale','payment_schedule','payment_statement','statement_item','payment','payment_allocations') then
  execute format('select coalesce(jsonb_agg(private.decimal_json(to_jsonb(t))),''[]'') from public.%I t where store_id=$1 and ($2 is null or customer_id=$2)',resource) into result using sid,cid;
 else raise exception 'Recurso no disponible.' using errcode='22023'; end if;
 return result;
end $$;
-- Devuelve el desglose y total exigible del cliente a la fecha solicitada.
create function public.financial_quote(sid uuid,cid uuid,effective_date date) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not private.financial_read(sid,cid) then raise exception 'Acceso denegado.' using errcode='42501'; end if;
 if effective_date is null then raise exception 'Indica fecha efectiva.' using errcode='22023'; end if;
 return (select jsonb_build_object('rows',coalesce(jsonb_agg(private.decimal_json(to_jsonb(r))),'[]'),'amount',coalesce(sum(capital+ordinary+extra+mora),0)::text)
  from private.liquidation(sid,cid,effective_date) r);
end $$;
revoke all on function public.financial_records(uuid,text,uuid),public.financial_quote(uuid,uuid,date) from public,anon;
grant execute on function public.financial_records(uuid,text,uuid),public.financial_quote(uuid,uuid,date) to authenticated;
commit;
