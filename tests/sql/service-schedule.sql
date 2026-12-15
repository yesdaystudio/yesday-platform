-- Run after the schedule migration; only synthetic rows, always rolled back.
begin;
create temporary table service_test_results(test text,passed boolean);
create temporary table service_test_ids(owner_a uuid,owner_b uuid,project_a uuid,project_b uuid,old_task uuid);
insert into service_test_ids values(gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),null);
insert into auth.users(id,aud,role,email)
 select owner_a,'authenticated','authenticated','service-test-a-'||owner_a||'@example.invalid' from service_test_ids
 union all select owner_b,'authenticated','authenticated','service-test-b-'||owner_b||'@example.invalid' from service_test_ids;
insert into public.projects(id,slug,package_type,owner_user_id,payment_status,project_status,wedding_date)
 select project_a,'service-test-'||project_a,'signature',owner_a,'paid','active','2027-09-18'::date from service_test_ids
 union all select project_b,'service-test-'||project_b,'essential',owner_b,'paid','active',null from service_test_ids;
insert into service_test_results select 'initial dates and notices',service_available_until='2028-09-18' and service_notice_30_on='2028-08-19' and service_notice_7_on='2028-09-11' and service_export_until='2028-10-18' from public.projects where id=(select project_a from service_test_ids);
insert into service_test_results select 'Bratislava summer midnight boundaries',service_ends_at='2028-09-18T22:00:00Z' and service_export_ends_at='2028-10-18T22:00:00Z' from public.projects where id=(select project_a from service_test_ids);
insert into service_test_results select 'four initial tasks',count(*)=4 from public.project_service_schedule_tasks where project_id=(select project_a from service_test_ids) and status='pending';
insert into service_test_results select 'missing date creates no tasks',count(*)=0 from public.project_service_schedule_tasks where project_id=(select project_b from service_test_ids);
update service_test_ids set old_task=(select id from public.project_service_schedule_tasks where project_id=project_a and kind='export_end');
insert into service_test_results select 'current task recognized when due',public.is_current_project_service_task(old_task,'2035-01-01') from service_test_ids;
insert into service_test_results select 'task not due before boundary',not public.is_current_project_service_task(old_task,'2028-10-18T21:59:59Z') from service_test_ids;

-- Owners can change only the wedding date, not the derived deadline/revision.
grant all on service_test_results to authenticated;
grant select on service_test_ids to authenticated;
select set_config('request.jwt.claim.sub',(select owner_a::text from service_test_ids),true);
set local role authenticated;
update public.projects set wedding_date='2028-02-29' where id=(select project_a from service_test_ids);
insert into service_test_results select 'owner reschedule recalculates leap anniversary',service_available_until='2029-02-28' and service_export_until='2029-03-30' and service_schedule_revision=2 from public.projects where id=(select project_a from service_test_ids);
insert into service_test_results select 'winter midnight',service_ends_at='2029-02-28T23:00:00Z' from public.projects where id=(select project_a from service_test_ids);
insert into service_test_results select 'owner can read own history',count(*)=2 from public.project_service_schedule_history where project_id=(select project_a from service_test_ids);
insert into service_test_results select 'another owners history is private',count(*)=0 from public.project_service_schedule_history where project_id=(select project_b from service_test_ids);
do $$
declare denied boolean:=false; changed integer;
begin
 begin update public.projects set service_available_until='2099-01-01' where id=(select project_a from service_test_ids);exception when insufficient_privilege then denied:=true;end;
 insert into service_test_results values('owner cannot forge deadline',denied);
 denied:=false;
 begin update public.projects set service_schedule_revision=999 where id=(select project_a from service_test_ids);exception when insufficient_privilege then denied:=true;end;
 insert into service_test_results values('owner cannot forge revision',denied);
 update public.projects set wedding_date='2030-01-01' where id=(select project_b from service_test_ids);
 get diagnostics changed=row_count;
 insert into service_test_results values('owner cannot reschedule another wedding',changed=0);
end $$;
reset role;
insert into service_test_results select 'old pending jobs superseded',count(*)=4 from public.project_service_schedule_tasks where project_id=(select project_a from service_test_ids) and revision=1 and status='superseded';
insert into service_test_results select 'cached old task is never executable',not public.is_current_project_service_task(old_task,'2035-01-01') from service_test_ids;
-- Even a stale cached row marked pending must fail the current-revision gate.
update public.project_service_schedule_tasks set status='pending' where id=(select old_task from service_test_ids);
insert into service_test_results select 'revision gate rejects an old pending row',not public.is_current_project_service_task(old_task,'2035-01-01') from service_test_ids;
update public.project_service_schedule_tasks set status='superseded' where id=(select old_task from service_test_ids);
update public.projects set payment_status='pending' where id=(select project_a from service_test_ids);
insert into service_test_results select 'unpaid project cannot execute a due task',not public.is_current_project_service_task(id,'2035-01-01') from public.project_service_schedule_tasks where project_id=(select project_a from service_test_ids) and revision=2 and kind='export_end';
update public.projects set payment_status='paid',project_status='archived' where id=(select project_a from service_test_ids);
insert into service_test_results select 'archived project cannot execute a due task',not public.is_current_project_service_task(id,'2035-01-01') from public.project_service_schedule_tasks where project_id=(select project_a from service_test_ids) and revision=2 and kind='export_end';
update public.projects set project_status='active' where id=(select project_a from service_test_ids);
insert into service_test_results select 'four tasks for new revision',count(*)=4 from public.project_service_schedule_tasks where project_id=(select project_a from service_test_ids) and revision=2 and status='pending';
insert into service_test_results select 'reminder is 9am Bratislava in winter',run_at='2029-01-29T08:00:00Z' from public.project_service_schedule_tasks where project_id=(select project_a from service_test_ids) and revision=2 and kind='notice_30';
update public.projects set couple_display_name='Synthetic update' where id=(select project_a from service_test_ids);
insert into service_test_results select 'unrelated save does not reset version or duplicate tasks',service_schedule_revision=2 and (select count(*)=8 from public.project_service_schedule_tasks t where t.project_id=p.id) from public.projects p where id=(select project_a from service_test_ids);
-- Reverting to an earlier date is another revision; old notices never revive.
update public.projects set wedding_date='2027-09-18' where id=(select project_a from service_test_ids);
insert into service_test_results select 'return to original date creates new revision',service_schedule_revision=3 from public.projects where id=(select project_a from service_test_ids);
insert into service_test_results select 'previous versions stay superseded',count(*)=8 from public.project_service_schedule_tasks where project_id=(select project_a from service_test_ids) and revision<3 and status='superseded';
update public.projects set wedding_date=null where id=(select project_a from service_test_ids);
insert into service_test_results select 'clearing date removes all executable deadlines',service_available_until is null and service_export_until is null and service_ends_at is null and service_export_ends_at is null and service_schedule_revision=4 from public.projects where id=(select project_a from service_test_ids);
insert into service_test_results select 'clearing date cancels pending tasks',count(*)=0 from public.project_service_schedule_tasks where project_id=(select project_a from service_test_ids) and status='pending';
insert into service_test_results select 'anon cannot access job queue',not has_table_privilege('anon','public.project_service_schedule_tasks','SELECT');
insert into service_test_results select 'owners cannot write job queue',not has_table_privilege('authenticated','public.project_service_schedule_tasks','INSERT');
insert into service_test_results select 'owners cannot edit audit',not has_table_privilege('authenticated','public.project_service_schedule_history','UPDATE');
insert into service_test_results select 'owners cannot execute job gate',not has_function_privilege('authenticated','public.is_current_project_service_task(uuid,timestamptz)','EXECUTE');
do $$begin if exists(select 1 from service_test_results where not coalesce(passed,false)) then raise exception 'Service schedule test failed: %',(select string_agg(test,', ') from service_test_results where not coalesce(passed,false));end if;end $$;
select jsonb_build_object('checks',count(*),'passed',bool_and(passed)) as result from service_test_results;
rollback;
