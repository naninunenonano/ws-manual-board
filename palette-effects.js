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

function palettePartnerPower(p,card){
  const stage=stellaStage(p);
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
  if(!target||target.orientation===180||stellaLevel(target)>1||sfnActive(target,"noReverse")){done();return}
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
  return now.map(()=>({location:labels.memory,label:"全てのはじまりの場所で ティナ・思い出から登場",
    run:done=>stellaChoose(p,"思い出から舞台に置くティナ",players[p].memory.filter(card=>paletteIs(card,"090")),card=>{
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
    if(p===1&&players[p].hand.length<5)options.reverse();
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
function palettePlaceWaitingMarker(p,source,eligible,done){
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
  },{optional:true});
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
