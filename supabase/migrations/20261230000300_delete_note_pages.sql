alter table public.note_pages
  add column id uuid not null default gen_random_uuid(),
  add constraint note_pages_id_unique unique (id);

grant delete on public.note_pages to authenticated;

create function public.delete_note_page(p_note_id uuid, p_page_id uuid)
returns text[]
language plpgsql
security invoker
set search_path = ''
as $$
declare
  removed public.note_pages;
  old_cover text;
  first_number integer;
  remaining_count integer;
  paths text[];
  prefix text := (select auth.uid())::text || '/' || p_note_id::text || '/';
begin
  select cover_path into old_cover from public.notes
    where id = p_note_id and deleted_at is null for update;
  if not found then raise exception 'This document is unavailable.'; end if;

  select * into removed from public.note_pages where note_id = p_note_id and id = p_page_id;
  if not found then return array[]::text[]; end if;

  select count(*), min(page_number) into remaining_count, first_number
    from public.note_pages where note_id = p_note_id;
  if remaining_count <= 1 then raise exception 'Keep at least one page in the document.'; end if;

  delete from public.note_pages where note_id = p_note_id and id = p_page_id;
  if removed.page_number = first_number then
    update public.notes set cover_path = (
      select image_path from public.note_pages where note_id = p_note_id order by page_number limit 1
    ) where id = p_note_id;
  end if;

  select coalesce(array_agg(distinct candidate), array[]::text[]) into paths
  from unnest(array[removed.image_path, old_cover]) as candidates(candidate)
  where candidate is not null and prefix is not null and left(candidate, length(prefix)) = prefix
    and not exists (select 1 from public.note_pages where note_id = p_note_id and image_path = candidate)
    and not exists (select 1 from public.notes where id = p_note_id and cover_path = candidate);
  return paths;
end;
$$;

revoke execute on function public.delete_note_page(uuid, uuid) from public, anon;
grant execute on function public.delete_note_page(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
