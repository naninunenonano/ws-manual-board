"use strict";

const rrgPrints=Object.freeze({
  "RRG/S01-007": 7,
  "RRG/S01-013": 13,
  "RRG/S01-026": 26,
  "RRG/S01-027": 27,
  "RRG/S01-029": 29,
  "RRG/S01-031": 31,
  "RRG/S01-032": 32,
  "RRG/S01-044": 44,
  "RRG/S01-047": 47,
  "RRG/S01-051": 51,
  "RRG/S01-053": 53,
  "RRG/S01-054": 54,
  "RRG/S01-058": 58,
  "RRG/S01-069": 69,
  "RRG/S01-072": 72,
  "RRG/S01-073": 73,
  "RRG/S01-076": 76,
  "RRG/S01-077": 77,
  "RRG/S01-078": 78,
  "RRG/S01-007S": 7,
  "RRG/S01-007SP": 7,
  "RRG/S01-013S": 13,
  "RRG/S01-026S": 26,
  "RRG/S01-027S": 27,
  "RRG/S01-027SP": 27,
  "RRG/S01-029S": 29,
  "RRG/S01-031S": 31,
  "RRG/S01-031SP": 31,
  "RRG/S01-032S": 32,
  "RRG/S01-044S": 44,
  "RRG/S01-047R": 47,
  "RRG/S01-051S": 51,
  "RRG/S01-051SP": 51,
  "RRG/S01-053S": 53,
  "RRG/S01-054S": 54,
  "RRG/S01-054SSP": 54,
  "RRG/S01-058S": 58,
  "RRG/S01-058SP": 58,
  "RRG/S01-069S": 69,
  "RRG/S01-072R": 72,
  "RRG/S01-073R": 73,
  "RRG/S01-076S": 76,
  "RRG/S01-076SSP": 76,
  "RRG/S01-077S": 77,
  "RRG/S01-077SP": 77,
  "RRG/S01-078S": 78,
  "RRG/S01-078SP": 78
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
  if(deck.rrgVersion===3&&deck.rrgIssue)return deck;
  const entries=deck.cards.filter(c=>c.id.startsWith("RRG/"));
  if(!entries.length)return deck;
  const old=entries.some(c=>Object.hasOwn(rrgMigration,c.id)&&!rrgPrints[c.id]);
  const current=deck.rrgVersion===3||entries.some(c=>rrgPrints[c.id]&&!Object.hasOwn(rrgMigration,c.id));
  if(old&&current)return {...deck,rrgIssue:"旧版とv3の番号が混在しています。元のJSONで版をそろえてください。"};
  const ambiguous=!old&&!current&&!legacy&&entries.some(c=>rrgPrints[c.id]===7);
  if(ambiguous&&!ask)return {...deck,rrgPending:true};
  if(ambiguous)legacy=confirm("RRG/S01-007 のカード名を確認してください。\nOK：旧版「“あなたに届けたい歌”詩音」→058\nキャンセル：新しい「“孤高の指導者”怜央」→007");
  const convert=old||legacy&&!current;
  const cards=[],seen=new Map(),issues=[];
  for(const card of deck.cards){
    if(!card.id.startsWith("RRG/")){cards.push(card);continue}
    const id=convert?rrgMigration[card.id]:card.id;
    if(!rrgPrints[id]){
      issues.push(card.id==="RRG/S01-008"?"旧008「“王の資質”律」"+card.num+"枚は採用見送り":card.id+"は未登録");
      continue;
    }
    const cx=[47,72,73].includes(rrgPrints[id]);
    if(seen.has(id))seen.get(id).num+=card.num;
    else {const row={...card,id,cx};seen.set(id,row);cards.push(row)}
  }
  const over=CardCatalog.deckCopyViolation(cards);
  if(over)issues.push(over.key+"は通常版と別版を合わせて4枚までです");
  return {...deck,cards,rrgVersion:3,rrgPending:false,rrgLegacy:convert,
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
  const uids=new Map(),ids=new Map();
  const decks=snapshot.decks.map((deck,p)=>{
    const next=rrgPlayable(deck);
    if(!next.rrgLegacy)return next;
    const offsets=new Map();
    for(const {id,num} of deck.cards){
      if(!Object.hasOwn(rrgMigration,id))continue;
      const to=rrgMigration[id],offset=offsets.get(to)||0;
      ids.set(id,to);
      for(let i=0;i<num;i++)uids.set(p+"-"+id+"-"+i,p+"-"+to+"-"+(offset+i));
      offsets.set(to,offset+num);
    }
    return next;
  });
  function rewrite(value){
    if(typeof value==="string"){
      if(ids.has(value))return ids.get(value);
      const [uid,...suffix]=value.split(":");
      return uids.has(uid)?[uids.get(uid),...suffix].join(":"):value;
    }
    if(Array.isArray(value))return value.map(rewrite);
    if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[rewrite(k),rewrite(v)]));
    return value;
  }
  const result={...snapshot,decks};
  if(uids.size){
    for(const key of Object.keys(snapshot))if(key!=="decks"&&key!=="players")result[key]=rewrite(snapshot[key]);
    result.players=snapshot.players.map((board,p)=>decks[p].rrgLegacy?rewrite(board):board);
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
  "rrg-9-3":p=>rrgCx(p,47),
  "rrg-11-1":p=>players[p].level.length===2,
  "rrg-11-3":(p,c,{placedCx})=>rrgIs(placedCx,73)&&sfnFront(p,c),
  "rrg-14-1":p=>players[1-p].cx.length>0,
  "rrg-15-1":p=>rrgCx(p,73),
  "rrg-17-3":p=>match.turn.player===p&&stellaStage(1-p).every(c=>!sfnFront(1-p,c)||c.orientation===180)
};

function rrgPower(p,c){
  if(!c.id.startsWith("RRG/")||!stellaStage(p).includes(c))return 0;
  const own=match.turn.player===p,others=rrgOthers(p,c);
  let power=500*stellaStage(p).filter(a=>a!==c&&rrgIs(a,51)).length;
  if(own&&rrgIs(c,58)&&others>=3)power+=2500;
  if(own&&rrgIs(c,31)&&others>=2)power+=4000;
  if(rrgIs(c,7)&&others>=2)power+=2000;
  if(rrgIs(c,27))power+=500*others;
  return power;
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
    const reorder=rrgIs(source,58)&&pick&&stellaLevel(pick)>=2;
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
    stellaChoose(p,"舞台に置く陽菜",board.waiting.filter(a=>rrgIs(a,31)),pick=>{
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
