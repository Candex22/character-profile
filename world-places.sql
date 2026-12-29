-- Atlas mundial. No altera las fichas de personajes.
create table public.world_places(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users,
 name text not null check(length(trim(name)) between 1 and 160),
 kind text not null check(length(trim(kind)) between 1 and 80),
 parent_id uuid references public.world_places(id),
 details jsonb not null default '{}' check(jsonb_typeof(details)='object'),
 people jsonb not null default '[]' check(jsonb_typeof(people)='array'),
 images text[] not null default '{}' check(cardinality(images)<=12),
 map_path text,
 x numeric, y numeric,
 visibility text not null default 'public' check(visibility in ('public','og','mod','admin','private')),
 archived boolean not null default false,
 revision integer not null default 1,
 check ((x is null and y is null) or (x is not null and y is not null and parent_id is not null and x between 0 and 100 and y between 0 and 100))
);
create index world_places_owner on public.world_places(owner_id);
create index world_places_parent on public.world_places(parent_id);
alter table public.world_places enable row level security;
revoke all on public.world_places from public,anon,authenticated;
grant select,insert,update on public.world_places to authenticated;
create policy place_owner on public.world_places for all to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));

create function cp_private.place_valid() returns trigger language plpgsql security definer set search_path='' as $$
declare p public.world_places; nxt uuid:=new.parent_id; depth int:=0;
begin
 perform pg_advisory_xact_lock(20870110);
 if tg_op='UPDATE' then
   if new.id<>old.id or new.owner_id<>old.owner_id then raise exception 'Identidad inválida';end if;
   new.revision:=old.revision+1;
 else new.revision:=1;end if;
 if exists(select 1 from unnest(array_append(new.images,new.map_path)) path where path is not null and split_part(path,'/',1)<>new.owner_id::text) then raise exception 'Imagen inválida';end if;
 while nxt is not null loop
   depth:=depth+1;
   if nxt=new.id or depth>64 then raise exception 'El territorio formaría un ciclo o supera los 64 niveles.';end if;
   select * into p from public.world_places where id=nxt;
   if not found then raise exception 'Territorio inexistente';end if;
   if depth=1 and (tg_op='INSERT' or new.parent_id is distinct from old.parent_id) and
    (p.archived or not cp_private.allowed(p.owner_id,new.owner_id,jsonb_build_object('mode',p.visibility))) then raise exception 'Territorio no disponible';end if;
   nxt:=p.parent_id;
 end loop;
 return new;
end $$;
revoke all on function cp_private.place_valid() from public,anon,authenticated;
create trigger world_place_check before insert or update on public.world_places for each row execute function cp_private.place_valid();

-- La privacidad es individual. Las conexiones ocultas no revelan nombres ni coordenadas.
create function public.world_directory() returns setof jsonb language sql stable security definer set search_path='' as $$
 with visible as materialized (
 select p.* from public.world_places p where auth.uid() is not null and
 (owner_id=auth.uid() or (not archived and cp_private.allowed(owner_id,auth.uid(),jsonb_build_object('mode',visibility))))
 ), links as materialized (select v->>'id' as id from public.cp_read('links') v)
 select (to_jsonb(p)-array['people','parent_id','x','y']) ||
 case when p.owner_id=auth.uid() or exists(select 1 from visible v where v.id=p.parent_id and not v.archived)
 then jsonb_build_object('parent_id',p.parent_id,'x',p.x,'y',p.y) else '{}'::jsonb end ||
 jsonb_build_object('people',case when p.owner_id=auth.uid() then p.people else
 coalesce((select jsonb_agg(b) from jsonb_array_elements(p.people) b join links l on l.id=b->>'id'),'[]'::jsonb) end)
 from visible p order by p.name,p.id
$$;
revoke all on function public.world_directory() from public,anon;
grant execute on function public.world_directory() to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('world-images','world-images',false,15728640,array['image/jpeg','image/png','image/webp']);
create function cp_private.world_image(path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.world_places p where p.owner_id::text=split_part(path,'/',1)
 and (p.map_path=path or path=any(p.images)) and not archived
 and cp_private.allowed(p.owner_id,auth.uid(),jsonb_build_object('mode',visibility)))
$$;
revoke all on function cp_private.world_image(text) from public,anon;
grant execute on function cp_private.world_image(text) to authenticated;
create policy world_upload on storage.objects for insert to authenticated with check
 (bucket_id='world-images' and split_part(name,'/',1)=(select auth.uid())::text);
create policy world_view on storage.objects for select to authenticated using
 (bucket_id='world-images' and (split_part(name,'/',1)=(select auth.uid())::text or cp_private.world_image(name)));
