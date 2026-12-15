-- Synthetic rows only; no email provider is invoked. Always rolled back.
begin;
create temporary table notice_results(test text,passed boolean);
create temporary table notice_ids as select gen_random_uuid() project_a,gen_random_uuid() project_b,gen_random_uuid() project_c,null::uuid task_a,null::uuid delivery;
insert into public.projects(id,slug,package_type,payment_status,project_status,wedding_date,client_email,service_notices_enabled,stripe_checkout_session_id)
 select project_a,'notice-test-'||project_a,'signature','paid','active',(current_date-interval '1 year'+interval '30 days')::date,'notice-a@example.invalid',true,null from notice_ids
 union all select project_b,'notice-test-'||project_b,'signature','paid','active',(current_date-interval '1 year'+interval '30 days')::date,'notice-b@example.invalid',false,null from notice_ids
 union all select project_c,'notice-test-'||project_c,'signature','paid','active',(current_date-interval '1 year'+interval '30 days')::date,'notice-c@example.invalid',true,'cs_test_notice_synthetic' from notice_ids;
update public.project_service_schedule_tasks set run_at=now()-interval '1 hour' where project_id in(select project_a from notice_ids union all select project_b from notice_ids union all select project_c from notice_ids) and kind='notice_30';
update notice_ids set task_a=(select id from public.project_service_schedule_tasks where project_id=project_a and kind='notice_30');
insert into notice_results select 'due discovery includes enabled project',count(*)=1 from public.due_service_notice_tasks() where id=(select task_a from notice_ids);
insert into notice_results select 'disabled existing project cannot claim',public.claim_service_notice(id) is null from public.project_service_schedule_tasks where project_id=(select project_b from notice_ids) and kind='notice_30';
insert into notice_results select 'test Stripe order cannot claim',public.claim_service_notice(id) is null from public.project_service_schedule_tasks where project_id=(select project_c from notice_ids) and kind='notice_30';
update notice_ids set delivery=(public.claim_service_notice(task_a)->>'id')::uuid;
insert into notice_results select 'first atomic claim succeeds',delivery is not null from notice_ids;
insert into notice_results select 'duplicate claim is rejected',public.claim_service_notice(task_a) is null from notice_ids;
insert into notice_results select 'accepted claim allows send',public.service_notice_sendable(delivery) from notice_ids;
insert into notice_results select 'claimed date no longer appears in discovery',count(*)=0 from public.due_service_notice_tasks() where id=(select task_a from notice_ids);
do $$declare denied boolean:=false;begin
 begin update public.projects set wedding_date=wedding_date+1 where id=(select project_a from notice_ids);exception when sqlstate '55000' then denied:=true;end;
 insert into notice_results values('date cannot race an in-flight send',denied);
end $$;
insert into notice_results select 'provider acceptance recorded',public.finish_service_notice(delivery,'synthetic-provider-id',null) from notice_ids;
insert into notice_results select 'accepted result cannot be overwritten',not public.finish_service_notice(delivery,null,'late_failure') from notice_ids;
insert into notice_results select 'accepted claim no longer sendable',not public.service_notice_sendable(delivery) from notice_ids;
update public.projects set wedding_date=wedding_date+1 where id=(select project_a from notice_ids);
update public.projects set wedding_date=wedding_date-1 where id=(select project_a from notice_ids);
update public.project_service_schedule_tasks set run_at=now()-interval '1 hour' where project_id=(select project_a from notice_ids) and revision=(select service_schedule_revision from public.projects where id=(select project_a from notice_ids)) and kind='notice_30';
insert into notice_results select 'old revision cannot claim',public.claim_service_notice(task_a) is null from notice_ids;
insert into notice_results select 'reschedule back does not repeat accepted notice',public.claim_service_notice(id) is null from public.project_service_schedule_tasks where project_id=(select project_a from notice_ids) and kind='notice_30' and revision=(select service_schedule_revision from public.projects where id=(select project_a from notice_ids));
-- A distinct 7-day notice can be claimed, but uncertainty must not retry automatically.
update public.project_service_schedule_tasks set run_at=now()-interval '1 hour' where project_id=(select project_a from notice_ids) and revision=(select service_schedule_revision from public.projects where id=(select project_a from notice_ids)) and kind='notice_7';
update notice_ids set task_a=(select id from public.project_service_schedule_tasks where project_id=project_a and kind='notice_7' and revision=(select service_schedule_revision from public.projects where id=project_a));
update notice_ids set delivery=(public.claim_service_notice(task_a)->>'id')::uuid;
insert into notice_results select 'separate seven-day notice allowed',delivery is not null from notice_ids;
update public.service_notice_deliveries set lease_until=now()-interval '1 second' where id=(select delivery from notice_ids);
insert into notice_results select 'expired delivery lease cannot send',not public.service_notice_sendable(delivery) from notice_ids;
insert into notice_results select 'uncertainty recorded for review',public.finish_service_notice(delivery,null,'delivery_unconfirmed') from notice_ids;
insert into notice_results select 'review state never automatically reclaimed',public.claim_service_notice(task_a) is null from notice_ids;
insert into notice_results values('owners cannot change delivery ledger',not has_table_privilege('authenticated','public.service_notice_deliveries','UPDATE')),('owners cannot claim notice',not has_function_privilege('authenticated','public.claim_service_notice(uuid)','EXECUTE')),('anonymous cannot inspect eligible tasks',not has_function_privilege('anon','public.due_service_notice_tasks()','EXECUTE'));
do $$begin if exists(select 1 from notice_results where not coalesce(passed,false)) then raise exception 'Notice test failed: %',(select string_agg(test,', ') from notice_results where not coalesce(passed,false));end if;end $$;
select jsonb_build_object('checks',count(*),'passed',bool_and(passed)) result from notice_results;
rollback;
