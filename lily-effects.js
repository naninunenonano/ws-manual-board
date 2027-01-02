"use strict";

const lilyIs=(card,number)=>card?.id?.startsWith("ALL/")&&sameBotCardNumber(card.id,"ALL/"+number);
const lilyAlly=card=>{
  const definition=botDefinition(card);
  return definition?.type==="character"&&definition.traits?.includes("リリィ");
};
const lilyOthers=(p,source)=>stellaStage(p).filter(card=>card!==source&&lilyAlly(card));
const lilyCx=(p,number)=>players[p].cx.some(card=>lilyIs(card,number));

function lilyPower(p,card){
  if(!card?.faceUp||!lilyAlly(card)||!stellaStageSlot(players[p],card))return 0;
  const others=lilyOthers(p,card),ownTurn=match.turn.player===p;
  let power=ownTurn?1000*others.filter(card=>lilyIs(card,"S127-005")||lilyIs(card,"S76-040")).length:0;
  power+=500*others.filter(card=>lilyIs(card,"S76-P13")).length;
  if(lilyIs(card,"S127-012")&&others.length)power+=1500;
  if(lilyIs(card,"S127-013")&&ownTurn)power+=1000;
  if(lilyIs(card,"S90-050")&&stellaStage(p).every(lilyAlly))power+=1000;
  if(lilyIs(card,"S127-034")&&ownTurn)power+=4000;
  if(lilyIs(card,"S127-002")&&others.length>=2)power+=5000;
  if(lilyIs(card,"S127-043")&&others.length>=4)power+=7500;
  if(lilyIs(card,"S76-003")&&ownTurn&&others.length)power+=2500;
  if(lilyIs(card,"S127-050")&&ownTurn&&players[p].stock.length<=3)power+=2000;
  if(lilyIs(card,"S127-028")&&ownTurn&&others.length)power+=3000;
  if(lilyIs(card,"S76-018"))power+=1000*others.length;
  if(lilyIs(card,"S90-084"))power+=1000*others.filter(ally=>!sfnFront(p,ally)).length;
  if(lilyIs(card,"S90-085")&&players[p].level.reduce((sum,entry)=>sum+(stellaLevel(entry)??0),0)>=2)power+=2000;
  if(others.length>=2){
    if(lilyIs(card,"S127-053"))power+=2000;
    if(lilyIs(card,"S127-054"))power+=1000;
    if(lilyIs(card,"S76-T10"))power+=1000;
    if(lilyBackupBlocked(p,card))power+=3000;
  }
  if(lilyIs(card,"S127-053")&&sfnActive(card,"lilyArayaBuff"))power+=card.lilyArayaPower;
  if(lilyIs(card,"S127-073")&&stellaStage(p).every(lilyAlly))power+=1000;
  power+=1500*players[p].front0.concat(players[p].front1,players[p].front2)
    .filter(source=>source.faceUp&&lilyIs(source,"S127-061")).length;
  if((lilyIs(card,"S127-007")&&ownTurn||lilyIs(card,"S127-052"))&&stellaStage(p).every(lilyAlly)){
    power+=lilyIs(card,"S127-052")?3000:6000;
  }
  return power;
}
function lilyBackupBlocked(p,attacker){
  return lilyIs(attacker,"S127-072")&&match.turn.player===p&&lilyOthers(p,attacker).length>=2;
}
function lilyRecover(p,max,done){
  const board=players[p];
  const candidates=autoRuleBotOrderOpening(p,board.waiting.filter(lilyAlly));
  sfnChooseMany(p,"控え室から手札に戻す《リリィ》",candidates,max,picks=>{
    for(const card of picks)stellaMove(board,"waiting",card,"hand");
    done();
  });
}
function lilyLook(p,max,limit,done){
  const board=players[p];
  botLookUpTo(p,max,viewed=>{
    const candidates=autoRuleBotOrderOpening(p,viewed.filter(lilyAlly));
    sfnChooseMany(p,"手札に加える《リリィ》",candidates,limit,picks=>
      stellaShow(p,"手札に加えるカードを公開",picks,()=>{
        for(const card of viewed)stellaMove(board,"deck",card,picks.includes(card)?"hand":"waiting");
        resolveBoardRules(p,()=>done(picks.length,viewed.filter(card=>!picks.includes(card))));
      }));
  });
}
function lilyStockSoulCx(p,source,done){
  const matches=lilyIs(source,"S76-033")
    ? card=>sfnCharacter(card)&&stellaLevel(card)<=1
    : card=>botDefinition(card)?.color==="青";
  autoRuleStockSoulCx(p,matches,done);
}
function autoRuleStockSoulCx(p,matches,done){
  const board=players[p];
  stellaChoose(p,"控え室からストックに置くカード",board.waiting.filter(matches),card=>{
    if(card)stellaMove(board,"waiting",card,"stock");
    for(const ally of stellaStage(p))autoRuleAddTurnStat(ally,"soul",1);
    done();
  },{optional:true});
}

function lilyShenlinLook(p,done){
  const board=players[p];
  botLookUpTo(p,5,viewed=>{
    const choices=autoRuleBotOrderOpening(p,viewed.filter(lilyAlly));
    sfnChooseMany(p,"公開する《リリィ》を2枚まで選ぶ",choices,2,picked=>{
      stellaShow(p,"選んだ《リリィ》を公開",picked,()=>{
        stellaChoose(p,"手札に加える《リリィ》",picked,hand=>{
          const stock=picked.find(card=>card!==hand);
          function finish(position){
            if(hand)stellaMove(board,"deck",hand,"hand");
            if(stock)stellaMove(board,"deck",stock,"stock",position);
            for(const card of viewed)if(!picked.includes(card))stellaMove(board,"deck",card,"waiting");
            resolveBoardRules(p,done);
          }
          if(stock)sfnChoice(p,"ストックに置く位置",[
            ["ストックの上",()=>finish("top")],["ストックの下",()=>finish("bottom")]
          ],done);
          else finish("top");
        });
      });
    });
  });
}

function lilyClockFromWaiting(p,stock,done,resolve){
  const board=players[p];
  if(board.stock.length<stock||isBotControlled(p)&&board.level.length===3&&board.clock.length>=6){done();return}
  stellaChoose(p,"クロックの下に置く《リリィ》",board.waiting.filter(lilyAlly),card=>{
    if(!card){done();return}
    autoRulePay(p,stock);
    stellaMove(board,"waiting",card,"clock","bottom");
    resolveBoardRules(p,()=>{if(isMatchActive()&&board.level.length<4)resolve();else done()});
  },{optional:true});
}

function lilyAkariRetreat(p,source,done){
  const board=players[p],slots=["back0","back1"].filter(slot=>!board[slot].length);
  const candidates=lilyOthers(p,source).filter(card=>oshiCanMove(card)&&!slots.includes(stellaStageSlot(board,card)));
  if(!slots.length){done();return}
  stellaChoose(p,"後列へ動かす他の《リリィ》",candidates,card=>{
    if(!card){done();return}
    const from=stellaStageSlot(board,card);
    sfnChoice(p,"移動先の後列を選ぶ",slots.map(slot=>[labels[slot],()=>{
      const moved=stellaMove(board,from,card,slot);
      if(moved)moved.orientation=90;
      done();
    }]),done);
  });
}
function lilyClockCost(p,done,resolve){
  const board=players[p];
  sfnPay(p,"1ストックと山札上1枚をクロックへ",1,0,()=>true,()=>
    botRevealTop(p,card=>{card.faceUp=true;board.clock.push(card)},found=>
      found&&isMatchActive()&&board.level.length<4?resolve():done()),done);
}
function lilyLaplace(p,done){
  const board=players[p],top=board.stock.at(-1);
  if(!top){done();return}
  function replace(){
    stellaMove(board,"stock",top,"waiting");
    const options=isBotControlled(p)?[...board.waiting].sort((a,b)=>Number(a.cx)-Number(b.cx)):board.waiting;
    stellaChoose(p,"ストックの一番下に置くカード",options,card=>{
      if(card)stellaMove(board,"waiting",card,"stock","bottom");
      done();
    });
  }
  if(isBotControlled(p)){if(top.cx&&board.waiting.some(card=>!card.cx))replace();else done();return}
  const body=showResolution("ラプラス・ストックの一番上を確認",[top]);
  deckButton(body,"ストックに戻す",()=>{closeResolution();done()});
  deckButton(body,"控え室に置く",()=>{closeResolution();replace()});
}
function lilyShift(p,source,done){
  const board=players[p],position=board.clock.indexOf(source);
  if(position<0){done();return}
  stellaChoose(p,"シフトでクロックの槿と入れ替える青の手札",board.hand.filter(c=>
    botDefinition(c)?.color==="青"),cost=>{
    if(cost){
      const index=board.hand.indexOf(cost);
      board.clock[position]=cost;
      board.hand[index]=source;
      cost.faceUp=true;
      recordBotBattleAction("シフトでクロックと手札を入れ替え",p,[source,cost]);
    }
    done();
  },{optional:true});
}
function lilyStartMain(){
  if(!isMatchActive()||!isAutoRules()||match.turn.phase!=="main")return false;
  const p=match.turn.player,key="lily-main-start:"+match.turn.number;
  if(match.bot.uses[key])return false;
  match.bot.uses[key]=true;
  const actions=[
    ...autoRuleBoardActions(p,"lily_main_start"),
    ...(players[p].clock.at(-1)?botTriggeredActions(p,players[p].clock.at(-1),"lily_clock_main_start"):[]),
    ...players[p].clock.filter(card=>card.faceUp).flatMap(card=>botTriggeredActions(p,card,"lily_shift"))
  ];
  const defending=azlLevelActions(1-p);
  if(!actions.length&&!defending.length)return false;
  runRuleOperation(done=>botResolveTriggered(p,actions,()=>botResolveTriggered(1-p,defending,done)));
  return true;
}
function lilyCompress(p,done){
  const rival=players[1-p];
  sfnChooseMany(1-p,"控え室に残すクライマックス",rival.waiting.filter(card=>card.cx),2,keep=>{
    for(const card of [...rival.waiting])if(!keep.includes(card))stellaMove(rival,"waiting",card,"deck");
    shuffle(rival.deck);
    done();
  },{optional:false});
}
function lilyBotAttackPriority(p,attacker,plans){
  if(!lilyIs(attacker,"S127-055")||!lilyCx(p,"S127-069"))return 0;
  const yuyuReady=plans.some(plan=>lilyIs(plan.attacker,"S127-052"));
  const waiting=players[1-p].waiting;
  return yuyuReady&&waiting.some(card=>!card.cx)?20000:0;
}
function lilyPlaceMarker(p,source,host){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot)return false;
  board[slot].splice(board[slot].indexOf(source),1);
  for(const marker of source.markers??[]){
    marker.card.faceUp=true;
    board[botMarkerExitZone(marker)].push(marker.card);
  }
  delete source.markers;
  autoRuleStageChange(source,slot,"marker",p);
  source.orientation=0;
  (host.markers??=[]).push({card:source,faceUp:true});
  recordBotBattleAction(stellaName(source)+"を"+stellaName(host)+"の表向きマーカーにする",p,[source,host]);
  return true;
}
function lilyNobleKaedeSearch(p,source,done){
  const board=players[p];
  if(!stellaStageSlot(board,source)){done();return}
  const hosts=lilyOthers(p,source).filter(card=>lilyIs(card,"S90-050")&&
    sfnFront(p,card)&&!card.markers?.length);
  stellaChoose(p,"楓を表向きのマーカーにする前列の梨璃",hosts,host=>{
    if(!host||!lilyPlaceMarker(p,source,host)){done();return}
    const candidates=autoRuleBotOrderOpening(p,board.deck.filter(sfnCharacter));
    sfnChooseMany(p,"山札から公開するキャラ",candidates,2,picks=>{
      stellaShow(p,"山札から選んだカードを公開",picks,()=>{
        stellaChoose(p,"手札に加えるキャラ",picks,keep=>{
          for(const card of picks)stellaMove(board,"deck",card,card===keep?"hand":"waiting");
          shuffle(board.deck);
          resolveBoardRules(p,done);
        });
      });
    });
  },{optional:true});
}
function lilyCounterLock(p,done){
  stellaChoose(p,"手札からのカウンターを封じる相手キャラ",stellaStage(1-p).filter(stellaCanTarget),card=>{
    if(card)sfnApply(card,"lilyCounterLock");
    done();
  });
}
function lilyCxSwap(p,done){
  const board=players[p];
  const plan=autoRuleBotEarlyPlan(p);
  const desired=board.level.length>=3?"ALL/S127-069":board.level.length===2?"ALL/S127-026":plan?.cx;
  const choices=isBotControlled(p)?board.deck.filter(card=>card.cx&&sameBotCardNumber(card.id,desired)):board.deck.filter(card=>card.cx);
  if(isBotControlled(p)&&(!choices.length||board.hand.some(card=>sameBotCardNumber(card.id,desired)))){done();return}
  if(!board.hand.some(card=>card.cx)){done();return}
  sfnPay(p,"CX交換に1ストック払う？",1,0,()=>true,()=>
    stellaChoose(p,"山札のCXを選ぶ",choices,entry=>{
      function finish(){shuffle(board.deck);done()}
      if(!entry){finish();return}
      stellaChoose(p,"手札のCXを選ぶ",board.hand.filter(card=>card.cx),cost=>{
        if(!cost){finish();return}
        stellaShow(p,"交換するCX",[entry,cost],()=>{
          stellaMove(board,"hand",cost,"deck");
          stellaMove(board,"deck",entry,"hand");
          finish();
        });
      },{optional:true});
    },{optional:true}),done);
}
const lilyRenkaRestCost=p=>stellaStage(p).filter(card=>card.orientation===0&&lilyAlly(card));

function lilyRenkaGrantStock(p,source,done){
  const standing=lilyRenkaRestCost(p);
  if(standing.length<2){done();return}
  sfnChooseMany(p,"恋花のコストでレストする《リリィ》",standing,2,picks=>{
    if(picks.length!==2){done();return}
    for(const card of picks)card.orientation=90;
    stellaChoose(p,"リバース時のストック能力を与えるキャラ",stellaStage(p).filter(sfnCharacter),target=>{
      if(target){
        if(!sfnActive(target,"lilyRenkaStock")&&target.gainedAbilities){
          target.gainedAbilities=target.gainedAbilities.filter(id=>id!=="lily-renka-reverse");
        }
        (target.gainedAbilities??=[]).push("lily-renka-reverse");
        sfnApply(target,"lilyRenkaStock");
      }
      done();
    });
  });
}

function lilyWaitingGift(p,card,done){
  const board=players[p];
  if(!board.waiting.includes(card)){done();return}
  const move=zone=>()=>{stellaMove(board,"waiting",card,zone);done()};
  sfnChoice(p,stellaName(card)+"・退場時",[
    ["手札に戻す",move("hand")],
    ["ストックに置く",move("stock")]
  ],done,{optional:true});
}

function lilyRaimuSachieLook(p,source,done){
  const board=players[p],hand=board.hand.filter(lilyAlly);
  const other=botSlots.flatMap(slot=>board[slot]).filter(card=>card!==source);
  const costs=isBotControlled(p)?other.filter(card=>card.orientation===180||(
    !sfnFront(p,card)&&!botDefinition(card)?.effects?.some(effect=>effect.brainstorm)
  )):other;
  if(!hand.length||!costs.length||!board.deck.length){done();return}
  if(isBotControlled(p))hand.sort((a,b)=>Number(autoRuleBotKeepsCombo(p,a))-Number(autoRuleBotKeepsCombo(p,b)));
  stellaChoose(p,"コストで山札の下に置く他のキャラ",costs,stageCost=>{
    if(!stageCost){done();return}
    stellaChoose(p,"コストで控え室に置く手札の《リリィ》",hand,handCost=>{
        if(!handCost){done();return}
        stellaMove(board,"hand",handCost,"waiting");
        stellaMove(board,stellaStageSlot(board,stageCost),stageCost,"deck","bottom");
        botLookUpTo(p,4,viewed=>{
          const choices=autoRuleBotOrderOpening(p,viewed);
          stellaChoose(p,"山札から手札に加えるカード",choices,pick=>{
            for(const card of viewed)stellaMove(board,"deck",card,card===pick?"hand":"waiting");
            resolveBoardRules(p,done);
          },{optional:true,shown:viewed});
        });
      },{optional:true});
  },{optional:true});
}

function lilyFumiCxSwap(p,done){
  const board=players[p];
  const desired=autoRuleBotEarlyPlan(p)?.cx??(board.level.length>=3?"ALL/S127-069":null);
  const target=card=>card.cx&&(!isBotControlled(p)||sameBotCardNumber(card.id,desired));
  if(isBotControlled(p)&&(!board.waiting.some(target)||board.hand.some(target))){done();return}
  sfnPay(p,"1ストックと手札のCX1枚を払う",1,1,card=>card.cx,()=>
    stellaSalvage(p,target,done),done);
}

function lilyMumeBackupRefill(p,done){
  const board=players[p];
  if(!board.waiting.length){done();return}
  if(isBotControlled(p)){
    const countCx=cards=>cards.filter(card=>card.cx).length;
    const waiting=board.waiting.concat(board.stock.slice(-2));
    if(countCx(waiting)*board.deck.length<=countCx(board.deck)*waiting.length){done();return}
  }
  sfnPay(p,"追加で2ストックを払って控え室を山札に戻す？",2,0,()=>true,()=>{
    for(const card of [...board.waiting])stellaMove(board,"waiting",card,"deck");
    shuffle(board.deck);
    done();
  },done);
}

const lilyActions={
  "lily-pajama-riri-combo":(p,source,done)=>{
    if(!sfnFront(p,source)||!lilyOthers(p,source).length){done();return}
    lilyRecover(p,1,()=>{
      for(const ally of stellaStage(p))if(ally!==source)autoRuleAddTurnStat(ally,"power",1000);
      done();
    });
  },
  "lily-noble-kaede-entry":(p,source,done)=>{
    if(lilyOthers(p,source).length)autoRuleAddTurnStat(source,"power",2000);
    done();
  },
  "lily-noble-kaede-search":lilyNobleKaedeSearch,
  "lily-shizuka-stock":(p,_source,done)=>{
    const board=players[p];
    const candidates=isBotControlled(p)?board.hand.filter(card=>!card.cx&&!autoRuleBotKeepsCombo(p,card)&&
      (botDefinition(card)?.stats.level??0)>board.level.length):board.hand;
    if(isBotControlled(p)&&board.hand.length<=4){done();return}
    stellaChoose(p,"ストックに置く手札",candidates,card=>{
      if(card)stellaMove(board,"hand",card,"stock");
      done();
    },{optional:true});
  },
  "lily-shizuka-encore-lock":(p,source,done)=>{
    match.bot.uses["lily-encore-lock:"+p]=true;
    autoRuleLog(stellaName(source)+"の効果でアンコールを使えない");
    done();
  },
  "lily-hijiri-shiori-trigger":(p,_source,done,context)=>{
    if(!context.setTriggerChecks||context.hasDoubleTrigger?.()){done();return}
    lilyClockFromWaiting(p,0,done,()=>{context.setTriggerChecks?.(2);done()});
  },
  "lily-raimu-sachie-look":lilyRaimuSachieLook,
  "lily-fumi-sort":(p,_source,done)=>sfnSortTop(p,p,2,done,{mill:false}),
  "lily-fumi-cx-swap":(p,_source,done)=>lilyFumiCxSwap(p,done),
  "lily-exhibit-riri-stock":(p,source,done)=>stellaConfirm(p,"梨璃をストックに置く？",use=>{
    const slot=stellaStageSlot(players[p],source);
    if(use&&slot)stellaMove(players[p],slot,source,"stock");
    done();
  }),
  "lily-battle-riri-cx-buff":(p,_source,done)=>sfnBuffOne(p,sfnCharacter,1000,done),
  "lily-noa-misora-alarm":(p,source,done)=>{
    const board=players[p];
    if(board.level.length<2||board.clock.at(-1)!==source){done();return}
    stellaConfirm(p,"乃彩＆弥宙を山札の下に置く？",use=>{
      if(use)stellaMove(board,"clock",source,"deck","bottom");
      done();
    });
  },
  "lily-mume-backup-refill":(p,_source,done)=>lilyMumeBackupRefill(p,done),
  "lily-yujia-recover":(p,source,done)=>sfnPay(p,"雨嘉の登場時効果で控え室に置く手札",0,1,()=>true,()=>{
    render();
    stellaRevealTop(p,top=>{
      if(!top){done();return}
      const level=top.cx?autoRuleLuminaliaCount(p):botDefinition(top)?.stats?.level??0;
      stellaSalvage(p,card=>sfnCharacter(card)&&stellaLevel(card)<=level,done);
    });
  },done),
  "lily-yujia-marker":(p,source,done)=>{
    const shenlin=()=>stellaStage(p).filter(card=>lilyIs(card,"S127-028"));
    stellaChoose(p,"雨嘉を表向きのマーカーにする前列の神琳",
      shenlin().filter(card=>sfnFront(p,card)),host=>{
        if(!host||!lilyPlaceMarker(p,source,host)){done();return}
        render();
        stellaChoose(p,"能力を与えるマーカー持ちの神琳",shenlin().filter(card=>card.markers?.length),target=>{
          if(target){
            const gifts=sfnActive(target,"lilyShenlinGift")?target.lilyShenlinGifts??0:0;
            target.lilyShenlinGifts=gifts+1;
            sfnApply(target,"lilyShenlinGift",1);
          }
          done();
        });
      },{optional:true});
  },
  "lily-lunatic-enter":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",9000);
    sfnApply(source,"lilyLunatic");
    done();
  },
  "lily-lunatic-reverse":(p,source,done,{opposingUid})=>{
    if(!sfnActive(source,"lilyLunatic")){done();return}
    const rival=players[1-p],target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target){done();return}
    stellaConfirm(p,"リバースしたバトル相手を思い出にする？",use=>{
      if(use)stellaMove(rival,stellaStageSlot(rival,target),target,"memory");
      done();
    });
  },
  "lily-lunatic-end":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(slot&&sfnActive(source,"lilyLunatic"))stellaMove(board,slot,source,"waiting");
    done();
  },
  "lily-yujia-alarm":(p,source,done)=>{
    if(!stellaStage(p).some(lilyAlly)){done();return}
    sfnPay(p,"雨嘉のアラームで控え室に置く《リリィ》",0,1,lilyAlly,()=>{
      render();
      stellaSalvage(p,lilyAlly,done);
    },done);
  },
  "lily-renka-stock":lilyRenkaGrantStock,
  "lily-cx-stock-soul":lilyStockSoulCx,
  "lily-cx-standby":(p,source,done)=>oshiStandby(p,done),
  "lily-soraha-play":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",1500);
    done();
  },
  "lily-soraha-combo":(p,source,done)=>lilyLook(p,2,2,done),
  "lily-cats-tazusa-combo":(p,source,done)=>{
    if(!sfnFront(p,source)){done();return}
    const board=players[p];
    stellaChoose(p,"回収する《凛々しく咲く 鶴紗》",board.waiting.filter(card=>lilyIs(card,"S76-003")),picked=>{
      if(picked)stellaMove(board,"waiting",picked,"hand");
      stellaChoose(p,"ストックに置く《リリィ》",board.waiting.filter(lilyAlly),stock=>{
        if(stock)stellaMove(board,"waiting",stock,"stock");
        done();
      },{optional:true});
    },{optional:true});
  },
  "lily-trial-riri-combo":(p,source,done)=>sfnChooseMany(p,"控え室から回収するキャラ",
    players[p].waiting.filter(sfnCharacter),1,picks=>{
      if(picks.length)stellaMove(players[p],"waiting",picks[0],"hand");
      done();
    }),
  "lily-hervor-kazuha-combo":(p,source,done)=>lilyOthers(p,source).length?
    sfnPay(p,"手札を1枚捨てて《リリィ》を2枚まで回収",0,1,()=>true,()=>lilyRecover(p,2,done),done):done(),
  "lily-hervor-ai-combo":(p,source,done)=>{
    if(!sfnFront(p,source)||!lilyOthers(p,source).length){done();return}
    const board=players[p];
    stellaChoose(p,"回収する《マスコット対決》",board.waiting.filter(card=>stellaName(card)==="マスコット対決"),picked=>{
      if(picked)stellaMove(board,"waiting",picked,"hand");
      autoRuleAddTurnStat(source,"power",1000);
      done();
    },{optional:true});
  },
  "lily-blue-ai-combo":(p,source,done)=>{
    if(!sfnFront(p,source)||!lilyOthers(p,source).length){done();return}
    sfnChoice(p,"《リリィ》を探す領域",[
      ["山札",()=>frierenSearch(p,"山札から手札に加える《リリィ》",lilyAlly,done)],
      ["控え室",()=>lilyRecover(p,1,done)]
    ],done);
  },
  "lily-akari-buff":(p,source,done)=>sfnBuffOne(p,lilyAlly,1500,done),
  "lily-akari-retreat":lilyAkariRetreat,
  "lily-seren-prepare":(p,source,done)=>autoRulePrepareFrontRetreat(p,source,done,lilyAlly),
  "lily-green-shenlin-combo":(p,source,done)=>lilyOthers(p,source).length?
    sfnPay(p,"1ストックを払い山札を5枚まで見る",1,0,()=>true,()=>lilyShenlinLook(p,done),done):done(),
  "lily-riri-yuyu-search":(p,source,done)=>lilyClockFromWaiting(p,1,done,()=>
    frierenSearch(p,"山札のレベル1以下のキャラを選ぶ",card=>sfnCharacter(card)&&stellaLevel(card)<=1,done)),
  "lily-araya-combo":(p,source,done)=>{
    if(lilyOthers(p,source).length<3){done();return}
    lilyLook(p,3,1,(count,milled)=>{
      if(milled.some(card=>card.cx)){
        source.lilyArayaPower=1000*stellaStage(p).filter(lilyAlly).length;
        sfnApply(source,"lilyArayaBuff",1);
      }
      done();
    });
  },
  "lily-nisui-clock":(p,source,done)=>{
    const board=players[p],candidates=board.clock.filter(lilyAlly);
    if(!candidates.length){done();return}
    sfnPay(p,"クロック回収・控え室に置く手札",0,1,()=>true,()=>
      stellaChoose(p,"クロックから手札に戻す《リリィ》",candidates,card=>{
        if(card)stellaMove(board,"clock",card,"hand");
        done();
      }),done);
  },
  "lily-miriam-combo":(p,source,done)=>stellaConfirm(p,"ミリアムをスタンドする？",use=>{
    if(use)source.orientation=0;
    done();
  }),
  "lily-miriam-burn":(p,source,done)=>lilyOthers(p,source).length?
    sfnPay(p,"1ストックと手札3枚で3ダメージ",1,3,()=>true,()=>botDamage(1-p,3,done),done):done(),
  "lily-kazuha-heal":(p,source,done)=>lilyOthers(p,source).length?
    sfnPay(p,"回復と控え室回収・控え室に置く手札",0,1,()=>true,()=>
      stellaHealOnPlay(p,source,()=>lilyRecover(p,1,done)),done):done(),
  "lily-kanae-look":(p,card,done)=>{
    if(card.stellaEntryTurn!==match.turn.number){done();return}
    sfnPay(p,"手札1枚で山札を確認する",0,1,()=>true,()=>
      lilyLook(p,4,2,count=>count===2?stellaDiscard(p,done):done()),done);
  },
  "lily-sachie-combo":(p,card,done,context)=>{
    if(!lilyCx(p,"S127-024")){done();return}
    lilyRecover(p,1,()=>{
      if(context.hasDoubleTrigger?.()){done();return}
      autoRuleTriggerCount(p,1,count=>{if(count===2)context.setTriggerChecks?.(2);done()});
    });
  },
  "lily-raimu-bond":(p,card,done)=>{
    const filter=entry=>lilyIs(entry,"S127-002");
    if(isBotControlled(p)&&!players[p].waiting.some(filter)){done();return}
    sfnPay(p,"絆に1ストック払う？",1,0,()=>true,()=>stellaSalvage(p,filter,done),done);
  },
  "lily-raimu-search":(p,card,done)=>{
    const standing=stellaStage(p).filter(entry=>entry.orientation===0);
    if(standing.length<2){done();return}
    sfnPay(p,"控え室に置く来夢",0,1,entry=>lilyIs(entry,"S127-005"),()=>
      sfnChooseMany(p,"レストするキャラを2枚選ぶ",standing,2,picks=>{
        for(const entry of picks)entry.orientation=90;
        frierenSearch(p,"山札の《リリィ》を選ぶ",lilyAlly,done);
      },{optional:false}),done);
  },
  "lily-kanae-combo":(p,card,done)=>{
    if(!lilyCx(p,"S127-026")||lilyOthers(p,card).length<2){done();return}
    const rival=players[1-p];
    lilyRecover(p,1,()=>stellaChoose(p,"相手の山札の上に置くカード",
      isBotControlled(p)?rival.waiting.filter(entry=>!entry.cx):rival.waiting,target=>{
        if(target){
          recordBotBattleAction("相手の山札の上へ置く",p,[target]);
          stellaMove(rival,"waiting",target,"deck");
        }
        done();
      },{optional:true}));
  },
  "lily-tazusa-mume-entry":(p,card,done)=>{
    const options=[
      ["1枚まで引き、相手のカウンターを封じる",()=>stellaConfirm(p,"1枚引く？",use=>
        use?stellaDraw(p,1,()=>lilyCounterLock(p,done)):lilyCounterLock(p,done))],
      ["相手のストックを入れ替える",()=>sfnPay(p,"1ストック払う？",1,0,()=>true,()=>resolveKoukei(p,done),done)]
    ];
    if(isBotControlled(p)&&players[p].stock.length&&players[1-p].stock.length>=5)options.reverse();
    sfnChoice(p,"鶴紗＆梅・登場時",options,done);
  },
  "lily-sesuyo-loot":(p,card,done)=>lilyOthers(p,card).length<2?done():
    stellaConfirm(p,"2枚引いて手札を2枚捨てる？",use=>use?stellaDraw(p,2,()=>
      stellaDiscard(p,()=>stellaDiscard(p,done))):done()),
  "lily-sesuyo-sort":(p,card,done)=>lilyOthers(p,card).length?sfnSortTop(p,p,3,done,{mill:false}):done(),
  "lily-riri-laplace":(p,card,done)=>lilyLaplace(p,done),
  "lily-yuyu-declare":(p,card,done)=>{
    if(lilyCx(p,"S127-069")&&lilyOthers(p,card).length){
      autoRuleAddTurnStat(card,"soul",-9);
      sfnApply(card,"lilyYuyuDamage");
    }
    done();
  },
  "lily-yuyu-finish":(p,card,done)=>sfnActive(card,"lilyYuyuDamage")?
    sfnPay(p,"2ストックと手札2枚を払う",2,2,()=>true,()=>sfnDamage(p,[2,3,4],done,card),done):done(),
  "lily-riri-cx":(p,card,done)=>sfnTakeWaiting(p,entry=>lilyIs(entry,"S127-069"),done),
  "lily-riri-compress":(p,card,done)=>{
    if(!lilyCx(p,"S127-069")||!lilyOthers(p,card).length){done();return}
    const hosts=botSlots.slice(0,3).flatMap(slot=>players[p][slot]).filter(entry=>entry.faceUp&&lilyIs(entry,"S127-052"));
    stellaChoose(p,"梨璃を下に置く前列の夢結",hosts,host=>{
      if(!host||!lilyPlaceMarker(p,card,host)){done();return}
      lilyRecover(p,2,()=>lilyCompress(p,done));
    },{optional:true});
  },
  "lily-azami-swap":(p,card,done)=>lilyCxSwap(p,done),
  "lily-azami-shift":lilyShift,
  "lily-makina-mill":(p,card,done)=>{
    if(!lilyOthers(p,card).length){done();return}
    frierenMill(p,1,false,own=>frierenMill(1-p,1,false,rival=>{
      render();
      if([...own,...rival].some(entry=>entry.cx||stellaName(entry)==="“クエレブレ”緋紅"))lilyRecover(p,1,done);
      else done();
    }));
  },
  "lily-makina-power":(p,card,done)=>{
    if(lilyOthers(p,card).length)autoRuleAddTurnStat(card,"power",2000);
    done();
  },
  "lily-shenlin-reverse":(p,card,done,{opposingUid})=>{
    const rival=players[1-p],target=stellaStage(1-p).find(entry=>entry.uid===opposingUid);
    if(!target||stellaLevel(target)>0||!rival.clock.length){done();return}
    stellaConfirm(p,"相手のクロック上とバトル相手を入れ替える？",use=>{
      if(!use){done();return}
      stellaMove(rival,"clock",rival.clock.at(-1),"waiting");
      stellaMove(rival,stellaStageSlot(rival,target),target,"clock");
      resolveBoardRules(1-p,done);
    });
  },
  "lily-shenlin-look":(p,card,done)=>lilyClockCost(p,done,()=>lilyLook(p,2,2,()=>done())),
  "lily-tazusa-memory":(p,card,done,{opposingUid})=>{
    const rival=players[1-p],target=stellaStage(1-p).find(entry=>entry.uid===opposingUid);
    if(!target||match.turn.player!==p||!lilyOthers(p,card).length){done();return}
    stellaConfirm(p,"リバースしたバトル相手を思い出にする？",use=>{
      if(use)stellaMove(rival,stellaStageSlot(rival,target),target,"memory");
      done();
    });
  },
  "lily-tazusa-heal":(p,card,done)=>{
    const board=players[p];
    if(!board.clock.length){done();return}
    sfnPay(p,"クロック上をストックに置く手札コスト",0,1,()=>true,()=>{
      stellaMove(board,"clock",board.clock.at(-1),"stock");
      done();
    },done);
  },
  "lily-mume-memory":(p,card,done)=>{
    function limit(owner,next){
      const board=players[owner];
      if(board.memory.length<=4){next();return}
      sfnChooseMany(owner,"残す思い出を4枚選ぶ",board.memory,4,keep=>{
        for(const entry of [...board.memory])if(!keep.includes(entry))stellaMove(board,"memory",entry,"waiting");
        next();
      },{optional:false});
    }
    limit(p,()=>limit(1-p,done));
  },
  "lily-mume-look":(p,card,done)=>sfnPay(p,"山札確認の手札コスト",0,1,()=>true,()=>
    stellaLookAndTake(p,4,entry=>stellaLevel(entry)>=1,false,done),done),
  "lily-riri-retreat":(p,card,done)=>{
    const board=players[p],from=stellaStageSlot(board,card);
    const slots=botSlots.slice(3).filter(slot=>!board[slot].length&&slot!==from);
    if(!from||!slots.length||!oshiCanMove(card)){done();return}
    sfnPay(p,"1ストックで後列に移動する？",1,0,()=>true,()=>{
      sfnChoice(p,"移動先の枠",slots.map(slot=>[labels[slot],()=>{
        stellaMove(board,from,card,slot);
        done();
      }]),done);
    },done);
  },
  "lily-riri-recover":(p,card,done)=>sfnPay(p,"手札を捨て、梨璃を控え室に置く",0,1,()=>true,
    ()=>stellaSalvage(p,lilyAlly,done),done,{extra:()=>oshiRemoveSource(p,card)})
};
