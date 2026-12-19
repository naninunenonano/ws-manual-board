-- Apply after 055-cpk-copy-limits.sql.
begin;

create or replace function ws_online.checked_deck(p_deck jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  deck_name text := btrim(p_deck->>'title');
  cards jsonb := '[]';
  item jsonb;
  card_id text;
  count_cards integer;
  total integer := 0;
  climax integer := 0;
  seen text[] := '{}';
  cpk_copy_key text;
  cpk_copies jsonb := '{}';
  copy_limit integer;
  copies integer;
begin
  if jsonb_typeof(p_deck->'title') is distinct from 'string' or coalesce(length(deck_name),0) not between 1 and 160 or jsonb_typeof(p_deck->'cards') is distinct from 'array' then
    raise exception 'INVALID_DECK';
  end if;
  if jsonb_array_length(p_deck->'cards') not between 2 and 50 then raise exception 'INVALID_DECK'; end if;
  for item in select value from jsonb_array_elements(p_deck->'cards') loop
    card_id := btrim(item->>'id');
    cpk_copy_key := substring(upper(card_id) from '^CPK/WE53-(P?[0-9]{2})[A-Z0-9+]*$');
    if cpk_copy_key = 'P02' then cpk_copy_key := '40'; end if;
    copy_limit := case when cpk_copy_key = '11' then 50 when cpk_copy_key = '69' then 8 else 4 end;
    if jsonb_typeof(item->'id') is distinct from 'string' or coalesce(length(card_id),0) not between 1 and 80
      or card_id ~ '[[:cntrl:]]' or card_id = any(seen)
      or coalesce(item->>'num','') !~ '^[1-9][0-9]?$'
      or jsonb_typeof(item->'cx') is distinct from 'boolean' then raise exception 'INVALID_DECK'; end if;
    count_cards := (item->>'num')::integer;
    if count_cards > copy_limit then raise exception 'INVALID_DECK'; end if;
    if cpk_copy_key is not null then
      copies := count_cards + coalesce((cpk_copies->>cpk_copy_key)::integer,0);
      if copies > copy_limit then raise exception 'INVALID_DECK'; end if;
      cpk_copies := jsonb_set(cpk_copies,array[cpk_copy_key],to_jsonb(copies));
    end if;
    seen := array_append(seen,card_id);
    total := total + count_cards;
    if (item->>'cx')::boolean then climax := climax + count_cards; end if;
    cards := cards || jsonb_build_array(jsonb_build_object('id',card_id,'cx',item->'cx','num',count_cards));
  end loop;
  if total <> 50 or climax <> 8 then raise exception 'INVALID_DECK'; end if;
  return jsonb_build_object('title',deck_name,'cards',cards);
end;
$$;

commit;
