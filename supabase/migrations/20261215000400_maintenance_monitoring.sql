-- Operational metadata only; never store email bodies, tokens, or guest data here.
create table public.maintenance_runs (
 id uuid primary key default gen_random_uuid(),
 job text not null check(job='daily_maintenance'),
 status text not null default 'running' check(status in ('running','succeeded','attention','failed')),
 started_at timestamptz not null default now(),
 finished_at timestamptz,
 counts jsonb not null default '{}'::jsonb check(jsonb_typeof(counts)='object')
);
alter table public.maintenance_runs enable row level security;
revoke all on public.maintenance_runs from public,anon,authenticated;
grant all on public.maintenance_runs to service_role;
create index maintenance_runs_started on public.maintenance_runs(started_at desc);

create function public.maintenance_health() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'last_run',(select jsonb_build_object('status',status,'started_at',started_at,'finished_at',finished_at) from public.maintenance_runs order by started_at desc limit 1),
 'stale_running',(select count(*) from public.maintenance_runs where status='running' and started_at<statement_timestamp()-interval '15 minutes'),
 'service_notice_review',(select count(*) from public.service_notice_deliveries where status='needs_review' or (status='processing' and lease_until<statement_timestamp())),
 'service_notice_overdue',(select count(*) from public.project_service_schedule_tasks t join public.projects p on p.id=t.project_id
  where t.kind in ('notice_30','notice_7') and t.status='pending' and t.revision=p.service_schedule_revision
   and t.run_at<statement_timestamp()-interval '24 hours' and p.service_notices_enabled and p.payment_status='paid' and p.project_status='active'
   and (p.stripe_checkout_session_id is null or p.stripe_checkout_session_id not like 'cs_test_%')
   and not exists(select 1 from public.onboarding_jobs j where j.project_id=p.id and j.payload_snapshot->>'test_mode'='true')
   and not exists(select 1 from public.service_notice_deliveries d where d.project_id=p.id and d.kind=t.kind and d.available_until=p.service_available_until)),
 'onboarding_attention',(select count(*) from public.onboarding_jobs where coalesce(payload_snapshot->>'test_mode','false')<>'true'
  and (status='failed' or (status='processing' and coalesce(lease_until,updated_at+interval '5 minutes')<statement_timestamp()))),
 'accommodation_attention',(select count(*) from public.accommodation_reminder_deliveries d where (d.status in ('failed','needs_review') or (d.status='processing' and d.created_at<statement_timestamp()-interval '15 minutes'))
  and not exists(select 1 from public.onboarding_jobs j where j.project_id=d.project_id and j.payload_snapshot->>'test_mode'='true'))
 )
$$;
create function public.cleanup_maintenance_runs() returns void
language sql security definer set search_path='' as $$
 delete from public.maintenance_runs where started_at<statement_timestamp()-interval '30 days'
$$;
revoke all on function public.maintenance_health(),public.cleanup_maintenance_runs() from public,anon,authenticated;
grant execute on function public.maintenance_health(),public.cleanup_maintenance_runs() to service_role;
notify pgrst,'reload schema';
