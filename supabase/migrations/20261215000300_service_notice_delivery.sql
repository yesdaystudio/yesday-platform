-- Prepare service notices. Global sending remains opt-in in the application.
-- Existing projects are NOT enrolled retroactively.
alter table public.projects add column service_notices_enabled boolean not null default false;
alter table public.projects alter column service_notices_enabled set default true;
create table public.service_notice_deliveries (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id) on delete cascade,
 task_id uuid not null references public.project_service_schedule_tasks(id),
 revision bigint not null,
 kind text not null check(kind in ('notice_30','notice_7')),
 available_until date not null,
 status text not null default 'processing' check(status in ('processing','accepted','needs_review')),
 claimed_at timestamptz not null default now(),
 lease_until timestamptz not null default now()+interval '10 minutes',
 accepted_at timestamptz,
 provider_id text,
 error_code text,
 unique(project_id,kind,available_until)
);
alter table public.service_notice_deliveries enable row level security;
revoke all on public.service_notice_deliveries from public,anon,authenticated;
grant all on public.service_notice_deliveries to service_role;

create function public.guard_service_notice_date_change() returns trigger
language plpgsql security definer set search_path='' as $$begin
 if (new.wedding_date is distinct from old.wedding_date or new.payment_status is distinct from old.payment_status
  or new.project_status is distinct from old.project_status or new.client_email is distinct from old.client_email
  or new.service_notices_enabled is distinct from old.service_notices_enabled)
  and exists(select 1 from public.service_notice_deliveries where project_id=old.id and status='processing' and lease_until>statement_timestamp()) then
  raise exception 'Práve sa odosiela upozornenie k dostupnosti. Zmenu skúste o chvíľu znovu.' using errcode='55000';
 end if;
 return new;
end $$;
revoke all on function public.guard_service_notice_date_change() from public,anon,authenticated;
create trigger projects_service_notice_guard before update on public.projects
 for each row execute function public.guard_service_notice_date_change();

create function public.claim_service_notice(p_task uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare pid uuid;p public.projects;t public.project_service_schedule_tasks;delivery uuid;instant timestamptz:=statement_timestamp();begin
 select project_id into pid from public.project_service_schedule_tasks where id=p_task;
 if pid is null then return null;end if;
 -- Same lock order as rescheduling: project, then task.
 select * into p from public.projects where id=pid for update;
 select * into t from public.project_service_schedule_tasks where id=p_task for update;
 if p.id is null or not p.service_notices_enabled or p.payment_status is distinct from 'paid' or p.project_status is distinct from 'active'
  or p.service_ends_at is null or p.service_ends_at<=instant or p.service_available_until is null
  or t.revision<>p.service_schedule_revision or t.status<>'pending' or t.kind not in ('notice_30','notice_7')
  or t.run_at>instant or t.run_at<instant-interval '24 hours'
  or nullif(trim(p.client_email),'') is null or p.client_email ~ E'[\\r\\n]'
  or p.stripe_checkout_session_id like 'cs_test_%'
  or exists(select 1 from public.onboarding_jobs j where j.project_id=p.id and j.payload_snapshot->>'test_mode'='true') then return null;end if;
 insert into public.service_notice_deliveries(project_id,task_id,revision,kind,available_until,claimed_at,lease_until)
  values(p.id,t.id,t.revision,t.kind,p.service_available_until,instant,instant+interval '10 minutes')
  on conflict(project_id,kind,available_until) do nothing returning id into delivery;
 if delivery is null then return null;end if;
 return jsonb_build_object('id',delivery,'kind',t.kind,'to',p.client_email,'slug',p.slug,
  'couple_display_name',p.couple_display_name,'available_until',p.service_available_until,'export_until',p.service_export_until);
end $$;

-- Bounded discovery excludes already claimed dates and disabled/test projects so
-- old pending jobs cannot starve the first batch of legitimate notices.
create function public.due_service_notice_tasks() returns table(id uuid)
language sql stable security definer set search_path='' as $$
 select t.id from public.project_service_schedule_tasks t join public.projects p on p.id=t.project_id
 where t.status='pending' and t.kind in ('notice_30','notice_7') and t.revision=p.service_schedule_revision
 and t.run_at<=statement_timestamp() and t.run_at>=statement_timestamp()-interval '24 hours'
 and p.service_notices_enabled and p.payment_status='paid' and p.project_status='active' and p.service_ends_at>statement_timestamp()
 and nullif(trim(p.client_email),'') is not null and p.client_email !~ E'[\\r\\n]'
 and (p.stripe_checkout_session_id is null or p.stripe_checkout_session_id not like 'cs_test_%')
 and not exists(select 1 from public.onboarding_jobs j where j.project_id=p.id and j.payload_snapshot->>'test_mode'='true')
 and not exists(select 1 from public.service_notice_deliveries d where d.project_id=p.id and d.kind=t.kind and d.available_until=p.service_available_until)
 order by t.run_at limit 20
$$;
revoke all on function public.due_service_notice_tasks() from public,anon,authenticated;
grant execute on function public.due_service_notice_tasks() to service_role;

create function public.service_notice_sendable(p_delivery uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.service_notice_deliveries d join public.projects p on p.id=d.project_id
  join public.project_service_schedule_tasks t on t.id=d.task_id
  where d.id=p_delivery and d.status='processing' and d.lease_until>statement_timestamp()
   and d.revision=p.service_schedule_revision and t.status='pending' and p.service_notices_enabled
   and p.payment_status='paid' and p.project_status='active' and p.service_ends_at>statement_timestamp())
$$;
revoke all on function public.service_notice_sendable(uuid) from public,anon,authenticated;
grant execute on function public.service_notice_sendable(uuid) to service_role;

create function public.finish_service_notice(p_delivery uuid,p_provider_id text default null,p_error_code text default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare changed integer;begin
 update public.service_notice_deliveries set
  status=case when nullif(p_provider_id,'') is not null then 'accepted' else 'needs_review' end,
  accepted_at=case when nullif(p_provider_id,'') is not null then statement_timestamp() else null end,
  provider_id=left(p_provider_id,200),error_code=left(p_error_code,80)
 where id=p_delivery and status='processing';
 get diagnostics changed=row_count;return changed=1;
end $$;
revoke all on function public.claim_service_notice(uuid),public.finish_service_notice(uuid,text,text) from public,anon,authenticated;
grant execute on function public.claim_service_notice(uuid),public.finish_service_notice(uuid,text,text) to service_role;
comment on table public.service_notice_deliveries is 'Durable notice deduplication by project, kind and availability date. Uncertain/stale sends require review, never automatic retry after provider idempotency expiry.';
notify pgrst,'reload schema';
