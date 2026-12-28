-- Apply after 058-rrg-green.sql.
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
  copy_key text;
  copies_by_key jsonb := '{}';
  copy_limit integer;
  copies integer;
begin
  if jsonb_typeof(p_deck->'title') is distinct from 'string' or coalesce(length(deck_name),0) not between 1 and 160 or jsonb_typeof(p_deck->'cards') is distinct from 'array' then
    raise exception 'INVALID_DECK';
  end if;
  if jsonb_array_length(p_deck->'cards') not between 2 and 50 then raise exception 'INVALID_DECK'; end if;
  for item in select value from jsonb_array_elements(p_deck->'cards') loop
    card_id := btrim(item->>'id');
    copy_key := substring(upper(card_id) from '^CPK/WE53-(P?[0-9]{2})[A-Z0-9+]*$');
    if copy_key = 'P02' then copy_key := '40'; end if;
    copy_limit := case when copy_key = '11' then 50 when copy_key = '69' then 8 else 4 end;
    -- RRG normal and alternate prints share a limit, but retain the selected ID.
    if upper(card_id) like 'RRG/%' then
      if card_id !~ '^RRG/S01-((007|026|029|030|038|077|078)(S|SP)?|(027|028|03[1-7]|039|04[0-6]|05[1-9]|06[0-9]|07[01]|013)S?|053SSP|054SEC|076(S|SSP)?|(047|048|049|050|07[2-5])R?)$'
        or (item->>'cx')::boolean is distinct from (card_id ~ '-0(47|48|49|50|7[2-5])R?$')
      then raise exception 'INVALID_DECK'; end if;
      copy_key := left(card_id,11);
    end if;
    if jsonb_typeof(item->'id') is distinct from 'string' or coalesce(length(card_id),0) not between 1 and 80
      or card_id ~ '[[:cntrl:]]' or card_id = any(seen)
      or coalesce(item->>'num','') !~ '^[1-9][0-9]?$'
      or jsonb_typeof(item->'cx') is distinct from 'boolean' then raise exception 'INVALID_DECK'; end if;
    count_cards := (item->>'num')::integer;
    if count_cards > copy_limit then raise exception 'INVALID_DECK'; end if;
    if copy_key is not null then
      copies := count_cards + coalesce((copies_by_key->>copy_key)::integer,0);
      if copies > copy_limit then raise exception 'INVALID_DECK'; end if;
      copies_by_key := jsonb_set(copies_by_key,array[copy_key],to_jsonb(copies));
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
