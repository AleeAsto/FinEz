begin;

-- RLS bypass does not grant table privileges. Server-side provisioning reads
-- these fields; first-password completion updates only its flag and timestamp.
grant select (user_id,dni,status,must_change_password,customer_provisioning_key,customer_provisioned_by)
  on public."user" to service_role;
grant update (must_change_password,updated_at) on public."user" to service_role;

commit;
