-- External albums replace new photo hosting. No stored object is deleted.
alter table public.wedding_galleries
  add column source text not null default 'external' check(source in ('external','hosted')),
  add column external_url text not null default '' check(char_length(external_url)<=2000 and (external_url='' or external_url ~ '^https://'));
-- Keep any historical hosted collection readable without silently converting it.
update public.wedding_galleries g set source='hosted'
 where exists(select 1 from public.wedding_gallery_photos p where p.project_id=g.project_id);
update public.wedding_galleries set published=false where source='external' and external_url='';
alter table public.wedding_galleries add constraint external_gallery_publication_requires_url
 check(source<>'external' or not published or external_url<>'');

create function public.reject_new_hosted_gallery_photos() returns trigger
language plpgsql set search_path='' as $$
begin
 raise exception 'New gallery photos use an external album link' using errcode='23514';
end $$;
revoke all on function public.reject_new_hosted_gallery_photos() from public,anon,authenticated;
create trigger wedding_gallery_external_only before insert on public.wedding_gallery_photos
 for each row execute function public.reject_new_hosted_gallery_photos();
comment on column public.wedding_galleries.external_url is 'Owner supplied HTTPS shared album. Never fetched, embedded, or used to upload photographs by YesDay.';
notify pgrst,'reload schema';
