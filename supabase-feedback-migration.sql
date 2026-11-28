-- Teacher feedback for student submissions.
alter table public.submissions
    add column if not exists teacher_feedback text,
    add column if not exists teacher_feedback_at timestamptz;

grant update (teacher_feedback, teacher_feedback_at)
on public.submissions to authenticated;

drop policy if exists teachers_update_submission_feedback on public.submissions;
create policy teachers_update_submission_feedback
on public.submissions as restrictive for update to authenticated
using (
    exists (
        select 1 from public.assignments as a
        where a.id = submissions.assignment_id
          and a.teacher_id = (select auth.uid())
    )
)
with check (
    exists (
        select 1 from public.assignments as a
        where a.id = submissions.assignment_id
          and a.teacher_id = (select auth.uid())
    )
);
