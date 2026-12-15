-- Run after service-access migration. Synthetic metadata only; always rolled back.
begin;
create temporary table service_access_results(test text,passed boolean);
create temporary table service_access_ids as select gen_random_uuid() owner_a,gen_random_uuid() owner_b,gen_random_uuid() project_a,gen_random_uuid() project_b;
insert into auth.users(id,aud,role,email)
 select owner_a,'authenticated','authenticated','service-access-a-'||owner_a||'@example.invalid' from service_access_ids
 union all select owner_b,'authenticated','authenticated','service-access-b-'||owner_b||'@example.invalid' from service_access_ids;
insert into public.projects(id,slug,package_type,owner_user_id,payment_status,project_status,wedding_date)
 select project_a,'service-access-'||project_a,'signature',owner_a,'paid','active',(current_date+30) from service_access_ids
 union all select project_b,'service-access-'||project_b,'signature',owner_b,'paid','active',(current_date+30) from service_access_ids;
insert into public.website_content(project_id,story_text) select project_a,'Synthetic story' from service_access_ids;
insert into public.schedule_items(project_id,item_title,sort_order) select project_a,'Synthetic ceremony',0 from service_access_ids;
insert into public.rsvp_responses(project_id,guest_name,attending,adults_count,children_count,people) select project_a,'Synthetic guest','yes',1,0,'[]'::jsonb from service_access_ids;
insert into public.wedding_galleries(project_id,external_url,published) select project_a,'https://photos.google.com/share/test',true from service_access_ids;
insert into public.accommodation_options(project_id,name) select project_a,'Synthetic hotel' from service_access_ids;
insert into public.invitation_recipients(project_id,recipient_label) select project_a,'Synthetic invitation' from service_access_ids;
grant all on service_access_results to authenticated;
grant select on service_access_ids to authenticated;
select set_config('request.jwt.claim.sub',(select owner_a::text from service_access_ids),true);
set local role authenticated;
insert into service_access_results select 'active owner reads own content',count(*)=1 from public.website_content where project_id=(select project_a from service_access_ids);
insert into service_access_results values('owner cannot access another project',not public.owner_service_access((select project_b from service_access_ids),false));
update public.website_content set story_text='Updated synthetic story' where project_id=(select project_a from service_access_ids);
insert into service_access_results select 'active owner can edit',story_text='Updated synthetic story' from public.website_content where project_id=(select project_a from service_access_ids);
reset role;
-- Move wedding date to just over a year ago; public service ended yesterday, export remains.
update public.projects set wedding_date=(current_date-interval '1 year'-interval '1 day')::date where id=(select project_a from service_access_ids);
set local role authenticated;
insert into service_access_results values('export window is readable',public.owner_service_access((select project_a from service_access_ids),false)),('export window cannot edit',not public.owner_service_access((select project_a from service_access_ids),true));
do $$declare changed integer;denied boolean:=false;begin
 update public.website_content set story_text='Should not save' where project_id=(select project_a from service_access_ids);
 get diagnostics changed=row_count;insert into service_access_results values('expired content update blocked',changed=0);
 update public.projects set wedding_date=current_date+30 where id=(select project_a from service_access_ids);
 get diagnostics changed=row_count;insert into service_access_results values('owner cannot revive expired service by changing date',changed=0);
 delete from public.rsvp_responses where project_id=(select project_a from service_access_ids);
 get diagnostics changed=row_count;insert into service_access_results values('export guests cannot be deleted by client',changed=0);
 begin insert into public.schedule_items(project_id,item_title,sort_order) select project_a,'Blocked ceremony',1 from service_access_ids;
 exception when insufficient_privilege then denied:=true;end;
 insert into service_access_results values('expired schedule insert blocked',denied);
end $$;
insert into service_access_results select 'export keeps accommodation reads',count(*)=1 from public.accommodation_options where project_id=(select project_a from service_access_ids);
insert into service_access_results select 'export keeps invitation reads',count(*)=1 from public.invitation_recipients where project_id=(select project_a from service_access_ids);
insert into service_access_results select 'export keeps guest reads',count(*)=1 from public.rsvp_responses where project_id=(select project_a from service_access_ids);
reset role;
-- Privileged server writes must also stop (cached RSVP / old gallery tab).
do $$declare denied boolean:=false;begin
 begin insert into public.rsvp_responses(project_id,guest_name,attending) select project_a,'Blocked guest','no' from service_access_ids;
 exception when insufficient_privilege then denied:=true;end;
 insert into service_access_results values('server RSVP insert blocked after expiry',denied);denied:=false;
 begin update public.rsvp_responses set guest_name='Blocked update' where project_id=(select project_a from service_access_ids);
 exception when insufficient_privilege then denied:=true;end;
 insert into service_access_results values('server RSVP update blocked after expiry',denied);denied:=false;
 begin update public.wedding_galleries set title='Blocked update' where project_id=(select project_a from service_access_ids);
 exception when insufficient_privilege then denied:=true;end;
 insert into service_access_results values('server gallery update blocked after expiry',denied);
end $$;
update public.projects set wedding_date=(current_date-interval '1 year'-interval '40 days')::date where id=(select project_a from service_access_ids);
set local role authenticated;
insert into service_access_results select 'ended content hidden',count(*)=0 from public.website_content where project_id=(select project_a from service_access_ids);
insert into service_access_results select 'ended schedule hidden',count(*)=0 from public.schedule_items where project_id=(select project_a from service_access_ids);
insert into service_access_results select 'ended accommodation hidden',count(*)=0 from public.accommodation_options where project_id=(select project_a from service_access_ids);
insert into service_access_results select 'ended invitations hidden',count(*)=0 from public.invitation_recipients where project_id=(select project_a from service_access_ids);
insert into service_access_results select 'ended guests hidden',count(*)=0 from public.rsvp_responses where project_id=(select project_a from service_access_ids);
insert into service_access_results select 'owner still sees service status',count(*)=1 from public.projects where id=(select project_a from service_access_ids);
reset role;
-- No date means no invented cutoff. No deletion is performed by access controls.
update public.projects set wedding_date=null where id=(select project_a from service_access_ids);
set local role authenticated;
insert into service_access_results values('undated project has no invented cutoff',public.owner_service_access((select project_a from service_access_ids),true));
reset role;
insert into service_access_results select 'existing data preserved',count(*)=1 from public.rsvp_responses where project_id=(select project_a from service_access_ids);
insert into service_access_results values('anonymous cannot call owner gate',not has_function_privilege('anon','public.owner_service_access(uuid,boolean)','EXECUTE'));
do $$begin if exists(select 1 from service_access_results where not coalesce(passed,false)) then raise exception 'Service access test failed: %',(select string_agg(test,', ') from service_access_results where not coalesce(passed,false));end if;end $$;
select jsonb_build_object('checks',count(*),'passed',bool_and(passed)) result from service_access_results;
rollback;
