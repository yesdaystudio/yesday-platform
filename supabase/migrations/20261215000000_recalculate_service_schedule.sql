-- Schedule calculation only. This migration sends no email, closes no website,
-- and deletes no wedding content. Calendar dates include the whole Bratislava day.
alter table public.projects
  add column service_available_until date,
  add column service_notice_30_on date,
  add column service_notice_7_on date,
  add column service_export_until date,
  add column service_ends_at timestamptz,
  add column service_export_ends_at timestamptz,
  add column service_schedule_revision bigint not null default 0,
  add column service_schedule_updated_at timestamptz;

create table public.project_service_schedule_history (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  revision bigint not null,
  old_wedding_date date,
  wedding_date date,
  available_until date,
  export_until date,
  changed_by uuid,
  changed_at timestamptz not null default now(),
  unique(project_id,revision)
);
create table public.project_service_schedule_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  revision bigint not null,
  kind text not null check(kind in ('notice_30','notice_7','public_end','export_end')),
  run_at timestamptz not null,
  status text not null default 'pending' check(status in ('pending','superseded')),
  superseded_at timestamptz,
  unique(project_id,revision,kind)
);
alter table public.project_service_schedule_history enable row level security;
alter table public.project_service_schedule_tasks enable row level security;
revoke all on public.project_service_schedule_history,public.project_service_schedule_tasks from public,anon,authenticated;
grant select on public.project_service_schedule_history to authenticated;
grant all on public.project_service_schedule_history,public.project_service_schedule_tasks to service_role;
create policy "Owners read their service date history" on public.project_service_schedule_history
  for select to authenticated using(exists(select 1 from public.projects p where p.id=project_id and p.owner_user_id=(select auth.uid())));
create index project_service_pending_run on public.project_service_schedule_tasks(run_at) where status='pending';

create function public.recalculate_project_service_schedule() returns trigger
language plpgsql security definer set search_path='' as $$
declare recompute boolean;
begin
  if tg_op='INSERT' then
    new.service_schedule_revision:=1;
    recompute:=true;
  else
    recompute:=new.wedding_date is distinct from old.wedding_date or old.service_schedule_revision=0;
    if not recompute then
      -- Derived fields are server-owned even if a privileged caller sends them.
      new.service_available_until:=old.service_available_until;
      new.service_notice_30_on:=old.service_notice_30_on;
      new.service_notice_7_on:=old.service_notice_7_on;
      new.service_export_until:=old.service_export_until;
      new.service_ends_at:=old.service_ends_at;
      new.service_export_ends_at:=old.service_export_ends_at;
      new.service_schedule_revision:=old.service_schedule_revision;
      new.service_schedule_updated_at:=old.service_schedule_updated_at;
      return new;
    end if;
    new.service_schedule_revision:=old.service_schedule_revision+1;
  end if;
  new.service_schedule_updated_at:=now();
  if new.wedding_date is null then
    new.service_available_until:=null;
    new.service_notice_30_on:=null;
    new.service_notice_7_on:=null;
    new.service_export_until:=null;
    new.service_ends_at:=null;
    new.service_export_ends_at:=null;
  else
    new.service_available_until:=(new.wedding_date+interval '1 year')::date;
    new.service_notice_30_on:=new.service_available_until-30;
    new.service_notice_7_on:=new.service_available_until-7;
    new.service_export_until:=new.service_available_until+30;
    new.service_ends_at:=((new.service_available_until+1)::timestamp at time zone 'Europe/Bratislava');
    new.service_export_ends_at:=((new.service_export_until+1)::timestamp at time zone 'Europe/Bratislava');
  end if;
  return new;
end $$;
revoke all on function public.recalculate_project_service_schedule() from public,anon,authenticated;
create trigger projects_recalculate_service_schedule before insert or update on public.projects
 for each row execute function public.recalculate_project_service_schedule();

create function public.record_project_service_schedule() returns trigger
language plpgsql security definer set search_path='' as $$
declare previous_date date;
begin
  if tg_op='UPDATE' then
    if new.service_schedule_revision=old.service_schedule_revision then return new; end if;
    previous_date:=old.wedding_date;
  end if;
  insert into public.project_service_schedule_history(project_id,revision,old_wedding_date,wedding_date,available_until,export_until,changed_by)
    values(new.id,new.service_schedule_revision,previous_date,new.wedding_date,new.service_available_until,new.service_export_until,auth.uid());
  update public.project_service_schedule_tasks set status='superseded',superseded_at=now()
    where project_id=new.id and status='pending';
  if new.wedding_date is not null then
    insert into public.project_service_schedule_tasks(project_id,revision,kind,run_at) values
      (new.id,new.service_schedule_revision,'notice_30',(new.service_notice_30_on::timestamp+interval '9 hours') at time zone 'Europe/Bratislava'),
      (new.id,new.service_schedule_revision,'notice_7',(new.service_notice_7_on::timestamp+interval '9 hours') at time zone 'Europe/Bratislava'),
      (new.id,new.service_schedule_revision,'public_end',new.service_ends_at),
      (new.id,new.service_schedule_revision,'export_end',new.service_export_ends_at);
  end if;
  return new;
end $$;
revoke all on function public.record_project_service_schedule() from public,anon,authenticated;
create trigger projects_record_service_schedule after insert or update on public.projects
 for each row execute function public.record_project_service_schedule();

-- Workers must select the current revision as well as a pending task; an old
-- cached job ID must never be treated as authorization to send or erase.
create function public.is_current_project_service_task(p_task uuid,p_now timestamptz default now()) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.project_service_schedule_tasks t join public.projects p on p.id=t.project_id
  where t.id=p_task and t.status='pending' and t.revision=p.service_schedule_revision
   and p.wedding_date is not null and p.payment_status='paid' and p.project_status='active' and t.run_at<=p_now)
$$;
revoke all on function public.is_current_project_service_task(uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.is_current_project_service_task(uuid,timestamptz) to service_role;

-- Initialize metadata only; missing wedding dates remain unknown with no tasks.
update public.projects set wedding_date=wedding_date where service_schedule_revision=0;
comment on table public.project_service_schedule_tasks is 'Versioned date plan only. No sending, expiry enforcement or erasure worker is activated by this migration.';
notify pgrst,'reload schema';
