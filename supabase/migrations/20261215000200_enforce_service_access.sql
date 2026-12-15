-- Time-based restrictions supplement ownership policies; no existing data is deleted.
-- Project metadata remains owner-readable for the expiry screen. Content has a 30-day export window.
create function public.owner_service_access(p_project_id uuid, p_write boolean default false)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.projects p where p.id=p_project_id
  and p.owner_user_id=(select auth.uid()) and p.payment_status='paid' and p.project_status='active'
  and (case when p_write then p.service_ends_at else p.service_export_ends_at end is null
       or case when p_write then p.service_ends_at else p.service_export_ends_at end > statement_timestamp()))
$$;
revoke all on function public.owner_service_access(uuid,boolean) from public,anon;
grant execute on function public.owner_service_access(uuid,boolean) to authenticated;

create policy "Service write period" on public.projects as restrictive for update to authenticated
 using(public.owner_service_access(id,true)) with check(public.owner_service_access(id,true));

do $$declare t text;begin
 foreach t in array array['website_content','schedule_items','rsvp_responses','accommodation_options','invitation_recipients','accommodation_reminder_deliveries'] loop
  execute format('create policy "Service read period" on public.%I as restrictive for select to authenticated using(public.owner_service_access(project_id,false))',t);
  execute format('create policy "Service insert period" on public.%I as restrictive for insert to authenticated with check(public.owner_service_access(project_id,true))',t);
  execute format('create policy "Service update period" on public.%I as restrictive for update to authenticated using(public.owner_service_access(project_id,true)) with check(public.owner_service_access(project_id,true))',t);
  execute format('create policy "Service delete period" on public.%I as restrictive for delete to authenticated using(public.owner_service_access(project_id,true))',t);
 end loop;
end $$;

-- Service-role RSVP and gallery writes also respect the deadline. The lock serializes
-- writes with a simultaneous date change; a cached public page cannot submit after expiry.
create function public.require_open_wedding_service() returns trigger
language plpgsql security definer set search_path='' as $$
declare p public.projects;begin
 select * into p from public.projects where id=new.project_id for share;
 if p.id is null or p.payment_status is distinct from 'paid' or p.project_status is distinct from 'active'
    or (p.service_ends_at is not null and p.service_ends_at<=statement_timestamp())
    or (p.service_export_ends_at is not null and p.service_export_ends_at<=statement_timestamp()) then
  raise exception 'Wedding service is not available for changes' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function public.require_open_wedding_service() from public,anon,authenticated;
create trigger rsvp_service_period before insert or update on public.rsvp_responses
 for each row execute function public.require_open_wedding_service();
create trigger gallery_service_period before insert or update on public.wedding_galleries
 for each row execute function public.require_open_wedding_service();
notify pgrst,'reload schema';
