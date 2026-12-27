-- Optional migration for the existing data service. Apply first to an isolated staging database.
begin;
create schema if not exists fiscal78;
create table if not exists fiscal78.inbox(
 org_id text not null, company varchar(14) not null check(company ~ '^[A-Z0-9]{12}[0-9]{2}$'),
 event_id text not null, source text not null, reference_id text not null, competence date not null,
 occurred_at timestamptz not null, amount_cents bigint not null, currency char(3) not null,
 schema_version int not null check(schema_version=1), fingerprint char(64) not null,
 state text not null default 'review' check(state in ('review','rejected','accepted','error')),
 primary key(org_id,company,source,event_id)
);
create index if not exists fiscal78_month on fiscal78.inbox(org_id,company,competence);
create table if not exists fiscal78.revisions(
 org_id text not null, company varchar(14) not null, month date not null check(extract(day from month)=1),
 revision bigint not null, sha256 char(64) not null, snapshot jsonb not null,
 created_at timestamptz not null default now(),primary key(org_id,company,month,revision)
);
alter table fiscal78.inbox enable row level security;
alter table fiscal78.revisions enable row level security;
alter table fiscal78.inbox force row level security;
alter table fiscal78.revisions force row level security;
create policy fiscal_inbox_scope on fiscal78.inbox using(org_id=current_setting('hub.org_id',true) and company=current_setting('hub.company',true));
create policy fiscal_revisions_scope on fiscal78.revisions using(org_id=current_setting('hub.org_id',true) and company=current_setting('hub.company',true));
revoke all on schema fiscal78 from public;
revoke all on all tables in schema fiscal78 from public;
commit;
