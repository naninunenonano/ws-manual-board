"use strict";

const navelIs=(card,number)=>botDefinition(card)?.cardNumber==="OS10/R10-"+number;
const navelAlly=card=>card?.id.startsWith("OS10/")&&sfnCharacter(card);
const navelOthers=(p,source)=>stellaStage(p).filter(card=>card!==source&&navelAlly(card));

function navelPower(p,card){
  if(!card?.faceUp||!stellaStageSlot(players[p],card))return 0;
  if(match.turn.player!==p)return 500*stellaStage(p).filter(ally=>ally!==card&&navelIs(ally,"058")).length+
    navelMizuhoSupport(p,card);
  if(!card.id.startsWith("OS10/"))return 0;
  if(navelIs(card,"038"))return navelMizuhoSupport(p,card);
  if(navelIs(card,"016"))return 4000;
  if(navelIs(card,"043"))return 1000*navelOthers(p,card).length;
  return 0;
}

function navelMizuhoSupport(p,card){
  return navelIs(card,"038")&&navelOthers(p,card).some(ally=>navelIs(ally,"082"))?3000:0;
}

function navelSoul(p,card){
  return navelIs(card,"038")&&card.faceUp&&stellaStageSlot(players[p],card)&&
    navelOthers(p,card).some(ally=>sfnNamed(ally,"大蔵遊星"))?-1:0;
}

function navelKaedeCombo(p,source,done){
  const board=players[p];
  sfnPay(p,"1ストックで楓のCXコンボを使う？",1,0,()=>true,()=>{
    const heal=["クロックを2枚まで控え室へ",()=>sfnChooseMany(p,"控え室に置くクロック",board.clock.slice().reverse(),2,picks=>{
      for(const card of picks)stellaMove(board,"clock",card,"waiting");
      done();
    })];
    const burn=["相手に3ダメージ",()=>botAbilityDamage(1-p,3,done,source)];
    sfnChoice(p,"楓のCXコンボ",p===1&&board.clock.length<2?[burn,heal]:[heal,burn],done);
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

function navelHiyokoSwap(p,source,done){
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

function navelMoveToRear(p,ally,orientation,done){
  if(!ally){done();return}
  const board=players[p];
  ally.orientation=orientation;
  const free=["back0","back1"].filter(slot=>!board[slot].length);
  sfnChoice(p,"移動先の後列",free.map(slot=>[labels[slot],()=>{
    stellaMove(board,stellaStageSlot(board,ally),ally,slot);
    done();
  }]),done);
}

function navelLimitMemory(p,source,done){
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
    if(p===1)climaxes.sort((a,b)=>Number(autoRuleBotKeepsCombo(p,a))-Number(autoRuleBotKeepsCombo(p,b)));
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
  if(p===1&&allies.length>enemies.length)allies.length=enemies.length;
  if(p===1&&!allies.length){done();return}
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

const navelActions=Object.freeze({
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
  "navel-hiyoko-swap":navelHiyokoSwap,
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
    navelMoveToRear(p,ally,0,done)),
  "navel-mizuho-memory-limit":navelLimitMemory,
  "navel-mizuho-retreat":(p,source,done)=>stellaRevealTop(p,top=>{
    if(!top||!botTriggerIcons(p,top).includes("ソウル")){done();return}
    const allies=stellaStage(p).filter(ally=>ally!==source&&sfnCharacter(ally));
    stellaChoose(p,"レストするキャラ",allies,ally=>navelMoveToRear(p,ally,90,done));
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
