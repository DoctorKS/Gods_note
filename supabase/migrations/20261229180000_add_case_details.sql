alter table public.notes
  add column case_date date,
  add column case_type text check (case_type in ('OPD', 'IPD', 'Rape', 'OSCC'));

create function public.create_case_note(
  p_id uuid,
  p_collection_id uuid,
  p_title text,
  p_cover_path text,
  p_image_path text,
  p_page_ratio double precision,
  p_wounds text[],
  p_case_date date,
  p_case_type text
) returns setof public.notes
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform public.create_note(p_id, p_collection_id, p_title, p_cover_path, p_image_path, p_page_ratio);
  if coalesce(cardinality(p_wounds), 0) > 0 then
    perform public.append_wound_pages(p_id, p_wounds);
  end if;

  return query update public.notes
    set case_date = p_case_date, case_type = p_case_type
    where id = p_id and deleted_at is null
    returning *;
end;
$$;

revoke execute on function public.create_case_note(uuid, uuid, text, text, text, double precision, text[], date, text) from public, anon;
grant execute on function public.create_case_note(uuid, uuid, text, text, text, double precision, text[], date, text) to authenticated;

notify pgrst, 'reload schema';
