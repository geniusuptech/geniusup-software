# Future Updates

## Pending reminder tracking

Added `students.pending_reminder_count` so the UI can show reminder-based missing submissions.

Run before using reminder counts in production:

```bash
supabase db push
# or apply manually:
# supabase/migrations/20261227_student_pending_reminders.sql
```

Redeploy the reminder/submission functions after the schema exists:

```bash
supabase functions deploy send-submission-reminders
supabase functions deploy submit-student-marks
```

## Staff notes / messaging (currently hidden)

A WhatsApp-style org chat was started, then hidden from navigation for now. The schema, realtime store, page, notification bell, and sidebar badge code are still in the repo.

To enable later:

1. Apply the staff messages migration:

```bash
supabase db push
# or apply manually:
# supabase/migrations/20261227_staff_messages.sql
```

2. Re-add `messages` to `ALLOWED_PAGES` in `App.tsx` for `ORG_ADMIN` and `COORDINATOR`, restore the route render for `MessagesPage`, and restore the sidebar nav item.

3. Decide whether the Header notification bell should always show or only appear when unread notes exist.

## Messaging ideas to consider next

- Persistent notification center for all event types, not only unread notes.
- Broadcast notes from org admin to all coordinators.
- Typing indicators and presence status.
- Real file uploads with signed URLs, thumbnails, and download tracking.
- Message reactions, replies, forwarding, and pinned chats.
- Per-user chat deletion/hiding while preserving the other participant's history.
- Push/email notifications for unread staff notes.
- Audit log for edited/deleted notes.
- Mobile-responsive chat layout and keyboard shortcuts.

## Submission proof attachments

Students can optionally attach proof (image screenshot/photo or PDF) on the public submit page. The file is stored as a text data URL in `student_submissions.proof` and rendered inline for staff.

Run before using proof attachments in production:

```bash
supabase db push
# or apply manually:
# supabase/migrations/20261228_student_submission_proof.sql

supabase functions deploy submit-student-marks
```

Future improvements: virus scanning, file size limits in the edge function, thumbnails in lists, and proof download audit logs.

## Automated submission reminders

Org admins can enable a monthly auto-reminder schedule in Settings and choose the day of month. The scheduled run only emails students who still have not submitted recently and skips organizations already sent that month. Manual resend/copy-link remains available for coordinators and admins.

Run before using auto reminders in production:

```bash
supabase db push
# applies:
# supabase/migrations/20261229_auto_submission_reminders.sql
# supabase/migrations/20261230_coordinator_student_delete.sql

supabase functions deploy send-submission-reminders
```

Future improvements: per-coordinator schedules, reminder templates, SMS/WhatsApp reminders, and send-time analytics.
