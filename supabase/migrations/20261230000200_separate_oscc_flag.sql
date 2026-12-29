alter table public.notes add column is_oscc boolean not null default false;

update public.notes set is_oscc = true where case_type = 'OSCC';
update public.notes set case_type = null where case_type not in ('OPD', 'IPD');

alter table public.notes drop constraint notes_case_type_check;
alter table public.notes add constraint notes_case_type_check check (case_type in ('OPD', 'IPD'));

create function public.create_case_note(
  p_id uuid,
  p_collection_id uuid,
  p_title text,
  p_cover_path text,
  p_image_path text,
  p_page_ratio double precision,
  p_wounds text[],
  p_case_date date,
  p_case_type text,
  p_is_oscc boolean
) returns setof public.notes
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform public.create_case_note(p_id, p_collection_id, p_title, p_cover_path, p_image_path, p_page_ratio, p_wounds, p_case_date, p_case_type);
  return query update public.notes set is_oscc = p_is_oscc
    where id = p_id and deleted_at is null returning *;
end;
$$;

revoke execute on function public.create_case_note(uuid, uuid, text, text, text, double precision, text[], date, text, boolean) from public, anon;
grant execute on function public.create_case_note(uuid, uuid, text, text, text, double precision, text[], date, text, boolean) to authenticated;

notify pgrst, 'reload schema';
