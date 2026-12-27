alter table invoices drop constraint if exists invoices_status_check;
alter table invoices alter column status set default 'SENT';
alter table invoices add constraint invoices_status_check
  check (status in ('DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'));
