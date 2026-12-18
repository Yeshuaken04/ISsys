-- IS SYSTEM — link user accounts to employee records (FR-14 self-service)
-- Safe to run more than once. Keeps all existing data.

alter table users add column if not exists employee_id integer;
create index if not exists users_employee_id_idx on users (employee_id);
