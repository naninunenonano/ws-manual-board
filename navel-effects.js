"use strict";

const navelIs=(card,number)=>card?.id.startsWith("OS10/")&&sameBotCardNumber(card.id,"OS10/R10-"+number);
const navelAlly=card=>card?.id.startsWith("OS10/")&&sfnCharacter(card);
const navelOthers=(p,source)=>stellaStage(p).filter(card=>card!==source&&navelAlly(card));

function navelBotClimaxScore(p,climax){
  if(!climax.id.startsWith("OS10/"))return 0;
  const board=players[p];
  return stellaStage(p).filter(navelAlly).reduce((score,source)=>{
    const slot=stellaStageSlot(board,source);
    if(navelIs(source,"080")&&(navelIs(climax,"100")||navelIs(climax,"101"))&&
      slot.startsWith("front")&&navelOthers(p,source).length>=4&&board.stock.length)return score+3;
    for(const effect of botDefinition(source)?.effects??[]){
      if(!effect.conditions?.some(condition=>condition.handler==="cxName"&&
        condition.params.cardNumbers?.some(number=>sameBotCardNumber(climax.id,number))))continue;
      if(effect.id==="navel-hiyoko-beige"&&board.hand.length<=7&&
        stellaStage(p).some(card=>card!==source&&navelIs(card,"006")&&sfnFront(p,card)!==sfnFront(p,source)))return score+2;
      if(effect.id==="navel-bruyette-combo"&&slot.startsWith("front"))return score+2;
      if(effect.id==="navel-mei-encore-reveal"&&board.deck.length)return score+2;
      if(effect.timing==="on_lily_opponent_reverse"&&
        (effect.id!=="navel-risona-rendezvous"||navelOthers(p,source).length&&board.hand.length>=2)&&
        autoRuleBotAttackPlan(p,slot,navelIs(climax,"076")?0:1000)?.wins)return score+4;
    }
    return score;
  },0);
}

function navelPower(p,card){
  if(!card?.faceUp||!stellaStageSlot(players[p],card))return 0;
  const others=navelOthers(p,card),own=match.turn.player===p;
  let power=own?0:500*others.filter(c=>navelIs(c,"058")).length;
  if(!card.id.startsWith("OS10/"))return power;
  power+=500*others.filter(c=>navelIs(c,"031")).length;
  if(navelIs(card,"038"))power+=navelMizuhoSupport(p,card);
  if(navelIs(card,"016")&&own)power+=4000;
  if(navelIs(card,"043")&&own)power+=1000*others.length;
  if(navelIs(card,"004"))power+=3500*others.filter(c=>navelIs(c,"011")).length;
  if(navelIs(card,"019")&&others.some(c=>navelIs(c,"004")))power+=1500;
  if(navelIs(card,"052")&&own)power+=1000;
  if(navelIs(card,"061")&&players[p].hand.length>=6)power+=1500;
  if(navelIs(card,"065")&&own)power+=3000;
  if(navelIs(card,"069"))power+=1000*others.filter(c=>navelIs(c,"068")).length+(others.length>=2?4000:0);
  if(navelIs(card,"079")&&others.length>=2)power+=1000;
  if(navelIs(card,"015"))power+=500*others.filter(c=>navelIs(c,"012")).length;
  power+=500*others.filter(c=>navelIs(c,"082")).length;
  power+=1000*others.filter(c=>navelIs(c,"096")).length;
  if(navelIs(card,"054")||navelIs(card,"084"))power+=500*others.filter(c=>navelIs(c,"090")).length;
  if(navelIs(card,"070")&&others.some(c=>navelIs(c,"072")&&sfnFront(p,c)))power+=2000;
  if(navelIs(card,"072")&&stellaStage(p).every(navelAlly))power+=2000;
  if(navelIs(card,"017")&&own)power+=3000;
  if(navelIs(card,"P08")&&others.length>=2)power+=3000;
  return power;
}

function navelMizuhoSupport(p,card){
  return navelIs(card,"038")&&navelOthers(p,card).some(ally=>navelIs(ally,"082"))?3000:0;
}

function navelSoul(p,card){
  if(!card?.faceUp||!stellaStageSlot(players[p],card))return 0;
  if(navelIs(card,"018"))return navelOthers(p,card).filter(c=>navelIs(c,"013")).length;
  return navelIs(card,"038")&&navelOthers(p,card).some(ally=>sfnNamed(ally,"大蔵遊星"))?-1:0;
}

function navelKaedeCombo(p,source,done){
  const board=players[p];
  sfnPay(p,"1ストックで楓のCXコンボを使う？",1,0,()=>true,()=>{
    const heal=["クロックを2枚まで控え室へ",()=>sfnChooseMany(p,"控え室に置くクロック",board.clock.slice().reverse(),2,picks=>{
      for(const card of picks)stellaMove(board,"clock",card,"waiting");
      done();
    })];
    const burn=["相手に3ダメージ",()=>botAbilityDamage(1-p,3,done,source)];
    sfnChoice(p,"楓のCXコンボ",isBotControlled(p)&&board.clock.length<2?[burn,heal]:[heal,burn],done);
  },done);
}

function navelAma(p,done){
  const board=players[p];
  sfnChoice(p,"時雨亜麻の効果",[
    ["山札の上から1枚をストックへ",()=>sfnStockTop(p,1,done)],
    ["山札の上を公開して控え室からキャラを回収",()=>stellaRevealTop(p,top=>{
      if(!top){done();return}
      const level=stellaLevel(top);
      stellaSalvage(p,card=>navelAlly(card)&&stellaLevel(card)<=level,done);
    })]
  ],done);
}

function roseSwapCx(p,source,done){
  const board=players[p];
  const allies=stellaStage(p).filter(ally=>ally!==source&&sfnCharacter(ally));
  stellaChoose(p,"CX交換のコストで控え室に置くキャラ",allies,ally=>{
    if(!ally){done();return}
    stellaMove(board,stellaStageSlot(board,ally),ally,"waiting");
    stellaChoose(p,"山札から交換するCX",board.deck.filter(card=>card.cx),fromDeck=>{
      stellaChoose(p,"手札から交換するCX",board.hand.filter(card=>card.cx),fromHand=>{
        stellaShow(p,"選んだCXを公開",[fromDeck,fromHand].filter(Boolean),()=>{
          if(fromDeck&&fromHand){
            stellaMove(board,"deck",fromDeck,"hand");
            stellaMove(board,"hand",fromHand,"deck");
          }
          shuffle(board.deck);
          resolveBoardRules(p,done);
        });
      },{optional:true});
    },{optional:true});
  },{optional:true});
}

function navelRisonaGate(p,source,done){
  const isGate=card=>card.cx&&botTriggerIcons(p,card).includes("ゲート");
  sfnPay(p,"控え室に置くゲートCX",0,1,isGate,()=>sfnLook(p,5,1,navelAlly,done),done);
}

function roseMoveToRear(p,ally,orientation,done){
  if(!ally){done();return}
  const board=players[p];
  ally.orientation=orientation;
  const free=["back0","back1"].filter(slot=>!board[slot].length);
  sfnChoice(p,"移動先の後列",free.map(slot=>[labels[slot],()=>{
    stellaMove(board,stellaStageSlot(board,ally),ally,slot);
    done();
  }]),done);
}

function roseLimitMemory(p,source,done){
  function chooseKeep(owner,next){
    const memory=players[owner].memory;
    if(memory.length<=4){next([]);return}
    sfnChooseMany(owner,"思い出に残すカードを4枚選ぶ",[...memory],4,keep=>
      next(memory.filter(card=>!keep.includes(card))),{optional:false});
  }
  chooseKeep(p,own=>chooseKeep(1-p,rival=>{
    for(const card of own)stellaMove(players[p],"memory",card,"waiting");
    for(const card of rival)stellaMove(players[1-p],"memory",card,"waiting");
    done();
  }));
}

function navelActivationReady(p,source,id){
  if(!cpkCanActivate(source))return false;
  const board=players[p];
  if(id==="navel-hokuto-deploy")return source.faceUp&&board.level.length>=3;
  if(id==="navel-houshou-search")return source.faceUp&&board.hand.some(card=>card.cx)&&brainstormStanding(p).length>=2;
  return true;
}

const navelActivated=Object.freeze({
  "navel-hokuto-deploy":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!navelActivationReady(p,source,"navel-hokuto-deploy")){done();return}
    stellaConfirm(p,"杉村北斗を控え室に置く？",use=>{
      if(!use){done();return}
      stellaMove(board,slot,source,"waiting");
      stellaChoose(p,"同じ枠に置く花之宮瑞穂",board.hand.filter(card=>navelIs(card,"045")),candidate=>{
        if(!candidate){done();return}
        const entrant=stellaMove(board,"hand",candidate,slot);
        botStageEntry(p,entrant,"hand",done);
      });
    });
  },
  "navel-houshou-search":(p,source,done)=>{
    const board=players[p];
    if(!navelActivationReady(p,source,"navel-houshou-search")){done();return}
    const climaxes=board.hand.filter(card=>card.cx);
    if(isBotControlled(p))climaxes.sort((a,b)=>Number(autoRuleBotKeepsCombo(p,a))-Number(autoRuleBotKeepsCombo(p,b)));
    stellaChoose(p,"控え室に置く手札のCX",climaxes,cx=>{
      if(!cx){done();return}
      sfnChooseMany(p,"レストするキャラを2枚選ぶ",brainstormStanding(p),2,picks=>{
        if(picks.length!==2){done();return}
        stellaMove(board,"hand",cx,"waiting");
        for(const card of picks)card.orientation=90;
        frierenSearch(p,"山札から手札に加える《多重人格》のキャラ",card=>
          sfnCharacter(card)&&matchesPracticeTrait(card,"多重人格"),done);
      });
    },{optional:true});
  }
});

function navelBotMainAction(p,done){
  const board=players[p];
  const hokuto=stellaStage(p).find(card=>navelIs(card,"036"));
  if(hokuto&&navelActivationReady(p,hokuto,"navel-hokuto-deploy")&&board.hand.some(card=>navelIs(card,"045"))){
    navelActivated["navel-hokuto-deploy"](p,hokuto,done);
    return true;
  }
  const houshou=stellaStage(p).find(card=>navelIs(card,"058"));
  if(houshou&&navelActivationReady(p,houshou,"navel-houshou-search")&&board.hand.length<=4&&
    board.hand.some(card=>card.cx&&!autoRuleBotKeepsCombo(p,card))&&
    board.deck.some(card=>sfnCharacter(card)&&matchesPracticeTrait(card,"多重人格"))){
    navelActivated["navel-houshou-search"](p,houshou,done);
    return true;
  }
  return false;
}

function navelKaruraSacrifice(p,source,done){
  const own=players[p],rival=players[1-p];
  const allies=navelOthers(p,source).filter(card=>!sfnNamed(card,"羽田小鳩"));
  const enemies=stellaStage(1-p).filter(sfnCharacter);
  if(isBotControlled(p)&&allies.length>enemies.length)allies.length=enemies.length;
  if(isBotControlled(p)&&!allies.length){done();return}
  sfnPay(p,"控え室に置く同じOSの手札",0,1,navelAlly,()=>{
    sfnChooseMany(p,"控え室に置く自分のキャラを選ぶ",allies,4,picks=>{
      const removed=picks.filter(card=>stellaMove(own,stellaStageSlot(own,card),card,"waiting")).length;
      sfnChooseMany(1-p,"控え室に置くキャラを選ぶ",enemies,removed,targets=>{
        for(const card of targets)stellaMove(rival,stellaStageSlot(rival,card),card,"waiting");
        done();
      },{optional:false});
    });
  },done);
}

function navelRun(p,source,slots,done){
  const board=players[p],from=stellaStageSlot(board,source);
  if(!from){done();return}
  sfnChoice(p,"移動先の枠",slots.filter(slot=>!board[slot].length).map(slot=>[labels[slot],()=>{
    stellaMove(board,from,source,slot);
    done();
  }]),done,{optional:true});
}

function navelRestPump(p,source,eligible,power,done){
  if(source.orientation!==0){done();return}
  source.orientation=90;
  sfnBuffOne(p,eligible,power,done);
}

function navelDiscardMoveSelf(p,source,destination,apply,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>{
    stellaMove(board,slot,source,destination,"bottom");
    apply();
  },done);
}

function navelDiscard(p,count,done){
  const board=players[p];
  sfnChooseMany(p,"控え室に置く手札",board.hand,count,picks=>{
    for(const card of picks)stellaMove(board,"hand",card,"waiting");
    done();
  },{optional:false});
}

function navelCxExchange(p,done){
  sfnPay(p,"控え室に置く手札のCX",1,1,c=>c.cx,()=>stellaSalvage(p,c=>c.cx,done),done);
}

function navelDouble(p,source,done,{setTriggerChecks,hasDoubleTrigger}={}){
  if(!setTriggerChecks||hasDoubleTrigger?.()){done();return}
  sfnPay(p,"1ストックでトリガーチェックを2回",1,0,()=>true,()=>{
    setTriggerChecks(2);
    done();
  },done);
}

function navelMinatoPump(p,source,done){
  if(players[p].waiting.some(c=>navelIs(c,"086")))autoRuleAddTurnStat(source,"power",4500);
  done();
}

function navelHandEncore(p,card){
  const stage=stellaStage(p);
  if(navelIs(card,"004")&&stage.some(c=>navelIs(c,"011"))||
    navelIs(card,"019")&&stage.some(c=>navelIs(c,"004"))||
    (navelIs(card,"054")||navelIs(card,"084"))&&stage.some(c=>navelIs(c,"090")))return players[p].hand.filter(sfnCharacter);
  return [];
}

function navelAttackGifts(p,source){
  const actions=Array.from({length:source.navelRivalReturns??0},()=>({
    label:"桜小路ルナ・相手控え室のカードを山札へ",run:done=>sfnReturnRival(p,3,done)
  }));
  return actions.concat((navelIs(source,"017")?stellaStage(p).filter(card=>navelIs(card,"010")):[]).map(()=>({
    label:"秋風が吹く季節 玉泉日和子・イーグルの能力",run:done=>{
      autoRuleAddTurnStat(source,"power",1000);
      botLookUpTo(p,1,([top])=>{
        if(!top){done();return}
        stellaConfirm(p,"見たカードを控え室へ置く？",use=>{
          if(use)stellaMove(players[p],"deck",top,"waiting");
          resolveBoardRules(p,done);
        });
      });
    }
  })));
}

function navelReverseGifts(p,source,target){
  const actions=Array.from({length:source.navelBeigeLooks??0},()=>({
    owner:p,label:"玉泉日和子・山札上2枚から手札へ",run:done=>purpleLookPrivate(p,2,done)
  }));
  if(navelProtectedMeryl(p,source))for(const supporter of stellaStage(p).filter(c=>navelIs(c,"012"))){
    actions.push({owner:p,label:"エッテの付き人 メリル・思い出送り",run:done=>{
      const rival=players[1-p],slot=stellaStageSlot(rival,target);
      if(!slot){done();return}
      stellaConfirm(p,"バトル相手を思い出に置く？",use=>{
        if(use)stellaMove(rival,slot,target,"memory");
        done();
      });
    }});
  }
  if(navelIs(source,"069"))actions.push(...stellaStage(p).filter(c=>navelIs(c,"068")).map(()=>({
    owner:p,label:"ヴァレリア・2ダメージ",run:done=>sfnPay(p,"4ストックで2ダメージ",4,0,()=>true,()=>
      botAbilityDamage(1-p,2,done,source),done)
  })));
  return actions;
}

function navelGrantedMainAbilities(p,card){
  if(!card?.faceUp||!stellaStageSlot(players[p],card)||!matchesPracticeTrait(card,"女装")||
    !stellaStage(p).some(c=>c!==card&&navelIs(c,"013")))return [];
  return [{id:"navel-sasha-brainstorm",type:"activated",timing:"main",category:"集中・1ストックとキャラ2枚レスト",
    brainstorm:{stock:1,reveal:4,salvage:true,restCount:2}}];
}

function navelNameMatches(card,name){
  if(!card?.id.startsWith("OS10/"))return false;
  const owner=players.findIndex(board=>stellaStageSlot(board,card));
  if(owner<0)return false;
  if(navelIs(card,"096")&&"瑠禅".includes(name))return true;
  if(navelIs(card,"065")&&players[owner].level.length<=2&&"イマジナリー・コンパニオン 渡来明日香＆明日夢".includes(name))return true;
  return "ゆうちょ".includes(name)&&stellaName(card).includes("小倉朝日")&&stellaStage(owner).some(c=>c!==card&&navelIs(c,"062"));
}

function navelLevelUp(p,done){
  if(players[p].level.length!==4){done();return}
  autoRuleDispatchBoard(1-p,"opponent_level_four",done);
}

function navelTraits(p,card,original){
  const traits=[...(original??[])];
  if(card.navelTrait)traits.push(card.navelTrait);
  if(!stellaStageSlot(players[p],card))return traits;
  if(navelIs(card,"019")&&stellaStage(p).some(c=>navelIs(c,"004")))traits.push("嘘");
  if(navelIs(card,"029")&&players[p].cx.some(c=>navelIs(c,"047"))||sfnActive(card,"navelMagic"))traits.push("魔法");
  if(navelIs(card,"061")&&players[p].hand.length>=6)traits.push("椅子");
  if(sfnActive(card,"navelFood"))traits.push("お弁当");
  if(stellaName(card).includes("芙蓉楓")&&navelOthers(p,card).some(c=>navelIs(c,"034")))traits.push("料理");
  return traits;
}

function navelChange(p,source,number,done,{markerOnly=false,inherit=false,mandatory=false,announceChange=false,arrived}={}){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  const markers=(source.markers??[]).filter(m=>m.faceUp&&navelIs(m.card,number)).map(m=>m.card);
  const waiting=markerOnly?[]:board.waiting.filter(c=>navelIs(c,number));
  navelReplaceStage(p,source,[...markers,...waiting],done,{inherit,mandatory,announceChange,arrived});
}

function navelReplaceStage(p,source,candidates,done,{inherit=false,mandatory=false,announceChange=false,arrived}={}){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  stellaChoose(p,"入れ替えるキャラ",candidates,card=>{
    if(!card){done();return}
    const oldMarkers=source.markers??[],fromMarker=oldMarkers.some(m=>m.card===card);
    if(fromMarker)source.markers=oldMarkers.filter(m=>m.card!==card);
    const inherited=inherit?(source.markers??[]):[];
    if(inherit)delete source.markers;
    const index=board[slot].indexOf(source);
    autoRuleStageChange(source,slot,"marker",p);
    for(const item of source.markers??[]){
      item.card.faceUp=true;
      board[botMarkerExitZone(item)].push(item.card);
    }
    delete source.markers;
    if(!fromMarker)board.waiting.splice(board.waiting.indexOf(card),1);
    source.faceUp=true;
    source.orientation=0;
    card.faceUp=true;
    card.orientation=0;
    board[slot][index]=card;
    const attached=[...inherited,{card:source,faceUp:true}];
    if(inherit)for(const item of attached){item.faceUp=true;item.card.faceUp=true}
    autoRuleStageChange(card,fromMarker?"marker":"waiting",slot,p);
    recordBotMovement(p,source,slot,"marker");
    recordBotMovement(p,card,fromMarker?"marker":"waiting",slot);
    function finish(){
      const actions=announceChange?botTriggeredActions(p,card,"on_navel_changed"):[];
      if(announceChange)actions.push(...autoRuleBoardActions(p,"own_navel_change"));
      botResolveTriggered(p,actions,done);
    }
    const enter=order=>{
      (card.markers??=[]).push(...order);
      botStageEntry(p,card,fromMarker?"marker":"waiting",()=>arrived?arrived(finish,card):finish());
    };
    if(inherit&&attached.length>1)sfnChooseMany(p,"マーカーを置く順番",attached.map(item=>item.card),attached.length,
      order=>enter(order.map(c=>attached.find(item=>item.card===c))),{optional:false});
    else enter(attached);
  },{optional:!mandatory});
}

function navelSeedMarkers(p,source,numbers,done){
  const board=players[p];
  function choose(left){
    if(!left.length){shuffle(board.deck);resolveBoardRules(p,done);return}
    const [number,...rest]=left;
    stellaChoose(p,"表向きのマーカーにするカード",board.deck.filter(c=>navelIs(c,number)),card=>{
      if(!card){choose(rest);return}
      board.deck.splice(board.deck.indexOf(card),1);
      card.faceUp=true;
      (source.markers??=[]).push({card,faceUp:true});
      stellaShow(p,"マーカーにするカードを公開",[card],()=>choose(rest));
    },{optional:true});
  }
  choose(numbers);
}

function navelMiyakoRefresh(p,source,done){
  const board=players[p];
  stellaChoose(p,"控え室に置くホーク",stellaStage(p).filter(c=>navelIs(c,"087")),card=>{
    if(card){
      stellaMove(board,stellaStageSlot(board,card),card,"waiting");
      for(const c of [...board.waiting])stellaMove(board,"waiting",c,"deck");
      shuffle(board.deck);
    }
    done();
  },{optional:true});
}

function navelDeployFront(p,card,done){
  const board=players[p];
  sfnChoice(p,"山科京を出す前列",botSlots.slice(0,3).map(slot=>[labels[slot],()=>{
    const current=board[slot].at(-1);
    if(current)stellaMove(board,slot,current,"waiting");
    const entrant=stellaMove(board,"waiting",card,slot);
    if(entrant)botStageEntry(p,entrant,"waiting",()=>botDispatch(entrant,"on_navel_changed",done,p));
    else done();
  }]),done);
}

function navelLunaMill(p,source,done){
  sfnPay(p,"同OSの手札を捨て相手の山札を9枚削る",0,1,navelAlly,()=>frierenMill(1-p,9,false,()=>done()),done);
}

function navelKikyoPump(p,source,done){
  if(navelOthers(p,source).length)autoRuleAddTurnStat(source,"power",2000);
  done();
}

function navelContest(p,done,source){
  const blue=navelIs(source,"098");
  const mill=()=>frierenMill(p,3,false,own=>frierenMill(1-p,3,false,rival=>{
    const power=cards=>cards.filter(sfnCharacter).reduce((sum,card)=>sum+(botDefinition(card).stats.power??0),0);
    if(power(own)<power(rival)){done();return}
    const board=players[p];
    sfnChooseMany(p,"控え室から回収する同OSのキャラ",board.waiting.filter(navelAlly),2,picks=>{
      for(const card of picks)stellaMove(board,"waiting",card,"hand");
      done();
    });
  }));
  stellaChoose(p,"強化するキャラ",stellaStage(p).filter(sfnCharacter),card=>{
    if(card)autoRuleAddTurnStat(card,blue?"power":"soul",blue?2000:1);
    mill();
  });
}

function navelDj(p,done){
  stellaChoose(p,"入れ替える羽田鷹志",stellaStage(p).filter(c=>navelIs(c,"081")),source=>{
    if(!source){done();return}
    const level=players[p].level.length;
    const canChoose=(source.markers??[]).filter(m=>m.faceUp&&navelAlly(m.card)&&stellaLevel(m.card)<=level);
    navelReplaceStage(p,source,canChoose.map(m=>m.card),done,{inherit:true});
  });
}

function navelFrontDefence(p,source,arrived){
  if(!source)return [];
  return botTriggeredActions(p,source,"on_front_defence",{arrived});
}

function navelEncStart(p){
  return stellaStage(p).flatMap(card=>Array.from({length:card.navelMarkerEncores??0},()=>({
    location:botActionLocation(p,card),label:"ベントゥー・フォー・ユー・アンコール開始時能力",run:done=>sfnPay(p,"控え室に置く同OSの手札",0,1,navelAlly,()=>{
      card.orientation=90;
      done();
    },done)
  })));
}

function navelProtectedMeryl(p,card){
  return navelIs(card,"015")&&stellaStage(p).some(c=>c!==card&&navelIs(c,"012"));
}

const navelActions=Object.freeze({
  "navel-hiyoko-cx-pump":(p,source,done)=>sfnBuffOne(p,sfnCharacter,1000,done),
  "navel-hiyoko-beige":(p,source,done)=>{
    const allies=stellaStage(p),beige=allies.filter(c=>navelIs(c,"006"));
    if(players[p].hand.length>6||!beige.some(c=>sfnFront(p,c))||!beige.some(c=>!sfnFront(p,c))){done();return}
    stellaChoose(p,"リバース時能力を与えるキャラ",allies.filter(sfnCharacter),card=>{
      if(card)card.navelBeigeLooks=(card.navelBeigeLooks??0)+1;
      done();
    });
  },
  "navel-yurshule-stage-pump":(p,source,done)=>sfnBuffOne(p,navelAlly,500*stellaStage(p).filter(navelAlly).length,done),
  "navel-yurshule-clock-stock":(p,source,done)=>sfnPay(p,"手札を捨てクロックの上をストックに置く",0,1,()=>true,()=>{
    const board=players[p],top=board.clock.at(-1);
    if(top)stellaMove(board,"clock",top,"stock");
    done();
  },done),
  "navel-bruyette-find-meryl":(p,source,done)=>sfnPay(p,"控え室に置く同OSのキャラ",0,1,navelAlly,()=>
    frierenSearch(p,"山札から選ぶエッテの付き人 メリル",c=>navelIs(c,"015"),done),done),
  "navel-eagle-reveal-stock":(p,source,done)=>players[p].cx.length?
    purpleRevealMove(p,c=>stellaLevel(c)>=1,"stock",done):done(),
  "navel-eagle-front-change":(p,source,done,context)=>{
    if(!(source.markers??[]).some(m=>navelIs(m.card,"072"))){done();return}
    sfnPay(p,"2ストックでファルコンを出す",2,0,()=>true,()=>
      navelChange(p,source,"072",done,{markerOnly:true,inherit:true,arrived:context.arrived}),done);
  },
  "navel-primula-encore-burn":(p,source,done)=>p===match.turn.player?
    sfnPay(p,"控え室に置く手札のずーっと一緒に",0,1,c=>navelIs(c,"048"),()=>
      botAbilityDamage(1-p,2,done,source),done):done(),
  "navel-ama-exchange-cx":(p,source,done)=>{
    const filter=c=>navelIs(c,"024")||navelIs(c,"047");
    sfnPay(p,"控え室に置く手札の対応CX",0,1,filter,()=>stellaSalvage(p,filter,done),done);
  },
  "navel-primula-hide-memory":(p,source,done)=>{
    const rival=players[1-p];
    stellaChoose(p,"裏向きにする相手の思い出",rival.memory.filter(c=>c.faceUp),card=>{
      if(card){card.faceUp=false;card.navelHiddenUntil=match.turn.number}
      done();
    },{optional:true});
  },
  "navel-primula-clock-swap":(p,source,done,context)=>purpleActions["purple-keiko-reverse-clock"](p,source,done,context),
  "navel-mei-encore-reveal":(p,source,done)=>{
    if(p!==match.turn.player||!navelOthers(p,source).length){done();return}
    const board=players[p],cx=board.cx.find(c=>navelIs(c,"074"));
    if(!cx){done();return}
    stellaConfirm(p,"胸が高鳴るーっ！を控え室に置く？",use=>{
      if(!use){done();return}
      stellaMove(board,"cx",cx,"waiting");
      const eligible=c=>navelAlly(c)||sfnEvent(c);
      purpleRevealMove(p,eligible,"hand",()=>purpleRevealMove(p,eligible,"hand",done));
    });
  },
  "navel-asuka-private-look":(p,source,done)=>purpleLookPrivate(p,3,done),
  "navel-asuka-resonance":(p,source,done)=>{
    const board=players[p];
    if(!board.hand.some(c=>navelIs(c,"087"))){done();return}
    sfnPay(p,"1ストックと手札を払って共鳴",1,1,c=>!navelIs(c,"087")||board.hand.filter(x=>navelIs(x,"087")).length>=2,()=>
      stellaChoose(p,"共鳴で公開するホーク",board.hand.filter(c=>navelIs(c,"087")),card=>{
        if(!card){done();return}
        const rival=players[1-p];
        stellaShow(p,"共鳴で公開",[card],()=>botLookUpTo(p,1,([top])=>{
          const burn=()=>botAbilityDamage(1-p,2,done,source);
          if(!top){burn();return}
          sfnChoice(p,"相手の山札のカードを戻す位置",[
            ["山札の上",burn],["山札の下",()=>{stellaMove(rival,"deck",top,"deck","bottom");burn()}]
          ],done);
        },{owner:1-p}));
      }),done);
  },
  "navel-asuka-grant-food":(p,source,done)=>stellaChoose(p,"お弁当を与えるキャラ",stellaStage(p).filter(sfnCharacter),card=>{
    if(card){
      autoRuleAddTurnStat(card,"power",1000);
      sfnApply(card,"navelFood");
    }
    done();
  }),
  "navel-asuka-marker-encore":(p,source,done)=>stellaChoose(p,"アンコール能力を与えるキャラ",stellaStage(p).filter(c=>c.markers?.length),card=>{
    if(card)card.navelMarkerEncores=(card.navelMarkerEncores??0)+1;
    done();
  }),
  "navel-sia-attack-pump":(p,source,done)=>sfnBuffOne(p,c=>c!==source&&navelAlly(c),500*navelOthers(p,source).length,done),
  "navel-sia-kikyo-change":(p,source,done)=>navelOthers(p,source).length?navelChange(p,source,"084",done,{announceChange:true}):done(),
  "navel-mei-deploy-falcon":(p,source,done)=>purpleDiscardDeploy(p,navelAlly,c=>navelIs(c,"072"),done),
  "navel-mei-attack-count":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",500*navelOthers(p,source).length);
    done();
  },
  "navel-falcon-karura":(p,source,done)=>{
    const board=players[p];
    if(!source.markers?.length||!board.stock.length){done();return}
    autoRulePay(p,1);
    navelChange(p,source,"044",done,{markerOnly:true,inherit:true,mandatory:true});
  },
  "navel-risona-grant-double":(p,source,done)=>stellaChoose(p,"トリガー2回の能力を与えるキャラ",stellaStage(p).filter(sfnCharacter),card=>{
    if(card)card.navelDoubleGrants=(card.navelDoubleGrants??0)+1;
    done();
  }),
  "navel-luna-heal-pump":(p,source,done)=>stellaHealOnPlay(p,source,()=>{autoRuleAddTurnStat(source,"power",1500);done()}),
  "navel-luna-dual-cx":(p,source,done)=>{
    const board=players[p];
    if(!sfnFront(p,source)||navelOthers(p,source).length<4||!board.cx.some(c=>navelIs(c,"100")||navelIs(c,"101"))){done();return}
    sfnPay(p,"1ストックでルナのCXコンボ",1,0,()=>true,()=>{
      for(const ally of stellaStage(p).filter(c=>c!==source&&sfnCharacter(c)))ally.navelRivalReturns=(ally.navelRivalReturns??0)+1;
      done();
    },done);
  },
  "navel-hana-seed-markers":(p,source,done)=>{
    if(players[p].hand.length>=5)navelSeedMarkers(p,source,["017","044","072","087"],done);
    else done();
  },
  "navel-hana-hawk":(p,source,done)=>navelChange(p,source,"087",done,{markerOnly:true,inherit:true,announceChange:true}),
  "navel-asahi-change":(p,source,done)=>{
    if(players[p].level.length<3){done();return}
    sfnPay(p,"1ストックと手札1枚で大蔵遊星にチェンジ",1,1,()=>true,()=>
      navelChange(p,source,"086",done,{announceChange:true,mandatory:true}),done);
  },
  "navel-kikyo-entry-pump":navelKikyoPump,
  "navel-kikyo-change-pump":navelKikyoPump,
  "navel-kikyo-sia-change":(p,source,done)=>navelOthers(p,source).length?navelChange(p,source,"054",done,{announceChange:true}):done(),
  "navel-kobato-recover-clock":(p,source,done)=>sfnPay(p,"同OSの手札を捨ててクロックを回収",0,1,navelAlly,()=>{
    const board=players[p],top=board.clock.at(-1);
    if(top)stellaMove(board,"clock",top,"hand");
    done();
  },done),
  "navel-kobato-swap-stock":(p,source,done)=>navelOthers(p,source).length?
    sfnPay(p,"同OSの手札を捨てて相手ストックを作り直す",0,1,navelAlly,()=>resolveKoukei(p,done),done):done(),
  "navel-yusei-restand":(p,source,done)=>{
    const key=source.uid+":navel-yusei-restand";
    if(match.bot.uses[key]||navelOthers(p,source).length<3){done();return}
    match.bot.uses[key]=true;
    sfnPay(p,"3ストックと手札2枚でスタンド",3,2,()=>true,()=>{source.orientation=0;done()},done);
  },
  "navel-yusei-asahi":(p,source,done)=>{
    if(!sfnFront(p,source)||!navelOthers(p,source).length){done();return}
    navelChange(p,source,"082",done,{announceChange:true,arrived:next=>
      sfnNumber(p,"山札の上からストックに置く枚数",3,count=>sfnStockTop(p,count,next),next)});
  },
  "navel-hawk-search":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で同OSをサーチ",1,1,()=>true,()=>
    frierenSearch(p,"山札から選ぶ同OSのキャラ",navelAlly,done),done),
  "navel-hawk-eagle":(p,source,done,{uncancelled})=>uncancelled?
    navelChange(p,source,"017",done,{markerOnly:true,inherit:true}):done(),
  "navel-miyako-reshuffle":navelMiyakoRefresh,
  "navel-miyako-other-entry":navelMiyakoRefresh,
  "navel-miyako-waiting-deploy":(p,source,done)=>{
    if(!stellaStage(p).some(c=>navelIs(c,"087"))){done();return}
    sfnPay(p,"1ストックで山科京を前列に出す",1,0,()=>true,()=>navelDeployFront(p,source,done),done);
  },
  "navel-kikyo-change-assist":(p,source,done)=>sfnBuffOne(p,sfnCharacter,1000,done),
  "navel-kobato-backup-bottom":(p,source,done)=>sfnPay(p,"控え室に置く同OSの手札2枚",0,2,navelAlly,()=>{
    const board=players[1-p],targets=stellaStage(1-p).filter(c=>stellaCanTarget(c)&&stellaLevel(c)>board.level.length);
    stellaChoose(p,"山札の下に置く相手キャラ",targets,c=>{
      if(c)stellaMove(board,stellaStageSlot(board,c),c,"deck","bottom");
      done();
    });
  },done),
  "navel-luna-enemy-pump":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",500*stellaStage(1-p).filter(sfnCharacter).length);
    done();
  },
  "navel-luna-asahi-brainstorm":(p,source,done)=>{
    const board=players[p];
    if(!board.stock.length){done();return}
    stellaChoose(p,"レストする小倉朝日",stellaStage(p).filter(c=>c!==source&&c.orientation===0&&navelIs(c,"082")),card=>{
      if(!card){done();return}
      finishBrainstorm(p,source,{stock:1,reveal:4,searchEach:true},[card],done);
    },{optional:true});
  },
  "navel-risona-backup-mill":(p,source,done)=>stellaStage(p).some(navelAlly)?
    frierenMill(1-p,3,false,()=>done()):done(),
  "navel-miyako-pause":(p,source,done)=>{
    const board=players[p];
    if(board.waiting.filter(c=>c.cx).length<2){done();return}
    sfnPay(p,"8ストックと手札4枚で山科京の能力を使う",8,4,()=>true,()=>
      sfnChooseMany(p,"思い出に置くCX",board.waiting.filter(c=>c.cx),2,picks=>{
        for(const c of picks)stellaMove(board,"waiting",c,"memory");
        for(const c of [...stellaStage(0),...stellaStage(1)]){
          sfnApply(c,"noReverse");
          sfnApply(c,"noDamage");
        }
        done();
      },{optional:false}),done);
  },
  "navel-kobato-stock-four":(p,source,done)=>navelOthers(p,source).length>=4?
    purpleWaitingTo(p,navelAlly,"stock",done,{optional:true}):done(),
  "navel-kobato-front-pump":(p,source,done,context)=>purpleActions["purple-tatsuya-front-pump"](p,source,done,context),
  "navel-luna-pr-heal":stellaHealOnPlay,
  "navel-luna-pr-entry-mill":navelLunaMill,
  "navel-luna-pr-attack-mill":navelLunaMill,
  "navel-risona-bottom-heal":(p,source,done)=>{
    const board=players[p],card=board.clock[0];
    if(!card){done();return}
    stellaConfirm(p,"クロックの下から1枚を回復する？",use=>{
      if(use)stellaMove(board,"clock",card,"waiting");
      done();
    });
  },
  "navel-risona-return":(p,source,done)=>navelDiscardMoveSelf(p,source,"hand",done,done),

  "navel-yurshule-run":(p,source,done)=>navelRun(p,source,["front1"],done),
  "navel-rin-level-four":(p,source,done)=>sfnChoice(p,"土見稟が得る特徴",["神","悪魔","凡人"].map(trait=>[trait,()=>{
    source.navelTrait=trait;
    done();
  }]),done),
  "navel-rin-sacrifice":(p,source,done)=>navelDiscardMoveSelf(p,source,"waiting",()=>{
    stellaSalvage(p,sfnCharacter,done);
  },done),
  "navel-navel-rin-pump":(p,source,done)=>navelRestPump(p,source,sfnCharacter,1000,done),
  "navel-kaede-reorder":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    autoRuleReorderTop(p,done,true);
  },
  "navel-bruyette-recover-cx":(p,source,done)=>sfnPay(p,"1ストックでCXを回収",1,0,()=>true,()=>
    stellaSalvage(p,card=>card.cx,done),done),
  "navel-bruyette-rival-refresh":(p,source,done)=>sfnPay(p,"相手の控え室を山札に戻す",1,1,()=>true,()=>{
    const rival=players[1-p];
    stellaChoose(1-p,"控え室に残すCX",rival.waiting.filter(c=>c.cx),keep=>{
      for(const c of [...rival.waiting])if(c!==keep)stellaMove(rival,"waiting",c,"deck");
      shuffle(rival.deck);
      done();
    });
  },done),
  "navel-hiyoko-eagle-bond":(p,source,done)=>sfnPay(p,"1ストックで千歳鷲介を回収",1,0,()=>true,()=>
    stellaSalvage(p,c=>navelIs(c,"017"),done),done),
  "navel-kaede-cx-rest":(p,source,done)=>stellaRevealTop(p,card=>{if(card?.cx)source.orientation=90;done()}),
  "navel-kaede-rin-bond":(p,source,done)=>sfnPay(p,"絆のコストで置く手札",0,1,()=>true,()=>
    stellaSalvage(p,c=>navelIs(c,"004"),done),done),
  "navel-meryl-search-backup":(p,source,done)=>{
    const board=players[p];
    if(board.stock.length<2){done();return}
    stellaChoose(p,"控え室に置く舞台の同OSのキャラ",stellaStage(p).filter(navelAlly),card=>{
      if(!card){done();return}
      autoRulePay(p,2);
      stellaMove(board,stellaStageSlot(board,card),card,"waiting");
      purpleSearch(p,navelAlly,3,"hand",()=>navelDiscard(p,2,done));
    },{optional:true});
  },
  "navel-primula-reorder":(p,source,done)=>sfnSortTop(p,p,3,done,{mill:false}),
  "navel-primula-cycle":(p,source,done)=>sfnPay(p,"控え室に置く同OSのキャラ",0,1,navelAlly,()=>
    stellaDraw(p,1,done),done),
  "navel-asa-cx":(p,source,done)=>sfnNumber(p,"山札の上からストックに置く枚数",1,count=>
    sfnStockTop(p,count,()=>purpleWaitingTo(p,c=>navelIs(c,"046"),"hand",done,{optional:true})),done),
  "navel-asa-find-ama":(p,source,done)=>sfnPay(p,"控え室に置く同OSのキャラ",0,1,navelAlly,()=>
    frierenSearch(p,"山札から選ぶ時雨亜麻",c=>navelIs(c,"046"),done),done),
  "navel-asa-retreat":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!stellaStage(p).some(c=>c!==source&&matchesPracticeTrait(c,"魔法"))){done();return}
    stellaConfirm(p,"時雨亜沙を手札に戻してキャラを強化する？",use=>{
      if(!use){done();return}
      stellaMove(board,slot,source,"hand");
      sfnBuffOne(p,sfnCharacter,1000,done);
    });
  },
  "navel-nerine-search":(p,source,done)=>navelDiscardMoveSelf(p,source,"deck",()=>
    frierenSearch(p,"山札から選ぶ同OSのキャラ",navelAlly,done),done),
  "navel-mizuho-cx-swap":(p,source,done)=>navelCxExchange(p,done),
  "navel-mizuho-pump-five":(p,source,done)=>players[p].hand.length>=5?sfnBuffOne(p,sfnCharacter,1000,done):done(),
  "navel-asa-count-pump":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",500*stellaStage(p).filter(navelAlly).length);
    done();
  },
  "navel-asa-rescue-rin":(p,source,done,{departed})=>sfnPay(p,"1ストックで土見稟を回収",1,0,()=>true,()=>{
    if(departed)stellaMove(players[p],"waiting",departed,"hand");
    sfnApply(source,"navelMagic");
    done();
  },done),
  "navel-nerine-memory-backup":(p,source,done,{defender})=>{
    if(defender)defender.botBackupReverse={zone:"memory",turn:match.turn.number};
    done();
  },
  "navel-asuka-leave-look":(p,source,done)=>sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>
    sfnLook(p,4,1,c=>stellaLevel(c)>=1,done),done),
  "navel-mei-find-door":(p,source,done)=>sfnPay(p,"1ストックと手札を払ってカムバックCXをサーチ",1,1,()=>true,()=>
    frierenSearch(p,"山札から選ぶカムバックCX",c=>c.cx&&botTriggerIcons(p,c).includes("カムバック"),done),done),
  "navel-koromo-mill-pump":(p,source,done)=>sfnNumber(p,"山札から控え室に置く枚数",1,count=>
    frierenMill(p,count,false,()=>{autoRuleAddTurnStat(source,"power",1500);done()}),done),
  "navel-koromo-rival-reorder":(p,source,done)=>navelOthers(p,source).length?
    sfnPay(p,"1ストックと手札を払って相手山札上を見る",1,1,()=>true,()=>
      sfnSortTop(p,1-p,2,done,{limit:2}),done):done(),
  "navel-mei-run":(p,source,done)=>navelRun(p,source,botSlots.slice(0,3),done),
  "navel-mei-reverse-zero":(p,source,done,{opposingUid})=>purpleReverseOpponent(p,source,opposingUid,0,done),
  "navel-sia-encore-rest":(p,source,done)=>{
    if(botSlots.slice(0,3).some(slot=>players[p][slot].some(c=>c!==source&&c.orientation===90))){done();return}
    sfnPay(p,"1ストックでリシアンサスをレスト",1,0,()=>true,()=>{source.orientation=90;done()},done);
  },
  "navel-nanami-bounce":(p,source,done)=>sfnPay(p,"控え室に置く手札の大蔵遊星",0,1,c=>navelIs(c,"086"),()=>
    stellaChoose(p,"手札に戻す相手キャラ",stellaStage(1-p).filter(stellaCanTarget),card=>{
      const board=players[1-p];
      if(card)stellaMove(board,stellaStageSlot(board,card),card,"hand");
      done();
    }),done),
  "navel-nanami-pump":(p,source,done)=>navelRestPump(p,source,navelAlly,2500,done),
  "navel-minato-waiting-pump":navelMinatoPump,
  "navel-minato-opp-waiting-pump":navelMinatoPump,
  "navel-asuka-double":navelDouble,
  "navel-minato-stock-backup":(p,source,done)=>stellaStage(p).every(navelAlly)?
    stellaConfirm(p,"山札上をストックに置く？",use=>use?sfnStockTop(p,1,done):done()):done(),
  "navel-dietlinde-direct":(p,source,done,{attackType})=>attackType==="direct"?
    stellaConfirm(p,"山札上をストックに置く？",use=>use?sfnStockTop(p,1,done):done()):done(),
  "navel-minato-cx":(p,source,done)=>{
    const board=players[p],cx=board.cx.find(c=>navelIs(c,"076"));
    if(!cx){done();return}
    stellaConfirm(p,"二人寄り添いこれからもを控え室に置く？",use=>{
      if(use&&stellaMove(board,"cx",cx,"waiting"))sfnLook(p,4,4,navelAlly,done);
      else done();
    });
  },
  "navel-risona-rendezvous":(p,source,done)=>navelOthers(p,source).length?
    sfnPay(p,"回収のコストで控え室に置く手札",0,1,()=>true,()=>{
      const board=players[p];
      sfnChooseMany(p,"控え室から回収するカード",board.waiting.filter(c=>navelAlly(c)||navelIs(c,"023")),2,picks=>{
        for(const c of picks)stellaMove(board,"waiting",c,"hand");
        done();
      });
    },done):done(),
  "navel-kobato-rest":(p,source,done)=>{
    if(players[1-p].waiting.filter(c=>c.cx).length>=5)source.orientation=90;
    done();
  },
  "navel-kobato-bottom":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(slot)stellaMove(board,slot,source,"deck","bottom");
    done();
  },

  "navel-cx-stock-soul":(p,source,done)=>autoRuleStockSoulCx(p,card=>sfnCharacter(card)&&stellaLevel(card)<=1,done),
  "navel-kaede-combo":navelKaedeCombo,
  "navel-karura-sacrifice":navelKaruraSacrifice,
  "navel-karura-marker":navelKaruraSacrifice,
  "navel-karura-burn":(p,source,done,{attackType})=>{
    if(attackType!=="direct"){done();return}
    sfnPay(p,"1ストックと手札1枚で1ダメージを与える？",1,1,()=>true,()=>botAbilityDamage(1-p,1,done,source),done);
  },
  "navel-luna-reveal":(p,source,done)=>stellaRevealTop(p,top=>{
    if(navelAlly(top)||top&&botDefinition(top)?.name==="フィリア・クリスマス・コレクション"){
      autoRuleAddTurnStat(source,"power",2000);
    }
    done();
  }),
  "navel-luna-entry-power":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",500*stellaStage(p).filter(navelAlly).length);
    done();
  },
  "navel-luna-grant-trigger":(p,source,done)=>{
    for(const ally of stellaStage(p).filter(sfnCharacter))ally.navelLunaTriggers=(ally.navelLunaTriggers??0)+1;
    done();
  },
  "navel-risona-gate":navelRisonaGate,
  "navel-risona-gate-exit":navelRisonaGate,
  "navel-risona-trigger":(p,source,done,{setTriggerChecks,hasDoubleTrigger})=>{
    if(!setTriggerChecks||hasDoubleTrigger?.()){done();return}
    sfnPay(p,"1ストックでトリガーチェックを2回にする？",1,0,()=>true,()=>{
      setTriggerChecks(2);
      done();
    },done);
  },
  "navel-bruyette-recruit":(p,source,done)=>{
    const board=players[p];
    sfnPay(p,"控え室に置く同じOSのキャラ",0,1,navelAlly,()=>{
      stellaChoose(p,"舞台に出す「服作りの天才 メリル」",board.waiting.filter(card=>navelIs(card,"022")),meryl=>{
        if(!meryl){done();return}
        frierenChooseSlot(p,meryl,"メリルを置く枠を選ぶ",slot=>{
          if(board[slot].length)botMove(board,slot,board[slot].length-1,"waiting");
          const entrant=stellaMove(board,"waiting",meryl,slot);
          if(entrant)botStageEntry(p,entrant,"waiting",done);
          else done();
        },done,{optional:false});
      });
    },done);
  },
  "navel-bruyette-combo":(p,source,done)=>{
    const board=players[p];
    const cx=board.cx.find(card=>navelIs(card,"027"));
    if(match.turn.player!==p||!sfnFront(p,source)||!cx){done();return}
    stellaConfirm(p,"「危険な関係」を控え室に置いて1ダメージを与える？",use=>{
      if(use&&stellaMove(board,"cx",cx,"waiting"))botAbilityDamage(1-p,1,done,source);
      else done();
    });
  },
  "navel-koromo-recover":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で香田亜衣の効果を使う？",1,1,()=>true,()=>{
    stellaSalvage(p,navelAlly,()=>sfnBuffOne(p,ally=>ally!==source&&navelAlly(ally),1000,done));
  },done),
  "navel-koromo-return":(p,source,done)=>stellaRevealTop(p,top=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!top||stellaLevel(top)<2||!slot){done();return}
    stellaConfirm(p,"コーダイン 香田亜衣を手札に戻す？",use=>{
      if(use)stellaMove(board,slot,source,"hand");
      done();
    });
  }),
  "navel-hiyoko-swap":roseSwapCx,
  "navel-hiyoko-stock":(p,source,done,{opposingUid})=>{
    const rival=players[1-p];
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target){done();return}
    stellaConfirm(p,"バトル相手をストックに置く？",use=>{
      if(use&&stellaMove(rival,stellaStageSlot(rival,target),target,"stock"))botMove(rival,"stock",0,"waiting");
      done();
    });
  },
  "navel-bell-buff":(p,source,done)=>{
    if(navelOthers(p,source).length)autoRuleAddTurnStat(source,"power",1500);
    done();
  },
  "navel-bell-retreat":(p,source,done)=>stellaChoose(p,"スタンドするキャラ",navelOthers(p,source),ally=>
    roseMoveToRear(p,ally,0,done)),
  "navel-mizuho-memory-limit":roseLimitMemory,
  "navel-mizuho-retreat":(p,source,done)=>stellaRevealTop(p,top=>{
    if(!top||!botTriggerIcons(p,top).includes("ソウル")){done();return}
    const allies=stellaStage(p).filter(ally=>ally!==source&&sfnCharacter(ally));
    stellaChoose(p,"レストするキャラ",allies,ally=>roseMoveToRear(p,ally,90,done));
  }),
  "navel-meryl-opposite":(p,source,done,{opposingUid})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(target&&stellaLevel(target)===2)autoRuleAddTurnStat(source,"power",6000);
    done();
  },
  "navel-meryl-buff":(p,source,done)=>sfnBuffOne(p,navelAlly,1500,done),
  "navel-yurshule-buff":(p,source,done)=>stellaChoose(p,"パワーを与えるキャラ",navelOthers(p,source),ally=>{
    if(ally)autoRuleAddTurnStat(ally,"power",1000*(botStats(p,ally).soul??0));
    done();
  }),
  "navel-yurshule-combo":(p,source,done)=>frierenSearch(p,"手札に加える同じOSのキャラ",navelAlly,done),
  "navel-tailor-combo":(p,source,done)=>sfnNumber(p,"山札の上からストックに置く枚数",1,count=>
    sfnStockTop(p,count,()=>sfnLook(p,2,2,navelAlly,done)),done),
  "navel-nerine-clear":(p,source,done)=>sfnPay(p,"4ストックと手札1枚でネリネの効果を使う？",4,1,()=>true,()=>{
    const rival=players[1-p];
    for(const slot of botSlots.slice(0,3)){
      const target=rival[slot].at(-1);
      if(sfnCharacter(target)&&stellaLevel(target)<=1)stellaMove(rival,slot,target,"waiting");
    }
    done();
  },done),
  "navel-asuho-ally-attack":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",1500);
    done();
  },
  "navel-asuho-stock":(p,source,done,{opposingUid})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target||stellaLevel(target)<2){done();return}
    stellaConfirm(p,"山札の上から1枚をストックに置く？",use=>sfnStockTop(p,Number(use),done));
  },
  "navel-mizuho-burn":(p,source,done)=>frierenMill(p,2,false,milled=>{
    const souls=milled.flatMap(card=>botDefinition(card)?.triggers??[]).filter(icon=>icon==="ソウル").length;
    if(souls)botAbilityDamage(1-p,souls,done,source);
    else done();
  }),
  "navel-mizuho-combo":(p,source,done)=>{
    const rival=players[1-p];
    stellaChoose(p,"相手の山札の上に置くカード",rival.waiting,card=>{
      if(card)stellaMove(rival,"waiting",card,"deck");
      autoRuleAddTurnStat(source,"power",6000);
      done();
    },{optional:true});
  },
  "navel-hideyoshi-search":(p,source,done)=>{
    const board=players[p];
    stellaChoose(p,"山札から控え室に置く「大蔵遊星」を選ぶ",board.deck.filter(card=>
      sfnCharacter(card)&&sfnNamed(card,"大蔵遊星")),card=>{
      if(card)stellaMove(board,"deck",card,"waiting");
      shuffle(board.deck);
      resolveBoardRules(p,done);
    },{optional:true});
  },
  "navel-hideyoshi-buff":(p,source,done)=>sfnBuffOne(p,card=>stellaLevel(card)>=2,1500,done),
  "navel-kaede-refresh":(p,source,done)=>{
    const board=players[p];
    if(board.deck.length>6){done();return}
    stellaConfirm(p,"控え室のカードをすべて山札に戻す？",use=>{
      if(use){
        for(const card of [...board.waiting])stellaMove(board,"waiting",card,"deck");
        shuffle(board.deck);
      }
      done();
    });
  },
  "navel-kaede-mill":(p,source,done)=>sfnNumber(p,"山札の上から控え室に置く枚数",2,count=>frierenMill(p,count,false,done),done)
});
