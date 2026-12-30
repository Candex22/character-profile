-- Acceso compartido al Atlas, Civilizaciones y Razas
create function public.world_editor() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and cp_private.role_of(auth.uid()) in ('Admin','Moderador')
$$;
revoke all on function public.world_editor() from public,anon;
grant execute on function public.world_editor() to authenticated;

create function cp_private.world_visible(author uuid,level_name text,removed boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (not removed or public.world_editor()) and (
 level_name='public' or cp_private.role_of(auth.uid())='Admin'
 or (level_name='og' and cp_private.role_of(auth.uid()) in ('OGuser','Moderador'))
 or (public.world_editor() and (level_name='mod' or (level_name='private' and author=auth.uid()))))
$$;
revoke all on function cp_private.world_visible(uuid,text,boolean) from public,anon;
grant execute on function cp_private.world_visible(uuid,text,boolean) to authenticated;
drop policy place_owner on public.world_places;
create policy atlas_edit on public.world_places for all to authenticated
 using ((select public.world_editor()) and cp_private.world_visible(owner_id,visibility,archived))
 with check ((select public.world_editor()) and cp_private.world_visible(owner_id,visibility,archived));
create or replace function cp_private.place_valid() returns trigger language plpgsql security definer set search_path='' as $$
declare p public.world_places; nxt uuid:=new.parent_id; depth int:=0;
begin
 perform pg_advisory_xact_lock(20870110);
 if tg_op='UPDATE' then
   if new.id<>old.id or new.owner_id<>old.owner_id then raise exception 'Identidad inválida';end if;
   if old.owner_id<>auth.uid() then
    if new.parent_id is null and old.parent_id is not null and exists(select from public.world_places par where par.id=old.parent_id and (par.archived or not cp_private.world_visible(par.owner_id,par.visibility,par.archived))) then
      new.parent_id:=old.parent_id;new.x:=old.x;new.y:=old.y;nxt:=new.parent_id;
    end if;
    new.people:=new.people || coalesce((select jsonb_agg(link) from jsonb_array_elements(old.people) link where not exists(select from public.cp_read('links') v where v->>'id'=link->>'id') and not new.people @> jsonb_build_array(link)),'[]'::jsonb);
   end if;
   new.revision:=old.revision+1;
 else if new.owner_id<>auth.uid() then raise exception 'Autor inválido'; end if;new.revision:=1;end if;
 if exists(select 1 from unnest(array_append(new.images,new.map_path)) path where path is not null and split_part(path,'/',1)<>auth.uid()::text and (tg_op='INSERT' or not exists(select 1 from unnest(array_append(old.images,old.map_path)) prev where prev=path))) then raise exception 'Imagen inválida';end if;
 while nxt is not null loop
   depth:=depth+1;
   if nxt=new.id or depth>64 then raise exception 'El territorio formaría un ciclo o supera los 64 niveles.';end if;
   select * into p from public.world_places where id=nxt;
   if not found then raise exception 'Territorio inexistente';end if;
   if depth=1 and (tg_op='INSERT' or new.parent_id is distinct from old.parent_id) and
    (p.archived or not cp_private.world_visible(p.owner_id,p.visibility,p.archived)) then raise exception 'Territorio no disponible';end if;
   nxt:=p.parent_id;
 end loop;
 return new;
end $$;

create or replace function public.world_directory() returns setof jsonb language sql stable security definer set search_path='' as $$
 with visible as materialized (
 select p.* from public.world_places p where auth.uid() is not null and
 cp_private.world_visible(owner_id,visibility,archived)
 ), links as materialized (select v->>'id' as id from public.cp_read('links') v)
 select (to_jsonb(p)-array['people','parent_id','x','y']) ||
 case when (public.world_editor() and p.owner_id=auth.uid()) or exists(select 1 from visible v where v.id=p.parent_id and not v.archived)
 then jsonb_build_object('parent_id',p.parent_id,'x',p.x,'y',p.y) else '{}'::jsonb end ||
 jsonb_build_object('people',case when (public.world_editor() and p.owner_id=auth.uid()) then p.people else
 coalesce((select jsonb_agg(b) from jsonb_array_elements(p.people) b join links l on l.id=b->>'id'),'[]'::jsonb) end)
 from visible p order by p.name,p.id
$$;

create or replace function cp_private.world_image(path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.world_places p where (p.map_path=path or path=any(p.images))
 and cp_private.world_visible(p.owner_id,p.visibility,p.archived))
$$;
alter policy world_upload on storage.objects with check
 (bucket_id='world-images' and (select public.world_editor()) and split_part(name,'/',1)=(select auth.uid())::text);
alter policy world_view on storage.objects using (bucket_id='world-images' and cp_private.world_image(name));

create table public.world_races(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users,
 name text not null check(length(trim(name)) between 1 and 160),
 details jsonb not null default '{}' check(jsonb_typeof(details)='object'),
 visibility text not null default 'public' check(visibility in ('public','og','mod','admin','private')),
 archived boolean not null default false,revision integer not null default 1
);
alter table public.world_races enable row level security;
revoke all on public.world_races from public,anon,authenticated;
grant select on public.world_races to authenticated;
grant insert(name,details,visibility),update(name,details,visibility,archived) on public.world_races to authenticated;
create policy races_read on public.world_races for select to authenticated using(cp_private.world_visible(owner_id,visibility,archived));
create policy races_add on public.world_races for insert to authenticated with check((select public.world_editor()) and cp_private.world_visible(owner_id,visibility,archived));
create policy races_edit on public.world_races for update to authenticated using((select public.world_editor()) and cp_private.world_visible(owner_id,visibility,archived)) with check((select public.world_editor()) and cp_private.world_visible(owner_id,visibility,archived));
create function cp_private.race_revision() returns trigger language plpgsql set search_path='' as $$
begin new.revision:=old.revision+1; return new; end $$;
create trigger race_revision before update on public.world_races for each row execute function cp_private.race_revision();

create function public.world_role() returns text language sql stable security definer set search_path='' as $$
 select cp_private.role_of(auth.uid())
$$;
revoke all on function public.world_role() from public,anon;
grant execute on function public.world_role() to authenticated;
