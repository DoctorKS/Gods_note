alter table public.notes
  add column case_month text
  check (case_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' and case_month not like '0000-%');

update public.notes set case_month = to_char(case_date, 'YYYY-MM') where case_date is not null;

create function public.sync_note_case_month()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if TG_OP = 'INSERT' then
    if new.case_date is not null then
      new.case_month := to_char(new.case_date, 'YYYY-MM');
    end if;
  elsif new.case_date is distinct from old.case_date then
    new.case_month := to_char(new.case_date, 'YYYY-MM');
  end if;
  return new;
end;
$$;

revoke execute on function public.sync_note_case_month() from public, anon, authenticated;

create trigger notes_sync_case_month
before insert or update of case_date on public.notes
for each row execute function public.sync_note_case_month();

notify pgrst, 'reload schema';
