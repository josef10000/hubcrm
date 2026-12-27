-- Optional. Apply after fiscal78.sql with a migration role, first in staging.
begin;
create table if not exists fiscal78.submissions(
 id char(64) primary key, org_id text not null, company varchar(14) not null,
 environment text not null check(environment in ('sandbox','production')),
 scope jsonb not null, receipt text, claimed_at timestamptz not null default now(),
 accepted_at timestamptz, check((receipt is null)=(accepted_at is null))
);
alter table fiscal78.submissions enable row level security;
alter table fiscal78.submissions force row level security;
drop policy if exists fiscal108_scope on fiscal78.submissions;
create policy fiscal108_scope on fiscal78.submissions using(
 org_id=current_setting('hub.org_id',true) and company=current_setting('hub.company',true)
 and environment=current_setting('hub.fiscal_environment',true)
);
revoke all on fiscal78.submissions from public;
commit;
