-- Operational test rows only, always rolled back. No sender or cron is invoked.
begin;
create temporary table maintenance_results(test text,passed boolean);
create temporary table maintenance_baseline as select public.maintenance_health() health;
insert into public.maintenance_runs(job,status,started_at,finished_at,counts) values
 ('daily_maintenance','succeeded',statement_timestamp(),statement_timestamp(),'{"service_notices":{"accepted":0}}');
insert into maintenance_results select 'latest run is recorded',(public.maintenance_health()->'last_run'->>'status')='succeeded';
insert into public.maintenance_runs(job,status,started_at) values('daily_maintenance','running',statement_timestamp()-interval '20 minutes');
insert into maintenance_results select 'interrupted run is visible',(public.maintenance_health()->>'stale_running')::int=(health->>'stale_running')::int+1 from maintenance_baseline;
insert into public.maintenance_runs(job,status,started_at,finished_at) values('daily_maintenance','succeeded',statement_timestamp()-interval '31 days',statement_timestamp()-interval '31 days');
select public.cleanup_maintenance_runs();
insert into maintenance_results select 'old operational logs are cleaned',count(*)=0 from public.maintenance_runs where started_at<statement_timestamp()-interval '30 days';
insert into maintenance_results values
 ('anonymous cannot read operational history',not has_table_privilege('anon','public.maintenance_runs','SELECT')),
 ('clients cannot modify operational history',not has_table_privilege('authenticated','public.maintenance_runs','UPDATE')),
 ('anonymous cannot read operational health',not has_function_privilege('anon','public.maintenance_health()','EXECUTE')),
 ('clients cannot erase operational logs',not has_function_privilege('authenticated','public.cleanup_maintenance_runs()','EXECUTE'));
do $$begin if exists(select 1 from maintenance_results where not coalesce(passed,false)) then raise exception 'Maintenance validation failed';end if;end $$;
select jsonb_build_object('checks',count(*),'passed',bool_and(passed)) result from maintenance_results;
rollback;
