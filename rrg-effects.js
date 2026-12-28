"use strict";

const rrgPrints=Object.freeze({
  "RRG/S01-007": 7,
  "RRG/S01-007S": 7,
  "RRG/S01-007SP": 7,
  "RRG/S01-013": 13,
  "RRG/S01-013S": 13,
  "RRG/S01-026": 26,
  "RRG/S01-026S": 26,
  "RRG/S01-026SP": 26,
  "RRG/S01-027": 27,
  "RRG/S01-027S": 27,
  "RRG/S01-028": 28,
  "RRG/S01-028S": 28,
  "RRG/S01-029": 29,
  "RRG/S01-029S": 29,
  "RRG/S01-029SP": 29,
  "RRG/S01-030": 30,
  "RRG/S01-030S": 30,
  "RRG/S01-030SP": 30,
  "RRG/S01-031": 31,
  "RRG/S01-031S": 31,
  "RRG/S01-032": 32,
  "RRG/S01-032S": 32,
  "RRG/S01-033": 33,
  "RRG/S01-033S": 33,
  "RRG/S01-034": 34,
  "RRG/S01-034S": 34,
  "RRG/S01-035": 35,
  "RRG/S01-035S": 35,
  "RRG/S01-036": 36,
  "RRG/S01-036S": 36,
  "RRG/S01-037": 37,
  "RRG/S01-037S": 37,
  "RRG/S01-038": 38,
  "RRG/S01-038S": 38,
  "RRG/S01-038SP": 38,
  "RRG/S01-039": 39,
  "RRG/S01-039S": 39,
  "RRG/S01-040": 40,
  "RRG/S01-040S": 40,
  "RRG/S01-041": 41,
  "RRG/S01-041S": 41,
  "RRG/S01-042": 42,
  "RRG/S01-042S": 42,
  "RRG/S01-043": 43,
  "RRG/S01-043S": 43,
  "RRG/S01-044": 44,
  "RRG/S01-044S": 44,
  "RRG/S01-045": 45,
  "RRG/S01-045S": 45,
  "RRG/S01-046": 46,
  "RRG/S01-046S": 46,
  "RRG/S01-047": 47,
  "RRG/S01-047R": 47,
  "RRG/S01-048": 48,
  "RRG/S01-048R": 48,
  "RRG/S01-049": 49,
  "RRG/S01-049R": 49,
  "RRG/S01-050": 50,
  "RRG/S01-050R": 50,
  "RRG/S01-051": 51,
  "RRG/S01-051S": 51,
  "RRG/S01-052": 52,
  "RRG/S01-052S": 52,
  "RRG/S01-053": 53,
  "RRG/S01-053S": 53,
  "RRG/S01-053SSP": 53,
  "RRG/S01-054": 54,
  "RRG/S01-054S": 54,
  "RRG/S01-054SEC": 54,
  "RRG/S01-055": 55,
  "RRG/S01-055S": 55,
  "RRG/S01-056": 56,
  "RRG/S01-056S": 56,
  "RRG/S01-057": 57,
  "RRG/S01-057S": 57,
  "RRG/S01-058": 58,
  "RRG/S01-058S": 58,
  "RRG/S01-059": 59,
  "RRG/S01-059S": 59,
  "RRG/S01-060": 60,
  "RRG/S01-060S": 60,
  "RRG/S01-061": 61,
  "RRG/S01-061S": 61,
  "RRG/S01-062": 62,
  "RRG/S01-062S": 62,
  "RRG/S01-063": 63,
  "RRG/S01-063S": 63,
  "RRG/S01-064": 64,
  "RRG/S01-064S": 64,
  "RRG/S01-065": 65,
  "RRG/S01-065S": 65,
  "RRG/S01-066": 66,
  "RRG/S01-066S": 66,
  "RRG/S01-067": 67,
  "RRG/S01-067S": 67,
  "RRG/S01-068": 68,
  "RRG/S01-068S": 68,
  "RRG/S01-069": 69,
  "RRG/S01-069S": 69,
  "RRG/S01-070": 70,
  "RRG/S01-070S": 70,
  "RRG/S01-071": 71,
  "RRG/S01-071S": 71,
  "RRG/S01-072": 72,
  "RRG/S01-072R": 72,
  "RRG/S01-073": 73,
  "RRG/S01-073R": 73,
  "RRG/S01-074": 74,
  "RRG/S01-074R": 74,
  "RRG/S01-075": 75,
  "RRG/S01-075R": 75,
  "RRG/S01-076": 76,
  "RRG/S01-076S": 76,
  "RRG/S01-076SSP": 76,
  "RRG/S01-077": 77,
  "RRG/S01-077S": 77,
  "RRG/S01-077SP": 77,
  "RRG/S01-078": 78,
  "RRG/S01-078S": 78,
  "RRG/S01-078SP": 78
});
const redMigration=Object.freeze({
  "RRG/S01-053": "RRG/S01-052",
  "RRG/S01-053S": "RRG/S01-052S",
  "RRG/S01-058": "RRG/S01-056",
  "RRG/S01-058S": "RRG/S01-056S",
  "RRG/S01-069": "RRG/S01-070",
  "RRG/S01-069S": "RRG/S01-070S",
  "RRG/S01-051SP": "RRG/S01-051",
  "RRG/S01-058SP": "RRG/S01-056",
  "RRG/S01-054SSP": "RRG/S01-054SEC"
});
const redNames=Object.freeze({
  "RRG/S01-051": "“歌に込めた願い”詩音",
  "RRG/S01-052": "“共鳴する二人”律＆詩音",
  "RRG/S01-053": "“紅蓮の剣姫”凛花",
  "RRG/S01-054": "“終焉を歌う少女”詩音",
  "RRG/S01-055": "“剣を取る理由”凛花",
  "RRG/S01-056": "“あなたに届けたい歌”詩音",
  "RRG/S01-057": "“戦場に響く旋律”奏",
  "RRG/S01-058": "“すべてを見通す者”怜央",
  "RRG/S01-059": "“癒やしの歌声”陽菜",
  "RRG/S01-060": "“慌ただしい日常”ニア",
  "RRG/S01-061": "“気まぐれな歌姫”奏",
  "RRG/S01-062": "“突破口を開く者”律",
  "RRG/S01-063": "“覚醒の兆し”凛花",
  "RRG/S01-064": "“背中を押す言葉”陽菜",
  "RRG/S01-065": "“燃え盛る闘志”凛花",
  "RRG/S01-066": "“秘めた決意”律",
  "RRG/S01-067": "“記録の整理”ニア",
  "RRG/S01-068": "“懐かしい歌”詩音",
  "RRG/S01-069": "“鍛錬の日々”凛花",
  "RRG/S01-070": "“譲れない誓い”凛花",
  "RRG/S01-071": "三人の帰り道",
  "RRG/S01-072": "君に捧ぐ旋律",
  "RRG/S01-073": "残響のレガリア",
  "RRG/S01-074": "その旋律を力に",
  "RRG/S01-075": "紅蓮一閃"
});
const rrgFromV3=Object.freeze({
  "RRG/S01-027": "RRG/S01-028",
  "RRG/S01-027S": "RRG/S01-028S",
  "RRG/S01-031": "RRG/S01-030",
  "RRG/S01-031S": "RRG/S01-030S",
  "RRG/S01-031SP": "RRG/S01-030SP",
  "RRG/S01-047": "RRG/S01-048",
  "RRG/S01-047R": "RRG/S01-048R",
  "RRG/S01-027SP": null
});
const rrgNames=Object.freeze({
  "RRG/S01-026": "“目覚める王の器”律",
  "RRG/S01-027": "“記憶の果てに”律",
  "RRG/S01-028": "“戴冠の刻”律",
  "RRG/S01-029": "“最前線の戦士”凛花",
  "RRG/S01-030": "“女神の微笑み”陽菜",
  "RRG/S01-031": "“もう一度、君と”陽菜",
  "RRG/S01-032": "“重なり合う心”律＆詩音",
  "RRG/S01-033": "“色褪せない想い”詩音",
  "RRG/S01-034": "“思い出探し”奏",
  "RRG/S01-035": "“あの日の約束”陽菜",
  "RRG/S01-036": "“未熟な剣技”凛花",
  "RRG/S01-037": "“戦場の指南役”怜央",
  "RRG/S01-038": "“記憶を紡ぐ者”奏",
  "RRG/S01-039": "記憶の残響",
  "RRG/S01-040": "“遠い日の旋律”詩音",
  "RRG/S01-041": "“情報収集”ニア",
  "RRG/S01-042": "“無邪気な笑顔”奏",
  "RRG/S01-043": "“優しい眼差し”律",
  "RRG/S01-044": "“小さな奇跡”陽菜",
  "RRG/S01-045": "“反撃の狼煙”怜央",
  "RRG/S01-046": "“守り抜く意志”凛花",
  "RRG/S01-047": "君の声が響く限り",
  "RRG/S01-048": "いつか花開く未来",
  "RRG/S01-049": "この剣に誓って",
  "RRG/S01-050": "逆転への一手"
});
const rrgMigration=Object.freeze({
  "RRG/S01-006": "RRG/S01-029",
  "RRG/S01-008": null,
  "RRG/S01-016": "RRG/S01-007",
  "RRG/S01-013": "RRG/S01-013",
  "RRG/S01-001": "RRG/S01-026",
  "RRG/S01-017": "RRG/S01-027",
  "RRG/S01-005": "RRG/S01-029",
  "RRG/S01-009": "RRG/S01-031",
  "RRG/S01-010": "RRG/S01-032",
  "RRG/S01-014": "RRG/S01-044",
  "RRG/S01-021": "RRG/S01-047",
  "RRG/S01-002": "RRG/S01-051",
  "RRG/S01-011": "RRG/S01-053",
  "RRG/S01-015": "RRG/S01-054",
  "RRG/S01-007": "RRG/S01-058",
  "RRG/S01-012": "RRG/S01-069",
  "RRG/S01-019": "RRG/S01-072",
  "RRG/S01-020": "RRG/S01-073",
  "RRG/S01-003": "RRG/S01-076",
  "RRG/S01-018": "RRG/S01-077",
  "RRG/S01-004": "RRG/S01-078"
});

// The original deck library stays intact. Convert from the source once, never
// by applying a sequence of replacements (016 -> 007 and 007 -> 058).
function rrgConvert(deck,{ask=false,legacy=false}={}){
  if(deck.rrgVersion>=3&&deck.rrgIssue)return deck;
  const entries=deck.cards.filter(c=>c.id.startsWith("RRG/"));
  if(!entries.length)return deck;
  const old=entries.some(c=>Object.hasOwn(rrgMigration,c.id)&&!rrgPrints[c.id]);
  const current=deck.rrgVersion>=3||entries.some(c=>(rrgPrints[c.id]||Object.hasOwn(redMigration,c.id)||Object.hasOwn(rrgFromV3,c.id))&&!Object.hasOwn(rrgMigration,c.id));
  if(old&&current)return {...deck,rrgIssue:"旧版と新版の番号が混在しています。元のJSONで版をそろえてください。"};
  const ambiguous=!old&&!current&&!legacy&&entries.some(c=>rrgPrints[c.id]===7);
  if(ambiguous&&!ask)return {...deck,rrgPending:true};
  if(ambiguous)legacy=confirm("RRG/S01-007 のカード名を確認してください。\nOK：旧版「“あなたに届けたい歌”詩音」→056\nキャンセル：新しい「“孤高の指導者”怜央」→007");
  const convert=old||legacy&&!current;
  const base=id=>id?.replace(/[A-Z]+$/,"");
  const red=entries.filter(c=>redNames[base(c.id)]);
  const newRed=c=>rrgPrints[c.id]&&(!/-(051|053|054|058|069)S?$|-(072|073)R?$/.test(c.id)||
    Object.hasOwn(redMigration,c.id)&&c.name===redNames[base(c.id)]);
  const changes=entries.filter(c=>Object.hasOwn(rrgFromV3,c.id));
  const versions=new Set([deck.rrgVersion===5?4:deck.rrgVersion].filter(Boolean));
  if(red.some(newRed))versions.add(4);
  const conflict=()=>({...deck,rrgIssue:"緑の版情報とカード名が一致しません。元のデッキの番号を確認してください。"});
  if(!convert)for(const c of entries){
    if(!rrgNames[base(c.id)])continue;
    if(!rrgPrints[c.id]&&Object.hasOwn(rrgFromV3,c.id))versions.add(3);
    const newNumber=rrgPrints[c.id]&&![26,27,29,31,32,44,47].includes(rrgPrints[c.id]);
    if(newNumber||/0(26|29)SP$/.test(c.id))versions.add(4);
    if(!c.name)continue;
    const before=rrgNames[base(rrgFromV3[c.id]||"RRG/S01-028")];
    if(c.name===rrgNames[base(c.id)]){if(changes.includes(c))versions.add(4)}
    else if(changes.includes(c)&&c.name===before)versions.add(3);
    else return conflict();
  }
  if(versions.size>1)return conflict();
  let v3=convert||versions.has(3);
  if(changes.length&&!versions.size&&!convert){
    if(!ask)return {...deck,rrgPending:true};
    v3=confirm("緑の版を選択してください。OK＝旧版 / キャンセル＝新版\n"+changes.map(c=>
      c.id+"："+rrgNames[base(rrgFromV3[c.id])]+" / "+rrgNames[base(c.id)]).join("\n"));
  }
  let replacement;
  if(v3&&entries.some(c=>c.id==="RRG/S01-027SP")){
    if(!ask)return {...deck,rrgPending:true};
    replacement=confirm("旧027SP “戴冠の刻”律の差し替え先を選択してください。元の保存データは保持されます。\nOK＝028（RR） / キャンセル＝028S（SR）")?"RRG/S01-028":"RRG/S01-028S";
  }
  const priorRed=red.filter(c=>Object.hasOwn(redMigration,c.id));
  const editions=new Set();
  if(convert||versions.has(3)||[3,4].includes(deck.rrgVersion))editions.add(4);
  if(deck.rrgVersion===5)editions.add(5);
  const mismatch=()=>({...deck,rrgIssue:"赤の版情報とカード名が一致しません。元のデッキを確認してください。"});
  const former=id=>base(id)==="RRG/S01-069"?"“守り抜く意志”凛花":redNames[base(redMigration[id])];
  for(const c of red){
    if(!rrgPrints[c.id]&&priorRed.includes(c))editions.add(4);
    if(newRed(c))editions.add(5);
    if(!c.name)continue;
    if(c.name===redNames[base(c.id)]){if(priorRed.includes(c)&&rrgPrints[c.id])editions.add(5)}
    else if(priorRed.includes(c)&&c.name===former(c.id))editions.add(4);
    else return mismatch();
  }
  if(editions.size>1)return mismatch();
  let older=editions.has(4);
  if(!editions.size&&priorRed.length){
    if(!ask)return {...deck,rrgPending:true};
    older=confirm("赤の版を選択してください。OK＝旧版 / キャンセル＝新版\n"+priorRed.map(c=>
      c.id+"："+former(c.id)+" / "+redNames[base(c.id)]).join("\n"));
  }
  const migrated=v3||older&&priorRed.length>0;
  const mapping={},cards=[],seen=new Map(),issues=[];
  for(const card of deck.cards){
    if(!card.id.startsWith("RRG/")){cards.push(card);continue}
    const prior=convert?rrgMigration[card.id]:card.id;
    const intermediate=v3&&Object.hasOwn(rrgFromV3,prior)?rrgFromV3[prior]??replacement:prior;
    const id=older&&Object.hasOwn(redMigration,intermediate)?redMigration[intermediate]:intermediate;
    mapping[card.id]=id;
    if(!rrgPrints[id]){
      issues.push(card.id==="RRG/S01-008"?"旧008「“王の資質”律」"+card.num+"枚は採用見送り":card.id+"は未登録");
      continue;
    }
    const cx=[47,48,49,50,72,73,74,75].includes(rrgPrints[id]);
    const name=redNames[base(id)]||rrgNames[base(id)];
    const origin=migrated?[{id:card.id,num:card.num}]:card.rrgOriginal;
    if(seen.has(id)){
      const prev=seen.get(id);
      prev.num+=card.num;
      if(origin)(prev.rrgOriginal??=[]).push(...origin);
    }
    else {const row={...card,id,cx,...(name?{name}:{}),...(origin?{rrgOriginal:origin}:{})};seen.set(id,row);cards.push(row)}
  }
  const over=CardCatalog.deckCopyViolation(cards);
  if(cards.reduce((sum,c)=>sum+(c.cx?c.num:0),0)>8)issues.push("CXは合計8枚までです");
  if(over)issues.push(over.key+"は通常版と別版を合わせて4枚までです");
  return {...deck,cards,rrgVersion:5,rrgPending:false,rrgLegacy:migrated,...(migrated?{rrgMapping:mapping}:{}),
    rrgIssue:issues.length?issues.join("。")+"。デッキ作成・管理で差し替えてください。":""};
}

function rrgPlayable(deck){
  const result=rrgConvert(deck,{ask:true});
  if(result.rrgIssue)throw Error(result.rrgIssue);
  return result;
}

// Rebuild physical copy IDs, including marker and pending-action references.
// Two old stacks (005/006) share a single sequence of copy indices in v3.
function rrgRestore(snapshot){
  if(!snapshot.decks?.some(d=>d.cards?.some(c=>c.id?.startsWith("RRG/"))))return snapshot;
  const uids=new Map(),ids=new Map(),bySeat=[];
  const decks=snapshot.decks.map((deck,p)=>{
    const next=rrgPlayable(deck);
    bySeat[p]=new Map();
    if(!next.rrgLegacy)return next;
    const offsets=new Map();
    for(const {id,num} of deck.cards){
      if(!Object.hasOwn(next.rrgMapping,id))continue;
      const to=next.rrgMapping[id],offset=offsets.get(to)||0;
      bySeat[p].set(id,to);
      ids.set(id,to);
      for(let i=0;i<num;i++)uids.set(p+"-"+id+"-"+i,p+"-"+to+"-"+(offset+i));
      offsets.set(to,offset+num);
    }
    return next;
  });
  function rewrite(value,lookup=ids){
    if(typeof value==="string"){
      if(lookup.has(value))return lookup.get(value);
      const [uid,...suffix]=value.split(":");
      return uids.has(uid)?[uids.get(uid),...suffix].join(":"):value;
    }
    if(Array.isArray(value))return value.map(entry=>rewrite(entry,lookup));
    if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[rewrite(k,lookup),rewrite(v,lookup)]));
    return value;
  }
  const result={...snapshot,decks};
  if(uids.size){
    for(const key of Object.keys(snapshot))if(key!=="decks"&&key!=="players")result[key]=rewrite(snapshot[key]);
    result.players=snapshot.players.map((board,p)=>decks[p].rrgLegacy?rewrite(board,bySeat[p]):board);
  }
  return result;
}

// Effect IDs remain stable across print renumbering. Compare only registered editions.
const rrgIs=(card,n)=>card?.id?.startsWith("RRG/")&&rrgPrints[card.id]===n;
const rrgAlly=card=>matchesPracticeTrait(card,"共鳴者");
const rrgOthers=(p,source)=>stellaStage(p).filter(c=>c!==source&&rrgAlly(c)).length;
const rrgCx=(p,n)=>players[p].cx.some(c=>rrgIs(c,n));
const rrgConditions={
  "rrg-10-2":p=>players[p].cx.length>0,
  "rrg-7-2":(p,c)=>rrgCx(p,72)&&rrgOthers(p,c)>=3,
  "rrg-9-3":p=>rrgCx(p,48),
  "rrg-11-1":p=>players[p].level.length===2,
  "rrg-11-3":(p,c,{placedCx})=>rrgIs(placedCx,73)&&sfnFront(p,c),
  "rrg-14-1":p=>players[1-p].cx.length>0,
  "rrg-15-1":p=>rrgCx(p,73),
  "rrg-17-3":p=>match.turn.player===p&&stellaStage(1-p).every(c=>!sfnFront(1-p,c)||c.orientation===180)
};

function rrgPower(p,c){
  if(!c.id.startsWith("RRG/")&&!c.markers?.length&&!botDefinition(c)?.traits?.includes("共鳴者"))return 0;
  if(!stellaStage(p).includes(c))return 0;
  const green=rrgGreenPower(p,c)+redPower(p,c);
  if(!c.id.startsWith("RRG/"))return green;
  const own=match.turn.player===p,others=rrgOthers(p,c);
  let power=500*stellaStage(p).filter(a=>a!==c&&rrgIs(a,51)).length;
  if(own&&rrgIs(c,56)&&others>=3)power+=2500;
  if(own&&rrgIs(c,30)&&others>=2)power+=4000;
  if(rrgIs(c,7)&&others>=2)power+=2000;
  if(rrgIs(c,28))power+=500*others;
  return power+green;
}

function rrgLoot(p,c,done){
  if(c.orientation!==0||rrgOthers(p,c)<4){done(false);return}
  c.orientation=90;
  stellaDraw(p,1,()=>stellaDiscard(p,()=>done()));
}

function rrgClockLook(p,c,done){
  const board=players[p];
  sfnPay(p,"① 山札を3枚まで見てクロックへ",1,0,()=>true,()=>{
    botLookUpTo(p,3,viewed=>stellaChoose(p,"クロックに置くカード",viewed,pick=>{
      if(!pick){done();return}
      stellaMove(board,"deck",pick,"clock");
      for(const other of viewed)if(other!==pick)stellaMove(board,"deck",other,"waiting");
      resolveBoardRules(p,()=>stellaSalvage(p,rrgAlly,done));
    }));
  },done);
}

function rrgLookFour(p,source,done){
  const board=players[p];
  botLookUpTo(p,4,viewed=>stellaChoose(p,"手札に加える共鳴者",viewed.filter(rrgAlly),pick=>{
    const rest=viewed.filter(c=>c!==pick);
    const reorder=rrgIs(source,56)&&pick&&stellaLevel(pick)>=2;
    const nia=rrgIs(source,78)&&rest.some(c=>rrgIs(c,78));
    stellaShow(p,"手札に加えるカードを公開",pick?[pick]:[],()=>{
      if(pick)stellaMove(board,"deck",pick,"hand");
      for(const c of rest)stellaMove(board,"deck",c,"waiting");
      resolveBoardRules(p,()=>{
        if(reorder){autoRuleReorderTop(p,done,true);return}
        if(!nia){done();return}
        stellaChoose(p,"ストックの下に置くニア",board.waiting.filter(c=>rrgIs(c,78)),c=>{
          if(c)stellaMove(board,"waiting",c,"stock","bottom");
          done();
        },{optional:true});
      });
    });
  },{optional:true,shown:viewed}));
}

function rrgDeploy(p,c,done){
  const board=players[p];
  sfnPay(p,"手札を1枚捨てて同名の陽菜を登場",0,1,()=>true,()=>{
    stellaChoose(p,"舞台に置く陽菜",board.waiting.filter(a=>rrgIs(a,30)),pick=>{
      if(!pick){done();return}
      frierenChooseSlot(p,pick,"陽菜を置く枠",slot=>{
        if(board[slot].length)botMove(board,slot,0,"waiting");
        const placed=stellaMove(board,"waiting",pick,slot);
        oshiChangeLevel(placed,1);
        botStageEntry(p,placed,"waiting",done);
      },done,{optional:false});
    });
  },done);
}

function rrgChange(p,c,done){
  const board=players[p],slot=stellaStageSlot(board,c);
  if(!slot?.startsWith("front")){done();return}
  stellaConfirm(p,"このカードをストックに置き、同じ枠に詩音を登場？",use=>{
    if(!use){done();return}
    stellaMove(board,slot,c,"stock");
    stellaChoose(p,"手札から登場させる詩音",board.hand.filter(a=>rrgIs(a,54)),pick=>{
      if(!pick){done();return}
      botStageEntry(p,stellaMove(board,"hand",pick,slot),"hand",done);
    },{optional:true});
  });
}

function rrgBurn(p,c,done){
  let amount=0;
  botRevealTop(p,top=>{
    amount=1+(top.cx?0:stellaLevel(top));
    top.faceUp=true;
    players[p].waiting.push(top);
    autoRuleLog(stellaName(c)+"・"+stellaName(top)+"を控え室へ");
  },()=>sfnDamage(p,[amount],done,c));
}

function rrgEncore(p,c,done){
  const board=players[p];
  sfnPay(p,"③と共鳴者1枚で前列の共鳴者の枚数分公開",3,1,rrgAlly,()=>{
    function reveal(left){
      if(!left||players.some(b=>b.level.length>=4)){shuffle(board.deck);done();return}
      stellaRevealTop(p,top=>{
        if(!top){shuffle(board.deck);done();return}
        const amount=top.cx?0:stellaLevel(top);
        stellaMove(board,"deck",top,"deck","bottom");
        if(amount>0)botAbilityDamage(1-p,amount,()=>reveal(left-1),c);
        else reveal(left-1);
      });
    }
    reveal(stellaStage(p).filter(a=>sfnFront(p,a)&&rrgAlly(a)).length);
  },done);
}

const rrgActions={
  "rrg-shion-heal":stellaHealOnPlay,
  "rrg-10-2":(p,c,done)=>stellaConfirm(p,"山札の上の1枚をストックに置く？",use=>{
    if(use)sfnStockTop(p,1,done);else done();
  }),
  "rrg-1-1":rrgClockLook,
  "rrg-1-2":(p,c,done)=>stellaConfirm(p,"律をストックへ？",use=>{
    const slot=stellaStageSlot(players[p],c);
    if(use&&slot)stellaMove(players[p],slot,c,"stock");
    done();
  }),
  "rrg-3-1":(p,c,done)=>stellaChoose(p,"移動を禁止するキャラ",stellaStage(1-p).filter(stellaCanTarget),target=>{
    if(target)target.oshiLockedUntil=match.turn.number+1;
    done();
  }),
  "rrg-3-2":(p,c,done)=>stellaChoose(p,"控え室に置く共鳴者",stellaStage(p).filter(a=>a!==c&&rrgAlly(a)),ally=>{
    if(!ally){done();return}
    const board=players[p];
    stellaMove(board,stellaStageSlot(board,ally),ally,"waiting");
    stellaRevealTop(p,top=>{
      if(top&&rrgAlly(top))stellaMove(board,"deck",top,"hand");
      resolveBoardRules(p,done);
    });
  },{optional:true}),
  "rrg-4-1":(p,c,done)=>sfnPay(p,"手札1枚で山札を4枚まで確認",0,1,()=>true,()=>rrgLookFour(p,c,done),done),
  "rrg-6-1":(p,c,done)=>sfnPay(p,"①と手札のCXでCX交換",1,1,a=>a.cx,()=>stellaSalvage(p,a=>a.cx,done),done),
  "rrg-7-2":rrgLookFour,
  "rrg-9-2":rrgDeploy,
  "rrg-9-3":(p,c,done)=>sfnTakeWaiting(p,rrgAlly,done),
  "rrg-10-1":(p,c,done)=>{if(stellaStageSlot(players[p],c))autoRuleAddTurnStat(c,"power",1500);done()},
  "rrg-11-1":(p,c,done)=>botRevealTop(p,top=>{top.faceUp=true;players[p].clock.push(top)},()=>done()),
  "rrg-11-2":(p,c,done)=>sfnPay(p,"①で詩音を回収",1,0,()=>true,()=>{
    stellaChoose(p,"回収する詩音",players[p].waiting.filter(a=>rrgIs(a,54)),pick=>{
      if(pick)stellaMove(players[p],"waiting",pick,"hand");
      done();
    },{optional:true});
  },done),
  "rrg-11-3":rrgChange,
  "rrg-12-1":(p,c,done,{defender})=>{
    defender.botBackupReverse={zone:"memory",optional:true,turn:match.turn.number};
    done();
  },
  "rrg-13-1":(p,c,done)=>sfnPay(p,"④と共鳴者1枚で相手をレスト",4,1,rrgAlly,()=>{
    stellaChoose(p,"レストする相手のキャラ",stellaStage(1-p).filter(stellaCanTarget),target=>{
      if(target)target.orientation=90;
      done();
    });
  },done),
  "rrg-14-1":(p,c,done,{defender})=>{autoRuleAddTurnStat(defender,"power",2000);done()},
  "rrg-15-1":(p,c,done)=>sfnPay(p,"手札1枚で2枚まで回収してストック",0,1,()=>true,()=>{
    sfnChooseMany(p,"回収する共鳴者",players[p].waiting.filter(rrgAlly),2,picks=>{
      for(const pick of picks)stellaMove(players[p],"waiting",pick,"hand");
      stellaChoose(p,"控え室からストックに置く共鳴者",players[p].waiting.filter(rrgAlly),pick=>{
        if(pick)stellaMove(players[p],"waiting",pick,"stock");
        done();
      },{optional:true});
    });
  },done),
  "rrg-17-2":stellaHealOnPlay,
  "rrg-17-3":rrgEncore,
  "rrg-18-2":(p,c,done)=>stellaConfirm(p,"相手のストックを入れ替える？",use=>use?resolveKoukei(p,done):done()),
  "rrg-18-3":(p,c,done)=>sfnBuffOne(p,rrgAlly,2000,done)
};

// Green edition. Marker bonuses and grants are derived from the current host.
const rrgMarkers=(c,n)=>(c.markers??[]).filter(m=>m.faceUp&&rrgIs(m.card,n)).length;
const rrgMarkerLabel=c=>!rrgIs(c,27)?"":"（"+(c.markers?.map(m=>m.faceUp?m.card.id.split("-").at(-1):"裏").join("・")||"なし")+"）";
const rrgResonator=c=>sfnCharacter(c)&&rrgAlly(c);
const rrgDiscountKey=p=>"rrg-first:"+p+":"+match.turn.number;
const rrgReplayKey=p=>"rrg-replay:"+p+":"+match.turn.number;

function rrgGreenPower(p,c){
  const own=match.turn.player===p,stage=stellaStage(p);
  let bonus=500*rrgMarkers(c,33);
  if(rrgResonator(c)){
    for(const source of stage){
      if(rrgIs(source,27)&&rrgMarkers(source,33)>=3)bonus+=1500;
      if(own&&source!==c&&rrgIs(source,38))bonus+=source.markers?.length?2000:1000;
    }
    if(own)bonus+=1000*rrgMarkers(c,35);
  }
  if(own&&rrgIs(c,31)&&c.markers?.length)bonus+=3000;
  if(rrgIs(c,34)&&stage.every(rrgResonator))bonus+=3000;
  if(rrgIs(c,36))bonus+=2500*players[p].level.filter(rrgResonator).length;
  if(rrgIs(c,45))bonus+=1000*rrgOthers(p,c);
  if(rrgIs(c,46)&&c.markers?.length)bonus+=5000;
  return bonus;
}
function rrgAttach(p,host,card){
  const board=players[p];
  if(!stellaStage(p).includes(host))return;
  const zone=board.memory.includes(card)?board.memory:board.waiting;
  if(!zone.includes(card))return;
  zone.splice(zone.indexOf(card),1);
  card.faceUp=true;
  (host.markers??=[]).push({card,faceUp:true});
}
function rrgRecallActions(p,host){
  return players[p].memory.filter(c=>c.faceUp&&stellaRecallCard(c)).map(c=>({
    label:"回想・"+stellaName(c),location:botActionLocation(p,c),
    run:next=>{
      if(host.markers?.length||!stellaStage(p).includes(host)||!players[p].memory.includes(c)){next();return}
      stellaChoose(p,stellaName(host)+"のマーカーにする？",[c],pick=>{
        if(pick)rrgAttach(p,host,c);
        next();
      },{optional:true});
    }
  }));
}
function rrgAttackGifts(p,c){
  const actions=[];
  for(const m of c.markers??[]){
    if(!m.faceUp)continue;
    const location=botActionLocation(p,m.card);
    if(rrgIs(m.card,66)&&rrgResonator(c))actions.push({location,label:"律・助太刀とイベントを禁止",run:next=>
      stellaChoose(p,"カウンターを禁止する自キャラ",stellaStage(p),a=>{
        if(a)a.stellaCounterLock=match.turn.number;
        next();
      })});
    if(rrgIs(m.card,33))actions.push({location,label:"詩音・山上をストック",run:next=>rrgStock(p,next)});
    if(rrgIs(m.card,40)&&rrgResonator(c))actions.push({location,label:"詩音・山上を確認",run:next=>sfnSortTopToWaiting(p,next)});
  }
  if(rrgIs(c,36))for(const source of stellaStage(p).filter(a=>rrgIs(a,37))){
    const slot=stellaStageSlot(players[p],c);
    const opponent=slot&&players[1-p][autoRuleOpposite(slot)]?.at(-1);
    if(opponent&&stellaLevel(opponent)>=2)actions.push({location:botActionLocation(p,source),label:"未熟な剣技・＋3000",
      run:next=>{autoRuleAddTurnStat(c,"power",3000);next()}});
  }
  return actions;
}
function rrgStock(p,done){
  stellaConfirm(p,"山札の上をストックに置く？",yes=>yes?sfnStockTop(p,1,done):done());
}
function rrgPlace(p,c,done){
  const b=players[p];
  stellaDraw(p,1,()=>{
    const slots=botSlots.filter(s=>!b[s].length);
    if(!slots.length){done();return}
    stellaChoose(p,"空き枠に登場させるキャラ",b.hand.filter(a=>sfnCharacter(a)&&stellaLevel(a)<=b.level.length),pick=>{
      if(!pick){done();return}
      sfnChoice(p,"登場させる枠",slots.map(slot=>[labels[slot],()=>{
        stellaMove(b,"hand",pick,slot);
        botStageEntry(p,pick,"hand",done);
      }]),done,{optional:true});
    },{optional:true});
  });
}
function rrgTransfer(p,c,done){
  const targets=stellaStage(p).filter(a=>a!==c&&rrgIs(a,27));
  if(!targets.length||!c.markers?.length){done();return}
  sfnChooseMany(p,"移動するマーカー（3枚まで）",c.markers.map(m=>m.card),3,picks=>{
    if(!picks.length){done();return}
    stellaChoose(p,"移動先の律",targets,target=>{
      if(target)for(const card of picks){
        const i=c.markers.findIndex(m=>m.card===card);
        if(i<0)continue;
        c.markers.splice(i,1);
        card.faceUp=true;
        (target.markers??=[]).push({card,faceUp:true});
      }
      done();
    },{optional:true});
  });
}
function rrgMillDeclaration(p,done){
  if(isBotControlled(p)){done();return}
  const body=showResolution("控え室に置く枚数を宣言",[]);
  const input=document.createElement("input");
  input.type="number";input.min="0";input.value="0";input.inputMode="numeric";
  body.append(input);
  let declared=false;
  deckButton(body,"宣言する",()=>{
    const count=input.valueAsNumber;
    if(declared||!Number.isSafeInteger(count)||count<0)return;
    declared=true;closeResolution();
    autoRuleLog("残響のレガリア・"+count+"枚を宣言");
    frierenMill(p,count,false,()=>done());
  });
}
function rrgBottom(p,c,done){
  const board=players[p];
  resolveBoardRules(p,()=>{
    const card=board.deck[0];
    if(!card||board.level.length>=4){done();return}
    const level=card.cx?0:stellaLevel(card);
    function move(to,position){
      stellaMove(board,"deck",card,to,position);
      resolveBoardRules(p,()=>botAbilityDamage(1-p,level===3?2:1,()=>{
        if(level!==3||players.some(b=>b.level.length>=4)){done();return}
        const stock=()=>rrgStock(p,()=>rrgMillDeclaration(p,done));
        stellaConfirm(p,"山札の上を手札に加える？",yes=>yes?stellaDraw(p,1,stock):stock());
      },c));
    }
    stellaShow(p,"山札の下を公開",[card],()=>sfnChoice(p,"公開したカードの移動先",[
      ["山札の上",()=>move("deck","top")],["山札の下",()=>move("deck","bottom")],["控え室",()=>move("waiting")]
    ],done));
  });
}
function rrgCombo(p,c,done){
  autoRuleAddTurnStat(c,"power",2000);
  sfnChoice(p,"君の声が響く限り",[
    ["②と手札1枚で山札の下を公開",()=>sfnPay(p,"捨てる手札",2,1,()=>true,()=>rrgBottom(p,c,done),done)],
    ["残響の継承を予約",()=>{
      const uses=match.bot.uses,key=rrgReplayKey(p);
      uses[key]=(uses[key]??0)+1;
      done();
    }]
  ],done);
}
function rrgReplay(p,done){
  const choices=[];
  for(const source of stellaStage(p)){
    const def=botDefinition(source);
    if(def?.color!=="緑"||!sfnCharacter(source))continue;
    const texts=(def.sourceText??"").normalize("NFKC").replace(/\s/g,"").split("【自】").slice(1);
    if(!texts.some(t=>/^(?:\[[^\]]*\])?(?:あなた|自分)のアンコールステップの(?:始め|はじめ)に/.test(t)))continue;
    for(const action of botTriggeredActions(p,source,"at_encore_start")){
      choices.push([action.location+" "+action.label,()=>action.run(done)]);
    }
  }
  sfnChoice(p,"残響の継承・元のキャラの能力を選択",choices,done);
}
function rrgReplays(p){
  const key=rrgReplayKey(p),uses=match.bot.uses;
  return Array.from({length:uses[key]??0},()=>({label:"残響の継承",run:next=>{
    uses[key]--;rrgReplay(p,next);
  }}));
}

function rrgHina(p,c,done){
  const b=players[p];
  sfnPay(p,"①で控え室から登場",1,0,()=>true,()=>{
    function attach(){
      if(!stellaStage(p).includes(c)){done();return}
      stellaChoose(p,"陽菜をマーカーに",b.waiting.filter(a=>rrgIs(a,35)),a=>{
        if(a)rrgAttach(p,c,a);
        done();
      },{optional:true});
    }
    stellaChoose(p,"コスト0以下の共鳴者",b.waiting.filter(a=>rrgResonator(a)&&botDefinition(a).stats.cost<=0),a=>{
      if(!a){attach();return}
      stellaPlace(p,"waiting",a,attach,{placed:entrant=>{entrant.stellaTemporaryTurn=match.turn.number}});
    },{optional:true});
  },done);
}
function rrgTake(p,zone,filter,to,title,done,optional=true){
  const b=players[p];
  stellaChoose(p,title,b[zone].filter(filter),a=>{
    if(a)stellaMove(b,zone,a,to);
    done();
  },{optional});
}
function rrgReady(p,c,id){
  if(id==="red-63-2")return stellaStage(p).some(a=>rrgIs(a,55));
  if(id==="red-67-1")return players[p].stock.length>0&&players[p].waiting.filter(sfnCharacter).length>=2;
  if(id==="red-68-0")return players[p].stock.length>0&&!sfnActive(c,"cpkLock");
  if(id==="rrg-64-focus")return c.orientation===0&&players[p].stock.length>0;
  if(id==="green-33-3")return players[p].stock.length>0&&!sfnActive(c,"cpkLock");
  if(["green-35-2","green-37-2","green-38-2"].includes(id))return c.orientation===0&&players[p].hand.length>0;
  return true;
}
function rrgActivate(p,c,done){
  const b=players[p],slot=stellaStageSlot(b,c);
  if(!slot){done();return}
  if(rrgIs(c,33)){
    if(!rrgReady(p,c,"green-33-3")){done();return}
    autoRulePay(p,1);
    stellaMove(b,slot,c,"memory");
    stellaChoose(p,"山札の下に置く共鳴者",b.waiting.filter(rrgResonator),a=>{
      if(!a){done();return}
      const level=stellaLevel(a);
      stellaMove(b,"waiting",a,"deck","bottom");
      rrgTake(p,"waiting",v=>rrgResonator(v)&&stellaLevel(v)===level,"hand","同レベルの共鳴者",done);
    });
    return;
  }
  if(c.orientation!==0||!b.hand.length){done();return}
  sfnPay(p,"手札を1枚捨てる",0,1,()=>true,()=>{
    if(rrgIs(c,35)){
      stellaMove(b,slot,c,"waiting");
      stellaSalvage(p,a=>sfnCharacter(a)&&stellaLevel(a)>=1,()=>{
        if(stellaMemoryTotal(p)>2){done();return}
        rrgTake(p,"waiting",a=>rrgIs(a,35),"memory","思い出にする陽菜",done);
      });
    }else{
      c.orientation=90;
      stellaSalvage(p,rrgIs(c,37)?a=>rrgIs(a,36):stellaRecallCard,done);
    }
  },done);
}
function rrgSearch(p,c,done){
  const b=players[p],cx=b.cx.find(a=>rrgIs(a,49));
  if(!cx){done();return}
  sfnPay(p,"手札と「この剣に誓って」を控え室へ",0,1,()=>true,()=>{
    stellaMove(b,"cx",cx,"waiting");
    sfnChooseMany(p,"山札から共鳴者を2枚まで",b.deck.filter(rrgResonator),2,picks=>{
      stellaShow(p,"山札から公開",picks,()=>{
        for(const a of picks)stellaMove(b,"deck",a,"hand");
        shuffle(b.deck);resolveBoardRules(p,done);
      });
    });
  },done);
}
function rrgEvent(p,done){
  stellaChoose(p,"控え室に置くキャラ",stellaStage(p),a=>{
    if(!a){done();return}
    const b=players[p];
    stellaMove(b,stellaStageSlot(b,a),a,"waiting");
    stellaLookAndTake(p,4,v=>rrgResonator(v)||sfnEvent(v),true,()=>done("memory"));
  },{optional:true});
}
function rrgTreasure(p,c,done){
  sfnPay(p,"宝を捨てて山札を5枚まで確認",0,1,a=>a.cx&&botDefinition(a)?.triggers?.includes("トレジャー"),
    ()=>stellaLookAndTake(p,5,rrgResonator,false,()=>done()),done);
}
function rrgDouble(p,c,done,{setTriggerChecks}){
  const b=players[p],choices=[];
  if(b.stock.length)choices.push(["ストック1枚",()=>{autoRulePay(p,1);setTriggerChecks(2);done()}]);
  choices.push(["山上をクロックへ",()=>botRevealTop(p,a=>{a.faceUp=true;b.clock.push(a)},ok=>{
    if(ok)setTriggerChecks(2);
    done();
  })]);
  sfnChoice(p,"トリガーチェックを2回にする",choices,done,{optional:true});
}
function rrgCanceled(p,c,done){
  sfnApply(c,"greenSpent");
  sfnChooseMany(p,"ストックに置く順に選択",players[p].waiting.filter(rrgResonator),2,picks=>{
    for(const a of picks)stellaMove(players[p],"waiting",a,"stock");
    done();
  });
}

Object.assign(rrgConditions,{
  "green-27-2":(p,c)=>rrgMarkers(c,33)===4,
  "green-27-3":(p,c)=>c.markers?.length&&stellaStage(p).some(a=>a!==c&&rrgIs(a,27)),
  "green-27-4":p=>rrgCx(p,47),
  "green-36-1":p=>rrgCx(p,49)&&players[p].hand.length>0,
  "green-40-3":p=>stellaMemoryTotal(p)<=1,
  "green-45-1":(p,c,{placedCx})=>rrgIs(placedCx,50)&&sfnFront(p,c),
  "green-46-2":(p,c)=>c.stellaEntryTurn===match.turn.number
});
Object.assign(rrgActions,{
  "green-27-1":(p,c,done)=>{
    const b=players[p];
    sfnChooseMany(p,"色褪せない想い・詩音を4枚まで", [...b.waiting,...b.memory].filter(a=>rrgIs(a,33)),4,picks=>{
      for(const a of picks)rrgAttach(p,c,a);
      done();
    });
  },
  "green-27-2":rrgPlace,
  "green-27-3":rrgTransfer,
  "green-27-4":rrgCombo,
  "green-31-1":rrgHina,
  "green-34-1":(p,c,done)=>stellaLookAndTake(p,3,a=>stellaRecallCard(a)||sfnEvent(a),false,
    took=>took?stellaDiscard(p,done):done()),
  "green-36-1":rrgSearch,
  "green-37-1":(p,c,done)=>sfnBuffOne(p,rrgResonator,2000,done),
  "green-39-1":(p,c,done)=>sfnPay(p,"手札のCXを捨てて回収",0,1,a=>a.cx,()=>stellaSalvage(p,rrgResonator,done),done),
  "green-40-2":(p,c,done)=>stellaRevealTop(p,a=>{
    if(!a||!rrgResonator(a)){done();return}
    stellaMove(players[p],"deck",a,"hand");
    resolveBoardRules(p,()=>stellaDiscard(p,done));
  }),
  "green-40-3":(p,c,done)=>stellaConfirm(p,"思い出にする？",yes=>{
    const slot=stellaStageSlot(players[p],c);
    if(yes&&slot&&stellaMemoryTotal(p)<=1)stellaMove(players[p],slot,c,"memory");
    done();
  }),
  "green-41-0":rrgTreasure,
  "green-41-1":rrgTreasure,
  "green-41-2":rrgDouble,
  "green-43-0":(p,c,done)=>rrgTake(p,"waiting",a=>rrgIs(a,42),"stock","無邪気な笑顔をストックへ",done),
  "green-45-1":(p,c,done)=>{
    sfnApply(c,"greenCancel");
    rrgTake(p,"waiting",rrgResonator,"hand","共鳴者を回収",done);
  },
  "green-46-2":(p,c,done)=>sfnPay(p,"手札を捨ててクロックから回収",0,1,()=>true,
    ()=>rrgTake(p,"clock",sfnCharacter,"hand","クロックのキャラ",done,false),done)
});

// Red edition. Experience checks the exact print family, not the character's name.
const redExperience=p=>players[p].level.some(c=>rrgIs(c,53));
const redLook=(p,count,done)=>stellaLookAndTake(p,count,rrgResonator,false,()=>done());
function redPower(p,c){
  const own=match.turn.player===p,b=players[p],slot=stellaStageSlot(b,c);
  let bonus=sfnActive(c,"redCombine")?1500:0;
  if(rrgIs(c,65)&&redExperience(p))bonus+=4500;
  if(rrgIs(c,69)&&redExperience(p))bonus+=3500;
  if(own&&rrgResonator(c)){
    bonus+=1500*rrgMarkers(c,68);
    bonus+=1000*stellaStage(p).filter(a=>a!==c&&rrgIs(a,57)).length;
  }
  if(slot?.startsWith("front"))for(const i of [0,1]){
    if(slot!=="front"+i&&slot!=="front"+(i+1))continue;
    const support=b["back"+i].at(-1);
    if(rrgIs(support,64))bonus+=1500;
    if(rrgIs(support,58)&&rrgResonator(c))bonus+=1000*stellaLevel(c);
  }
  return bonus;
}
function redReversals(owner,source,target){
  const actions=[];
  if(owner===match.turn.player)for(const c of stellaStage(owner)){
    if(c!==source&&rrgIs(c,58)&&c.orientation===0)
      actions.push(...botTriggeredActions(owner,c,"on_battle_opponent_reverse",{ally:source}).map(a=>({owner,...a})));
  }
  if(sfnActive(target,"redReverse")&&stellaLevel(source)>players[owner].level.length)
    actions.push({owner:1-owner,source:target,label:"早出ししたバトル相手をリバース",run:next=>{
      const slot=stellaStageSlot(players[owner],source);
      if(!slot||source.orientation===180||sfnActive(source,"noReverse")){next();return}
      stellaConfirm(1-owner,"バトル相手をリバースする？",yes=>{
        if(!yes){next();return}
        source.orientation=180;
        autoRuleResolveReversals([{owner:1-owner,source:target,target:source,slot,
          sourceSlot:stellaStageSlot(players[1-owner],target)}],next);
      });
    }});
  return actions;
}
function redCombine(p,c,done){
  const b=players[p],slot=stellaStageSlot(b,c);
  stellaChoose(p,"合体・表向きに重ねる凛花",stellaStage(p).filter(a=>rrgIs(a,55)),a=>{
    if(!a||!slot){done();return}
    stellaMove(b,stellaStageSlot(b,a),a,"waiting");
    rrgAttach(p,c,a);
    stellaChoose(p,"紅蓮の剣姫を同じ枠に登場",b.deck.filter(x=>rrgIs(x,53)),pick=>{
      if(!pick){shuffle(b.deck);done();return}
      const stack=(c.markers??[]).map(m=>m.card).concat(c);
      sfnChooseMany(p,"マーカーを重ねる順（下から）",stack,stack.length,order=>{
        delete c.markers;
        stellaMove(b,slot,c,"waiting");
        b.waiting.splice(b.waiting.indexOf(c),1);
        const host=stellaMove(b,"deck",pick,slot);
        host.markers=order.map(card=>{card.faceUp=true;return {card,faceUp:true}});
        sfnApply(host,"redCombine",1);
        shuffle(b.deck);
        botStageEntry(p,host,"combine",()=>resolveBoardRules(p,done));
      },{optional:false});
    },{optional:true});
  },{optional:true});
}
function redActivate(p,c,done){
  const b=players[p],slot=stellaStageSlot(b,c);
  if(!slot){done();return}
  if(rrgIs(c,63))return redCombine(p,c,done);
  if(rrgIs(c,68)&&rrgReady(p,c,"red-68-0")){
    autoRulePay(p,1);
    stellaMove(b,slot,c,"memory");
    redLook(p,3,done);return;
  }
  if(!rrgIs(c,67)||!rrgReady(p,c,"red-67-1")){done();return}
  sfnChooseMany(p,"山札に戻すキャラ2枚",b.waiting.filter(sfnCharacter),2,picks=>{
    if(picks.length!==2){done();return}
    autoRulePay(p,1);
    for(const a of picks)stellaMove(b,"waiting",a,"deck");
    stellaMove(b,slot,c,"waiting");
    shuffle(b.deck);
    rrgTake(p,"waiting",rrgResonator,"hand","共鳴者を回収",done,false);
  });
}
function redBottom(p,c,done){
  const b=players[p];
  sfnChooseMany(p,"山札の下に置く紅蓮の剣姫（2枚まで）",b.waiting.filter(a=>rrgIs(a,53)),2,picks=>{
    for(const a of picks)stellaMove(b,"waiting",a,"deck","bottom");
    done();
  });
}
function redEvent(p,done){
  sfnPay(p,"手札1枚で4ルックを2回",0,1,()=>true,()=>redLook(p,4,()=>
    resolveBoardRules(p,()=>players[p].level.length>=4?done():redLook(p,4,done))),done);
}
function redTrim(p,done){
  const b=players[p];
  if(b.memory.length<=4){done();return}
  sfnChooseMany(p,"思い出に残す4枚",b.memory,4,keep=>{
    for(const a of [...b.memory])if(!keep.includes(a))stellaMove(b,"memory",a,"waiting");
    done();
  },{optional:false});
}
function redEncore(p,c,done){
  const b=players[p],options=[];
  if(sfnFront(p,c)&&b.stock.length>=2&&b.hand.length)options.push(["②＋手札1枚で2ダメージ",()=>
    sfnPay(p,"控え室に置く手札",2,1,()=>true,()=>botAbilityDamage(1-p,2,result=>{
      if(!result?.cancelled){done();return}
      stellaConfirm(p,"キャンセル・追加1ダメージ？",yes=>yes?botAbilityDamage(1-p,1,done,c):done());
    },c),done)]);
  if(b.stock.length)options.push(["①で回復",()=>{
    autoRulePay(p,1);
    if(b.clock.length)stellaMove(b,"clock",b.clock.at(-1),"waiting");
    done();
  }]);
  sfnChoice(p,"紅蓮一閃",options,done,{optional:true});
}
function redHeal(p,c,done){
  const b=players[p],top=b.clock.at(-1);
  if(!top){done();return}
  const move=zone=>()=>{stellaMove(b,"clock",top,zone);done()};
  const options=[["控え室へ",move("waiting")]];
  if(rrgOthers(p,c)>=4)options.unshift(["ストックへ",move("stock")]);
  sfnChoice(p,"クロックの上を1枚回復",options,done,{optional:true});
}
function redBack(p,c,done){
  const b=players[p];
  stellaConfirm(p,"山札の上を控え室に置く？",yes=>{
    if(!yes){done();return}
    frierenMill(p,1,false,([a])=>{
      if(!a||!b.waiting.includes(a)||!sfnCharacter(a)||stellaLevel(a)>0){done();return}
      oshiSlotOptions(p,"登場する後列",["back0","back1"],slot=>{
        if(!slot){done();return}
        if(b[slot].length)botMove(b,slot,0,"waiting");
        botStageEntry(p,stellaMove(b,"waiting",a,slot),"waiting",done);
      });
    });
  });
}
Object.assign(rrgConditions,{
  "red-53-1":p=>sfnOwnEncore(p)&&rrgCx(p,75),
  "red-57-2":redExperience,
  "red-57-3":p=>sfnOwnEncore(p)&&rrgCx(p,74),
  "red-58-3":(p,c,{ally})=>Boolean(ally&&ally!==c&&match.turn.player===p),
  "red-60-1":p=>!players[p].back0.length&&!players[p].back1.length,
  "red-65-2":redExperience,
  "red-66-0":p=>stellaMemoryTotal(p)<=1,
  "red-66-1":p=>stellaMemoryTotal(p)<=1
});
Object.assign(rrgActions,{
  "red-53-0":(p,c,done)=>rrgTake(p,"waiting",sfnCharacter,"hand","控え室のキャラを回収",done),
  "red-53-1":redEncore,
  "red-55-1":(p,c,done)=>stellaConfirm(p,"山札から共鳴者を控え室へ？",yes=>{
    if(!yes){done();return}
    rrgTake(p,"deck",rrgResonator,"waiting","控え室に置く共鳴者",()=>{
      shuffle(players[p].deck);resolveBoardRules(p,done);
    });
  }),
  "red-55-2":(p,c,done)=>frierenMill(p,2,false,cards=>{
    if(!cards.some(a=>!a.cx&&stellaLevel(a)>=2)){done();return}
    stellaConfirm(p,"凛花を手札に戻す？",yes=>{
      const slot=stellaStageSlot(players[p],c);
      if(yes&&slot)stellaMove(players[p],slot,c,"hand");
      done();
    });
  }),
  "red-57-1":(p,c,done)=>sfnPay(p,"①で山上操作とスタンド",1,0,()=>true,()=>
    sfnSortTop(p,p,2,()=>stellaChoose(p,"スタンドする凛花",stellaStage(p).filter(a=>sfnNamed(a,"凛花")),a=>{
      if(a)a.orientation=0;
      done();
    }),{mill:false}),done),
  "red-57-2":(p,c,done)=>sfnPay(p,"①で山上公開と回収",1,0,()=>true,()=>stellaRevealTop(p,a=>{
    if(!a){done();return}
    rrgTake(p,"waiting",x=>rrgResonator(x)&&stellaLevel(x)<=(a.cx?0:stellaLevel(a)),"hand","経験・共鳴者を回収",done);
  }),done),
  "red-57-3":(p,c,done)=>{
    const b=players[p],cx=b.cx.find(a=>rrgIs(a,74));
    if(!cx){done();return}
    stellaConfirm(p,"その旋律を力にを控え室に置き6ルック？",yes=>{
      if(yes&&stellaMove(b,"cx",cx,"waiting"))redLook(p,6,done);
      else done();
    });
  },
  "red-58-3":(p,c,done,{ally})=>{
    if(c.orientation!==0||!stellaStage(p).includes(c)||!stellaStage(p).includes(ally)){done();return}
    sfnPay(p,"①と怜央レストで正面ソウル−2",1,0,()=>true,()=>{
      c.orientation=90;sfnApply(ally,"oppositeSoul",1);done();
    },done);
  },
  "red-59-2":redHeal,
  "red-60-0":(p,c,done)=>sfnSortTop(p,p,2,done),
  "red-60-1":redBack,
  "red-61-0":(p,c,done)=>frierenMill(p,2,false,cards=>{
    autoRuleAddTurnStat(c,"power",1000*cards.filter(rrgResonator).length);done();
  }),
  "red-61-1":(p,c,done)=>stellaChoose(p,"4ルック・控え室に置く他のキャラ",stellaStage(p).filter(a=>a!==c),a=>{
    if(!a){done();return}
    stellaMove(players[p],stellaStageSlot(players[p],a),a,"waiting");
    redLook(p,4,done);
  },{optional:true}),
  "red-62-0":(p,c,done)=>sfnChooseMany(p,"早出し相殺を付与",stellaStage(p),2,picks=>{
    for(const a of picks)sfnApply(a,"redReverse");
    done();
  }),
  "red-63-0":redBottom,
  "red-63-1":redBottom,
  "red-65-2":navelDouble,
  "red-66-0":rrgActions["green-40-3"],
  "red-66-1":rrgActions["green-40-3"],
  "red-67-0":(p,c,done)=>redTrim(p,()=>redTrim(1-p,done)),
  "red-69-1":navelDouble
});
