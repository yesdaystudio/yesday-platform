-- Run after gallery migration; synthetic rows, always rolled back.
begin;

create temporary table external_gallery_test_result(test text, passed boolean);
create temporary table external_gallery_test_id as select gen_random_uuid() id;
insert into public.projects(id,slug,package_type,payment_status,project_status) select id,'external-gallery-test-'||id,'signature','paid','active' from external_gallery_test_id;
insert into public.wedding_galleries(project_id) select id from external_gallery_test_id;
insert into external_gallery_test_result select 'default external unpublished',source='external' and not published and external_url='' from public.wedding_galleries where project_id=(select id from external_gallery_test_id);
do $$declare denied boolean:=false;begin
 begin update public.wedding_galleries set published=true where project_id=(select id from external_gallery_test_id); exception when check_violation then denied:=true;end;
 insert into external_gallery_test_result values('empty album cannot publish',denied);
end $$;
update public.wedding_galleries set external_url='https://photos.google.com/share/example',published=true where project_id=(select id from external_gallery_test_id);
insert into external_gallery_test_result select 'HTTPS album published',published from public.wedding_galleries where project_id=(select id from external_gallery_test_id);
do $$declare denied boolean:=false; photo uuid:=gen_random_uuid();begin
 begin insert into public.wedding_gallery_photos(id,project_id,storage_path) select photo,id,id||'/'||photo||'.jpg' from external_gallery_test_id; exception when check_violation then denied:=true;end;
 insert into external_gallery_test_result values('new hosted photos rejected',denied);
end $$;
insert into external_gallery_test_result values('anonymous cannot read settings',not has_table_privilege('anon','public.wedding_galleries','SELECT')),('owner cannot bypass API',not has_table_privilege('authenticated','public.wedding_galleries','UPDATE'));
do $$begin if exists(select 1 from external_gallery_test_result where not coalesce(passed,false)) then raise exception 'External gallery validation failed';end if;end $$;
select jsonb_build_object('checks',count(*),'passed',bool_and(passed),'existing_photo_metadata',(select count(*) from public.wedding_gallery_photos),'stored_gallery_objects',(select count(*) from storage.objects where bucket_id='wedding-gallery')) result from external_gallery_test_result;
rollback;
