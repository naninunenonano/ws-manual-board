"use strict";

const paletteColors=cards=>new Set(cards.map(card=>botDefinition(card)?.color).filter(Boolean));
const paletteHasCx=(p,number)=>players[p].cx.some(card=>paletteIs(card,number));
const paletteFrontCombo=(p,source,number)=>sfnFront(p,source)&&paletteOthers(p,source).length>0&&paletteHasCx(p,number);
const paletteTriggeredConditions=Object.freeze({
  "palette-mio-combo":p=>paletteHasCx(p,"018"),
  "palette-mio-guard":(p,source)=>paletteMioGuards(source).includes(match.turn.number),
  "palette-ange-shingo-combo":p=>paletteHasCx(p,"040"),
  "palette-konami-reverse-combo":(p,source)=>paletteHasCx(p,"041")&&paletteOthers(p,source).length>0,
  "palette-sana-memory":p=>players[p].memory.length===0,
  "palette-sana-trade":(p,source,{opposingUid})=>stellaStage(1-p).some(card=>
    card.uid===opposingUid&&card.orientation!==180&&stellaLevel(card)<=1),
  "palette-sana-memory-combo":p=>paletteHasCx(p,"072")&&players[p].memory.length>=2,
  "palette-anzu-combo":p=>paletteHasCx(p,"073"),
  "palette-tina-encore":(p,source)=>match.turn.player===p&&paletteHasCx(p,"099")&&paletteOthers(p,source).length>0,
  "palette-tina-combo":(p,source)=>paletteFrontCombo(p,source,"099"),
  "palette-tina-gain-stock":(_p,source)=>source.gainedAbilities?.includes("palette-tina-stock"),
  "palette-tina-gain-salvage":(_p,source)=>source.gainedAbilities?.includes("palette-tina-salvage"),
  "palette-yuri-combo":p=>paletteHasCx(p,"100")
});

function paletteMioGuards(card){
  return (card.paletteMioGuardUntil??[]).filter(turn=>turn>=match.turn.number);
}

function palettePartnerPower(p,card,stage=stellaStage(p)){
  const allies=paletteAlly(card)?stage.filter(source=>source.uid!==card.uid):[];
  const support=allies.reduce((sum,source)=>sum+
    (paletteIs(source,"077")?500:0)+
    (paletteIs(source,"047")&&players[p].front1.includes(card)?500:0)+
    (paletteIs(source,"009")&&match.turn.player===p?2000:0)+
    (paletteIs(source,"093")&&match.turn.player===p&&(players[p].level.length>=2||source.markers?.length)?
      players[p].level.length*1000:0),0);
  if(paletteIs(card,"067"))return support+(paletteStageColors(p).size>=4?1500:0);
  if(paletteIs(card,"049")&&match.turn.player===p&&paletteOthers(p,card).length)return support+3000;
  if(paletteTinaHandEncore(p,card))return support+3500;
  return support+paletteMioGuards(card).length*1500;
}

function paletteRankaPump(p,source,done){
  if(source.orientation!==0||!stellaStageSlot(players[p],source)){done();return}
  source.orientation=90;
  stellaRevealTop(p,top=>{
    if(!top||!botTriggerIcons(p,top).includes("ソウル")){done();return}
    sfnChooseMany(p,"パワーを＋2000するキャラ",stellaStage(p).filter(sfnCharacter),2,picks=>{
      for(const card of picks)autoRuleAddTurnStat(card,"power",2000);
      done();
    });
  });
}

function paletteSanaMemory(p,source,done){
  const board=players[p];
  const first=board.waiting.filter(card=>paletteIs(card,"058"));
  const second=board.waiting.filter(card=>paletteIs(card,"076"));
  if(!first.length&&!second.length){done();return}
  stellaConfirm(p,"控え室のみうと新吾を思い出にする？",use=>{
    if(!use){done();return}
    stellaChoose(p,"思い出にする せめてもの償い みう",first,miu=>{
      stellaChoose(p,"思い出にする 瓜生新吾",second,shingo=>{
        for(const card of [miu,shingo].filter(Boolean))stellaMove(board,"waiting",card,"memory");
        done();
      });
    });
  });
}

function paletteSanaTrade(p,source,done,{opposingUid}){
  const rival=players[1-p];
  const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
  if(!target||target.orientation===180||stellaLevel(target)>1||autoRuleCannotReverse(1-p,target)){done();return}
  stellaConfirm(p,"レベル1以下のバトル相手をリバースする？",use=>{
    if(!use){done();return}
    target.orientation=180;
    autoRuleResolveReversals([{owner:p,source,target,slot:stellaStageSlot(rival,target),
      sourceSlot:stellaStageSlot(players[p],source)}],done);
  });
}

function paletteTinaEncore(p,source,done){
  const board=players[p];
  const cx=board.cx.find(card=>paletteIs(card,"099"));
  const slot=stellaStageSlot(board,source);
  if(!cx||!slot||!paletteOthers(p,source).length){done();return}
  stellaConfirm(p,"ティナと対応CXを控え室に置いて連動を使う？",use=>{
    if(!use){done();return}
    stellaMove(board,"cx",cx,"waiting");
    stellaMove(board,slot,source,"waiting");
    stellaSalvage(p,paletteAlly,()=>stellaChoose(p,"思い出にする 全てのはじまりの場所で ティナ",
      board.waiting.filter(card=>paletteIs(card,"090")),card=>{
        if(card)stellaMove(board,"waiting",card,"memory");
        (match.bot.paletteTinaReturns??=[]).push({player:p,turn:match.turn.number+2});
        done();
      },{optional:true}));
  });
}

function paletteTinaDrawActions(p){
  const pending=match.bot.paletteTinaReturns??[];
  const now=pending.filter(entry=>entry.player===p&&entry.turn===match.turn.number);
  if(!now.length)return [];
  match.bot.paletteTinaReturns=pending.filter(entry=>entry.player!==p||entry.turn>match.turn.number);
  return now.map(({number="090"})=>({location:labels.memory,label:(number==="032"?"幼児化 アンジェ":"全てのはじまりの場所で ティナ")+"・思い出から登場",
    run:done=>stellaChoose(p,"思い出から舞台に置くキャラ",players[p].memory.filter(card=>card.faceUp&&paletteIs(card,number)),card=>{
      if(card)stellaPlace(p,"memory",card,done);
      else done();
    })
  }));
}

const paletteActions=Object.freeze({
  "palette-ranka-pump":paletteRankaPump,
  "palette-mio-entry":(p,source,done)=>sfnLoot(p,2,1,done,done),
  "palette-mio-combo":(p,source,done)=>stellaRevealTop(p,top=>{
    if(top&&(paletteAlly(top)||top.id.startsWith("OS14/")&&sfnEvent(top))){
      source.paletteMioGuardUntil=[...paletteMioGuards(source),match.turn.number+1];
    }
    done();
  }),
  "palette-mio-guard":(p,source,done)=>{
    const count=paletteMioGuards(source).filter(turn=>turn===match.turn.number).length;
    for(const card of stellaStage(1-p).filter(sfnCharacter))autoRuleAddTurnStat(card,"soul",-count);
    done();
  },
  "palette-ange-shingo-entry":(p,source,done)=>{autoRuleAddTurnStat(source,"power",3000);done()},
  "palette-ange-shingo-combo":(p,source,done)=>sfnLook(p,4,1,paletteAlly,()=>sfnBuffOne(p,sfnCharacter,1500,done)),
  "palette-konami-cx-pump":(p,source,done)=>{autoRuleAddTurnStat(source,"power",1500);done()},
  "palette-konami-reverse-combo":(p,source,done)=>frierenSearch(p,"同じOSのキャラをサーチ",paletteAlly,()=>{
    sfnApply(source,"paletteTwoStockEncore",1);
    done();
  }),
  "palette-sana-memory":paletteSanaMemory,
  "palette-sana-trade":paletteSanaTrade,
  "palette-sana-memory-combo":(p,source,done)=>sfnLoot(p,2,1,done,done),
  "palette-anzu-combo":(p,source,done)=>sfnLook(p,4,2,paletteAlly,()=>sfnBuffOne(p,sfnCharacter,1000,done)),
  "palette-tina-encore":paletteTinaEncore,
  "palette-tina-combo":(p,source,done)=>{
    const options=[["アタック時にストック",()=>grant("palette-tina-stock")],
      ["リバース時にキャラ回収",()=>grant("palette-tina-salvage")]];
    function grant(ability){(source.gainedAbilities??=[]).push(ability);done()}
    if(isBotControlled(p)&&players[p].hand.length<5)options.reverse();
    sfnChoice(p,"さいごのわがまま・得る能力",options,done);
  },
  "palette-tina-gain-stock":(p,source,done)=>stellaConfirm(p,"山札の上から1枚をストックに置く？",use=>
    use?sfnStockTop(p,1,done):done()),
  "palette-tina-gain-salvage":(p,source,done)=>stellaChoose(p,"控え室から手札に戻すキャラ",
    players[p].waiting.filter(sfnCharacter),card=>{
      if(card)stellaMove(players[p],"waiting",card,"hand");
      done();
    },{optional:true}),
  "palette-yuri-combo":(p,source,done)=>sfnPay(p,"2ストックでCXコンボを使う",2,0,()=>true,()=>
    frierenMill(p,3,false,milled=>botAbilityDamage(1-p,paletteColors(milled).size,done,source)),done)
});

const paletteMashiroMemory=p=>players[p].memory.some(card=>card.faceUp&&paletteIs(card,"097"));
const paletteMemoryLinkName=card=>sfnCharacter(card)&&/愛理|アンジェ|紗凪|みう|桜乃/.test(botDefinition(card)?.name??"");
const paletteMashiroLink=(p,card)=>botDefinition(card)?.keywords?.includes("ましろ色")||
  paletteMemoryLinkName(card)&&paletteMashiroMemory(p);

const paletteEvents=Object.freeze({
  "palette-sakudoki-event":(p,done)=>done("memory",null,finish=>{
    const count=players[p].memory.filter(card=>card.faceUp&&paletteIs(card,"069")).length;
    sfnNumber(p,"思い出の同名枚数まで引く",count,n=>stellaDraw(p,n,finish),finish);
  }),
  "palette-mashiro-event":(p,done)=>stellaLookAndTake(p,7,paletteAlly,false,()=>done("memory"))
});

const paletteTinaHandEncore=(p,card)=>paletteIs(card,"081")&&stellaStage(p).filter(ally=>ally.uid!==card.uid&&sfnCharacter(ally)).length>=3;

function paletteCardColors(p,card){
  const printed=botDefinition(card)?.color;
  const colors=new Set(printed?[printed]:[]);
  const markers=paletteIs(card,"021")||paletteMarkerColorAiri(p,card);
  if(markers)for(const color of paletteColors((card.markers??[]).filter(marker=>marker.faceUp).map(marker=>marker.card)))colors.add(color);
  if(paletteIs(card,"047"))colors.add("青");
  if(paletteIs(card,"093"))colors.add("赤");
  return colors;
}
function paletteStageColors(p){
  return new Set(stellaStage(p).filter(sfnCharacter).flatMap(card=>[...paletteCardColors(p,card)]));
}
function paletteMarkerColorAiri(p,card){
  return sfnCharacter(card)&&sfnNamed(card,"愛理")&&paletteMashiroMemory(p)&&stellaStage(p).some(source=>
    source.uid!==card.uid&&paletteIs(source,"009")&&source.markers?.length);
}
function palettePlaceWaitingMarker(p,source,eligible,done,{required=false}={}){
  const board=players[p];
  if(!stellaStageSlot(board,source)){done();return}
  stellaChoose(p,"表向きのマーカーにする控え室のカード",board.waiting.filter(eligible),card=>{
    if(card){
      board.waiting.splice(board.waiting.findIndex(entry=>entry.uid===card.uid),1);
      card.faceUp=true;
      (source.markers??=[]).push({card,faceUp:true});
      recordBotMovement(p,card,"waiting","marker");
    }
    done();
  },{optional:!required});
}
function paletteClockSwap(p,done){
  const board=players[p];
  stellaChoose(p,"クロックから手札に戻すカード",board.clock,card=>{
    if(!card){done();return}
    stellaMove(board,"clock",card,"hand");
    stellaChoose(p,"クロックに置く手札",board.hand,payment=>{
      if(payment)stellaMove(board,"hand",payment,"clock");
      resolveBoardRules(p,done);
    });
  },{optional:true});
}
function palettePaidTopClock(p,offerPayment,done,apply){
  const board=players[p];
  if(!board.deck.length&&!board.waiting.length){done();return}
  offerPayment(()=>gbfClockTop(p,done,apply));
}
function paletteSakunoStockReset(p,done){
  const rival=players[1-p],count=rival.stock.length;
  while(rival.stock.length)botMove(rival,"stock",rival.stock.length-1,"deck");
  shuffle(rival.deck);
  sfnStockTop(1-p,count,done);
}

const paletteRareConditions=Object.freeze({
  "palette-airi-link-cx":(p,_source,{placedCx}={})=>Boolean(placedCx?.cx&&paletteMashiroLink(p,placedCx)),
  "palette-airi-link-reverse":(_p,source)=>source.gainedAbilities?.includes("palette-airi-link-take"),
  "palette-konami-treasure":(p,_source,{placedCx}={})=>Boolean(placedCx?.cx&&botTriggerIcons(p,placedCx).includes("トレジャー")),
  "palette-sana-shingo-accelerate":(p,source)=>stellaStage(p).some(card=>card.uid!==source.uid&&sfnNamed(card,"新吾")),
  "palette-sana-shingo-look":(_p,source)=>source.gainedAbilities?.includes("palette-sana-shingo-look"),
  "palette-sakuno-stock-alarm":p=>stellaStage(p).filter(paletteAlly).length>=4
});
const paletteRareActions={
  "palette-miyu-swap":(p,source,done)=>paletteClockSwap(p,done),
  "palette-miyu-salvage":(p,source,done)=>sfnPay(p,"1ストックと手札1枚でキャラを回収",1,1,()=>true,()=>
    stellaSalvage(p,sfnCharacter,done),done),
  "palette-mio-reveal-pump":(p,source,done)=>stellaRevealTop(p,top=>
    top&&paletteAlly(top)?sfnBuffOne(p,sfnCharacter,2000,done):done()),
  "palette-mio-reverse-return":(p,source,done)=>stellaRevealTop(p,top=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!top||stellaLevel(top)<2||!slot){done();return}
    stellaConfirm(p,"美桜を手札に戻す？",use=>{
      if(use)stellaMove(board,slot,source,"hand");
      done();
    });
  }),
  "palette-airi-link-search":(p,source,done)=>stellaChoose(p,"クロックに置く手札",players[p].hand,card=>{
    if(!card){done();return}
    stellaMove(players[p],"hand",card,"clock");
    resolveBoardRules(p,()=>players[p].level.length>=4?done():frierenSearch(p,"ましろ色リンクのキャラをサーチ",
      entry=>sfnCharacter(entry)&&paletteMashiroLink(p,entry),done));
  },{optional:true}),
  "palette-airi-link-cx":(p,source,done)=>sfnSortTopToWaiting(p,()=>{
    (source.gainedAbilities??=[]).push("palette-airi-link-take");
    done();
  }),
  "palette-airi-link-reverse":(p,source,done)=>stellaRevealTop(p,top=>{
    if(top&&sfnCharacter(top)&&paletteMashiroLink(p,top))stellaMove(players[p],"deck",top,"hand");
    resolveBoardRules(p,done);
  }),
  "palette-airi-color-attack":(p,source,done)=>{autoRuleAddTurnStat(source,"power",1000*paletteStageColors(p).size);done()},
  "palette-yuma-marker":(p,source,done)=>palettePlaceWaitingMarker(p,source,()=>true,done),
  "palette-ange-link-look":(p,source,done)=>stellaLookAndTake(p,3,card=>sfnCharacter(card)&&paletteMashiroLink(p,card),false,
    taken=>taken?stellaDiscard(p,done):done()),
  "palette-konami-treasure":(p,source,done)=>sfnSortTop(p,p,2,done),
  "palette-konami-front-weaken":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    stellaChoose(p,"パワーを－1000する相手の前列のキャラ",stellaStage(1-p).filter(card=>sfnFront(1-p,card)&&stellaCanTarget(card)),card=>{
      if(card)autoRuleAddTurnStat(card,"power",-1000);
      done();
    });
  },
  "palette-sana-shingo-accelerate":(p,source,done)=>palettePaidTopClock(p,
    pay=>stellaConfirm(p,"加速で山札の上をクロックに置く？",use=>use?pay():done()),done,()=>{
      (source.gainedAbilities??=[]).push("palette-sana-shingo-look");
      done();
    }),
  "palette-sana-shingo-look":(p,source,done)=>stellaLookAndTake(p,4,()=>true,false,done,undefined,{reveal:false}),
  "palette-sakuno-link-cx-search":(p,source,done)=>palettePaidTopClock(p,
    pay=>sfnPay(p,"クロックと手札1枚を払う",0,1,()=>true,pay,done),done,()=>
      frierenSearch(p,"ましろ色リンクのCXをサーチ",card=>card.cx&&paletteMashiroLink(p,card),()=>
        sfnBuffOne(p,sfnCharacter,1000,done))),
  "palette-yuri-color-look":(p,source,done)=>stellaLookAndTake(p,paletteStageColors(p).size,card=>stellaLevel(card)>=1,false,
    taken=>taken?stellaDiscard(p,done):done()),
  "palette-sakuno-stock-reset":(p,source,done)=>sfnPay(p,"手札の家庭的な妹 桜乃を控え室に置く",0,1,card=>paletteIs(card,"080"),()=>
    paletteSakunoStockReset(p,done),done),
  "palette-sakuno-stock-alarm":(p,source,done)=>stellaConfirm(p,"山札の上をストックに置く？",use=>use?sfnStockTop(p,1,done):done())
};

function paletteGrantedRetreat(p,source,done){
  const candidates=stellaStage(p).filter(card=>card.uid!==source.uid&&sfnCharacter(card));
  stellaChoose(p,"後列へ動かす他のキャラ",candidates,card=>roseMoveToRear(p,card,90,done));
}
function paletteMioRestoreActions(p,departed,slot){
  if(!paletteAlly(departed))return [];
  return stellaStage(p).filter(source=>source.uid!==departed.uid&&paletteIs(source,"006")&&!sfnFront(p,source))
    .map(source=>({p,card:source,run:done=>{
      const board=players[p],current=stellaStageSlot(board,source);
      const target=board.waiting.find(card=>card.uid===departed.uid);
      if(!current?.startsWith("back")||!target){done();return}
      stellaConfirm(p,"美桜を控え室に置いて、仲間を元の枠へ戻す？",use=>{
        if(!use){done();return}
        stellaMove(board,current,source,"waiting");
        const occupant=board[slot].at(-1);
        if(occupant)stellaMove(board,slot,occupant,"waiting");
        const restored=stellaMove(board,"waiting",target,slot);
        if(restored)restored.orientation=90;
        done();
      });
    }}));
}
function paletteHasSanaAbility(p,card){
  return sfnCharacter(card)&&sfnNamed(card,"紗凪")&&paletteMashiroMemory(p)&&stellaStage(p).some(source=>
    source.uid!==card.uid&&paletteIs(source,"050")&&source.markers?.length);
}
const paletteSanaGrantedAbility=Object.freeze({id:"palette-sana-granted-search",type:"activated",timing:"main",
  category:"手札1枚と自身を山札の下に置いて同OSをサーチ"});
function palettePannyaActions(p){
  return stellaStage(p).filter(card=>paletteIs(card,"046")&&!sfnActive(card,"palettePannyaUsed")&&paletteOthers(p,card).length)
    .flatMap(card=>{
      sfnApply(card,"palettePannyaUsed");
      return botTriggeredActions(p,card,"on_palette_activate");
    });
}

function paletteStockRecover(p,source,done){
  const board=players[p],seen=[...board.stock];
  if(!seen.length){done();return}
  sfnChooseMany(p,"ストックから手札に戻す桜乃",seen.filter(card=>paletteIs(card,"075")),4,picks=>{
    stellaShow(p,"相手に公開する桜乃",picks,()=>{
      for(const card of picks)stellaMove(board,"stock",card,"hand");
      sfnChooseMany(p,"残りのストックを下から並べる",board.stock,board.stock.length,order=>{
        board.stock.splice(0,board.stock.length,...order);
        sfnChooseMany(p,"手札からストックに置く順番を下から選ぶ",board.hand,picks.length,payment=>{
          for(const card of payment)stellaMove(board,"hand",card,"stock");
          done();
        },{optional:false});
      },{optional:false});
    });
  },{shown:seen});
}
function paletteShingoDeploy(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>{
    stellaMove(board,slot,source,"waiting");
    stellaChoose(p,"新吾がいた枠に置くキャラ",board.hand.filter(card=>paletteAlly(card)&&
      autoRuleHandLevel(p,card,botDefinition(card))<=board.level.length),card=>{
      const entrant=card&&stellaMove(board,"hand",card,slot);
      if(entrant)botStageEntry(p,entrant,"hand",done);
      else done();
    },{optional:true});
  },done);
}
function paletteAnzuSwap(p,source,done){
  const marker=source.markers?.find(entry=>entry.faceUp&&paletteIs(entry.card,"093"));
  if(source.orientation!==0||!marker||!stellaStageSlot(players[p],source)){done();return}
  source.orientation=90;
  navelReplaceStage(p,source,[marker.card],done,{mandatory:true,arrived:(finish,entrant)=>{
    entrant.paletteAnzuReturn={turn:match.turn.number,uid:source.uid};
    finish();
  }});
}
function paletteAnzuEndActions(p){
  return stellaStage(p).flatMap(source=>{
    const pending=source.paletteAnzuReturn;
    if(pending?.turn!==match.turn.number)return [];
    delete source.paletteAnzuReturn;
    const target=source.markers?.find(marker=>marker.card.uid===pending.uid)?.card;
    return target?[{label:"もう一人のあたし 杏・ターン終了時に入れ替える",
      run:done=>navelReplaceStage(p,source,[target],done,{mandatory:true})}]:[];
  });
}
function paletteRareActivationReady(p,source,id){
  if(id==="palette-c-gender-marker")return source.orientation===0&&!source.markers?.length&&
    players[p].waiting.some(card=>paletteIs(card,"021"));
  if(["palette-c-miu-pump","palette-c-yuiko-order"].includes(id))return source.orientation===0;
  if(["palette-c-nao-look","palette-c-sana-weaken"].includes(id))return players[p].stock.length>0;
  if(id==="palette-anzu-marker")return source.orientation===0&&!source.markers?.length&&players[p].waiting.some(card=>paletteIs(card,"093"));
  if(id==="palette-anzu-swap")return source.orientation===0&&source.markers?.some(entry=>entry.faceUp&&paletteIs(entry.card,"093"));
  if(["palette-mio-rest-pump","palette-konami-front-weaken","palette-pannya-pump"].includes(id))return source.orientation===0;
  if(["palette-shingo-deploy","palette-sana-granted-search"].includes(id))return players[p].hand.length>0;
  return true;
}
Object.assign(paletteRareActions,{
  "palette-airi-retreat-grant":(p,source,done)=>stellaChoose(p,"後列移動の能力を与えるキャラ",stellaStage(p).filter(sfnCharacter),card=>{
    if(card)(card.gainedAbilities??=[]).push("palette-airi-retreat");
    done();
  }),
  "palette-airi-cx-pump":(p,source,done)=>stellaChoose(p,"次の相手ターンの終わりまでパワー＋500",stellaStage(p).filter(sfnCharacter),card=>{
    if(card)prdBoostThroughOpponentTurn(p,card,500);
    done();
  }),
  "palette-mio-rest-pump":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    sfnBuffOne(p,paletteAlly,1500,done);
  },
  "palette-shingo-marker":(p,source,done)=>palettePlaceWaitingMarker(p,source,card=>paletteIs(card,"076"),done),
  "palette-airi-memory-marker":(p,source,done)=>palettePlaceWaitingMarker(p,source,()=>true,done),
  "palette-pannya-soul":(p,source,done)=>stellaChoose(p,"ソウルを＋1するましろ色リンクのキャラ",
    stellaStage(p).filter(card=>sfnCharacter(card)&&paletteMashiroLink(p,card)),card=>{
      if(card)autoRuleAddTurnStat(card,"soul",1);
      done();
    }),
  "palette-pannya-pump":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    stellaChoose(p,"次の相手ターンの終わりまでパワー＋1000",
      stellaStage(p).filter(card=>sfnCharacter(card)&&paletteMashiroLink(p,card)),card=>{
        if(card)prdBoostThroughOpponentTurn(p,card,1000);
        done();
      });
  },
  "palette-anzu-marker":(p,source,done)=>{
    if(!paletteRareActivationReady(p,source,"palette-anzu-marker")){done();return}
    source.orientation=90;
    const board=players[p];
    stellaChoose(p,"表向きのマーカーにするエレオノーラ",board.waiting.filter(card=>paletteIs(card,"093")),card=>{
      board.waiting.splice(board.waiting.indexOf(card),1);
      card.faceUp=true;
      (source.markers??=[]).push({card,faceUp:true});
      recordBotMovement(p,card,"waiting","marker");
      done();
    });
  },
  "palette-anzu-swap":paletteAnzuSwap,
  "palette-sana-granted-search":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!paletteHasSanaAbility(p,source)){done();return}
    sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>{
      stellaMove(board,slot,source,"deck","bottom");
      frierenSearch(p,"同じOSのキャラをサーチ",paletteAlly,done);
    },done);
  },
  "palette-shingo-stock-recover":paletteStockRecover,
  "palette-shingo-cx-pump":(p,source,done)=>sfnBuffOne(p,paletteAlly,1000,done),
  "palette-shingo-deploy":paletteShingoDeploy,
  "palette-eleonora-trigger-salvage":(p,source,done)=>sfnPay(p,"手札のCXを捨ててキャラを回収",0,1,card=>card.cx,()=>
    stellaSalvage(p,sfnCharacter,done),done)
});

const paletteFrontSlots=["front0","front1","front2"];
const paletteRearSlots=["back0","back1"];
const paletteMarked=(card,number)=>paletteIs(card,number)&&card.markers?.length;
const paletteMachiReady=(p,source)=>["076","082"].every(number=>paletteOthers(p,source).some(card=>paletteIs(card,number)));
const paletteSouReady=(p,source)=>match.turn.player===p&&paletteOthers(p,source).length>=2;
const paletteBattleOpponent=(p,{opposingUid})=>stellaStage(1-p).find(card=>card.uid===opposingUid);
const paletteEarlyOpponent=(p,card)=>stellaLevel(card)>players[1-p].level.length;
const paletteStanding=(p,eligible=paletteAlly)=>stellaStage(p).filter(card=>card.orientation===0&&eligible(card));
const paletteCannotClock=p=>stellaStage(p).some(card=>paletteIs(card,"068"));
const paletteCannotUseCounters=p=>stellaStage(p).some(card=>paletteIs(card,"085"));
const paletteColorExempt=(p,card)=>sfnNamed(card,"桜乃")&&paletteMashiroMemory(p)&&
  stellaStage(p).some(source=>paletteMarked(source,"083"));
const paletteRearAttackSlots=(p,slot,card)=>slot==="front1"&&card&&paletteIs(card,"036")&&!frierenExpansionGreatPerformance(p)?
  paletteRearSlots.filter(zone=>players[1-p][zone].at(-1)?.faceUp):[];

function paletteFrontSupport(p,card){
  const board=players[p],index=paletteFrontSlots.indexOf(stellaStageSlot(board,card));
  if(index<0)return [];
  return paletteRearSlots.filter((slot,i)=>i===index||i+1===index)
    .flatMap(slot=>board[slot].filter(source=>source.faceUp));
}
function paletteTraits(card,traits,knownOwner){
  if(!card.id.startsWith("OS14/")&&!players.some(board=>paletteRearSlots.some(slot=>
    board[slot].some(source=>source.faceUp&&(paletteIs(source,"026")||paletteIs(source,"061"))))))return traits;
  const p=knownOwner??players.findIndex(board=>stellaStageSlot(board,card));
  const slot=p>=0?stellaStageSlot(players[p],card):null;
  if(!slot)return traits;
  const extra=[],support=paletteFrontSupport(p,card);
  if(paletteIs(card,"005")&&slot.startsWith("back"))extra.push("お弁当");
  if(paletteMarked(card,"010"))extra.push("涙");
  if(paletteIs(card,"011")&&paletteMachiReady(p,card))extra.push("妄想");
  if(support.some(source=>paletteIs(source,"026")))extra.push("料理");
  if(sfnNamed(card,"みう")&&support.some(source=>paletteIs(source,"061")))extra.push("上手いキスの仕方");
  if(paletteIs(card,"066")&&stellaStage(p).some(source=>source!==card&&sfnNamed(source,"理央")))extra.push("男装");
  const base=sfnActive(card,"paletteSakunoNoLie")?traits?.filter(trait=>trait!=="嘘"):traits;
  return extra.length?[...new Set([...(base??[]),...extra])]:base;
}
const paletteAdditionalName=card=>card&&paletteMarked(card,"092")?"手錠で急接近 夕莉＆悠真":null;
function paletteCommonPower(p,card,stage){
  const others=stage.filter(entry=>entry!==card);
  const allOs=paletteAlly(card);
  let power=paletteFrontSupport(p,card).reduce((sum,source)=>sum+
    (paletteMarked(source,"010")?1000:0)+(paletteIs(source,"061")&&sfnNamed(card,"みう")?1000:0),0);
  if(others.filter(sfnCharacter).length<=1)power+=others.filter(source=>paletteIs(source,"028")).length*1500;
  if(allOs)power+=others.filter(source=>paletteIs(source,"083")).length*500;
  if(paletteIs(card,"011")&&paletteMachiReady(p,card))power+=2000;
  if(paletteIs(card,"034")&&paletteSouReady(p,card))power+=3500;
  if(paletteIs(card,"062")&&stage.every(paletteAlly))power+=1500;
  if(paletteMarked(card,"092"))power+=8000;
  if(paletteIs(card,"094"))power+=others.filter(source=>paletteAlly(source)&&paletteRearSlots.includes(stellaStageSlot(players[p],source))).length*2500;
  return power;
}
function paletteCommonSoul(p,card){
  if(!stellaStageSlot(players[p],card))return 0;
  const rio=sfnNamed(card,"紗凪")?stellaStage(p).filter(source=>card!==source&&paletteIs(source,"060")).length:0;
  return Number(Boolean(paletteMarked(card,"092")))+rio;
}
function paletteHandEncore(p,card){
  if(paletteIs(card,"066"))return players[p].hand.filter(paletteAlly);
  return paletteTinaHandEncore(p,card)||sfnActive(card,"paletteKotaroEncore")||
    paletteIs(card,"062")&&stellaStage(p).every(paletteAlly)?players[p].hand.filter(sfnCharacter):[];
}

function paletteChooseStage(p,owner,title,eligible,apply,done,{optional=false}={}){
  stellaChoose(p,title,stellaStage(owner).filter(eligible),card=>{
    if(card)apply(card);
    done();
  },{optional});
}
function paletteRemoveOpponent(p,eligible,to,position,done,options){
  const board=players[1-p];
  paletteChooseStage(p,1-p,"相手のキャラを選ぶ",card=>stellaCanTarget(card)&&eligible(card),
    card=>stellaMove(board,stellaStageSlot(board,card),card,to,position),done,options);
}
function paletteRestFor(p,title,eligible,count,stock,apply,done){
  const candidates=paletteStanding(p,eligible);
  if(isBotControlled(p))candidates.sort((a,b)=>Number(sfnFront(p,a))-Number(sfnFront(p,b)));
  if(candidates.length<count||players[p].stock.length<stock){done();return}
  stellaConfirm(p,title,use=>{
    if(!use){done();return}
    sfnChooseMany(p,"レストするキャラ",candidates,count,resting=>{
      if(resting.length!==count){done();return}
      autoRulePay(p,stock);
      for(const card of resting)card.orientation=90;
      apply();
    },{optional:false});
  });
}
function paletteWaitingIntoDeck(p,done,cards=[...players[p].waiting]){
  const board=players[p];
  for(const card of cards)stellaMove(board,"waiting",card,"deck");
  shuffle(board.deck);
  resolveBoardRules(p,done);
}
function paletteSwapZones(p,left,leftCard,right,rightCard){
  const board=players[p],i=board[left].indexOf(leftCard),j=board[right].indexOf(rightCard);
  if(i<0||j<0)return;
  board[left][i]=rightCard;
  board[right][j]=leftCard;
  recordBotMovement(p,leftCard,left,right);
  recordBotMovement(p,rightCard,right,left);
}
function palettePlaceFrom(p,card,from,zones,done){
  const board=players[p];
  sfnChoice(p,"舞台に置く枠を選ぶ",zones.map(zone=>[labels[zone],()=>{
    if(!board[from].includes(card)){done();return}
    const previous=board[zone].at(-1);
    if(previous)stellaMove(board,zone,previous,"waiting");
    stellaMove(board,from,card,zone);
    botStageEntry(p,card,from,done);
  }]),done);
}

function paletteReverseMove(p,source,done,context,destination,{selfBottom=false}={}){
  const board=players[p],rival=players[1-p],target=paletteBattleOpponent(p,context);
  if(!target||destination==="clock"&&!rival.clock.length){done();return}
  stellaConfirm(p,"バトル相手を"+labels[destination]+"に置く？",use=>{
    if(!use){done();return}
    if(destination==="clock")botMove(rival,"clock",rival.clock.length-1,"waiting");
    stellaMove(rival,stellaStageSlot(rival,target),target,destination,destination==="deck"?"bottom":"top");
    if(destination==="stock")botMove(rival,"stock",0,"waiting");
    const sourceSlot=stellaStageSlot(board,source);
    if(selfBottom&&sourceSlot)stellaMove(board,sourceSlot,source,"deck","bottom");
    resolveBoardRules(1-p,done);
  });
}
function paletteAiriShuffleStage(p,done){
  const rival=players[1-p];
  frierenMill(p,3,false,milled=>{
    if(!milled.some(card=>card.cx)){done();return}
    sfnChooseMany(p,"一時的に思い出に置く相手のキャラ",stellaStage(1-p).filter(stellaCanTarget),4,chosen=>{
      for(const card of chosen)stellaMove(rival,stellaStageSlot(rival,card),card,"memory");
      const hidden=[...chosen],placed=[];
      for(const card of hidden)card.faceUp=false;
      shuffle(hidden);
      function place(){
        if(!hidden.length){
          for(const [card,slot] of placed){
            card.faceUp=true;
            recordBotMovement(1-p,card,"memory",slot);
          }
          function enter(index){
            if(index===placed.length){done();return}
            botStageEntry(1-p,placed[index][0],"memory",()=>enter(index+1));
          }
          enter(0);
          return;
        }
        sfnChoice(p,"裏向きのキャラを置く空き枠",botSlots.filter(slot=>!rival[slot].length).map(slot=>[labels[slot],()=>{
          const card=hidden.shift();
          rival.memory.splice(rival.memory.indexOf(card),1);
          card.faceUp=false;
          autoRuleStageChange(card,"memory",slot,1-p);
          rival[slot].push(card);
          placed.push([card,slot]);
          place();
        }]),done);
      }
      place();
    });
  });
}
function palettePoolReveal(p,done){
  const board=players[p],cards=board.deck.slice(-3).reverse();
  if(paletteColors(cards).size<3){stellaShow(p,"山札の上を公開",cards,done);return}
  if(isBotControlled(p))autoRuleLog("山札の上を公開："+cards.map(stellaName).join("、"));
  stellaChoose(p,"公開したカードから手札に加える",cards,picked=>{
    for(const card of cards)stellaMove(board,"deck",card,card===picked?"hand":"waiting");
    resolveBoardRules(p,done);
  },{optional:true});
}
function paletteKonamiClockBottom(p,done){
  const board=players[p],clock=board.clock[0];
  if(!clock){done();return}
  stellaChoose(p,"クロックの一番下と入れ替えるキャラ",board.waiting.filter(paletteAlly),card=>{
    if(card)paletteSwapZones(p,"clock",clock,"waiting",card);
    done();
  },{optional:true});
}
function paletteAngeResonance(p){
  const shingo=players[p].hand.find(card=>paletteIs(card,"076"));
  if(!shingo||!paletteMashiroMemory(p))return [];
  const stage=stellaStage(p),support=stage.filter(card=>paletteMarked(card,"026"));
  return stage.filter(card=>sfnNamed(card,"アンジェ")).flatMap(source=>support.filter(card=>card!==source).map(()=>({
    label:stellaName(source)+"・共鳴でパワー＋2000",
    location:botActionLocation(p,source),
    run:done=>stellaConfirm(p,"手札の瓜生新吾を公開する？",use=>{
      if(!use||!players[p].hand.includes(shingo)){done();return}
      stellaShow(p,"共鳴・手札の瓜生新吾",[shingo],()=>{
        autoRuleAddTurnStat(source,"power",2000);
        done();
      });
    })
  })));
}
function paletteAngeRecovery(p,card){
  if(!sfnCharacter(card))return [];
  return stellaStage(1-p).filter(source=>paletteIs(source,"038")&&!sfnActive(source,"paletteAngeStockUsed")).flatMap(source=>{
    sfnApply(source,"paletteAngeStockUsed");
    return [{p:1-p,card:source,timing:"palette_opponent_recover"}];
  });
}
function paletteAiriCancel(p,source){
  if(!paletteIs(source,"016")||source.stellaEntryTurn!==match.turn.number||sfnActive(source,"paletteAiriBurnUsed"))return [];
  sfnApply(source,"paletteAiriBurnUsed");
  return botTriggeredActions(p,source,"palette_damage_cancel");
}

const paletteCommonConditions=Object.freeze({
  "palette-c-airi-stock":(p,_source,context)=>{const card=paletteBattleOpponent(p,context);return card&&stellaLevel(card)<=2},
  "palette-c-konami-clock":(p,_source,context)=>{const card=paletteBattleOpponent(p,context);return card&&stellaLevel(card)<=0},
  "palette-c-ange-clock":(p,_source,context)=>{const card=paletteBattleOpponent(p,context);return card&&paletteEarlyOpponent(p,card)},
  "palette-c-ange-entry":p=>players[p].level.length>=1,
  "palette-c-sou-attack":(p,source)=>paletteSouReady(p,source)&&(botDefinition(palettePhysicalOpposite(p,source))?.stats?.cost??-1)>=2,
  "palette-c-sou-stock":paletteSouReady,
  "palette-c-mio-remill":p=>paletteStageColors(p).size>=4,
  "palette-c-konami-stock":p=>paletteStageColors(p).size>=4,
  "palette-c-sana-opposite-pump":(p,source)=>{const target=palettePhysicalOpposite(p,source);return target&&stellaLevel(target)===2},
  "palette-c-miu-reverse-stock":(_p,source)=>source.stellaEntryTurn===match.turn.number,
  "palette-c-sana-help":(_p,_source,{defender})=>Boolean(defender&&sfnNamed(defender,"みう")),
  "palette-c-anzu-reverse":(p,_source,context)=>{const card=paletteBattleOpponent(p,context);return card&&paletteEarlyOpponent(p,card)},
  "palette-c-sakuno-bottom":(p,_source,context)=>(botDefinition(paletteBattleOpponent(p,context))?.stats?.cost??Infinity)<=0,
  "palette-c-sakuno-backup-stock":p=>stellaStage(p).every(paletteAlly),
  "palette-c-tina-entry-stock":(p,source)=>paletteOthers(p,source).length>=4
});
function palettePhysicalOpposite(p,source){
  const slot=stellaStageSlot(players[p],source);
  return slot?.startsWith("front")?players[1-p][autoRuleOpposite(slot)].at(-1):null;
}

const paletteCommonActions={
  "palette-c-gender-clear":(p,source,done)=>{
    for(const {card} of source.markers??[]){
      card.faceUp=true;
      players[p].waiting.push(card);
      recordBotMovement(p,card,"marker","waiting");
    }
    delete source.markers;
    done();
  },
  "palette-c-gender-marker":(p,source,done)=>{
    if(!paletteRareActivationReady(p,source,"palette-c-gender-marker")){done();return}
    source.orientation=90;
    palettePlaceWaitingMarker(p,source,card=>paletteIs(card,"021"),done,{required:true});
  },
  "palette-c-mio-remill":(p,source,done)=>sfnPay(p,"1ストックで自分の控え室を山札に戻す",1,0,()=>true,
    ()=>paletteWaitingIntoDeck(p,done),done),
  "palette-c-airi-shuffle":(p,source,done)=>paletteAiriShuffleStage(p,done),
  "palette-c-airi-stock":(p,source,done,context)=>paletteReverseMove(p,source,done,context,"stock"),
  "palette-c-airi-burn":(p,source,done)=>frierenMill(p,1,false,([card])=>
    card?botAbilityDamage(1-p,stellaLevel(card)+1,done,source):done()),
  "palette-c-pool-reveal":(p,source,done)=>palettePoolReveal(p,done),
  "palette-c-pool-clock":(p,source,done)=>paletteKonamiClockBottom(p,done),
  "palette-c-konami-mill":(p,source,done)=>stellaConfirm(p,"山札の上から3枚を控え室に置く？",use=>use?frierenMill(p,3,false,done):done()),
  "palette-c-konami-clock":(p,source,done,context)=>paletteReverseMove(p,source,done,context,"clock"),
  "palette-c-konami-bottom":(p,source,done)=>{
    if(stellaStage(1-p).filter(card=>sfnFront(1-p,card)).length>1){done();return}
    paletteRemoveOpponent(p,card=>sfnFront(1-p,card)&&botDefinition(card).stats.cost<=0,"deck","bottom",done,{optional:true});
  },
  "palette-c-nao-blink":(p,source,done)=>stellaChoose(p,"一時的に思い出にする相手のキャラ",stellaStage(1-p).filter(stellaCanTarget),card=>{
    if(!card){done();return}
    const board=players[1-p];
    stellaMove(board,stellaStageSlot(board,card),card,"memory");
    stellaPlace(1-p,"memory",card,done);
  },{optional:true}),
  "palette-c-nao-look":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!board.stock.length){done();return}
    autoRulePay(p,1);
    stellaMove(board,slot,source,"waiting");
    stellaLookAndTake(p,4,paletteAlly,false,done);
  },
  "palette-c-aoi-early":(p,source,done)=>sfnPay(p,"手札2枚で早出しキャラを控え室へ",0,2,()=>true,
    ()=>paletteRemoveOpponent(p,card=>paletteEarlyOpponent(p,card),"waiting","top",done),done),
  "palette-c-ange-memory":(p,source,done)=>{
    const slot=stellaStageSlot(players[p],source);
    if(!slot){done();return}
    stellaConfirm(p,"幼児化 アンジェを思い出に置く？",use=>{
      if(use){
        stellaMove(players[p],slot,source,"memory");
        (match.bot.paletteTinaReturns??=[]).push({player:p,turn:match.turn.number+(match.turn.player===p?2:1),number:"032"});
      }
      done();
    });
  },
  "palette-c-ange-entry":(p,source,done)=>sfnPay(p,"1ストックと手札1枚でアンジェを前列へ",1,1,()=>true,
    ()=>palettePlaceFrom(p,source,"waiting",paletteFrontSlots,done),done),
  "palette-c-ange-clock":(p,source,done,context)=>paletteReverseMove(p,source,done,context,"clock",{selfBottom:true}),
  "palette-c-sou-attack":(p,source,done)=>{autoRuleAddTurnStat(source,"power",4000);done()},
  "palette-c-sou-stock":(p,source,done)=>purpleWaitingTo(p,paletteAlly,"stock",done,{optional:true}),
  "palette-c-ange-remill":(p,source,done)=>palettePaidTopClock(p,
    pay=>stellaConfirm(p,"山札の上をクロックに置いて相手の控え室を山札に戻す？",use=>use?pay():done()),
    done,()=>paletteWaitingIntoDeck(1-p,done)),
  "palette-c-konami-retire":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(slot)stellaMove(board,slot,source,"waiting");
    done();
  },
  "palette-c-konami-stock":(p,source,done)=>purpleWaitingTo(p,paletteAlly,"stock",done,{optional:true}),
  "palette-c-konami-bounce":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    stellaMove(board,slot,source,"waiting");
    paletteRemoveOpponent(p,()=>true,"hand","top",done);
  },
  "palette-c-ange-mutual":(p,source,done)=>purpleWaitingTo(p,paletteAlly,"hand",
    ()=>purpleWaitingTo(1-p,sfnCharacter,"hand",done,{optional:true}),{optional:true}),
  "palette-c-ange-recover-stock":(p,source,done)=>stellaConfirm(p,"相手の回収により山札の上をストックに置く？",use=>use?sfnStockTop(p,1,done):done())
};

function paletteMiuMill(p,done,remaining=3){
  if(!remaining||players[p].level.length>=4){done();return}
  const next=()=>paletteMiuMill(p,done,remaining-1);
  frierenMill(p,1,false,([card])=>card?.cx?
    paletteRemoveOpponent(p,target=>stellaLevel(target)<=0,"deck","bottom",next,{optional:true}):next());
}
function paletteMiuDefend(p,source,done,{arrived}){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  stellaConfirm(p,"みうをクロックに置き、飛び蹴り 紗凪と交代する？",use=>{
    if(!use){done();return}
    stellaMove(board,slot,source,"clock");
    resolveBoardRules(p,()=>{
      if(board.level.length>=4){done();return}
      stellaChoose(p,"防御キャラとして出す飛び蹴り 紗凪",board.hand.filter(card=>paletteIs(card,"062")),card=>{
        if(!card||board[slot].length){done();return}
        stellaMove(board,"hand",card,slot);
        const finish=()=>botStageEntry(p,card,"hand",done);
        if(arrived)arrived(finish,card);
        else finish();
      },{optional:true});
    });
  });
}
function paletteSanaHelp(p,source,done,{defending}){
  const board=players[p],slot=stellaStageSlot(board,source);
  const defender=defending();
  if(!slot||!defender){done();return}
  stellaConfirm(p,"紗凪を控え室に置き、防御キャラを＋2500する？",use=>{
    if(use){
      stellaMove(board,slot,source,"waiting");
      autoRuleAddTurnStat(defender,"power",2500);
    }
    done();
  });
}
function paletteKotaroChange(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  sfnPay(p,"1ストックと同OSキャラ2枚を払ってチェンジ",1,2,paletteAlly,()=>{
    stellaMove(board,slot,source,"hand");
    stellaChoose(p,"チェンジで出すコタロー（真の姿）",board.waiting.filter(card=>paletteIs(card,"095")),card=>{
      if(!card){done();return}
      stellaMove(board,"waiting",card,slot);
      botStageEntry(p,card,"waiting",()=>botDispatch(card,"from_palette_change",done,p));
    });
  },done);
}
function paletteYuriEncoreActions(p){
  const pending=match.bot.paletteYuriRecoveries??[];
  const current=pending.filter(entry=>entry.player===p&&entry.turn===match.turn.number);
  match.bot.paletteYuriRecoveries=pending.filter(entry=>entry.turn>match.turn.number||
    entry.turn===match.turn.number&&entry.player!==p);
  return current.map(()=>({
    label:"別れの言葉 夕莉・控え室の浅葉悠真を回収",
    run:done=>purpleWaitingTo(p,card=>paletteIs(card,"021"),"hand",done,{optional:true})
  }));
}

function paletteKotaroTop(p,source,done){
  sfnPay(p,"1ストックと手札1枚で相手のレベル0以下を山札の上に置く",1,1,()=>true,
    ()=>paletteRemoveOpponent(p,card=>stellaLevel(card)<=0,"deck","top",done),done);
}

Object.assign(paletteCommonActions,{
  "palette-c-sana-rio-level":(p,source,done)=>{
    const board=players[p];
    if(!board.waiting.length){done();return}
    stellaChoose(p,"入れ替えるレベル置場のカード",board.level,level=>{
      if(!level){done();return}
      stellaChoose(p,"入れ替える控え室のカード",board.waiting,waiting=>{
        if(waiting)paletteSwapZones(p,"level",level,"waiting",waiting);
        done();
      });
    },{optional:true});
  },
  "palette-c-sana-rio-pump":(p,source,done)=>sfnBuffOne(p,paletteAlly,1500,done),
  "palette-c-miu-defend":paletteMiuDefend,
  "palette-c-miu-mill":(p,source,done)=>paletteMiuMill(p,done),
  "palette-c-miu-pump":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    sfnBuffOne(p,paletteAlly,2000,done);
  },
  "palette-c-anzu-rest-draw":(p,source,done)=>paletteRestFor(p,"1ストックとキャラ2枚のレストで1枚引く？",
    paletteAlly,2,1,()=>stellaDraw(p,1,done),done),
  "palette-c-sana-entry-pump":(p,source,done)=>{autoRuleAddTurnStat(source,"power",3000);done()},
  "palette-c-sana-opposite-pump":(p,source,done)=>{autoRuleAddTurnStat(source,"power",6000);done()},
  "palette-c-hanako-entry-pump":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",stellaStage(p).filter(paletteAlly).length*500);
    done();
  },
  "palette-c-hanako-event":(p,source,done)=>sfnPay(p,"手札1枚で恋がさくころ桜どきを回収",0,1,()=>true,
    ()=>stellaSalvage(p,card=>paletteIs(card,"069"),done),done),
  "palette-c-miu-reverse-stock":(p,source,done)=>paletteRestFor(p,"他の同OSキャラをレストして1ストックにする？",
    card=>card!==source&&paletteAlly(card),1,0,()=>sfnStockTop(p,1,done),done),
  "palette-c-miu-pannya":(p,source,done)=>stellaChoose(p,"山札の下に置く舞台のぱんにゃ",
    paletteOthers(p,source).filter(card=>paletteIs(card,"046")),card=>{
      if(!card){done();return}
      const board=players[p];
      stellaMove(board,stellaStageSlot(board,card),card,"deck","bottom");
      stellaDraw(p,1,done);
    },{optional:true}),
  "palette-c-rio-search":(p,source,done)=>sfnPay(p,"同OSのキャラを捨てて瓜生新吾をサーチ",0,1,paletteAlly,
    ()=>frierenSearch(p,"山札から瓜生新吾を選ぶ",card=>paletteIs(card,"076"),done),done),
  "palette-c-yuiko-order":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    autoRuleReorderTop(p,done,true);
  },
  "palette-c-sana-help":paletteSanaHelp,
  "palette-c-miu-backup-shuffle":(p,source,done)=>sfnPay(p,"手札1枚で相手の控え室から2枚まで山札に戻す",0,1,()=>true,()=>{
    sfnChooseMany(p,"相手の山札に戻すカード",players[1-p].waiting,2,cards=>paletteWaitingIntoDeck(1-p,done,cards));
  },done),
  "palette-c-anzu-soul":(p,source,done)=>sfnChoice(p,"追加するソウルを宣言",Array.from({length:3},(_,soul)=>["＋"+soul,()=>{
    autoRuleAddTurnStat(source,"soul",soul);
    done();
  }]),done),
  "palette-c-anzu-reverse":(p,source,done,context)=>{
    const target=paletteBattleOpponent(p,context);
    if(!target||target.orientation===180||autoRuleCannotReverse(1-p,target)){done();return}
    stellaConfirm(p,"早出しのバトル相手をリバースする？",use=>{
      if(!use){done();return}
      target.orientation=180;
      autoRuleResolveReversals([{owner:p,source,target,slot:stellaStageSlot(players[1-p],target),
        sourceSlot:stellaStageSlot(players[p],source)}],done);
    });
  },
  "palette-c-sana-team-pump":(p,source,done)=>{autoRuleAddTurnStat(source,"power",paletteOthers(p,source).length*1000);done()},
  "palette-c-sana-burn":(p,source,done)=>stellaConfirm(p,"相手に1ダメージを与える？",use=>use?botAbilityDamage(1-p,1,done,source):done()),
  "palette-c-sana-weaken":(p,source,done)=>{
    if(!players[p].stock.length){done();return}
    autoRulePay(p,1);
    paletteChooseStage(p,1-p,"相手の前列をパワー－1000",card=>sfnFront(1-p,card)&&stellaCanTarget(card),
      card=>autoRuleAddTurnStat(card,"power",-1000),done);
  },
  "palette-c-hayata-bond":(p,source,done)=>palettePaidTopClock(p,
    pay=>stellaConfirm(p,"山札の上をクロックに置いて瓜生新吾を回収する？",use=>use?pay():done()),
    done,()=>stellaSalvage(p,card=>paletteIs(card,"076"),done)),
  "palette-c-yuri-cx-swap":(p,source,done)=>sfnPay(p,"1ストックと手札のCXで控え室のCXを回収",1,1,card=>card.cx,
    ()=>stellaSalvage(p,card=>card.cx,done),done),
  "palette-c-sakuno-lock":(p,source,done)=>paletteChooseStage(p,1-p,"他の枠に動けなくする相手のキャラ",stellaCanTarget,
    card=>sfnApply(card,"paletteMovementLock",match.turn.player===p?1:0),done),
  "palette-c-sakuno-bottom":(p,source,done,context)=>paletteReverseMove(p,source,done,context,"deck"),
  "palette-c-yuri-pump":(p,source,done)=>{autoRuleAddTurnStat(source,"power",4500);done()},
  "palette-c-yuri-yuma":(p,source,done)=>stellaChoose(p,"控え室に置く舞台の浅葉悠真",
    paletteOthers(p,source).filter(card=>paletteIs(card,"021")),card=>{
      if(!card){done();return}
      const board=players[p];
      stellaMove(board,stellaStageSlot(board,card),card,"waiting");
      (match.bot.paletteYuriRecoveries??=[]).push({player:p,turn:match.turn.number});
      purpleRevealMove(p,paletteAlly,"hand",done);
    },{optional:true}),
  "palette-c-sakuno-pump":(p,source,done)=>{autoRuleAddTurnStat(source,"power",stellaStage(p).filter(paletteAlly).length*1000);done()},
  "palette-c-sakuno-defend":(p,source,done,{defending})=>{
    if(!stellaStageSlot(players[p],source)){done();return}
    sfnPay(p,"CXを捨てて防御キャラを＋3000",0,1,card=>card.cx,()=>{
      sfnApply(source,"paletteSakunoNoLie");
      const defender=defending();
      if(defender)autoRuleAddTurnStat(defender,"power",3000);
      done();
    },done);
  },
  "palette-c-kotaro-buff":(p,source,done)=>paletteChooseStage(p,p,"強化する他のティナ",
    card=>card!==source&&sfnNamed(card,"ティナ"),card=>{
      prdBoostThroughOpponentTurn(p,card,1500);
      sfnApply(card,"paletteKotaroEncore",match.turn.player===p?1:0);
    },done),
  "palette-c-kotaro-change":paletteKotaroChange,
  "palette-c-sakuno-backup-stock":(p,source,done)=>stellaConfirm(p,"山札の上をストックに置く？",use=>use?sfnStockTop(p,1,done):done()),
  "palette-c-yuri-marker":(p,source,done)=>palettePlaceWaitingMarker(p,source,card=>paletteIs(card,"021"),done),
  "palette-c-tina-entry-stock":(p,source,done)=>purpleWaitingTo(p,paletteAlly,"stock",done,{optional:true}),
  "palette-c-kotaro-top":paletteKotaroTop,
  "palette-c-kotaro-change-top":paletteKotaroTop
});
