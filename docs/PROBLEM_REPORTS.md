# Problem reports

Members send reports from the app (Settings → Help → Report a problem). Business teams send them from the
Business Suite ("Report a problem" in the top bar). Each report has a topic, a message, and whether the
sender may be emailed about it. The app adds the phone's platform; the suite adds the page and the business.

## Reading them

Reports are read on the Business Suite page `/admin/reports`, by GetPhysical's own team only. Anyone else
gets "not found". A "Reports" link appears in the top bar for the team.

To give someone on the team access, run this once in the Supabase SQL editor, with their GetPhysical
username:

```sql
insert into private.platform_admins (user_id)
select id from public.profiles where username = 'their_username';
```

To take it away:

```sql
delete from private.platform_admins
where user_id = (select id from public.profiles where username = 'their_username');
```

The person needs a business in the suite to reach the page (any business they own or work at).

## Limits

Ten reports an hour per account. A message is 5 to 2,000 characters. The sender's email address is
shown only when they allowed a reply.
