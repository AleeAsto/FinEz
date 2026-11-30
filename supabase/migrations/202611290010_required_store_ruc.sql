begin;

-- Enforce the requirement on new writes without inventing RUCs for legacy stores.
-- Validate this constraint after existing stores receive their actual RUC.
alter table public.store
  add constraint store_ruc_required
  check (ruc is not null and ruc ~ '^[0-9]{11}$') not valid;

commit;
