-- Entire erasure workflow on synthetic content only. Always rolled back.
-- Storage fixtures below are metadata-only, never actual uploaded files.
begin;
create temporary table purge_results(test text,passed boolean);
create temporary table purge_ids as select gen_random_uuid() owner_a,gen_random_uuid() target,gen_random_uuid() shared,gen_random_uuid() excluded,gen_random_uuid() rsvp,null::bigint revision,null::timestamptz deadline,null::text old_slug;
insert into auth.users(id,aud,role,email) select owner_a,'authenticated','authenticated','purge-test-'||owner_a||'@example.invalid' from purge_ids;
insert into public.projects(id,slug,package_type,payment_status,project_status,wedding_date,owner_user_id,stripe_checkout_session_id,client_email,couple_display_name,bride_name,groom_name,venue_name,venue_address,reception_venue_name,reception_venue_address)
 select target,'purge-test-'||target,'signature','paid','active',current_date+30,owner_a,'cs_live_purge_'||target,'purge@example.invalid','SHOULD_ERASE','SHOULD_ERASE','SHOULD_ERASE','SHOULD_ERASE','SHOULD_ERASE','SHOULD_ERASE','SHOULD_ERASE' from purge_ids
 union all select shared,'purge-shared-'||shared,'signature','paid','active',current_date+30,owner_a,'cs_live_shared_'||shared,'shared@example.invalid','OTHER_WEDDING',null,null,null,null,null,null from purge_ids
 union all select excluded,'purge-excluded-'||excluded,'signature','paid','active',current_date+30,owner_a,'cs_live_excluded_'||excluded,'excluded@example.invalid','EXCLUDED_WEDDING',null,null,null,null,null,null from purge_ids;
update public.projects set service_purge_enabled=false where id=(select excluded from purge_ids);
insert into public.website_content(project_id,story_text) select target,'SHOULD_ERASE' from purge_ids union all select shared,'OTHER_WEDDING' from purge_ids;
insert into public.schedule_items(project_id,item_time,item_title,sort_order) select target,'14:00','SHOULD_ERASE',0 from purge_ids;
insert into public.guest_groups(project_id,group_name,unique_token,qr_url) select target,'SHOULD_ERASE','SHOULD_ERASE','https://example.invalid/SHOULD_ERASE' from purge_ids;
insert into public.accommodation_options(project_id,name,guest_note) select target,'SHOULD_ERASE','SHOULD_ERASE' from purge_ids;
insert into public.invitation_recipients(project_id,recipient_label) select target,'SHOULD_ERASE' from purge_ids;
insert into public.rsvp_responses(id,project_id,guest_name,attending,adults_count,children_count,people,contact_email,contact_phone,allergies,message)
 select rsvp,target,'SHOULD_ERASE','yes',1,0,'[{"name":"SHOULD_ERASE","allergies":"SHOULD_ERASE"}]','purge@example.invalid','SHOULD_ERASE','SHOULD_ERASE','SHOULD_ERASE' from purge_ids;
insert into public.accommodation_reminder_deliveries(project_id,rsvp_response_id,wedding_date,reminder_days,status,idempotency_key,payload_snapshot)
 select target,rsvp,current_date+30,2,'accepted','synthetic-purge-'||target,'{"to":"purge@example.invalid","body":"SHOULD_ERASE"}' from purge_ids;
insert into public.wedding_galleries(project_id,title,source,external_url,published) select target,'SHOULD_ERASE','external','https://example.invalid/SHOULD_ERASE',true from purge_ids;
insert into public.onboarding_jobs(provider,external_order_id,status,payload_snapshot,project_id,auth_user_id,slug,access_payload_encrypted,access_email_sent_at,error_message)
 select 'stripe','cs_live_purge_'||target,'completed','{"customer_email":"purge@example.invalid","couple_display_name":"SHOULD_ERASE","package_type":"signature","design_family":"diana","test_mode":false,"test_access_url":"SHOULD_ERASE"}',target,owner_a,'purge-test-'||target,'SHOULD_ERASE',now(),'SHOULD_ERASE' from purge_ids;
update public.projects set wedding_date=(current_date-interval '1 year'-interval '40 days')::date where id in(select target from purge_ids union all select excluded from purge_ids);
update purge_ids set revision=p.service_schedule_revision,deadline=p.service_export_ends_at,old_slug=p.slug from public.projects p where p.id=target;
insert into purge_results select 'global erasure is disabled by default',public.purge_wedding_content(target,revision,deadline)->>'status'='disabled' from purge_ids;
update public.service_retention_settings set content_purge_enabled=true;
insert into purge_results select 'restore clearance is a separate required gate',public.purge_wedding_content(target,revision,deadline)->>'status'='disabled' from purge_ids;
update public.service_retention_settings set restore_verified_at=now();
insert into purge_results select 'excluded historical project is never enrolled',public.purge_wedding_content(id,service_schedule_revision,service_export_ends_at)->>'reason'='not_enrolled' from public.projects where id=(select excluded from purge_ids);
insert into purge_results select 'future export deadline cannot erase',public.purge_wedding_content(id,service_schedule_revision,service_export_ends_at)->>'reason'='not_due' from public.projects where id=(select shared from purge_ids);
insert into purge_results select 'stale revision cannot erase',public.purge_wedding_content(target,revision-1,deadline)->>'reason'='stale_schedule' from purge_ids;
insert into purge_results select 'stale deadline cannot erase',public.purge_wedding_content(target,revision,deadline-interval '1 day')->>'reason'='stale_schedule' from purge_ids;
update public.projects set service_legal_hold=true where id=(select target from purge_ids);
insert into purge_results select 'legal hold blocks erasure',public.purge_wedding_content(target,revision,deadline)->>'reason'='legal_hold' from purge_ids;
update public.projects set service_legal_hold=false where id=(select target from purge_ids);
insert into purge_results select 'missing warnings require review',public.purge_wedding_content(target,revision,deadline)->>'reason'='missing_notices' from purge_ids;
insert into public.service_notice_deliveries(project_id,task_id,revision,kind,available_until,status,provider_id,lease_until)
 select p.id,t.id,t.revision,t.kind,p.service_available_until,'accepted','synthetic-provider',now()-interval '1 day' from public.projects p join public.project_service_schedule_tasks t on t.project_id=p.id and t.revision=p.service_schedule_revision where p.id=(select target from purge_ids) and t.kind in ('notice_30','notice_7');
update public.onboarding_jobs set status='processing' where project_id=(select target from purge_ids);
insert into purge_results select 'in-progress onboarding blocks erasure',public.purge_wedding_content(target,revision,deadline)->>'reason'='onboarding_not_settled' from purge_ids;
update public.onboarding_jobs set status='completed' where project_id=(select target from purge_ids);
-- Roll back the metadata-only fixture via a subtransaction; never DELETE Storage
-- rows (the provider correctly forbids that outside the Storage API).
do $$declare blocked boolean:=false;begin
 begin
  insert into storage.objects(bucket_id,name) select 'wedding-gallery',target||'/metadata-only-purge-test.jpg' from purge_ids;
  select public.purge_wedding_content(target,revision,deadline)->>'reason'='legacy_storage_requires_review' into blocked from purge_ids;
  raise exception 'Roll back synthetic Storage metadata' using errcode='Y0001';
 exception when sqlstate 'Y0001' then null;
 end;
 insert into purge_results values('legacy stored file cannot be silently orphaned',blocked);
end $$;
-- Force a late error after child deletes; the entire call must roll back.
create function pg_temp.fail_synthetic_purge() returns trigger language plpgsql as $$begin if new.service_purged_at is not null then raise exception 'Synthetic late failure';end if;return new;end $$;
create trigger zz_synthetic_purge_failure before update on public.projects for each row execute function pg_temp.fail_synthetic_purge();
do $$declare failed boolean:=false;begin
 begin perform public.purge_wedding_content(target,revision,deadline) from purge_ids;exception when sqlstate 'P0001' then failed:=true;end;
 insert into purge_results values('late failure aborts erasure',failed);
end $$;
drop trigger zz_synthetic_purge_failure on public.projects;
insert into purge_results select 'failed transaction preserves RSVP',count(*)=1 from public.rsvp_responses where project_id=(select target from purge_ids);
insert into purge_results select 'failed transaction preserves text',count(*)=1 from public.website_content where project_id=(select target from purge_ids);
insert into purge_results select 'successful call completes atomically',public.purge_wedding_content(target,revision,deadline)->>'status'='completed' from purge_ids;
insert into purge_results select 'repeat call cannot erase twice',public.purge_wedding_content(target,revision,deadline)->>'status'='already_completed' from purge_ids;
insert into purge_results select 'all wedding child records gone',not exists(select 1 from public.website_content where project_id=target) and not exists(select 1 from public.schedule_items where project_id=target) and not exists(select 1 from public.rsvp_responses where project_id=target) and not exists(select 1 from public.guest_groups where project_id=target) and not exists(select 1 from public.invitation_recipients where project_id=target) and not exists(select 1 from public.accommodation_options where project_id=target) and not exists(select 1 from public.wedding_galleries where project_id=target) and not exists(select 1 from public.accommodation_reminder_deliveries where project_id=target) and not exists(select 1 from public.service_notice_deliveries where project_id=target) and not exists(select 1 from public.project_service_schedule_tasks where project_id=target) and not exists(select 1 from public.project_service_schedule_history where project_id=target) from purge_ids;
insert into purge_results select 'project contents minimized while order and account association survive',p.service_purged_at is not null and p.project_status='archived' and p.wedding_date is null and p.couple_display_name is null and p.bride_name is null and p.groom_name is null and p.venue_name is null and p.reception_venue_name is null and p.client_email is null and p.slug<>i.old_slug and p.stripe_checkout_session_id='cs_live_purge_'||i.target and p.owner_user_id=i.owner_a and p.package_type='signature' and p.payment_status='paid' from public.projects p join purge_ids i on p.id=i.target;
insert into purge_results select 'onboarding snapshot and access secrets removed',payload_snapshot='{"package_type":"signature","test_mode":false,"retired":true}'::jsonb and access_payload_encrypted is null and error_message is null and slug is null from public.onboarding_jobs where project_id=(select target from purge_ids);
insert into purge_results select 'account survives',count(*)=1 from auth.users where id=(select owner_a from purge_ids);
insert into purge_results select 'another wedding survives unchanged',count(*)=1 from public.website_content where project_id=(select shared from purge_ids) and story_text='OTHER_WEDDING';
insert into purge_results select 'old wedding address no longer resolves',count(*)=0 from public.projects where slug=(select old_slug from purge_ids);
-- New wedding with the old chosen address receives a suffix, never the old QR target.
insert into public.projects(slug,package_type,payment_status,project_status) select old_slug,'essential','paid','active' from purge_ids;
insert into purge_results select 'old QR cannot be reassigned to another couple',count(*)=0 from public.projects where slug=(select old_slug from purge_ids);
insert into purge_results select 'late paid replay is terminal',public.claim_paid_onboarding(jsonb_build_object('provider','stripe','external_order_id','cs_live_purge_'||target,'customer_email','purge@example.invalid','package_type','signature','couple_display_name','SHOULD_ERASE','design_family','diana','test_mode',false),gen_random_uuid())->>'state'='retired' from purge_ids;
select public.note_service_purge_failure(target,revision,deadline) from purge_ids;
insert into purge_results select 'uncertain late failure cannot overwrite completed tombstone',status='completed' and order_hash is not null from public.service_purge_audit where project_id=(select target from purge_ids) and revision=(select revision from purge_ids);
-- Even an accidental status change cannot reopen a purged project to its owner.
update public.projects set project_status='active' where id=(select target from purge_ids);
select set_config('request.jwt.claim.sub',(select owner_a::text from purge_ids),true);
insert into purge_results select 'purged project remains closed to its owner',not public.owner_service_access(target,false) and not public.owner_service_access(target,true) from purge_ids;
update public.projects set project_status='archived' where id=(select target from purge_ids);
insert into purge_results values('owner cannot forge purge status',not has_column_privilege('authenticated','public.projects','service_purged_at','UPDATE'));
insert into purge_results values('legacy guest columns are not publicly accessible',not has_any_column_privilege('anon','public.guest_groups','SELECT'));
insert into purge_results values('anonymous cannot execute erasure',not has_function_privilege('anon','public.purge_wedding_content(uuid,bigint,timestamptz)','EXECUTE')),('clients cannot enable erasure',not has_table_privilege('authenticated','public.service_retention_settings','UPDATE')),('clients cannot erase tombstones',not has_table_privilege('authenticated','public.service_purge_audit','DELETE')),('server cannot bypass retired-order wrapper',not has_function_privilege('service_role','public.claim_open_paid_onboarding(jsonb,uuid)','EXECUTE'));
do $$begin if exists(select 1 from purge_results where not coalesce(passed,false)) then raise exception 'Purge test failed: %',(select string_agg(test,', ') from purge_results where not coalesce(passed,false));end if;end $$;
select jsonb_build_object('checks',count(*),'passed',bool_and(passed)) result from purge_results;
rollback;
