-- Apply after 059-rrg-red.sql.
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
      if card_id !~ '^RRG/S01-(001|001S|001SP|002|002S|002SSP|003|003S|003SP|004|004S|005|005S|006|006S|007|007S|008|008S|008SP|009|009S|009SP|010|010S|011|011S|012|012S|013|013S|014|014S|015|015S|015SP|016|016S|017|017S|018|018S|019|019S|020|020S|021|021S|022|022R|023|023R|024|024R|025|025R|026|026S|026SP|027|027S|027SSP|028|028S|028SEC|029|029S|029SP|030|030S|031|031S|031SP|032|032S|033|033S|033SP|034|034S|034SP|035|035S|036|036S|036SP|037|037S|038|038S|039|039S|040|040S|041|041S|042|042S|043|043S|044|044S|045|045S|046|046S|047|047R|048|048R|049|049R|050|050R|051|051S|051SSP|052|052S|053|053S|053SSP|054|054S|054SEC|055|055S|055SP|056|056S|056SP|057|057S|057SP|058|058S|058SSP|059|059S|060|060S|061|061S|061SSP|062|062S|063|063S|064|064S|065|065S|066|066S|067|067S|068|068S|069|069S|070|070S|071|071S|072|072R|073|073R|074|074R|075|075R|076|076S|076SP|077|077S|078|078S|078SEC|079|079S|079SP|080|080S|081|081S|082|082S|082SSP|083|083S|083SP|084|084S|084SP|085|085S|086|086S|086SSP|087|087S|087SEC|088|088S|089|089S|090|090S|091|091S|092|092S|093|093S|094|094S|095|095S|096|096S|097|097R|098|098R|099|099R|100|100R)$'
        or (item->>'cx')::boolean is distinct from (card_id ~ '-(02[2-5]|04[7-9]|050|07[2-5]|09[7-9]|100)R?$')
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
