-- Track reminder emails sent since the student's latest submission.
alter table public.students
  add column if not exists pending_reminder_count integer not null default 0;

update public.students s
set pending_reminder_count = 1
where s.last_reminder_sent_at is not null
  and not exists (
    select 1
    from public.student_submissions sub
    where sub.student_id = s.id
      and sub.submitted_at >= s.last_reminder_sent_at
  );
