-- Prepare erasure only. BOTH switches remain off in production and no existing
-- project is enrolled. This migration deletes no customer data.
alter table public.projects
 add column service_purge_enabled boolean not null default false,
 add column service_legal_hold boolean not null default false,
 add column service_purged_at timestamptz;
alter table public.projects alter column service_purge_enabled set default true;
-- Purged projects stay closed even if an operator accidentally changes a status.
create or replace function public.owner_service_access(p_project_id uuid,p_write boolean default false)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.projects p where p.id=p_project_id
 and p.owner_user_id=(select auth.uid()) and p.payment_status='paid' and p.project_status='active' and p.service_purged_at is null
 and (case when p_write then p.service_ends_at else p.service_export_ends_at end is null
 or case when p_write then p.service_ends_at else p.service_export_ends_at end>statement_timestamp()))
$$;
create or replace function public.require_open_wedding_service() returns trigger
language plpgsql security definer set search_path='' as $$
declare p public.projects;begin
 select * into p from public.projects where id=new.project_id for share;
 if p.id is null or p.service_purged_at is not null or p.payment_status is distinct from 'paid' or p.project_status is distinct from 'active'
 or (p.service_ends_at is not null and p.service_ends_at<=statement_timestamp())
 or (p.service_export_ends_at is not null and p.service_export_ends_at<=statement_timestamp()) then
 raise exception 'Wedding service is not available for changes' using errcode='42501';end if;
 return new;
end $$;
create table public.service_retention_settings (
 id integer primary key check(id=1),
 content_purge_enabled boolean not null default false,
 restore_verified_at timestamptz
);
insert into public.service_retention_settings(id) values(1);
create table public.service_purge_audit (
 project_id uuid not null references public.projects(id),
 revision bigint not null,
 export_end timestamptz not null,
 status text not null check(status in ('review','completed')),
 reason text,
 order_hash text,
 counts jsonb not null default '{}'::jsonb,
 checked_at timestamptz not null default now(),
 completed_at timestamptz,
 primary key(project_id,revision)
);
create unique index service_purge_order_tombstone on public.service_purge_audit(order_hash) where status='completed';
-- A hash-only reservation prevents old QR addresses being reassigned to another wedding.
create table public.retired_wedding_slugs (
 slug_hash text primary key,
 retired_at timestamptz not null default now()
);
alter table public.service_retention_settings enable row level security;
alter table public.service_purge_audit enable row level security;
alter table public.retired_wedding_slugs enable row level security;
revoke all on public.service_retention_settings,public.service_purge_audit,public.retired_wedding_slugs,public.guest_groups from public,anon,authenticated;
do $$declare cols text;begin
 select string_agg(quote_ident(column_name),',') into cols from information_schema.columns where table_schema='public' and table_name='guest_groups';
 execute format('revoke select (%s), insert (%s), update (%s), references (%s) on public.guest_groups from public,anon,authenticated',cols,cols,cols,cols);
end $$;
grant all on public.service_retention_settings,public.service_purge_audit,public.retired_wedding_slugs,public.guest_groups to service_role;

create function public.protect_retired_wedding_slug() returns trigger
language plpgsql security definer set search_path='' as $$begin
 if tg_op='UPDATE' and new.slug is not distinct from old.slug then return new;end if;
 if exists(select 1 from public.retired_wedding_slugs where slug_hash=encode(sha256(convert_to(new.slug,'UTF8')),'hex')) then
  if tg_op='UPDATE' then raise exception 'This wedding address has been retired' using errcode='23514';end if;
  -- The paid-onboarding slug allocator uses INSERT ... RETURNING and receives this
  -- suffixed address. Never silently point an old invitation at somebody else's event.
  new.slug:=left(new.slug,67)||'-'||left(replace(gen_random_uuid()::text,'-',''),12);
 end if;
 return new;
end $$;
revoke all on function public.protect_retired_wedding_slug() from public,anon,authenticated;
create trigger projects_retired_slug_guard before insert or update of slug on public.projects
 for each row execute function public.protect_retired_wedding_slug();

-- All erasure, minimisation and tombstones commit together. Never remove Storage
-- object metadata as a substitute for actually deleting files via the Storage API.
create function public.purge_wedding_content(p_project uuid,p_revision bigint,p_export_end timestamptz) returns jsonb
language plpgsql security definer set search_path='' as $$
declare p public.projects;reason text;counts jsonb:='{}';t text;n integer;new_slug text;begin
 if not exists(select 1 from public.service_retention_settings where id=1 and content_purge_enabled and restore_verified_at is not null) then
  return jsonb_build_object('status','disabled');end if;
 -- Same order as onboarding: order jobs before project. In-progress provisioning
 -- is never erased while an Auth/Resend operation could still be running.
 perform 1 from public.onboarding_jobs where project_id=p_project order by id for update;
 select * into p from public.projects where id=p_project for update;
 if p.id is null then return jsonb_build_object('status','skipped','reason','missing_project');end if;
 if p.service_purged_at is not null then return jsonb_build_object('status','already_completed');end if;
 if not p.service_purge_enabled then return jsonb_build_object('status','skipped','reason','not_enrolled');end if;
 if p_revision is null or p_export_end is null or p.service_schedule_revision<>p_revision
  or p.service_export_ends_at is distinct from p_export_end then return jsonb_build_object('status','skipped','reason','stale_schedule');end if;
 if p.wedding_date is null or p.service_export_ends_at is null or p.service_export_ends_at>statement_timestamp() then
  return jsonb_build_object('status','skipped','reason','not_due');end if;
 if p.service_legal_hold then reason:='legal_hold';
 elsif p.payment_status is distinct from 'paid' or p.project_status is distinct from 'active' then reason:='project_state';
 elsif p.stripe_checkout_session_id is null or p.stripe_checkout_session_id like 'cs_test_%'
  or exists(select 1 from public.onboarding_jobs where project_id=p.id and payload_snapshot->>'test_mode'='true') then reason:='unverified_order';
 elsif not exists(select 1 from public.onboarding_jobs where project_id=p.id and provider='stripe' and external_order_id=p.stripe_checkout_session_id and status='completed')
  or exists(select 1 from public.onboarding_jobs where project_id=p.id and status<>'completed') then reason:='onboarding_not_settled';
 elsif (select count(distinct kind) from public.service_notice_deliveries where project_id=p.id and available_until=p.service_available_until and kind in ('notice_30','notice_7') and status='accepted')<>2 then reason:='missing_notices';
 elsif exists(select 1 from public.wedding_gallery_photos where project_id=p.id)
  or exists(select 1 from storage.objects where bucket_id='wedding-gallery' and split_part(name,'/',1)=p.id::text) then reason:='legacy_storage_requires_review';
 elsif exists(select 1 from public.service_notice_deliveries where project_id=p.id and status='processing')
  or exists(select 1 from public.accommodation_reminder_deliveries where project_id=p.id and status='processing') then reason:='delivery_in_progress';end if;
 if reason is not null then
  insert into public.service_purge_audit(project_id,revision,export_end,status,reason)
   values(p.id,p_revision,p_export_end,'review',reason)
   on conflict(project_id,revision) do update set status='review',reason=excluded.reason,checked_at=statement_timestamp();
  return jsonb_build_object('status','review','reason',reason);
 end if;
 -- Delete RSVP before accommodation/invitations: their FK SET NULL would otherwise
 -- attempt an update to an already expired RSVP and correctly be rejected.
 foreach t in array array['accommodation_reminder_deliveries','rsvp_responses','invitation_recipients','guest_groups','accommodation_options','website_content','schedule_items','wedding_galleries','service_notice_deliveries'] loop
  execute format('delete from public.%I where project_id=$1',t) using p.id;
  get diagnostics n=row_count;counts:=counts||jsonb_build_object(t,n);
 end loop;
 insert into public.retired_wedding_slugs(slug_hash) values(encode(sha256(convert_to(p.slug,'UTF8')),'hex')) on conflict do nothing;
 new_slug:='archived-'||gen_random_uuid();
 update public.projects set service_purged_at=statement_timestamp(),service_purge_enabled=false,service_notices_enabled=false,
  project_status='archived',status=null,slug=new_slug,owner_id=null,bride_name=null,groom_name=null,couple_display_name=null,
  wedding_date=null,ceremony_time=null,reception_time=null,venue_name=null,venue_address=null,reception_venue_name=null,reception_venue_address=null,
  client_email=null,design_family=null,color_variant=null,design_font_variant='serif',design_text_color='primary',timezone='Europe/Bratislava',
  accommodation_reminder_days=null,accommodation_reminder_setting_updated_at=null,accommodation_reminder_resend_confirmed_for_date=null
 where id=p.id;
 -- Keep only order identity, package, account association and completion evidence.
 update public.onboarding_jobs set payload_snapshot=jsonb_build_object('package_type',p.package_type,'test_mode',false,'retired',true),
  slug=null,error_message=null,claim_token=null,lease_until=null,access_payload_encrypted=null,access_delivery_id=null,updated_at=statement_timestamp()
 where project_id=p.id;
 -- The date-clearing trigger writes a final revision/history row; erase that too.
 delete from public.project_service_schedule_tasks where project_id=p.id;
 delete from public.project_service_schedule_history where project_id=p.id;
 insert into public.service_purge_audit(project_id,revision,export_end,status,order_hash,counts,completed_at)
  values(p.id,p_revision,p_export_end,'completed',encode(sha256(convert_to('stripe:'||p.stripe_checkout_session_id,'UTF8')),'hex'),counts,statement_timestamp())
  on conflict(project_id,revision) do update set status='completed',reason=null,order_hash=excluded.order_hash,counts=excluded.counts,completed_at=excluded.completed_at,checked_at=statement_timestamp();
 return jsonb_build_object('status','completed','counts',counts);
end $$;

create function public.due_service_purges() returns table(project_id uuid,revision bigint,export_end timestamptz)
language sql stable security definer set search_path='' as $$
 select p.id,p.service_schedule_revision,p.service_export_ends_at from public.projects p
 where exists(select 1 from public.service_retention_settings where id=1 and content_purge_enabled and restore_verified_at is not null)
 and p.service_purge_enabled and p.service_purged_at is null and not p.service_legal_hold
 and p.wedding_date is not null and p.service_export_ends_at<=statement_timestamp()
 order by p.service_export_ends_at limit 10
$$;
revoke all on function public.purge_wedding_content(uuid,bigint,timestamptz),public.due_service_purges() from public,anon,authenticated;
grant execute on function public.purge_wedding_content(uuid,bigint,timestamptz),public.due_service_purges() to service_role;

-- A late paid webhook must acknowledge a retired order without recreating the
-- project, resending access mail, or repopulating the erased payload snapshot.
alter function public.claim_paid_onboarding(jsonb,uuid) rename to claim_open_paid_onboarding;
revoke all on function public.claim_open_paid_onboarding(jsonb,uuid) from public,anon,authenticated,service_role;
create function public.claim_paid_onboarding(p_payload jsonb,p_token uuid) returns jsonb
language plpgsql security definer set search_path='' as $$begin
 if p_token is null or p_payload->>'provider' is distinct from 'stripe' or coalesce(p_payload->>'external_order_id','') not like 'cs_%' then raise exception 'Invalid order';end if;
 perform 1 from public.onboarding_jobs where provider='stripe' and external_order_id=p_payload->>'external_order_id' for update;
 if exists(select 1 from public.service_purge_audit where status='completed' and order_hash=encode(sha256(convert_to('stripe:'||(p_payload->>'external_order_id'),'UTF8')),'hex')) then
  return jsonb_build_object('state','retired');end if;
 return public.claim_open_paid_onboarding(p_payload,p_token);
end $$;
revoke all on function public.claim_paid_onboarding(jsonb,uuid) from public,anon,authenticated;
grant execute on function public.claim_paid_onboarding(jsonb,uuid) to service_role;
notify pgrst,'reload schema';

-- Extend aggregate health without exposing content or order references.
alter function public.maintenance_health() rename to maintenance_health_base;
revoke all on function public.maintenance_health_base() from public,anon,authenticated,service_role;
create function public.maintenance_health() returns jsonb
language sql stable security definer set search_path='' as $$
 select public.maintenance_health_base()||jsonb_build_object(
 'purge_enabled',exists(select 1 from public.service_retention_settings where id=1 and content_purge_enabled and restore_verified_at is not null),
 'purge_review',(select count(*) from public.service_purge_audit a join public.projects p on p.id=a.project_id where a.status='review' and a.revision=p.service_schedule_revision and p.service_purged_at is null),
 'purge_overdue',(select count(*) from public.projects where service_purge_enabled and service_purged_at is null and not service_legal_hold and wedding_date is not null and service_export_ends_at<=statement_timestamp()),
 'purge_held',(select count(*) from public.projects where service_legal_hold and service_purged_at is null)
 )
$$;
revoke all on function public.maintenance_health() from public,anon,authenticated;
grant execute on function public.maintenance_health() to service_role;

-- Record uncertain/failed attempts without ever overwriting a completed tombstone.
create function public.note_service_purge_failure(p_project uuid,p_revision bigint,p_export_end timestamptz) returns void
language sql security definer set search_path='' as $$
 insert into public.service_purge_audit(project_id,revision,export_end,status,reason)
 select id,p_revision,p_export_end,'review','transaction_failed' from public.projects
 where id=p_project and service_purged_at is null and service_schedule_revision=p_revision and service_export_ends_at=p_export_end
 on conflict(project_id,revision) do update set status='review',reason='transaction_failed',checked_at=statement_timestamp()
 where public.service_purge_audit.status<>'completed'
$$;
revoke all on function public.note_service_purge_failure(uuid,bigint,timestamptz) from public,anon,authenticated;
grant execute on function public.note_service_purge_failure(uuid,bigint,timestamptz) to service_role;
