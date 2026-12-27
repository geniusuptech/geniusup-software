drop policy if exists "students_coordinator_delete" on public.students;

create policy "students_coordinator_delete" on public.students for delete using (
  public.current_role() = 'COORDINATOR'
  and coordinator_id = auth.uid()
);
