"use strict";

// The bot uses a neutral practice deck. The selected player deck is never edited.
const botScenarioNames={opening:"通常の初手",open:"ダイレクト確認",front:"正面のバトル確認",firen:"フィレン・凱旋歌"};
const botSlots=["front0","front1","front2","back0","back1"];
const botDeck={title:"Bot練習デッキ",cards:Array.from({length:13},(_,i)=>({
  id:"BOT/W000-"+String(i+1).padStart(3,"0"),num:i===10?2:4,cx:i>=11
}))};
let botCatalog;
const botCatalogReady=typeof WSFormalCards!=="undefined"?WSFormalCards.load({includeOriginal:true}).then(data=>{
  botCatalog=data;
  if(match?.bot&&isMatchActive())updateBoard();
}).catch(()=>{}):Promise.resolve();

function botDefinition(card){
  if(card?.id.startsWith("BOT/")){
    if(isAutoRules())return autoRuleDefinition(card);
    return {name:card.cx?"BotのCX":"Botの練習キャラ",type:card.cx?"climax":"character",
      stats:{level:0,cost:0,power:2500,soul:1},traits:[],keywords:[]};
  }
  if(card){
    const exact=findBotCard(card.id);
    if(exact?.catalogOnly){
      const reprint=findBotCard(botRulesNumber(card.id));
      if(reprint&&!reprint.catalogOnly&&reprint.name===exact.name)return reprint;
    }
    return exact;
  }
  return null;
}
const findBotCard=number=>botCatalog?WSFormalCards.find(botCatalog,number):undefined;
function botRulesNumber(id){
  if(typeof id!=="string")return id;
  if(/^OS1[01]\/R1[01]-P/i.test(id))return findBotCard(id)?.reprintOf??id;
  return id.replace(/^SFN\/S108-(?=\d)/i,"SFN/S128-");
}
const sameBotCardNumber=(left,right)=>CardCatalog.sameCardNumber(botRulesNumber(left),botRulesNumber(right),findBotCard);
function botCardInfo(card){
  const def=botDefinition(card);
  if(!def)return cardCatalog[card.id]||null;
  return {name:def.name??card.id,level:def.stats?.level,power:def.stats?.power,cost:def.stats?.cost};
}
function botCardDetails(card){
  if(!match?.bot)return null;
  const def=botDefinition(card);
  if(!def?.abilityText)return null;
  const {level,cost,power,soul}=def.stats;
  const type={character:"キャラ",event:"イベント",climax:"CX"}[def.type];
  const color={red:"赤",blue:"青"}[def.color]??def.color;
  const stats=[color,type,level==null?null:"Lv"+level,cost==null||def.type==="climax"?null:"コスト"+cost,
    power==null?null:"パワー"+power,soul==null?null:"ソウル"+soul,"トリガー "+(def.triggers?.join("・")||"なし")];
  return {name:def.name,shortName:def.name.replace(/^仮(?:キャラ|イベント|CX) /,""),
    stats:stats.filter(Boolean).join(" ／ "),abilityText:def.abilityText};
}
const practiceCardMarks={
  "101":"⚔","102":"⚑","103":"◎","104":"↶","105":"⌂","106":"◆","107":"Ⅱ","108":"↟","109":"✦","110":"⇅",
  "111":"⌕","112":"↑","113":"⇄","114":"⬟","115":"∞","116":"⚡","117":"▤","118":"↔","119":"♛","120":"⛨"
};
function appendPracticeCardFace(parent,card){
  const detail=botCardDetails(card);
  if(!detail)return false;
  const def=botDefinition(card);
  const number=card.id.slice(-3);
  const face=document.createElement("span");
  face.className="practice-card-face";
  face.dataset.color=def.color;
  face.dataset.cardNumber=number;
  face.setAttribute("role","img");
  face.setAttribute("aria-label",detail.name+" ／ "+detail.stats);
  const rank=document.createElement("span"),mark=document.createElement("span"),code=document.createElement("span");
  rank.className="practice-face-rank";rank.textContent=def.type==="climax"?"CX":def.type==="event"?"E"+def.stats.level:"L"+def.stats.level;
  mark.className="practice-face-mark";mark.textContent=practiceCardMarks[number];
  code.className="practice-face-code";code.textContent=number;
  face.append(rank,mark,code);
  parent.append(face);
  return true;
}
function appendBotCardDetails(parent,detail){
  const box=document.createElement("span");
  box.className="practice-card-detail";
  const stats=document.createElement("span");
  stats.className="practice-card-stats";
  stats.textContent=detail.stats;
  box.append(stats);
  for(const line of detail.abilityText){
    const text=document.createElement("span");
    text.className="practice-card-effect";
    text.textContent=line;
    box.append(text);
  }
  parent.append(box);
}
function botMove(board,from,index,to,position="top",{faceUp=!["deck","stock"].includes(to)}={}){
  if(isStageZone(from)&&(to==="memory"||to==="hand")&&sfnActive(board[from][index],"cpkLock"))return null;
  if(from!==to&&isStageZone(from)&&isStageZone(to)&&!oshiCanMove(board[from][index]))return null;
  const card=board[from].splice(index,1)[0];
  if(card&&from==="level"&&to!=="level"){delete card.azlLevelCount;delete card.azlLevelUntil}
  if(!card)return null;
  card.faceUp=faceUp;
  if(isStageZone(from)&&!isStageZone(to)){
    card.orientation=0;
    for(const marker of card.markers??[]){
      marker.card.faceUp=true;board[botMarkerExitZone(marker)].push(marker.card);
    }
    delete card.markers;
  }
  autoRuleStageChange(card,from,to,players.indexOf(board));
  if(position==="bottom")board[to].unshift(card);
  else board[to].push(card);
  recordBotMovement(players.indexOf(board),card,from,to);
  return card;
}
function prepareBotScenario(board){
  const isId=id=>c=>WSFormalCards.find(botCatalog,c.id)?.cardNumber===id;
  function place(predicate,to){
    const i=board.deck.findIndex(predicate);
    if(i<0)return false;
    botMove(board,"deck",i,to);
    return true;
  }
  const firen=isId("STS/W140-002"),song=isId("STS/W140-031");
  const other=card=>{
    const definition=botDefinition(card);
    return !firen(card)&&definition?.type==="character"&&definition.traits?.some(trait=>trait==="巡遊者"||trait==="魔王");
  };
  if(!place(firen,"hand")||!place(firen,"waiting")||!place(song,"hand")||!place(song,"deck")||
     !place(other,"back0")||!place(other,"waiting"))return false;
  const top=board.deck.pop();
  for(const zone of ["hand","level"])botMove(board,"deck",0,zone);
  board.deck.push(top);
  return true;
}

function startBotMatch(deck,scenario,editedOpponent,{solo=false}={}){
  if(!isDeckSetup())return;
  if(onlineMatch?.active()){message("オンラインルームを退出してから開始してください");return}
  const rules=isAutoRules(scenario);
  const redBlue=isDeckMirror(scenario);
  const custom=scenario===stellaCustomScenario;
  if(custom&&!editedOpponent)return;
  if(custom&&[deck,editedOpponent].some(entry=>entry?.cards.some(card=>botDefinition(card)?.catalogOnly))){
    message("Bot未対応のカードが含まれています");
    return;
  }
  const mirrorDeck=custom?deck:scenario===stellaScenario?stellaDeck:redBlueDeck;
  if(isStellaDeck(scenario)&&!botCatalog){message("カードデータの読み込みをお待ちください");return}
  const opening=scenario==="opening"||redBlue;
  if(redBlue)deck=mirrorDeck;
  else if(rules)deck=Object.hasOwn(practiceTitles,scenario)?practiceDeck(botDeck,scenario):{...botDeck,title:"共通ルール確認用デッキ"};
  if(!deck){message("プレイヤー1の使用デッキを選択してください");return}
  if(!custom&&deck.cards.some(card=>/^AZL\/S(?:102|119|139)-/i.test(card.id))){
    message("アズールレーンのBot戦は対応カードだけで組んだデッキをデッキ作成・管理から選んでください");
    return;
  }
  if(!custom&&deck.cards.some(card=>/^CPK\//i.test(card.id))){
    message("超かぐや姫！でBot戦をする場合は、対応カードだけで組んだデッキをデッキ作成・管理から選んでください");
    return;
  }
  if(!rules&&!Object.hasOwn(botScenarioNames,scenario))return;
  const opponentDeck=custom?editedOpponent:redBlue?mirrorDeck:scenario===bondScenario?practiceDeckWithSpecimens(botDeck,botDeck.title,[["109",1]],["001"]):
    scenario===backupScenario?practiceDeckWithSpecimens(botDeck,botDeck.title,[["120",1]],["009"]):botDeck;
  for(const [p,entry] of [deck,opponentDeck].entries()){
    const issues=WSDeckRestrictions.violations(entry.cards,findBotCard);
    if(issues.length){
      message((solo?"プレイヤー"+(p+1):p===0?"自分":"Bot")+"のデッキが使用制限に抵触しています。"+issues.map(issue=>issue.message).join(" ／ "));
      return;
    }
  }
  const boards=[buildMatchBoard(deck,0),buildMatchBoard(opponentDeck,1)];
  const [own,opponent]=boards;
  if(redBlue){
    for(const board of boards){
      shuffle(board.deck);
      for(let i=0;i<5;i++)botMove(board,"deck",board.deck.length-1,"hand");
    }
  }else if(rules){prepareAutoRuleBoards(boards,scenario);}
  else if(scenario==="firen"){
    if(!botCatalog){message("カードデータの読み込みをお待ちください");return}
    if(!prepareBotScenario(own)){
      message("フィレン2枚、凱旋歌2枚と、フィレン以外の登録済み《巡遊者》か《魔王》のキャラ2枚が必要です");
      return;
    }
  }else{
    shuffle(own.deck);
    for(let i=0;i<5;i++)botMove(own,"deck",own.deck.length-1,"hand");
  }
  if(!rules){
    // Five level-zero practice characters form the bot's starting hand.
    for(let i=0;i<5;i++)botMove(opponent,"deck",0,"hand");
    if(scenario==="front"||scenario==="firen")botMove(opponent,"hand",0,"front0");
    else if(scenario==="open")botMove(opponent,"hand",0,"front1");
    if(scenario==="opening")shuffle(opponent.deck);
    else{
      const climaxes=opponent.deck.filter(card=>card.cx);
      opponent.deck=opponent.deck.filter(card=>!card.cx);
      climaxes.forEach((card,i)=>opponent.deck.splice(i*5,0,card));
    }
    if(scenario!=="opening"){
      const first=opponent.deck.findIndex(c=>c.cx===(scenario==="front"));
      botMove(opponent,"deck",first,"deck");
    }
  }
  const firstPlayer=solo?randomIndex(2):0;
  const snapshot={version:1,phase:opening?"mulligan":"active",screen:opening?"mulligan":"battle",
    side:0,firstPlayer,mulliganPlayer:0,openingHandDealt:true,decks:[deck,opponentDeck],players:boards,result:null,
    turn:{player:firstPlayer,number:opening?1:rules?3:1,phase:opening?"stand":"main",drawPending:false},bot:{scenario,...(solo?{solo:true}:{}),uses:{},...(rules?{log:[redBlue?mirrorDeck.title+"・初手から開始":scenario===backupScenario?"赤Lv3を前列①にプレイできます。青Lv2の助太刀は相手のフロントアタック時に使えます":scenario===waitingScenario?"青Lv0を控え室へ移動して誘発を確認。赤Lv0を出すと公開と任意ドローを順に試せます":scenario===bondScenario?"赤Lv0を出すと絆で控え室の赤Lv1を回収できます。青Lv2を前列①に出すと相手のLv3にアタックできます":scenario===stockScenario?"赤Lv3は控え室のCXが2枚以下ならLv2で登場できます。青のイベントで相手のストックを入れ替えられます":scenario===entryScenario?"手札の青Lv0で山札調整とCX回収、赤Lv0でクロックサーチを確認できます":scenario===levelThreeScenario?"青Lv3を前列①に出し、ゲートCXを置いてアタックできます":scenario===levelTwoScenario?"手札のLv2を後列①に置き、前のLv0とLv1のパワーを確認できます":scenario===levelOneScenario?"赤はレベル置場、青はクロックにあります。手札のLv1とカムバックCXをプレイできます":scenario===practiceScenario?"後列の「仮キャラ 集中」をタップ。2枚引くと続くトリガーで両方の仮CXを確認できます":"手札の仮キャラをタップしてプレイ"]}:{})}};
  if(!writeMatch(snapshot))return;
  match=snapshot;players=boards;side=0;selected=null;mulliganSelection=new Set();
  showMatchScreen();
  if(!rules)botMessage("");
  message(solo?"1人回しを開始しました":"Bot戦を開始しました");
}

function botEffectCard(card,knownOwner){
  const def=botDefinition(card);
  const owner=card.id.startsWith("OS10/")?players.findIndex(board=>stellaStageSlot(board,card)):-1;
  const traits=owner>=0?navelTraits(owner,card,def?.traits):def?.traits??null;
  const type=def?.type??(card.cx?"climax":null);
  const level=card.botLevel??def?.stats?.level??null;
  const cxOwner=type==="climax"?(knownOwner??players.findIndex((board,index)=>autoRuleLuminaliaCount(index)>0&&
    zones.some(zone=>board[zone].some(entry=>entry.uid===card.uid)))):-1;
  const memoryLevel=cxOwner>=0?autoRuleLuminaliaCount(cxOwner):0;
  const currentLevel=level==null?null:level+Number(sfnActive(card,"sakuraLevel"))-
    (mjsIs(card,"T17")&&players.some(board=>stellaStageSlot(board,card))?3:0);
  const keywords=def?.keywords??[];
  const extraKeywords=[];
  if(sfnActive(card,"cpkProtect"))extraKeywords.push("相手の効果に選ばれない");
  if((knownOwner==null?[0,1]:[knownOwner]).some(p=>paletteMiuProtected(p,card)||paletteMiuMemoryProtected(p,card)))extraKeywords.push("相手の効果に選ばれない");
  if(fullProtected(card))extraKeywords.push("相手の効果に選ばれない");
  if(!keywords.includes("ましろ色")&&paletteMemoryLinkName(card)){
    const linkOwner=knownOwner??players.findIndex(board=>zones.some(zone=>board[zone].some(entry=>entry.uid===card.uid)));
    if(linkOwner>=0&&paletteMashiroMemory(linkOwner))extraKeywords.push("リンク","ましろ色");
  }
  return {uid:card.uid,cardNumber:card.id,faceUp:card.faceUp,orientation:card.orientation,name:def?.name??null,additionalName:paletteAdditionalName(card),type,
    level:memoryLevel||currentLevel,cost:def?.stats?.cost??null,power:card.botPower??def?.stats?.power??null,
    soul:card.botSoul??def?.stats?.soul??null,turnLevelBonus:card.turnLevelBonus??0,
    traits:paletteTraits(card,sfnActive(card,"sakuraMonster")?[...new Set([...(traits??[]),"怪獣"])]:traits,knownOwner),keywords:extraKeywords.length?[...new Set([...keywords,...extraKeywords])]:def?.keywords??null,allTags:def?.allTags??false,markers:card.markers??[],gainedAbilities:card.gainedAbilities??[]};
}
function botEffectBoard(p){
  const result=WSEffects.emptyBoard();
  for(const [label,owner] of [["self",p],["opponent",1-p]]){
    const board=players[owner];
    for(const zone of Object.keys(result[label])){
      result[label][zone]=zone==="stage"?botSlots.flatMap(slot=>board[slot].map(card=>({
        ...botEffectCard(card,owner),row:slot.startsWith("front")?"front":"back",faceUp:card.faceUp
      }))):board[zone].map(card=>botEffectCard(card,owner));
    }
  }
  return result;
}
function botApplyEffect(state,destinations,p){
  const board=players[p];
  const all=new Map(zones.flatMap(zone=>board[zone].map(card=>[card.uid,{card,zone}])));
  const slots=new Map();
  for(const entry of state.self.stage){
    const old=all.get(entry.uid);
    if(old&&isStageZone(old.zone))slots.set(entry.uid,old.zone);
  }
  for(const entry of state.self.stage){
    if(!slots.has(entry.uid)){
      const open=destinations.get(entry.uid);
      if(!open||[...slots.values()].includes(open))return false;
      slots.set(entry.uid,open);
    }
  }
  const next=Object.fromEntries(zones.map(zone=>[zone,[]]));
  const releasedMarkers={waiting:[],memory:[]};
  const moves=[];
  const cxMemoryLevel=autoRuleLuminaliaCount(p);
  for(const [zone,cards] of Object.entries(state.self)){
    for(const entry of cards){
      const old=all.get(entry.uid);
      if(!old)return false;
      // The level from Luminalia applies only while it remains in memory.
      const botLevel=entry.type==="climax"&&cxMemoryLevel?old.card.botLevel:entry.level;
      const card={...old.card,botPower:entry.power,botSoul:entry.soul,botLevel,turnLevelBonus:entry.turnLevelBonus};
      if(zone==="stage"&&entry.gainedAbilities?.length)card.gainedAbilities=entry.gainedAbilities;
      else delete card.gainedAbilities;
      if(isAutoRules()){
        card.turnPowerBonus=(card.turnPowerBonus??0)+(entry.power??0)-(autoRuleStat(old.card,"power")??0);
        card.turnSoulBonus=(card.turnSoulBonus??0)+(entry.soul??0)-(autoRuleStat(old.card,"soul")??0);
      }
      if(zone!=="stage"&&isStageZone(old.zone)){
        card.orientation=0;
        for(const marker of card.markers??[])releasedMarkers[botMarkerExitZone(marker)].push({...marker.card,faceUp:true});
        delete card.markers;
      }
      const target=zone==="stage"?slots.get(entry.uid):zone;
      if(old.zone!==target){
        card.faceUp=!["deck","stock"].includes(target);
        autoRuleStageChange(card,old.zone,target,p);
        moves.push([card,old.zone,target]);
      }
      next[target].push(card);
    }
  }
  for(const [zone,cards] of Object.entries(releasedMarkers))next[zone].push(...cards);
  Object.assign(board,next);
  for(const [card,from,to] of moves)recordBotMovement(p,card,from,to);
  return true;
}
const paletteAlly=card=>card.id.startsWith("OS14/")&&sfnCharacter(card);
const paletteIs=(card,number)=>card.id.startsWith("OS14/")&&sameBotCardNumber(card.id,"OS14/R14-"+number);
const paletteOthers=(p,source)=>stellaStage(p).filter(card=>card.uid!==source.uid&&paletteAlly(card));
function paletteMiuProtected(p,card){
  return paletteIs(card,"044")&&Boolean(stellaStageSlot(players[p],card))&&stellaStage(p).every(paletteAlly);
}
function paletteMiuMemoryProtected(p,card){
  return sfnNamed(card,"みう")&&Boolean(stellaStageSlot(players[p],card))&&paletteMashiroMemory(p)&&
    stellaStage(p).some(source=>source.uid!==card.uid&&paletteMarked(source,"054"));
}
function palettePower(p,card){
  if(!stellaStageSlot(players[p],card))return 0;
  const stage=stellaStage(p);
  if(!stage.some(source=>source.id.startsWith("OS14/")))return 0;
  const partner=palettePartnerPower(p,card,stage)+paletteCommonPower(p,card,stage);
  if(paletteIs(card,"001"))return partner+(paletteOthers(p,card).length>=1?1500:0);
  if(paletteIs(card,"002"))return partner+(paletteOthers(p,card).length>=2?3000:0);
  if(paletteIs(card,"043"))return partner+(match.turn.player===p?3000:0);
  return (paletteMiuProtected(p,card)?2500:0)+partner;
}
function paletteAiriLinkedCombo(p,done){
  const board=players[p];
  const candidates=board.waiting.filter(card=>sfnCharacter(card)&&botDefinition(card).triggers?.includes("ソウル"));
  stellaChoose(p,"手札かストックに置くキャラ",candidates,card=>{
    if(!card){done();return}
    sfnChoice(p,"選んだカードの行き先",["hand","stock"].map(zone=>[labels[zone]+"へ",()=>{
      stellaMove(board,"waiting",card,zone);
      done();
    }]),done);
  },{optional:true});
}
function paletteSakunoReverseActions(p,target){
  return paletteOthers(p,target).filter(card=>paletteIs(card,"074")&&!sfnActive(card,"paletteSakunoLoot")&&
    paletteOthers(p,card).length>=2).flatMap(card=>{
    sfnApply(card,"paletteSakunoLoot");
    return botTriggeredActions(p,card,"on_palette_ally_reverse");
  });
}
function paletteAiriCanRun(p,card){
  const slot=stellaStageSlot(players[p],card);
  return slot?.startsWith("front")&&players[1-p][autoRuleOpposite(slot)].some(sfnCharacter)&&
    botSlots.slice(0,3).some(front=>!players[p][front].length);
}
function paletteAiriRun(p,card,done){
  if(!paletteAiriCanRun(p,card)){done();return}
  const targets=botSlots.slice(0,3);
  if(isBotControlled(p))targets.sort((a,b)=>Number(players[0][autoRuleOpposite(a)].length>0)-Number(players[0][autoRuleOpposite(b)].length>0));
  navelRun(p,card,targets,done);
}
function paletteKonamiComboReady(p){
  const colors=paletteStageColors(p);
  return colors.size>=4&&players[p].cx.some(card=>sameBotCardNumber(card.id,"OS14/R14-039"));
}
function paletteKonamiCombo(p,source,done){
  if(!paletteKonamiComboReady(p)){done();return}
  sfnPay(p,"2ストックと手札1枚を払う",2,1,()=>true,()=>frierenMill(p,5,false,milled=>{
    function resolveHits(left){
      if(!left||players[1-p].level.length>=4){done();return}
      botAbilityDamage(1-p,2,()=>{
        autoRuleAddTurnStat(source,"power",2500);
        resolveHits(left-1);
      },source);
    }
    resolveHits(milled.filter(card=>card.cx).length);
  }),done);
}
function paletteSanaClockSearch(p,done){
  const board=players[p];
  if(!board.deck.length&&!board.waiting.length){done();return}
  sfnPay(p,"1ストックと山札の上1枚をクロックへ",1,0,()=>true,()=>
    botRevealTop(p,top=>{top.faceUp=true;board.clock.push(top)},found=>{
      if(!found||board.level.length>=4){done();return}
      frierenSearch(p,"レベル1以下のキャラか「ましろ色シンフォニー」を選ぶ",card=>
        sfnCharacter(card)&&stellaLevel(card)<=1||paletteIs(card,"097"),done);
    }),done);
}
function paletteMiushinHealActions(owner,source){
  const granted=source.gainedAbilities??[];
  const heals=granted.filter(id=>id==="palette-miushin-heal");
  if(!heals.length)return [];
  source.gainedAbilities=granted.filter(id=>id!=="palette-miushin-heal");
  return heals.map(()=>({label:stellaName(source)+"・キャンセル時回復",run:next=>
    stellaHealOnPlay(owner,source,next)}));
}
function paletteSakunoBurn(p,source,done,attackNumber){
  const options=[["相手に1ダメージ",()=>botAbilityDamage(1-p,1,done,source)],
    [attackNumber===4?"相手に2ダメージ":"4回目のアタック用の効果を選ぶ",()=>attackNumber===4?
      botAbilityDamage(1-p,2,done,source):done()]];
  if(isBotControlled(p)&&attackNumber===4)options.reverse();
  sfnChoice(p,"まだ色の決まってない二人",options,done);
}
function botStats(p,card){
  const original=botEffectCard(card);
  let {power,soul}=original;
  const own=players[p];
  if(isAutoRules()){
    const bonus=autoRuleBuff(p,card);
    if(power!=null)power+=bonus.power;
    if(soul!=null)soul+=bonus.soul;
  }else if(own.cx.length&&botCatalog){
    const bonus=WSEffects.continuousModifiers(botEffectBoard(p),"self",findBotCard).find(entry=>entry.uid===card.uid);
    if(bonus){power=bonus.power;soul=bonus.soul;}
  }
  if(!isAutoRules()&&power!=null&&botDefinition(card)?.effects?.some(effect=>effect.timing==="on_stage"&&effect.type==="continuous")){
    power+=WSEffects.continuousStatBonus(botEffectBoard(p),original,"on_stage","power",findBotCard);
  }
  if(match.turn?.player===p&&power!=null){
    const effect=botDefinition(card)?.effects?.find(item=>item.timing==="own_turn"&&item.type==="continuous");
    const key=effect?.steps?.find(step=>step.handler==="selectCards")?.params.as;
    if(key){
      const result=WSEffects.run(effect,botEffectBoard(p),{sourceUid:card.uid,[key]:[card.uid]},findBotCard);
      if(result.status==="success"){
        const modified=result.state.self.stage.find(entry=>entry.uid===card.uid);
        if(modified)power+=modified.power-original.power;
      }
    }
  }
  if(power!=null)power+=autoRuleCeliaInvitingPower(p,card)+stellaPower(p,card)+frierenPower(p,card)+oshiPower(p,card)+personaPower(p,card)+sbyPower(p,card)+lilyPower(p,card)+navelPower(p,card)+purplePower(p,card)+sakuraPower(p,card)+prdPower(p,card)+thpPower(p,card)+gbfPower(p,card)+mjsPower(p,card)+palettePower(p,card);
  if(isAutoRules()){
    if(power!=null)power+=frierenExpansionPower(p,card)+cpkPower(p,card)+rrgPower(p,card)+azlPower(p,card)+azlFleetPower(p,card)+azrPower(p,card);
    if(soul!=null)soul+=(rrgIs(card,86)?fullCount(p,87):0)+frierenExpansionSoul(p,card)+azrSoul(p,card)+oshiOpposingSoul(p,card)+navelSoul(p,card)+purpleOpposingSoul(p,card)+sakuraSoul(p,card)+mjsSoul(p,card)+paletteCommonSoul(p,card)+(sfnActive(card,"lilyShenlinGift")?card.lilyShenlinGifts??0:0);
  }
  return {power,soul};
}

function botMarkerAbility(card,timing){
  return botDefinition(card)?.effects?.find(effect=>effect.timing===timing);
}
function botMarkerExitZone(marker){
  return (match?.bot||marker.card.id?.startsWith("RRG/"))&&botMarkerAbility(marker.card,"leave_marker")?"memory":"waiting";
}
function botResolveRecall(p,entrant,done){
  const board=players[p];
  const current=botSlots.flatMap(slot=>board[slot]).find(card=>card.uid===entrant.uid);
  if(!current||botDefinition(current)?.type!=="character"||current.markers?.length){done();return}
  const choices=board.memory.filter(card=>botMarkerAbility(card,"own_character_enter_stage"));
  if(!choices.length){done();return}
  function attach(card){
    const index=board.memory.findIndex(entry=>entry.uid===card.uid);
    if(index>=0&&!current.markers?.length){
      const [marker]=board.memory.splice(index,1);
      marker.faceUp=true;
      current.markers=[{card:marker,faceUp:true}];
    }
    done();
  }
  if(isBotControlled(p)){attach(choices[0]);return}
  const body=showResolution("回想・登場したキャラの下に置く",[current]);
  choices.forEach((card,index)=>effectCardButton(body,card,"思い出の"+(index+1)+"枚目をマーカーにする",()=>{
    closeResolution();attach(card);
  }));
  deckButton(body,"マーカーにしない",()=>{closeResolution();done()});
}
function botActionLocation(p,card){
  if(!card)return "";
  const board=players[p];
  const slot=stellaStageSlot(board,card);
  if(slot)return labels[slot]+rrgMarkerLabel(card);
  for(const zone of ["waiting","memory","clock","level","cx","stock","hand"]){
    const index=board[zone].findIndex(entry=>entry.uid===card.uid);
    if(index>=0)return labels[zone]+(zone==="cx"?"":" "+(index+1)+"枚目");
  }
  for(const slot of botSlots){
    const markers=board[slot].at(-1)?.markers??[];
    const index=markers.findIndex(marker=>marker.card.uid===card.uid);
    if(index>=0)return labels[slot]+"のマーカー "+(index+1)+"枚目";
  }
  return "";
}
function botResolveTriggered(p,actions,done,collect){
  const pending=[...actions];
  function next(){
    if(collect)pending.push(...collect());
    if(!pending.length){done?.();return}
    function resolve(index){
      const [action]=pending.splice(index,1);
      action.run(next);
    }
    if(isBotControlled(p)||pending.every(action=>action===pending[0])){resolve(0);return}
    const body=showResolution(soloChoiceTitle(p,"次に解決する効果を選ぶ"),[]);
    for(const [index,action] of pending.entries()){
      const button=deckButton(body,(index+1)+"．"+action.label,()=>{
        closeResolution();resolve(index);
      });
      if(action.location){
        const location=document.createElement("small");
        location.className="trigger-source";
        location.textContent="発動元 "+action.location;
        button.append(location);
      }
    }
  }
  next();
}
function botStageEntry(p,card,from,done){
  if(from==="hand")card.stellaEntryTurn=match.turn.number;
  const timing={hand:"from_hand_to_stage",deck:"from_deck_to_stage",marker:"from_marker_to_stage",memory:"from_memory_to_stage"}[from];
  const actions=timing?botTriggeredActions(p,card,timing):[];
  if(from==="standby"||from==="combine")actions.push(...botTriggeredActions(p,card,"rrg_special_entry"));
  if(from==="hand"&&paletteMarkerColorAiri(p,card))actions.push({location:botActionLocation(p,card),
    label:stellaName(card)+"・控え室からマーカー",run:next=>paletteRareActions["palette-airi-memory-marker"](p,card,next)});
  if(from==="hand"&&mjsMagic(card))for(const source of stellaStage(p)){
    if(source!==card&&mjsIs(source,"T02"))actions.push(...botTriggeredActions(p,source,"mjs_ally_entry"));
  }
  if(from==="waiting"&&card.prdYuniFromChieru)actions.push(...botTriggeredActions(p,card,"prd_chieru_entry"));
  if(botDefinition(card)?.type==="character"&&!card.markers?.length&&
    players[p].memory.some(entry=>botMarkerAbility(entry,"own_character_enter_stage"))){
    if(players[p].memory.some(c=>c.id.startsWith("RRG/")&&stellaRecallCard(c)))actions.push(...rrgRecallActions(p,card));
    else actions.push({location:labels.memory,label:"回想・マーカーを置く",run:next=>botResolveRecall(p,card,next)});
  }
  botResolveTriggered(p,actions,done);
}
function botAttackTriggeredActions(p,attacker,context={}){
  const miushin=(attacker.gainedAbilities??[]).filter(id=>id==="palette-miushin-reveal").map(()=>({
    label:stellaName(attacker)+"・山札上を公開",
    run:done=>stellaRevealTop(p,top=>{
      if(top&&paletteAlly(top))stellaMove(players[p],"deck",top,"hand");
      resolveBoardRules(p,done);
    })
  }));

  const board=players[p];
  const actions=[...rrgAttackGifts(p,attacker,context),...frierenHimmelMemoryActions(p,attacker),...oshiRareAttackActions(p,attacker),...gbfAngelMarkers(p,attacker)];
  const firstStageCount=sfnActive(attacker,"oshiFirstStage")?attacker.oshiFirstStageCount:0;
  delete attacker.oshiFirstStageCount;
  delete attacker.frierenUntil?.oshiFirstStage;
  for(let i=0;i<firstStageCount;i++)actions.push({
    location:botActionLocation(p,attacker),label:"ファーストステージ・3ダメージ",
    run:done=>stellaConfirm(p,"相手に3ダメージを与える？",use=>
      use?botAbilityDamage(1-p,3,done,attacker):done())
  });
  if(oshiAlly(attacker))for(const ruby of oshiFrontRuby(p))actions.push({
    location:botActionLocation(p,ruby),label:stellaName(ruby)+"・山札上を確認",run:next=>oshiRubyTop(p,next)
  });
  if(["巡遊者","魔王"].some(trait=>matchesPracticeTrait(attacker,trait))){
    for(const marker of attacker.markers??[]){
      const effect=marker.faceUp&&botMarkerAbility(marker.card,"marker_host_attack");
      if(effect)actions.push({location:botActionLocation(p,marker.card),label:stellaName(marker.card)+"・"+effect.category,
        run:next=>stellaMarkerAttack(p,attacker,marker.card,next,context)});
    }
  }
  for(const slot of botSlots)for(const source of board[slot]){
    if(!source.faceUp||source.uid===attacker.uid)continue;
    const effect=botDefinition(source)?.effects?.find(entry=>entry.timing==="other_own_attack");
    if(!effect)continue;
    const key=source.uid+":"+effect.id;
    if((match.bot.uses[key]??0)>=effect.limit.perTurn)continue;
    actions.push({location:labels[slot],label:stellaName(source)+"・"+effect.category,run:next=>{
      const current=botSlots.flatMap(zone=>board[zone]).find(card=>card.uid===attacker.uid);
      if(!current){next();return}
      function apply(use){
        if(!use){next();return}
        match.bot.uses[key]=(match.bot.uses[key]??0)+1;
        current.botSoul=(current.botSoul??botDefinition(current)?.stats?.soul??1)-1;
        current.turnSoulBonus=(current.turnSoulBonus??0)-1;
        const top=board.deck.at(-1);
        if(!top){next();return}
        const info=botEffectCard(top);
        const stocked=info.type==="character"&&info.level!=null&&info.level<=0;
        function finish(){
          if(stocked)botMove(board,"deck",board.deck.length-1,"stock");
          resolveBoardRules(p,next);
        }
        if(isBotControlled(p)){
          autoRuleLog("山札の上を公開："+(info.name??info.cardNumber)+(stocked?"（ストックへ）":"（元に戻す）"));
          finish();return;
        }
        const body=showResolution(effect.category,[top]);
        deckButton(body,stocked?"ストックに置く":"元に戻す",()=>{closeResolution();finish()});
      }
      if(isBotControlled(p)){apply(board.stock.length<2&&(botStats(p,current).soul??0)>1);return}
      stellaConfirm(p,"魔王ちゃん・ソウル－1と山札上の公開を行う？",apply);
    }});
  }
  for(const id of attacker.gainedAbilities??[]){
    if(id==="cpk-double")actions.push({label:"雷・トリガーチェック2回",run:next=>navelDouble(p,attacker,next,context)});
  }
  return [...miushin,...actions];
}
function botTriggeredActions(p,card,timing,context={}){
  const effects=botDefinition(card)?.effects?.filter(item=>item.timing===timing&&item.type==="auto"
    &&(timing!=="on_own_climax_trigger"||item.id==="sfn-examiner-genau-trigger"||card.gainedAbilities?.includes(item.id))
    &&(!Object.hasOwn(rrgConditions,item.id)||rrgConditions[item.id](p,card,context))
    &&(!Object.hasOwn(azlConditions,item.id)||azlConditions[item.id](p,card,context))
    &&(!Object.hasOwn(cpkConditions,item.id)||cpkConditions[item.id](p,card,context))
    &&(!Object.hasOwn(paletteTriggeredConditions,item.id)||paletteTriggeredConditions[item.id](p,card,context))
    &&(!Object.hasOwn(paletteRareConditions,item.id)||paletteRareConditions[item.id](p,card,context))
    &&(!Object.hasOwn(paletteCommonConditions,item.id)||paletteCommonConditions[item.id](p,card,context))
    &&(item.id!=="palette-airi-run"||paletteAiriCanRun(p,card))
    &&(item.id!=="palette-konami-combo"||paletteKonamiComboReady(p))
    &&(item.id!=="palette-miushin-combo"||sfnFront(p,card)&&paletteOthers(p,card).length>0&&
      players[p].cx.some(cx=>paletteIs(cx,"070")))
    &&(item.id!=="palette-sakuno-restand"||card.stellaEntryTurn===match.turn.number&&!sfnActive(card,"paletteSakunoRestand"))
    &&(item.id!=="palette-sakuno-burn"||paletteOthers(p,card).length>0&&players[p].cx.some(cx=>paletteIs(cx,"098")))
    &&(item.id!=="palette-airi-linked-combo"||players[p].cx.some(cx=>paletteIs(cx,"017")))
    &&(item.id!=="palette-sana-encore-combo"||match.turn.player===p&&sfnFront(p,card)&&
      paletteOthers(p,card).length>0&&players[p].cx.some(cx=>paletteIs(cx,"071")))
    &&(!Object.hasOwn(frierenConditions,item.id)||frierenConditions[item.id](p,card))
    &&(item.id!=="t03-attack"||card.gainedAbilities?.includes("STS/W140-T03:loot"))
    &&(item.id!=="org-celia-combo"||autoRuleCeliaComboReady(p,card,players[p].cx.at(-1)))
    &&(item.id!=="org-celia-inviting-combo"||autoRuleCeliaInvitingReady(p,card)&&
      sameBotCardNumber(players[p].cx.at(-1)?.id??"","ORG/S01-010"))
    &&(item.id!=="org-celia-gentle-combo"||autoRuleCeliaGentleHasAlly(p,card))
    &&(!item.conditions?.length||WSEffects.triggerConditionsMet(item,botEffectBoard(p),
      {...context,sourceUid:card.uid},findBotCard)))??[];
  return effects.map(effect=>({location:context.sourceLocation??botActionLocation(p,card),label:stellaName(card)+"・"+(effect.category??effect.id),run:resume=>{
    if(Object.hasOwn(personaActions,effect.id))personaActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(stellaActions,effect.id))stellaActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(frierenActions,effect.id))frierenActions[effect.id](p,card,resume);
    else if(Object.hasOwn(frierenExpansionActions,effect.id))frierenExpansionActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(oshiActions,effect.id))oshiActions[effect.id](p,card,resume);
    else if(Object.hasOwn(oshiAdditionalActions,effect.id))oshiAdditionalActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(oshiTournamentActions,effect.id))oshiTournamentActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(sbyActions,effect.id))sbyActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(lilyActions,effect.id))lilyActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(navelActions,effect.id))navelActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(purpleActions,effect.id))purpleActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(sakuraActions,effect.id))sakuraActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(prdActions,effect.id))prdActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(gbfActions,effect.id))gbfActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(thpActions,effect.id))thpActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(rrgActions,effect.id))rrgActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(azlActions,effect.id))azlActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(cpkActions,effect.id))cpkActions[effect.id](p,card,resume,{...context,effectId:effect.id});
    else if(Object.hasOwn(mjsActions,effect.id))mjsActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(paletteCommonActions,effect.id))paletteCommonActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(paletteRareActions,effect.id))paletteRareActions[effect.id](p,card,resume,context);
    else if(Object.hasOwn(paletteActions,effect.id))paletteActions[effect.id](p,card,resume,context);
    else if(effect.id==="palette-airi-run")paletteAiriRun(p,card,resume);
    else if(effect.id==="palette-ange-reveal-salvage")sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>
      stellaRevealTop(p,top=>{
        if(!top){resume();return}
        stellaSalvage(p,entry=>sfnCharacter(entry)&&stellaLevel(entry)<=stellaLevel(top),resume);
      }),resume);
    else if(effect.id==="palette-ange-exit-salvage")sfnPay(p,"2ストックで同じOSのキャラを回収",2,0,()=>true,()=>
      stellaSalvage(p,paletteAlly,resume),resume);
    else if(effect.id==="palette-konami-heal")stellaHealOnPlay(p,card,resume);
    else if(effect.id==="palette-konami-combo")paletteKonamiCombo(p,card,resume);
    else if(effect.id==="palette-airi-linked-combo")paletteAiriLinkedCombo(p,resume);
    else if(effect.id==="palette-sana-entry")sfnLoot(p,2,2,()=>
      stellaConfirm(p,"山札の上から1枚をストックに置く？",use=>use?sfnStockTop(p,1,resume):resume()),resume);
    else if(effect.id==="palette-sana-encore-combo")sfnPay(p,"1ストックと同じOSのキャラを払う",1,1,paletteAlly,()=>
      botAbilityDamage(1-p,3,resume,card),resume);
    else if(effect.id==="palette-sakuno-ally-reverse")stellaConfirm(p,"1枚引いて手札を1枚捨てる？",use=>{
      if(use)stellaDraw(p,1,()=>stellaDiscard(p,resume));
      else resume();
    });
    else if(effect.id==="palette-sana-clock-search")paletteSanaClockSearch(p,resume);
    else if(effect.id==="palette-sana-reverse-pump")sfnBuffOne(p,paletteAlly,1500,resume);
    else if(effect.id==="palette-miushin-combo"){
      (card.gainedAbilities??=[]).push("palette-miushin-reveal","palette-miushin-heal");
      resume();
    }
    else if(effect.id==="palette-sakuno-restand"){
      sfnApply(card,"paletteSakunoRestand");
      frierenMill(p,1,false,([milled])=>{
        if(milled&&botTriggerIcons(p,milled).includes("ソウル")&&stellaStageSlot(players[p],card))card.orientation=0;
        resume();
      });
    }
    else if(effect.id==="palette-sakuno-burn")paletteSakunoBurn(p,card,resume,context.attackNumber);
    else if(effect.id==="palette-cx-stock-soul")autoRuleStockSoulCx(p,entry=>sfnCharacter(entry)&&stellaLevel(entry)<=1,resume);
    else if(effect.id==="org-celia-combo")autoRuleCeliaCombo(p,card,resume);
    else if(effect.id==="org-celia-inviting-marker")autoRuleCeliaInvitingMarker(p,card,resume);
    else if(effect.id==="org-celia-inviting-combo")autoRuleCeliaInvitingCombo(p,card,resume);
    else if(effect.id==="org-celia-resolve-look")stellaLookAndTake(p,3,entry=>stellaLevel(entry)>=1,false,(_taken,viewedCount)=>{
      if(viewedCount)stellaDiscard(p,resume);
      else resume();
    });
    else if(effect.id==="org-celia-resolve-cx-swap")sfnPay(p,"1ストックと手札のCXを払ってCXを回収",
      1,1,entry=>entry.cx,()=>stellaSalvage(p,entry=>entry.cx,resume),resume);
    else if(effect.id==="org-celia-gentle-combo")stellaLookAndTake(p,4,entry=>matchesPracticeTrait(entry,"オリジナル"),false,resume);
    else if(effect.reorderTop)autoRuleReorderTop(p,resume,effect.reorderTop==="upToTwo");
    else if(effect.clockSearchCost)autoRuleClockSearch(p,card,effect,resume);
    else if(effect.traitLoot)autoRuleTraitLoot(p,card,effect,resume);
    else botGuide(card,effect,(success,result)=>{
      const triggerChecks=success&&result?.log.find(step=>step.triggerChecks)?.triggerChecks;
      if(triggerChecks)context.setTriggerChecks?.(triggerChecks);
      if(success&&effect.lookTop){
        const {max,targetLabel,minLevel}=effect.lookTop;
        resolveBoardRules(p,()=>autoRuleLookTop(p,max,effect.category,targetLabel,candidate=>
          (botEffectCard(candidate).level??-1)>=minLevel,resume));
      }else if(success&&effect.drawAfterCost)autoRuleDrawAfterCost(p,effect.drawAfterCost,resume);
      else resume();
    },p,!effect.steps?.some(step=>["chooseBranch","lookAndOrderTop"].includes(step.handler)),context);
  }}));
}
function botDispatch(card,timing,done,p=0,context={}){
  const actions=botTriggeredActions(p,card,timing,context);
  if(timing==="on_attack")actions.push(...botAttackTriggeredActions(p,card,context));
  botResolveTriggered(p,actions,done);
}
function botTriggerIcons(p,card){
  const definition=botDefinition(card),base=frierenExpansionChoiceIcons(p,card,definition?.triggers??[]);
  const granted=["002","003","009","053","078","093"].some(n=>purpleIs(card,n))&&
    stellaStage(p).some(c=>c!==card&&sfnActive(c,"purpleRulerShot"));
  const icons=granted?[...base,"ショット"]:[...base];
  if(paletteIs(card,"017"))for(const source of stellaStage(p)){
    if(paletteIs(source,"013"))icons.push("ソウル");
  }
  if(paletteIs(card,"045")&&players[p].cx.some(cx=>botDefinition(cx)?.triggers?.includes("カムバック"))){
    for(const source of stellaStage(p))if(source!==card&&paletteIs(source,"064"))icons.push("カムバック");
  }
  if(navelIs(card,"072"))for(const c of stellaStage(p).filter(ally=>navelIs(ally,"067")))icons.push("ソウル");
  if(sbyIs(card,"W136-009")&&players[p].cx.some(cx=>sbyChoiceCx(p,cx)))return [...icons,"チョイス"];
  if(definition?.type!=="climax"||!icons.includes("トレジャー"))return icons;
  const sources=botSlots.flatMap(slot=>players[p][slot]).filter(entry=>entry.faceUp&&
    sameBotCardNumber(entry.id,"STS/W140-019"));
  return sources.length===1?[...icons,"風"]:icons;
}
function botResolveWind(p,done){
  const rival=players[1-p];
  const targets=botSlots.flatMap(slot=>rival[slot].map(card=>({slot,card}))).filter(({card})=>
    card.faceUp&&!card.cx&&!navelProtectedMeryl(1-p,card)&&!paletteMiuProtected(1-p,card)&&!paletteMiuMemoryProtected(1-p,card)&&!["event","climax"].includes(botDefinition(card)?.type)&&
    !botDefinition(card)?.keywords?.includes("相手の効果に選ばれない"));
  if(!targets.length){done();return}
  function bounce({slot,card}){
    const index=rival[slot].findIndex(entry=>entry.uid===card.uid);
    if(index>=0)botMove(rival,slot,index,"hand");
    done();
  }
  if(isBotControlled(p)){bounce(targets[0]);return}
  const body=showResolution("風・相手のキャラを手札に戻す",[]);
  for(const target of targets)effectCardButton(body,target.card,labels[target.slot]+"の"+(botCardInfo(target.card)?.name??target.card.id),()=>{
    closeResolution();bounce(target);
  });
  deckButton(body,"戻さない",()=>{closeResolution();done()});
}
function botRecoverTrigger(p,title,eligible,done,onPick){
  const board=players[p];
  const candidates=autoRuleBotOrderOpening(p,board.waiting.filter(eligible));
  stellaChoose(p,title,candidates,card=>{
    if(card&&stellaMove(board,"waiting",card,"hand"))onPick?.(card);
    done();
  },{optional:true});
}

function botTriggerReveal(p,title,max,done,choose){
  const board=players[p];
  sfnNumber(p,title+"・公開する枚数",Math.min(max,board.deck.length),count=>{
    const cards=count?board.deck.slice(-count).reverse():[];
    stellaShow(p,title+"・公開した山札",cards,()=>{
      if(cards.length)choose(cards,()=>resolveBoardRules(p,done));
      else done();
    });
  },done);
}

// The context owns the revealed card until a trigger moves it or it goes to stock.
function botResolveTriggerIcon(p,icon,context,done){
  const board=players[p];
  const costZero=card=>sfnCharacter(card)&&botEffectCard(card).cost===0;
  switch(icon){
    case "ソウル":{
      const source=context.attacker();
      if(source)autoRuleAddTurnStat(source,"soul",1);
      done();return;
    }
    case "ショット":{
      const source=context.attacker();
      if(source)source.pendingShotTriggers=(source.pendingShotTriggers??0)+1;
      done();return;
    }
    case "風":
    case "リターン":
      botResolveWind(p,done);return;
    case "スタンバイ":
      oshiStandby(p,done);return;
    case "チョイス":
      frierenChoiceTrigger(p,done);return;
    case "カムバック":
      botRecoverTrigger(p,"カムバック・控え室から手札に戻すキャラ",sfnCharacter,done,card=>context.azrRecovered=card);return;
    case "ゲート":
      botRecoverTrigger(p,"ゲート・控え室から手札に戻すカード",c=>c.cx||frierenIs(c,"S136-095"),done);return;
    case "プール":
      stellaConfirm(p,"山札の上を1枚ストックに置く？",use=>use?sfnStockTop(p,1,done):done());return;
    case "ドロー":
      stellaConfirm(p,"ドローのトリガーで1枚引く？",use=>use?stellaDraw(p,1,done):done());return;
    case "トレジャー":{
      context.moveTrigger("hand");
      if(isBotControlled(p)){sfnStockTop(p,1,done);return}
      const body=showResolution("トレジャー・山札の上をストックに置く？",context.trigger?[context.trigger]:[]);
      if(board.deck.length)deckButton(body,"ストックに置く",()=>{closeResolution();sfnStockTop(p,1,done)});
      deckButton(body,"ストックに置かない",()=>{closeResolution();done()});
      return;
    }
    case "チャンス":
      context.moveTrigger("waiting");
      resolveBoardRules(p,()=>botTriggerReveal(p,"チャンス",2,done,(cards,next)=>{
        stellaChoose(p,"チャンス・ストックに置くカード",cards,pick=>{
          for(const card of cards)stellaMove(board,"deck",card,card===pick?"stock":"hand");
          next();
        });
      }));return;
    case "ディスカバリー":
      botTriggerReveal(p,"ディスカバリー",3,done,(cards,next)=>{
        const candidates=autoRuleBotOrderOpening(p,cards.filter(sfnCharacter));
        stellaChoose(p,"手札に加えるキャラ",candidates,pick=>{
          for(const card of cards)stellaMove(board,"deck",card,card===pick?"hand":"waiting");
          next();
        },{optional:true});
      });return;
    case "フォーカス":{
      const hasLuminalia=autoRuleLuminaliaCount(p)>0;
      botRecoverTrigger(p,"フォーカス・控え室から手札に戻すカード",c=>sfnEvent(c)||costZero(c)||
        hasLuminalia&&sameBotCardNumber(c.id,"ORG/S01-002"),done);
      return;
    }
    case "リカバリー":{
      const actions=[];
      if(board.clock.length)actions.push(["クロックの一番下を控え室へ",()=>{
        botMove(board,"clock",0,"waiting");done();
      }]);
      if(board.waiting.some(costZero))actions.push(["コスト0以下のキャラを手札へ",()=>
        botRecoverTrigger(p,"リカバリー・控え室から手札に戻すキャラ",costZero,done)]);
      sfnChoice(p,"リカバリー・行う効果を選ぶ",actions,done,{optional:true});
      return;
    }
    default:done();
  }
}

function botResolveTriggerIcons(p,trigger,done,{attacker=()=>null,icons=botTriggerIcons(p,trigger),recovered=[]}={}){
  const board=players[p];
  let inResolution=true;
  const context={trigger,attacker,moveTrigger(to){
    if(!inResolution)return;
    inResolution=false;
    trigger.faceUp=to!=="stock";
    board[to].push(trigger);
  }};
  const passive=icons.filter(icon=>icon==="ソウル");
  const choices=icons.filter(icon=>icon!=="ソウル");
  for(const icon of passive)botResolveTriggerIcon(p,icon,context,()=>{});

  const definition=botDefinition(trigger);
  // Existing guided salvage definitions specify their own targeting and UI.
  const effect=definition?.effects?.find(item=>item.type==="trigger"&&item.timing==="on_trigger"&&item.steps?.length);
  const programmedTreasure=effect?.steps.some(step=>step.handler==="treasureTrigger");
  const programmedIcon=programmedTreasure?"トレジャー":effect?.steps.some(step=>step.handler==="selectCards")&&
    choices.find(icon=>icon==="カムバック"||icon==="ゲート");
  let usedProgram=false;

  function finish(){
    context.moveTrigger("stock");
    if(context.azrRecovered)recovered.push(context.azrRecovered);
    resolveBoardRules(p,done);
  }
  function next(remaining){
    if(!remaining.length){finish();return}
    const resolveAt=index=>{
      const rest=remaining.slice();
      const [icon]=rest.splice(index,1);
      const advance=()=>next(rest);
      // The Frieren spell is also a legal Gate target for any title.
      const extraGateTarget=icon==="ゲート"&&board.waiting.some(c=>frierenIs(c,"S136-095"));
      if(!usedProgram&&icon===programmedIcon&&!extraGateTarget&&(!programmedTreasure||inResolution)){
        usedProgram=true;
        if(programmedTreasure)context.moveTrigger("waiting");
        botGuide(trigger,effect,success=>{
          if(programmedTreasure&&!success)stellaMove(board,"waiting",trigger,"hand");
          resolveBoardRules(p,advance);
        },p);
      }else botResolveTriggerIcon(p,icon,context,advance);
    };
    if(isBotControlled(p)||remaining.every(icon=>icon===remaining[0])){
      const wind=remaining.indexOf("風");
      resolveAt(isBotControlled(p)&&wind>=0?wind:0);
      return;
    }
    const treasureWind=remaining.length===2&&remaining.includes("風")&&remaining.includes("トレジャー");
    const body=showResolution(treasureWind?"トレジャーと風の解決順を選ぶ":"トリガーの解決順を選ぶ",[trigger]);
    remaining.forEach((icon,index)=>deckButton(body,icon+"から解決",()=>{
      closeResolution();resolveAt(index);
    }));
  }
  if(!isAutoRules()&&p===0&&choices.every(icon=>icon==="ショット")){
    const body=showResolution("トリガーチェック",[trigger]);
    deckButton(body,"ストックに置く",()=>{closeResolution();next(choices)});
  }else next(choices);
}

function botResolveAttackTrigger(p,trigger,attacker,done,icons=botTriggerIcons(p,trigger)){
  const recovered=[];
  botResolveTriggerIcons(p,trigger,()=>{
    const source=attacker();
    const frieren=[...azlEnterpriseTriggers(p,source,trigger),...azrTriggers(p,source,trigger),...azrRecoveryActions(p,recovered[0]),...frierenTriggerActions(p,trigger,attacker),...thpTriggerActions(p,trigger)];
    if(trigger.cx!==true){
      if(frierenIs(trigger,"S136-073")&&players[p].stock.length)frieren.push({
        location:"トリガーしたカード",label:"穏やかな時間・ストックの上を手札へ",
        run:next=>stellaConfirm(p,"ストックの上のカードを手札に戻す？",use=>{
          if(use)botMove(players[p],"stock",players[p].stock.length-1,"hand");
          next();
        })
      });
      botResolveTriggered(p,frieren,done);return;
    }
    const actions=source?botTriggeredActions(p,source,"on_own_climax_trigger",{triggerClimax:true,trigger}):[];
    if(icons.includes("フォーカス"))actions.push(...autoRuleBoardActions(p,"rrg_focus"));
    actions.push(...players[p].memory.filter(c=>rrgIs(c,39)).flatMap(c=>botTriggeredActions(p,c,"rrg_memory_trigger")),...cpkTriggerActions(p,source),...purpleTriggerActions(p,source,trigger),...autoRuleBoardActions(p,"on_palette_cx_trigger"));
    if(source&&sfnActive(source,"elderSisterTrigger"))actions.push({
      location:botActionLocation(p,source),label:"年上のお姉さん・トリガー時の能力",
      run:next=>botStockAndLootTrigger(p,next)
    });
    for(let i=0;i<(source?.navelLunaTriggers??0);i++)actions.push({
      location:botActionLocation(p,source),label:"桜屋敷の主・トリガー時の能力",
      run:next=>botStockAndLootTrigger(p,next)
    });
    botResolveTriggered(p,[...actions,...oshiRareTriggerActions(p,source,trigger),...sbyTriggerActions(p),...stellaMemoryActions(p),...frieren],done);
  },{attacker,icons,recovered});
}

function botStockAndLootTrigger(p,done){
  sfnPay(p,"1ストックで山札上をストックに置く？",1,0,()=>true,()=>
    sfnStockTop(p,1,()=>stellaConfirm(p,"1枚引いて手札を交換する？",use=>{
      if(use)stellaDraw(p,1,()=>stellaDiscard(p,done));
      else done();
    })),done);
}
function botShowLookStep(prompt,respond){
  const seen=prompt.cards.length;
  const prefix=prompt.side==="opponent"?"相手の":"";
  const edge=prompt.bottom?"下":"上";
  const label=seen?prefix+"山札の"+edge+"から"+seen+"枚目（上限"+prompt.max+"枚）":prefix+"山札を"+edge+"から1枚ずつ見る（上限"+prompt.max+"枚）";
  const visible=prompt.cards.map(card=>card.id?card:{id:card.cardNumber});
  const body=showResolution(label,visible,effectChoiceImageUrl);
  function choose(text,more){deckButton(body,text,()=>{closeResolution();respond(more)})}
  if(prompt.canContinue)choose(seen?"次の1枚を見る":"1枚見る",true);
  choose(!seen?"見ない":prompt.side==="opponent"&&!prompt.bottom?"元の順番で戻す":"ここでやめる",false);
}
function botLookUpTo(p,max,done,{owner=p,bottom=false,review=false}={}){
  const deck=players[owner].deck;
  const iterator=WSEffects.lookUpTo(bottom?deck.slice().reverse():deck,max,{side:owner===p?"self":"opponent",review});
  function next(more){
    const step=iterator.next(more);
    if(step.done){done(step.value);return}
    if(isBotControlled(p))next(true);
    else botShowLookStep({...step.value,bottom},next);
  }
  next();
}

function botGuide(card,ability,done,p=0,abortable=true,context={}){
  const key=card.uid+":"+ability.id;
  const reisSearch=ability.id==="on-play-waiting-okaken";
  const reisConsole=ability.id==="memory-recollection-top-reveal";
  const simpleReis=reisSearch||reisConsole;
  const clockSearchPaid=context.clockSearchPaid===true;
  const firenDuplicate=ability.id==="firen-on-play-duplicate";
  const isSameFiren=entry=>sameBotCardNumber(entry.id??entry.cardNumber,card.id);
  const firenCombo=ability.id==="firen-cx-combo";
  const waitingBefore=firenCombo?new Set(players[p].waiting.map(card=>card.uid)):null;
  const [selectCost,moveCost]=ability.costs??[];
  const handDiscard=!card.id.startsWith("BOT/")&&ability.optional&&ability.costs?.length===2&&selectCost?.handler==="selectCards"&&
    selectCost.params.count===1&&selectCost.params.from?.side==="self"&&selectCost.params.from.zone==="hand"&&
    moveCost?.handler==="move"&&moveCost.params.selection===selectCost.params.as&&
    moveCost.params.from?.side==="self"&&moveCost.params.from.zone==="hand"&&
    moveCost.params.to?.side==="self"&&moveCost.params.to.zone==="waiting";
  const natsukaTrigger=ability.id==="cx-trigger-damage-or-heal";
  let singleComboTarget,triggerHeal;
  const iterator=WSEffects.guide(ability,botEffectBoard(p),{
    ...context,sourceUid:card.uid,usedThisTurn:match.bot.uses[key]??0
  },findBotCard);
  function apply(state,destinations,bothSides){
    return botApplyEffect(state,destinations,p)&&(!bothSides||botApplyEffect({self:state.opponent},new Map(),1-p));
  }
  function finish(result,destinations=new Map(),entered=[]){
    const bothSides=result.log.some(step=>["millDeckTop","shuffleStockIntoDeck"].includes(step.handler)&&step.ok);
    const success=result.status==="success"&&apply(result.state,destinations,bothSides);
    if(success&&ability.limit?.perTurn)match.bot.uses[key]=(match.bot.uses[key]??0)+1;
    const text=success?"解決しました":result.status==="success"?"舞台の空き枠がありません":result.message;
    if(!isAutoRules())botMessage((ability.category??ability.id)+" · "+text);
    else if(result.status!=="condition-not-met")autoRuleLog((ability.category??ability.id)+" · "+text);
    if(!success||!entered.length){
      if(success&&waitingBefore&&isDeckMirror(match.bot.scenario)){
        const hand=players[p].hand.filter(card=>waitingBefore.has(card.uid));
        const stock=players[p].stock.filter(card=>waitingBefore.has(card.uid));
        const recovered=[...hand,...stock],destination=hand.length?"手札に回収":"ストックへ";
        if(recovered.length)recordBotBattleAction("フィレンのCXコンボ・"+destination,p,recovered);
        showBotRevealResult(botPlayerLabel(p)+"のフィレン・"+destination,recovered,()=>done?.(success,result));
      }else done?.(success,result);
      return;
    }
    function dispatch(index){
      if(index===entered.length){done?.(true,result);return}
      const entry=entered[index];
      const current=players[p][destinations.get(entry.uid)].find(card=>card.uid===entry.uid);
      if(current)botStageEntry(p,current,firenDuplicate?"waiting":"hand",()=>dispatch(index+1));
      else dispatch(index+1);
    }
    resolveBoardRules(p,()=>dispatch(0));
  }
  function chooseStage(result){
    if(result.status!=="success"){finish(result);return}
    const retained=new Set(result.state.self.stage.map(card=>card.uid));
    const available=botSlots.filter(slot=>!players[p][slot].some(card=>retained.has(card.uid)));
    const staged=new Set(botSlots.flatMap(slot=>players[p][slot].map(card=>card.uid)));
    const entering=result.state.self.stage.filter(card=>!staged.has(card.uid));
    const replaceable=new Set(result.log.filter(step=>step.replaceStage).flatMap(step=>step.cards));
    const destinations=new Map();
    function assign(entry,slot){
      const victims=new Set(players[p][slot].map(card=>card.uid));
      const displaced=result.state.self.stage.filter(card=>victims.has(card.uid));
      result.state.self.stage=result.state.self.stage.filter(card=>!victims.has(card.uid));
      result.state.self.waiting.push(...displaced);
      destinations.set(entry.uid,slot);
    }
    const candidates=entry=>[...new Set(replaceable.has(entry.uid)?[...available,...botSlots]:available)]
      .filter(slot=>![...destinations.values()].includes(slot));
    if(isBotControlled(p)&&isAutoRules()){
      for(const entry of entering){
        const slot=candidates(entry)[0];
        if(!slot){finish(result);return}
        assign(entry,slot);
      }
      finish(result,destinations,entering.filter(entry=>replaceable.has(entry.uid)));
      return;
    }
    function pick(index){
      if(index===entering.length){finish(result,destinations,entering.filter(entry=>replaceable.has(entry.uid)));return}
      const entry=entering[index];
      const slots=candidates(entry);
      if(!slots.length){finish(result);return}
      const body=showResolution("登場させる舞台の枠を選ぶ",[{id:entry.cardNumber}]);
      for(const slot of slots){
        const occupant=players[p][slot].at(-1);
        const replacing=occupant&&result.state.self.stage.some(card=>card.uid===occupant.uid);
        const label=labels[slot]+(replacing?"（"+(botCardInfo(occupant)?.name??occupant.id)+"を控え室へ）":"");
        deckButton(body,label,()=>{
          closeResolution();
          assign(entry,slot);
          pick(index+1);
        });
      }
      if(abortable)deckButton(body,"効果確認を中止",()=>{closeResolution();done?.(false)});
    }
    pick(0);
  }
  function step(answer){
    const next=iterator.next(answer);
    if(next.done){chooseStage(next.value);return}
    const prompt=next.value;
    if(prompt.kind==="commit-cost"){
      if(!botApplyEffect(prompt.state,new Map(),p)){done?.(false);return}
      abortable=false;
      if(p===side)render();
      step(botEffectBoard(p));
      return;
    }
    if(prompt.kind==="damage"){
      if(!botApplyEffect(prompt.state,new Map(),p)){done?.(false);return}
      abortable=false;
      const target=prompt.side==="self"?p:1-p;
      botAbilityDamage(target,prompt.amount,damage=>step({state:botEffectBoard(p),damage}),card);
      return;
    }
    if(prompt.kind==="deck-empty"){
      if(!apply(prompt.state,new Map(),prompt.bothSides||prompt.side==="opponent")){done?.(false);return}
      abortable=false;
      const target=prompt.side==="opponent"?1-p:p;
      resolveBoardRules(target,()=>{
        if(players[target].level.length>=4){done?.(false);return}
        step(botEffectBoard(p));
      });
      return;
    }
    if(prompt.committedState){
      if(!apply(prompt.committedState,new Map(),true)){done?.(false);return}
      abortable=false;
      if(p===side)render();
    }
    if(prompt.kind==="look-next"){
      if(isBotControlled(p)&&isAutoRules())step(prompt.canContinue);
      else botShowLookStep(prompt,more=>{
        if(more)abortable=false;
        step(more);
      });
      return;
    }
    if(isBotControlled(p)&&isAutoRules()&&firenDuplicate&&prompt.kind==="optional"){
      const {hand,waiting}=players[p];
      const canDeploy=hand.length>0&&(waiting.some(isSameFiren)||hand.some(isSameFiren));
      step(canDeploy);return;
    }
    if((simpleReis||firenDuplicate||handDiscard)&&prompt.kind==="cost"||
       (reisSearch||firenDuplicate||handDiscard||clockSearchPaid)&&prompt.kind==="optional"){
      step(prompt.kind==="optional"?true:undefined);
      return;
    }
    if((reisSearch||clockSearchPaid)&&prompt.kind==="reveal"){
      const names=prompt.cards.map(entry=>stellaName({id:entry.cardNumber}));
      if(isAutoRules())autoRuleLog(names.join("、")+"を公開して手札へ");
      else botMessage(names.join("、")+"を公開して手札へ");
      step();
      return;
    }
    if(isBotControlled(p)&&isAutoRules()){
      switch(prompt.kind){
        case "optional":case "optional-top":step(true);break;
        case "branch":step(players[p].clock.length>=5?Math.min(1,prompt.labels.length-1):0);break;
        case "select":{
          const priority=card=>{
            const entry={id:card.cardNumber};
            return Number(autoRuleBotKeepsCombo(p,entry))*4+Number(card.type==="climax")+Number(!!autoRuleBotComboCx(entry));
          };
          const needsFiren=firenDuplicate&&prompt.phase==="costs"&&!players[p].waiting.some(isSameFiren);
          const candidates=needsFiren?prompt.candidates.filter(isSameFiren):
            prompt.from.zone==="hand"?[...prompt.candidates].sort((a,b)=>priority(a)-priority(b)):
            firenCombo?[...prompt.candidates].sort((a,b)=>autoRuleBotRecoveryPriority(p,{id:b.cardNumber})-
              autoRuleBotRecoveryPriority(p,{id:a.cardNumber})):prompt.candidates;
          step(candidates.slice(0,prompt.max).map(card=>card.uid));
          break;
        }
        case "heal":step(prompt.max);break;
        case "destination":{
          const zone=players[p].hand.length<6?"hand":"stock";
          step((firenCombo&&prompt.destinations.find(destination=>destination.zone===zone))||prompt.destinations[0]);
          break;
        }
        case "treasure":step(prompt.canStock);break;
        default:step();break;
      }
      return;
    }
    if(firenDuplicate&&prompt.kind==="select"&&prompt.phase==="steps"&&prompt.candidates.length===1){
      step([prompt.candidates[0].uid]);
      return;
    }
    if(firenCombo&&prompt.kind==="select"&&prompt.candidates.length<=1){
      singleComboTarget=prompt.candidates[0];
      step(singleComboTarget?[singleComboTarget.uid]:[]);
      return;
    }
    if(natsukaTrigger&&prompt.kind==="heal"&&triggerHeal!==undefined){
      step(triggerHeal);
      return;
    }
    const discardPicker=handDiscard&&!firenDuplicate&&prompt.kind==="select"&&prompt.phase==="costs";
    const simpleSelection=simpleReis||firenDuplicate||firenCombo||discardPicker||clockSearchPaid;
    const pickImmediately=prompt.kind==="select"&&prompt.max===1&&(prompt.from.zone==="deck"||simpleSelection);
    const title=discardPicker?"手札を1枚捨てて「"+ability.category+"」を使う":simpleReis&&prompt.kind==="select"?(prompt.phase==="costs"?
      (reisSearch?"ストック1枚を払い、クロックの下に置くカードを選ぶ":"思い出に置く回想キャラを選ぶ"):
      "山札からレベル1以下のキャラを1枚まで選ぶ"):
      firenDuplicate&&prompt.kind==="select"?(prompt.phase==="costs"?"控え室に置く手札を選ぶ":"登場させるフィレンを選ぶ"):
      clockSearchPaid&&prompt.kind==="select"?"山札からレベル1以下のキャラを1枚まで選ぶ":
      firenCombo?(prompt.kind==="destination"?"選んだキャラをどこに置く？":"控え室からキャラを1枚まで選ぶ"):
      ability.category??"カード効果";
    const visibleCards=prompt.kind==="reveal"?prompt.cards:singleComboTarget?[singleComboTarget]:[];
    const body=showResolution(title,prompt.kind==="treasure"?[card]:visibleCards.map(c=>({id:c.cardNumber})));
    const add=(label,action)=>deckButton(body,label,()=>{closeResolution();action()});
    const respond=(label,result)=>add(label,()=>step(result));
    if(prompt.kind==="branch"){
      if(natsukaTrigger){
        respond(prompt.labels[0],0);
        const max=Math.min(2,players[p].clock.length);
        for(let n=1;n<=max;n++)add(n+"枚回復",()=>{triggerHeal=n;step(1)});
        add("回復しない",()=>{triggerHeal=0;step(1)});
      }else prompt.labels.forEach((label,index)=>respond(label,index));
    }else if(prompt.kind==="heal"){
      for(let n=0;n<=prompt.max;n++)respond(n===0?"回復しない":n+"枚回復",n);
    }else if(prompt.kind==="optional-top"){
      body.append(document.createTextNode(prompt.label));
      if(ability.id==="on-play-heal"||ability.id==="on-marker-entry-heal"){
        respond("回復する",true);
        respond("回復しない",false);
      }else{
        respond("行う",true);
        respond("行わない",false);
      }
    }else if(prompt.kind==="optional"){
      respond("能力を使う",true);respond("使わない",false);
    }else if(prompt.kind==="select"){
      if(!simpleSelection){
        const hint=document.createElement("p");
        hint.textContent=prompt.text??prompt.label+"から選んでください";
        body.append(hint);
      }
      const picks=new Set(),orderButtons=[];
      let confirm;
      const candidates=prompt.candidates.map(entry=>({id:entry.cardNumber,uid:entry.uid}));
      for(const [candidateIndex,actual] of candidates.entries()){
        const label=((prompt.topOrder||prompt.privateLook)?(candidateIndex+1)+"．":"")+stageChoiceLabel(p,actual,candidates);
        const choose=()=>{
          if(pickImmediately){
            if((simpleReis||firenDuplicate||discardPicker)&&prompt.phase==="costs")abortable=false;
            closeResolution();
            step([actual.uid]);
            return;
          }
          if(picks.has(actual.uid))picks.delete(actual.uid);
          else if(picks.size<prompt.max)picks.add(actual.uid);
          b.setAttribute("aria-pressed",String(picks.has(actual.uid)));
          if(prompt.topOrder){
            const ordered=[...picks];
            for(const [uid,button,label] of orderButtons){
              const index=ordered.indexOf(uid);
              const orderedLabel=index<0?label:(index+1)+"番目に戻す ／ "+label;
              (button.firstChild??button).textContent=orderedLabel;
              button.setAttribute("aria-label",orderedLabel);
            }
          }
          b.style.outline=picks.has(actual.uid)?"2px solid #f4cf73":"";
          confirm.disabled=picks.size<prompt.min;
        };
        const b=effectCardButton(body,actual,label,choose);
        if(!pickImmediately)b.setAttribute("aria-pressed","false");
        if(prompt.topOrder)orderButtons.push([actual.uid,b,label]);
      }
      if(!pickImmediately){confirm=add("選択を確定",()=>step([...picks]));confirm.disabled=prompt.min>0}
      if(prompt.min===0)respond("選ばず進む",[]);
    }else if(prompt.kind==="destination"){
      for(const destination of prompt.destinations)respond(labels[destination.zone]+"へ",destination);
    }else if(prompt.kind==="treasure"){
      respond("山札の上をストックへ",true).disabled=!prompt.canStock;
      respond("ストックに置かない",false);
    }else if(prompt.kind==="reveal"){
      body.append(document.createTextNode("公開カード "+prompt.cards.map(c=>c.cardNumber).join("、")));
      respond("公開を確認");
    }else{
      body.append(document.createTextNode(prompt.text??"コストを確認してください"));
      respond("コストを支払う");
    }
    if(abortable&&!(firenCombo&&prompt.kind==="select"))add(simpleSelection?"使わない":"効果確認を中止",()=>{
      iterator.return();
      done?.(false);
    });
  }
  step();
}

function botMessage(text){document.getElementById("botStatus").textContent=text}

function botCheckEnd(){
  if(!isMatchActive())return false;
  const loser=players.findIndex(board=>board.level.length>=4);
  if(loser<0)return false;
  match={...match,phase:"ended",screen:"result",result:{reason:"level",winner:1-loser}};
  writeMatch(match);
  showMatchScreen();
  return true;
}
function clearBotTurnModifiers(card){
  delete card.navelLunaTriggers;
  delete card.pendingShotTriggers;
  delete card.navelTrait;
  delete card.navelBeigeLooks;
  delete card.navelMarkerEncores;
  delete card.navelDoubleGrants;
  delete card.navelRivalReturns;
  delete card.purpleHinaTriggers;
  delete card.purpleFlashBurns;
  delete card.purpleArrivalEvents;
  delete card.purpleAkaneOrders;
  if(card.frierenUntil)delete card.frierenUntil.sakuraLevel;
  if(card.turnPowerBonus){card.botPower-=card.turnPowerBonus;delete card.turnPowerBonus}
  if(card.turnSoulBonus){card.botSoul-=card.turnSoulBonus;delete card.turnSoulBonus}
  if(card.turnLevelBonus){card.botLevel-=card.turnLevelBonus;delete card.turnLevelBonus}
}
function botEndTurn(p){
  delete match.bot.stellaWaitingPlays;
  for(const board of players)for(const zone of zones){
    for(const card of board[zone]){
      delete card.gainedAbilities;
      if(card.navelHiddenUntil!==undefined){card.faceUp=true;delete card.navelHiddenUntil}
      delete card.personaNoEncoreTurn;
      clearBotTurnModifiers(card);
    }
  }
  while(players[p].cx.length)botMove(players[p],"cx",0,"waiting");
  if(isAutoRules()){
    match.bot.attacked=false;
    for(const board of players)for(const zone of zones)for(const card of board[zone]){
      delete card.botBackupReverse;
      delete card.prdGrants;
      if(card.gbfPowerBonuses)card.gbfPowerBonuses=card.gbfPowerBonuses.filter(until=>until>=match.turn.number);
      if(card.prdPowerBonuses){
        card.prdPowerBonuses=card.prdPowerBonuses.filter(entry=>entry.until>=match.turn.number);
        if(!card.prdPowerBonuses.length)delete card.prdPowerBonuses;
      }
      if(card.botEntryBattleBuff?.until<match.turn.number)delete card.botEntryBattleBuff;
    }
  }
  match.bot.uses={};
}

function botRevealTop(p,receive,done,{draw=false}={}){
  resolveBoardRules(p,()=>{
    const card=players[p].deck.pop();
    if(card){
      receive(card);
      if(draw&&isAutoRules())sfnQueueDrawAbilities(p);
    }
    resolveBoardRules(p,()=>done(!!card));
  });
}
const botPlayerLabel=p=>isSoloPractice()?"プレイヤー"+(p+1):p===0?"自分":"Bot";
const soloChoiceTitle=(p,title)=>isSoloPractice()?botPlayerLabel(p)+"・"+title:title;
function recordBotBattleAction(text,p=match?.turn?.player,cards=[],snapshot=match){
  if(!snapshot?.bot||!snapshot.turn)return;
  const {number,phase}=snapshot.turn;
  const entry={turn:number,phase,p,text,cards:cards.map(card=>card.id)};
  (snapshot.bot.battleLog??=[]).push(entry);
  return entry;
}
function recordBotMovement(p,card,from,to){
  if(!match?.bot||!isMatchActive()||p<0||from===to)return;
  const publicZone=zone=>isStageZone(zone)||["waiting","clock","level","memory","cx"].includes(zone);
  if(!publicZone(from)&&!publicZone(to))return;
  const hidden=to==="memory"&&!card.faceUp;
  const movementLabel=zone=>zone==="marker"?"マーカー":labels[zone];
  const text=movementLabel(from)+" → "+movementLabel(to)+(hidden?"（裏向き）":"");
  const entry=recordBotBattleAction(text,p,hidden?[]:[card]);
  if(to==="hand"&&publicZone(from))match.bot.latestRecovery=entry;
  if(from==="waiting"&&to==="hand"&&isAutoRules()){
    if(waitingBoard!==players)autoRuleCollectWaiting();
    waitingAbilities.push(...paletteAngeRecovery(p,card));
  }
}
function renderBotRecovery(){
  const host=document.getElementById("botRecovery"),entry=match.bot.latestRecovery;
  host.hidden=!entry;
  if(!entry||host.recoveryEntry===entry)return;
  host.recoveryEntry=entry;
  const title=document.createElement("strong");
  title.textContent=botPlayerLabel(entry.p)+"が手札に回収";
  host.replaceChildren(title);
  appendResolutionCards(host,entry.cards.map(id=>({id})),effectChoiceImageUrl);
}
function botBattleLogText(){
  const entries=match.bot.battleLog??[];
  const result=document.getElementById("battleResult").textContent;
  const lines=entries.map(entry=>{
    const cards=entry.cards.map(id=>stellaName({id})+" ["+id+"]");
    return "T"+entry.turn+" "+(TURN_NAMES[entry.phase]??entry.phase)+" "+botPlayerLabel(entry.p)+"｜"+entry.text+
      (cards.length?"｜"+cards.join("、"):"");
  });
  return ["WS 手動盤面 対戦ログ",match.decks.map(deck=>deck.title).join(" vs "),
    "先攻: "+botPlayerLabel(match.firstPlayer),...lines,...(match.phase==="ended"?[result]:[])].join("\n");
}
function openBotBattleLog(){
  if(!match?.bot||document.getElementById("dialog").open)return;
  const body=showResolution("対戦ログ",[]);
  setRuleModal(false);
  const text=document.createElement("textarea");
  text.id="battleLogText";
  text.readOnly=true;
  text.setAttribute("aria-label","対戦ログ");
  text.value=botBattleLogText();
  body.append(text);
  deckButton(body,"コピー",async()=>{
    try{
      await navigator.clipboard.writeText(text.value);
      status.textContent="コピーしました";
    }catch{
      text.focus();
      text.select();
      status.textContent="選択したログをコピーできます";
    }
  });
  deckButton(body,"テキストを保存",()=>{
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([text.value],{type:"text/plain;charset=utf-8"}));
    link.download="ws-battle-log.txt";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  });
  const status=document.createElement("p");
  status.setAttribute("role","status");
  body.append(status);
}
for(const id of ["botBattleLog","resultBattleLog"]){
  document.getElementById(id).onclick=openBotBattleLog;
}

function showBotRevealResult(title,cards,done){
  if(!cards.length){done();return}
  const body=showResolution(title,cards,effectChoiceImageUrl);
  deckButton(body,"確認して進む",()=>{closeResolution();done()});
}

function botAbilityDamage(target,amount,done,source,{fromTrigger=false}={}){
  if(!fromTrigger&&source&&sfnCharacter(source)&&stellaStage(target).some(c=>rrgIs(c,58))){
    autoRuleLog("怜央・相手キャラの自動能力ダメージを受けない");
    done({cards:[],cancelled:false});return;
  }
  const total=amount+(fromTrigger?0:autoRuleCeliaDamageBonus(source));
  if(!total){done({cards:[],cancelled:false});return}
  if(autoRuleOpposingDamageBlocked(target,source)){
    autoRuleLog("正面のキャラの効果で能力ダメージを与えられない");
    done({cards:[],cancelled:false});
    return;
  }
  const battle=autoRuleFrontBattle?.[target];
  const current=battle&&players[target][battle.slot].at(-1);
  if(current&&current.uid===battle.uid&&(sfnActive(current,"oshiBurnMemShield")||
     frierenIs(current,"S128-003")&&frierenEisenCount(target)&&frierenStatues(target)>=3)){
    autoRuleLog("キャラの自動能力によるダメージを受けない");
    done({cards:[],cancelled:false});
    return;
  }
  botDamage(target,total,result=>{
    autoRuleCollectDirectDamage(target,source,result);
    oshiRrDamageCancel(target,source,result,()=>cpkYachiyoCancel(target,source,result,()=>autoRuleResolveShots(source,result,()=>done(result))));
  });
}
function botDamage(target,amount,done){
  const board=players[target],revealed=[];
  function finish(cancel){
    const destination=cancel?"waiting":"clock";
    const damage={cards:revealed.map(card=>card.uid),cancelled:cancel};
    const result=cancel?"CXでダメージをキャンセル":"ダメージ "+revealed.length+"枚";
    recordBotBattleAction(result,target,revealed);
    function apply(){
      for(const card of revealed){card.faceUp=true;board[destination].push(card)}
      resolveBoardRules(target,()=>fullDamageTaken(target,damage,()=>done(damage)));
    }
    if(isAutoRules()){
      autoRuleLog(result+(revealed.length?"（"+revealed.map(stellaName).join("、")+"）":""),false);
      if(isDeckMirror(match.bot.scenario)){
        showBotRevealResult((target===0?"自分":"Bot")+"の"+result,revealed,apply);
      }else apply();
      return;
    }
    botMessage(result);
    if(!revealed.length){apply();return}
    const body=showResolution(result,revealed,effectChoiceImageUrl);
    deckButton(body,cancel?"控え室へ":"クロックへ",()=>{closeResolution();apply()});
  }
  function next(){
    if(revealed.length===amount){finish(false);return}
    botRevealTop(target,card=>revealed.push(card),found=>{
      if(!found){finish(false);return}
      if(revealed.at(-1).cx===true){finish(true);return}
      next();
    });
  }
  next();
}
function botBattle(p,zone,attackUid,defenceUid,opposite=zone){
  const attacker=players[p][zone].at(-1),defender=players[1-p][opposite].at(-1);
  if(!attacker||!defender||attacker.uid!==attackUid||defender.uid!==defenceUid)return;
  const attack=botStats(p,attacker).power,defence=botStats(1-p,defender).power;
  if(attack==null||defence==null){
    botMessage("パワー未登録のキャラがいるため、バトルのリバースは手動で確認してください");
    return;
  }
  const reversals=[];
  const attackerLoses=attack<=defence&&!autoRuleCannotReverse(p,attacker);
  const defenderLoses=defence<=attack&&!autoRuleCannotReverse(1-p,defender);
  if(defenderLoses&&defender.orientation!==180)reversals.push({owner:p,source:attacker,target:defender,slot:opposite,sourceSlot:zone});
  if(attackerLoses&&attacker.orientation!==180)reversals.push({owner:1-p,source:defender,target:attacker,slot:zone,sourceSlot:opposite});
  if(attackerLoses)attacker.orientation=180;
  if(defenderLoses)defender.orientation=180;
  if(isAutoRules())autoRuleLog("バトル "+attack+" 対 "+defence+(attackerLoses&&defenderLoses?"（両方リバース）":
    attackerLoses?"（攻撃側リバース）":defenderLoses?"（防御側リバース）":""));
  return reversals;
}

function botHumanAttack(p,zone,index){
  const board=players[p],uid=board[zone][index].uid;
  const defender=players[1-p][zone].at(-1);
  selected=null;
  let triggerChecks=1;
  runRuleOperation(done=>{
    board[zone][index].orientation=90;
    function afterEffects(){
      const attacker=board[zone].find(c=>c.uid===uid);
      if(!attacker){done();return}
      function damage(){
        const body=showResolution("ダメージ枚数を決める",[]);
        const current=board[zone].find(card=>card.uid===uid);
        if(!current){closeResolution();done();return}
        const attack=botStats(p,current),n=(attack.soul??1)+(defender?0:1);
        const amount=deckSelect(50,n),zero=document.createElement("option");
        zero.value=0;zero.textContent="0枚";amount.prepend(zero);
        body.append(document.createTextNode(defender?"フロントアタック":"ダイレクトアタック"),amount);
        deckButton(body,"ダメージを与える",()=>{
          closeResolution();
          botDamage(1-p,Number(amount.value),result=>autoRuleResolveShots(current,result,()=>{
            autoRuleResolveReversals(botBattle(p,zone,uid,defender?.uid)??[],done);
          }));
        });
      }
      function check(remaining){
        if(!remaining){damage();return}
        let trigger;
        botRevealTop(p,card=>{trigger=card},found=>{
          if(!found){damage();return}
          botResolveAttackTrigger(p,trigger,()=>board[zone].find(c=>c.uid===uid),()=>check(remaining-1));
        });
      }
      check(triggerChecks);
    }
    botDispatch(board[zone][index],"on_attack",afterEffects,p,{setTriggerChecks:n=>{triggerChecks=n}});
  });
}

function botAttack(zone){
  const attacker=players[1][zone].at(-1),defender=players[0][zone].at(-1);
  const current=()=>players[1][zone].find(card=>card.uid===attacker.uid);
  attacker.orientation=90;
  runRuleOperation(done=>{
    function damage(){
      const active=current();
      if(!active){done();return}
      const amount=(botStats(1,active).soul??1)+(defender?0:1);
      botDamage(0,amount,result=>autoRuleResolveShots(active,result,()=>{
        autoRuleResolveReversals(botBattle(1,zone,active.uid,defender?.uid)??[],done);
      }));
    }
    let trigger;
    botRevealTop(1,card=>{trigger=card},found=>{
      if(found)botResolveAttackTrigger(1,trigger,current,damage);
      else damage();
    });
  });
}
function botCanStep(){
  if(!isMatchActive()||!match.bot||isSoloPractice()||ruleBusy||document.getElementById("dialog").open)return false;
  if(match.turn.phase==="encore")return match.encore?.actor===1||
    match.encore?.step==="complete"&&match.turn.player===1;
  return match.turn.player===1;
}
let botTurnTimer=null;
function scheduleBotTurn(){
  if(!isDeckMirror(match?.bot?.scenario)||!botCanStep()){
    if(botTurnTimer!==null)clearTimeout(botTurnTimer);
    botTurnTimer=null;
    return;
  }
  if(botTurnTimer!==null)return;
  const scheduledMatch=match;
  botTurnTimer=setTimeout(()=>{
    botTurnTimer=null;
    if(match===scheduledMatch)runBotTurnStep();
    scheduleBotTurn();
  },350);
}
function renderBotControls(){
  document.getElementById("botControls").hidden=false;
  renderBotRecovery();
  document.getElementById("botModeName").textContent=(isSoloPractice()?"1人回し":"Bot戦")+" · "+((match.bot.scenario===stellaCustomScenario?match.decks.map(deck=>deck.title).join(" vs "):match.bot.scenario===stellaScenario?stellaDeck.title:match.bot.scenario===redBlueScenario?redBlueDeck.title:practiceTitles[match.bot.scenario])??(isAutoRules()?autoRuleTitle:botScenarioNames[match.bot.scenario]));
  const button=document.getElementById("botStep");
  button.hidden=isSoloPractice()||isDeckMirror(match.bot.scenario);
  button.disabled=!botCanStep();
  scheduleBotTurn();
  const phase=match.turn.phase;
  if(isAutoRules()&&match.bot.log)botMessage(match.bot.log.join(" ／ "));
  const steps={stand:"Botのドロー",draw:isAutoRules()?"Botのクロックへ":"Botがキャラを出す",clock:"Botのメインへ",climax:"Botのアタックへ",main:isAutoRules()?"Botがキャラを出す":"Botのアタックへ",
    attack:"Botのアタックを進める",encore:"Botのアンコールを進める",end:"自分のターンへ"};
  button.textContent=button.disabled?"Botの行動を進める":steps[phase];
  const card=selected?.p===side&&(isStageZone(selected.z)||selected.z==="memory")?players[side][selected.z][selected.index]:null;
  const abilities=botDefinitionForAbilities(card);
  document.getElementById("botAbility").hidden=!abilities.length;
  document.getElementById("stellaWaitingPlay").hidden=ruleBusy||!stellaWaitingPlays(side).length;
}
function botDefinitionForAbilities(card,p=side){
  if(!cpkCanActivate(card))return [];
  if(!card?.faceUp||match.turn.player!==p||match.turn.phase!=="main"||ruleBusy)return [];
  const paletteGranted=paletteHasSanaAbility(p,card)?[paletteSanaGrantedAbility]:[];
  return [...(botDefinition(card)?.effects??[]),...navelGrantedMainAbilities(p,card),...paletteGranted].filter(ability=>ability.type==="activated"&&ability.timing!=="backup"&&ability.timing!=="hand_main"&&(players[p].memory.includes(card)?ability.id==="purple-keiko-deploy-singer":ability.id!=="purple-keiko-deploy-singer")&&navelActivationReady(p,card,ability.id)&&
    oshiTournamentAbilityReady(p,card,ability.id)&&oshiRareMainReady(p,card,ability.id)&&stellaCanActivate(p,card,ability)&&
    rrgReady(p,card,ability.id)&&
    (!rrgIs(card,51)||card.orientation===0&&(ability.brainstorm?players[p].stock.length>0:rrgOthers(p,card)>=4))&&
    (!azrReady[ability.id]||azrReady[ability.id](p,card))&&
    (ability.id!=="azl-119-038-main"||azlShinanoReady(p))&&
    (ability.id!=="palette-ranka-pump"||card.orientation===0)&&
    paletteRareActivationReady(p,card,ability.id)&&cpkActivationReady(p,card,ability.id)&&
    (ability.id!=="oshi-tsukuyomi-clock"||oshiTsukuyomiReady(p,card))&&
    (ability.id!=="lily-renka-stock"||lilyRenkaRestCost(p).length>=2)&&
    (ability.id!=="teresa-recall"||card.orientation===0&&players[p].hand.length>0)&&
    (ability.id!=="replace-with-natsuka"||players[p].level.length>=3)&&
    (ability.id!=="frieren-statue"||card.orientation===0&&players[p].stock.length>0)&&
    (ability.id!=="frieren-heiter-search"||stellaStage(p).some(other=>other!==card))&&
    (!ability.conditions?.some(step=>step.handler==="sourceStanding")||card.faceUp!==false&&(card.orientation??0)===0));
}

function runBotTurnStep(){
  if(!botCanStep())return;
  if(isAutoRules()){autoRuleBotStep();return}
  const board=players[1],turn=match.turn;
  switch(turn.phase){
    case "stand":
      turn.phase="draw";turn.drawPending=false;
      pullDeck(1,1,"hand");
      break;
    case "draw":
      turn.phase="main";
      for(const slot of botSlots.slice(0,3)){
        const index=board.hand.findIndex(card=>card.cx!==true);
        if(index<0)break;
        if(!board[slot].length)botResolveRecall(1,botMove(board,"hand",index,slot),()=>{});
      }
      botMessage("Botが空いている前列に練習キャラを出しました");updateBoard();
      break;
    case "main":
      turn.phase="attack";updateBoard();break;
    case "attack":{
      const slot=botSlots.slice(0,3).find(s=>board[s].at(-1)?.orientation===0);
      if(slot)botAttack(slot);
      else encoreAction("enter");
      break;
    }
    case "encore":{
      const context=match.encore;
      if(context.step==="complete"){encoreAction("end");return}
      if(context.step==="start"){encoreAction("start");return}
      const target=encoreCandidates(1)[0];
      if(!target){encoreAction("done");return}
      const uid=target.card.uid;
      botMove(board,target.zone,target.index,"waiting");
      match.encorePrivate[1].done.push(uid);
      updateBoard();break;
    }
    case "end":
      while(board.hand.length>7)botMove(board,"hand",0,"waiting");
      finishEndTurn();break;
  }
}
document.getElementById("botStep").onclick=runBotTurnStep;
function botReplaceWithNatsuka(p,source,done){
  const board=players[p],slot=botSlots.find(zone=>board[zone].some(card=>card.uid===source.uid));
  if(!slot||board.level.length<3){botMessage("レベル3以上で使えます");done();return}
  const body=showResolution("このカードを控え室に置いて能力を使う？",[source]);
  deckButton(body,"能力を使う",()=>{
    closeResolution();
    botMove(board,slot,board[slot].findIndex(card=>card.uid===source.uid),"waiting");
    const candidates=board.hand.filter(card=>sameBotCardNumber(card.id,"STS/W140-004"));
    if(!candidates.length){done();return}
    const choice=showResolution("同じ枠に爽風の才媛 ナツカを出す？",[]);
    for(const [index,candidate] of candidates.entries())effectCardButton(choice,candidate,candidates.length===1?"同じ枠に出す":(index+1)+"枚目を出す",()=>{
      closeResolution();
      const entrant=botMove(board,"hand",board.hand.findIndex(card=>card.uid===candidate.uid),slot);
      autoRuleAddTurnStat(entrant,"power",2000);
      botStageEntry(p,entrant,"hand",done);
    });
    deckButton(choice,"出さない",()=>{closeResolution();done()});
  });
  deckButton(body,"使わない",()=>{closeResolution();done()});
}
function runBotActivatedAbility(work){
  const p=side,watch=stellaStage(p).some(card=>paletteIs(card,"046")&&!sfnActive(card,"palettePannyaUsed"));
  const snapshot=()=>JSON.stringify([players,match.bot.uses]);
  const before=watch?snapshot():null;
  runRuleOperation(done=>work(success=>{
    const used=watch&&success!==false&&before!==snapshot();
    if(used)botResolveTriggered(p,palettePannyaActions(p),done);
    else done();
  }));
}
function openBotAbility(){
  const p=side;
  const card=selected?.p===p&&(isStageZone(selected.z)||selected.z==="memory")?players[p][selected.z][selected.index]:null;
  const abilities=botDefinitionForAbilities(card);
  if(!abilities.length)return;
  const details=botCardDetails(card);
  const body=showResolution(details?details.name+"・起動能力":"起動能力",details?[]:[card]);
  setRuleModal(false);
  for(const ability of abilities)deckButton(body,ability.category??ability.id,()=>{
    closeResolution();
    if(ability.id?.startsWith("full-")){runBotActivatedAbility(done=>fullActivate(p,card,done));return}
    if(ability.id?.startsWith("red-")){runBotActivatedAbility(done=>redActivate(p,card,done));return}
    if(ability.id?.startsWith("green-")){runBotActivatedAbility(done=>rrgActivate(p,card,done));return}
    if(ability.id.startsWith("azr-")&&!ability.brainstorm){runBotActivatedAbility(done=>azlActions[ability.id](p,card,done));return}
    if(ability.id==="azl-119-038-main"){runBotActivatedAbility(done=>azlShinanoStock(p,done));return}
    if(ability.id==="rrg-2-3"){runBotActivatedAbility(done=>rrgLoot(p,card,done));return}
    if(ability.brainstorm){activateBrainstorm(p,card,ability.brainstorm);return}
    if(ability.id==="replace-with-natsuka"){runBotActivatedAbility(done=>botReplaceWithNatsuka(p,card,done));return}
    if(stellaIs(card,"024")&&ability.id==="salvage"){runBotActivatedAbility(done=>stellaKanacheSalvage(p,card,done));return}
    if(Object.hasOwn(paletteCommonActions,ability.id)){runBotActivatedAbility(done=>paletteCommonActions[ability.id](p,card,done));return}
    if(Object.hasOwn(paletteRareActions,ability.id)){runBotActivatedAbility(done=>paletteRareActions[ability.id](p,card,done));return}
    if(Object.hasOwn(paletteActions,ability.id)){runBotActivatedAbility(done=>paletteActions[ability.id](p,card,done));return}
    if(Object.hasOwn(personaActions,ability.id)){runBotActivatedAbility(done=>personaActions[ability.id](p,card,done));return}
    if(Object.hasOwn(stellaActions,ability.id)){runBotActivatedAbility(done=>stellaActions[ability.id](p,card,done));return}
    if(Object.hasOwn(frierenActions,ability.id)){runBotActivatedAbility(done=>frierenActions[ability.id](p,card,done));return}
    if(Object.hasOwn(frierenExpansionActions,ability.id)){runBotActivatedAbility(done=>frierenExpansionActions[ability.id](p,card,done));return}
    if(Object.hasOwn(oshiActions,ability.id)){runBotActivatedAbility(done=>oshiActions[ability.id](p,card,done));return}
    if(Object.hasOwn(oshiTournamentActions,ability.id)){runBotActivatedAbility(done=>oshiTournamentActions[ability.id](p,card,done));return}
    if(Object.hasOwn(sbyActions,ability.id)){runBotActivatedAbility(done=>sbyActions[ability.id](p,card,done));return}
    if(Object.hasOwn(lilyActions,ability.id)){runBotActivatedAbility(done=>lilyActions[ability.id](p,card,done));return}
    if(Object.hasOwn(navelActions,ability.id)){runBotActivatedAbility(done=>navelActions[ability.id](p,card,done));return}
    if(Object.hasOwn(navelActivated,ability.id)){runBotActivatedAbility(done=>navelActivated[ability.id](p,card,done));return}
    if(Object.hasOwn(purpleActions,ability.id)){runBotActivatedAbility(done=>purpleActions[ability.id](p,card,done));return}
    if(Object.hasOwn(sakuraActions,ability.id)){runBotActivatedAbility(done=>sakuraActions[ability.id](p,card,done));return}
    if(Object.hasOwn(prdActions,ability.id)){runBotActivatedAbility(done=>prdActions[ability.id](p,card,done));return}
    if(Object.hasOwn(gbfActions,ability.id)){runBotActivatedAbility(done=>gbfActions[ability.id](p,card,done));return}
    if(Object.hasOwn(thpActions,ability.id)){runBotActivatedAbility(done=>thpActions[ability.id](p,card,done));return}
    if(Object.hasOwn(cpkActions,ability.id)){runBotActivatedAbility(done=>cpkActions[ability.id](p,card,done));return}
    if(Object.hasOwn(mjsActions,ability.id)){runBotActivatedAbility(done=>mjsActions[ability.id](p,card,done));return}
    runBotActivatedAbility(done=>botGuide(card,ability,done,p));
  });
  if(details)appendBotCardDetails(body,details);
}
document.getElementById("botAbility").onclick=openBotAbility;

document.getElementById("stellaWaitingPlay").onclick=()=>runRuleOperation(done=>stellaPlayWaiting(side,done));
