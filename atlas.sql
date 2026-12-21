alter table public.characters add column cp_state_data jsonb not null default '[]' check(jsonb_typeof(cp_state_data)='array'),
add column cp_personal_data jsonb not null default '[]' check(jsonb_typeof(cp_personal_data)='array'),
add column cp_appearance_data jsonb not null default '[]' check(jsonb_typeof(cp_appearance_data)='array'),
add column cp_voice_data jsonb not null default '[]' check(jsonb_typeof(cp_voice_data)='array'),
add column cp_core_data jsonb not null default '[]' check(jsonb_typeof(cp_core_data)='array'),
add column cp_emotions_data jsonb not null default '[]' check(jsonb_typeof(cp_emotions_data)='array'),
add column cp_triggers_data jsonb not null default '[]' check(jsonb_typeof(cp_triggers_data)='array'),
add column cp_traits_data jsonb not null default '[]' check(jsonb_typeof(cp_traits_data)='array'),
add column cp_family_data jsonb not null default '[]' check(jsonb_typeof(cp_family_data)='array'),
add column cp_bonds_data jsonb not null default '[]' check(jsonb_typeof(cp_bonds_data)='array'),
add column cp_mana_data jsonb not null default '[]' check(jsonb_typeof(cp_mana_data)='array'),
add column cp_warrior_data jsonb not null default '[]' check(jsonb_typeof(cp_warrior_data)='array'),
add column cp_elements_data jsonb not null default '[]' check(jsonb_typeof(cp_elements_data)='array'),
add column cp_unique_data jsonb not null default '[]' check(jsonb_typeof(cp_unique_data)='array'),
add column cp_story_data jsonb not null default '[]' check(jsonb_typeof(cp_story_data)='array'),
add column cp_gallery_data jsonb not null default '[]' check(jsonb_typeof(cp_gallery_data)='array');
create function cp_private.sections(items jsonb,owner_id uuid,viewer uuid) returns jsonb language plpgsql stable set search_path='' as $$
declare r jsonb;
begin
for i in 1..2 loop
exit when jsonb_typeof(items) is distinct from 'string';
items := nullif(btrim(items #>> '{}'),'')::jsonb;
end loop;
select coalesce(jsonb_agg(case when jsonb_typeof(v)='object' then v-'acl' else v end order by pos),'[]'::jsonb) into r from jsonb_array_elements(case when jsonb_typeof(items)='array' then items else '[]' end) with ordinality x(v,pos)
where (v->>'trash') is null and cp_private.allowed(owner_id,viewer,v->'acl');
return r;
end $$;
revoke all on function cp_private.sections(jsonb,uuid,uuid) from public,anon,authenticated;
do $patch$
declare def text; updated text;
begin
def:=pg_get_functiondef('public.cp_read(text,uuid,text[],uuid)'::regprocedure);
def:=replace(def,'result:=result || jsonb_build_object(field_name,items);','result:=result || jsonb_build_object(field_name,cp_private.sections(items,rec.user_id,viewer));');
updated:=replace(def,'foreach field_name in array', $a$
 field_name:='cp_'||part.section_key||'_data';
 result:=result||jsonb_build_object(field_name,cp_private.sections(raw->field_name,rec.user_id,viewer));
 foreach field_name in array$a$);
updated:=replace(updated,'if field_name=''family_bonds'' then',$a$if field_name in ('gallery','unique_skills') then
 result:=result||jsonb_build_object(field_name,cp_private.sections(raw->field_name,rec.user_id,viewer));
 elsif field_name='family_bonds' then$a$);
updated:=replace(updated,'return next result || jsonb_build_object(''cp_blocked''',$a$
 if result ? 'cp_elements_data' then
 for items in select v from jsonb_array_elements(raw->'cp_elements_data') x(v)
 where left(v->>'kind',9)='afinidad.' and not cp_private.allowed(rec.user_id,viewer,v->'acl')
 loop
 result:=result #- array['elements',substr(items->>'kind',10)] #- array['subelements',substr(items->>'kind',10)];
 end loop;
 end if;
 if rec.rules ? 'life' then
 for depth in 1..2 loop
 exit when jsonb_typeof(raw->'personality') is distinct from 'string';
 raw:=jsonb_set(raw,'{personality}',(raw->>'personality')::jsonb);
 end loop;
 if result ? 'personality' then result:=jsonb_set(result,'{personality}',raw->'personality');end if;
 result:=result #- '{personality,cp_life}';
 if cp_private.allowed(rec.user_id,viewer,rec.rules->'life') then
 result:=result||jsonb_build_object('personality',coalesce(nullif(result->'personality','null'),'{}')||jsonb_build_object('cp_life',raw#>'{personality,cp_life}'));
 end if;
 end if;
 return next result || jsonb_build_object('cp_blocked'$a$);
if strpos(updated,'cp_private.sections(raw->field_name')=0 or strpos(updated,'rec.rules ? ''life''')=0 then raise exception 'cp_read'; end if;
execute updated;
def:=pg_get_functiondef('public.cp_catalog(uuid,text)'::regprocedure);
execute replace(def,'coalesce(c.r->''traits''','coalesce(c.r->''life'',c.r->''traits''');
def:=pg_get_functiondef('public.cp_pair(text,text,uuid,text)'::regprocedure);
def:=replace(def,'and b->>''linkedCharacterId''=p_target','and cp_private.allowed(src.user_id,dst.user_id,b->''acl'') and b->>''linkedCharacterId''=p_target');
execute replace(def,'{"affinity":5,"trust":5,"admiration":5,"influence":5,"dependence":5}','{}');
end $patch$;
create or replace function cp_private.media_visible(object_name text) returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and (split_part(object_name,'/',1)=auth.uid()::text or exists(
 select from public.characters c where c.user_id::text=split_part(object_name,'/',1) and c.cp_deleted_at is null
 and cp_private.allowed(c.user_id,auth.uid(),c.cp_visibility->'all')
 and (c.image='cpmedia:'||split_part(object_name,'/',1)||'/'||split_part(object_name,'/',2) or
 (strpos(to_jsonb(c)::text,split_part(object_name,'/',2))>0 and exists(
 select from public.cp_read('detail',c.user_id,array[c.id::text]) d
 where jsonb_path_exists(d,'$.** ? (@ == $ref)',jsonb_build_object('ref','cpmedia:'||split_part(object_name,'/',1)||'/'||split_part(object_name,'/',2)))
 )))))
$$;
