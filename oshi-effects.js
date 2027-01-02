"use strict";

const oshiIs=(card,number)=>card&&sameBotCardNumber(card.id,"OSK/"+number);
const oshiAlly=card=>{
  const definition=botDefinition(card);
  return definition?.type==="character"&&definition.traits?.includes("芸能界");
};
const oshiOther=(p,source)=>stellaStage(p).filter(card=>card!==source&&oshiAlly(card));
const oshiFrontRuby=p=>botSlots.slice(0,3).flatMap(slot=>players[p][slot])
  .filter(card=>card.faceUp&&oshiIs(card,"S133-037"));

function oshiPower(p,card){
  if(!card.faceUp||!oshiAlly(card)||!stellaStage(p).includes(card))return 0;
  const rubyPower=1000*oshiFrontRuby(p).length;
  const ownTurnPower=oshiIs(card,"S133-043")&&match.turn.player===p&&oshiOther(p,card).length?3000:0;
  const tsukuyomiPower=1000*oshiOther(p,card).filter(source=>oshiIs(source,"S133-046")).length;
  const idolPower=1500*oshiOther(p,card).filter(source=>oshiIs(source,"S107-044")).length;
  const coffeePower=oshiIs(card,"S121-065")&&match.turn.player===p?1000:0;
  const gotandaPower=500*oshiOther(p,card).filter(source=>oshiIs(source,"S133-079")).length;
  const bladePower=oshiIs(card,"S121-047")&&players[p].front1.includes(card)?1500*oshiOther(p,card).length:0;
  const memPower=oshiIs(card,"S133-013")&&match.turn.player===p&&oshiExperience(p)>=5?5000:0;
  return rubyPower+ownTurnPower+tsukuyomiPower+idolPower+coffeePower+gotandaPower+bladePower+memPower+oshiRrPower(p,card)+oshiRarePower(p,card)+
    (match.turn.player===p&&oshiNameHas(card,"ルビー","有馬かな","MEMちょ")?
      500*players[p].memory.filter(entry=>entry.faceUp&&oshiIs(entry,"S121-022")).length:0);
}

function oshiStandby(p,done,cx=null){
  const board=players[p];
  const candidates=board.waiting.filter(card=>botDefinition(card)?.type==="character"&&
    botEffectCard(card).level<=board.level.length+1);
  if(isBotControlled(p))candidates.sort((a,b)=>botEffectCard(b).level-botEffectCard(a).level);
  stellaChoose(p,"スタンバイ・控え室から登場させるキャラ",candidates,card=>{
    if(!card){done();return}
    function place(slot){
      const occupant=board[slot].at(-1);
      if(occupant)stellaMove(board,slot,occupant,"waiting");
      const entrant=stellaMove(board,"waiting",card,slot);
      if(!entrant){done();return}
      entrant.orientation=90;
      botStageEntry(p,entrant,"standby",()=>{
        const finish=()=>resolveBoardRules(p,done);
        if(cx&&["102-074","102-080"].includes(azlNumber(entrant)))botDispatch(entrant,"azl_standby",finish,p,{cx});
        else finish();
      });
    }
    if(isBotControlled(p)){
      const slot=botSlots.find(zone=>!board[zone].length);
      if(slot)place(slot);
      else done();
      return;
    }
    const body=showResolution("スタンバイ・置く枠を選ぶ",[card]);
    for(const [index,slot] of botSlots.entries()){
      const label=(index<3?"前列 "+(index+1):"後列 "+(index-2))+
        (board[slot].length?"・"+stellaName(board[slot].at(-1))+"を入れ替え":"・空き");
      deckButton(body,label,()=>{closeResolution();place(slot)});
    }
    deckButton(body,"登場させない",()=>{closeResolution();done()});
  },{optional:true});
}

function oshiRubyTop(p,done){
  const board=players[p],top=board.deck.at(-1);
  if(!top){done();return}
  function move(discard){
    if(discard)stellaMove(board,"deck",top,"waiting");
    resolveBoardRules(p,done);
  }
  if(isBotControlled(p)){move(!botTriggerIcons(p,top).length);return}
  const body=showResolution("山札の上を確認",[top]);
  deckButton(body,"山札の上に戻す",()=>{closeResolution();move(false)});
  deckButton(body,"控え室に置く",()=>{closeResolution();move(true)});
}

function oshiAquaRubyReturn(p,card,done){
  const board=players[p],slot=stellaStageSlot(board,card);
  if(!slot){done();return}
  stellaConfirm(p,"導かれし双星を手札に戻す？",use=>{
    if(use)stellaMove(board,slot,card,"hand");
    done();
  });
}

function oshiTsukuyomiReady(p,card){
  const board=players[p];
  return card.orientation===0&&board.stock.length>=2&&board.hand.length>0&&board.clock.length>0;
}

function oshiTsukuyomiClock(p,card,done){
  if(!oshiTsukuyomiReady(p,card)){done();return}
  const board=players[p];
  stellaChoose(p,"ツクヨミ・控え室に置く手札",board.hand,cost=>{
    if(!cost){done();return}
    autoRulePay(p,2);
    stellaMove(board,"hand",cost,"waiting");
    card.orientation=90;
    stellaChoose(p,"ツクヨミ・クロックから手札に戻すカード",board.clock,target=>{
      if(target)stellaMove(board,"clock",target,"hand");
      done();
    });
  },{optional:true});
}

function oshiAudition(p,done){
  const board=players[p];
  if(!stellaStage(p).every(oshiAlly)){done();return}
  autoRuleLookTop(p,3,"個人間オーディション","カード",()=>true,()=>{
    if(players.some(player=>player.level.length>=4)){done();return}
    stellaChoose(p,"個人間オーディション・再利用に使う青の手札",
      board.hand.filter(card=>botDefinition(card)?.color==="青"),cost=>{
        if(cost)stellaMove(board,"hand",cost,"waiting");
        done(cost?"hand":"waiting");
      },{optional:true});
  });
}

const oshiActions=Object.freeze({
  "oshi-aqua-ruby-heal":(p,card,done)=>{
    const clock=players[p].clock;
    if(!clock.length){done();return}
    stellaConfirm(p,"導かれし双星・クロックの上から1枚を回復する？",use=>{
      if(use)stellaMove(players[p],"clock",clock.at(-1),"waiting");
      done();
    });
  },
  "oshi-akane-backup-mill":(p,card,done)=>
    frierenMill(1-p,stellaStage(p).filter(oshiAlly).length,true,()=>done()),
  "oshi-tsukuyomi-clock":oshiTsukuyomiClock,
  "oshi-standby":(p,card,done)=>oshiStandby(p,done),
  "oshi-ruby-ready":(p,card,done)=>{
    const board=players[p],cx=board.cx.find(entry=>oshiIs(entry,"S133-059"));
    if(!cx||oshiOther(p,card).length<2){done();return}
    stellaConfirm(p,"なんの事？を控え室に置いてルビーをスタンドする？",use=>{
      if(!use){done();return}
      stellaMove(board,"cx",cx,"waiting");
      card.orientation=0;
      stellaChoose(p,"控え室から手札に戻すキャラ",board.waiting.filter(oshiAlly),target=>{
        if(target)stellaMove(board,"waiting",target,"hand");
        done();
      },{optional:true});
    });
  },
  "oshi-ruby-salvage":(p,card,done)=>{
    if(!players[p].cx.some(cx=>oshiIs(cx,"S133-060"))||!oshiOther(p,card).length){done();return}
    stellaRevealTop(p,top=>{
      if(!top){done();return}
      const level=botEffectCard(top).level??0;
      stellaSalvage(p,target=>oshiAlly(target)&&botEffectCard(target).level<=level,()=>{
        autoRuleAddTurnStat(card,"power",1000);
        done();
      });
    });
  }
});

const oshiFront=p=>botSlots.slice(0,3).flatMap(slot=>players[p][slot]);
const oshiAuditionCard=card=>oshiIs(card,"S133-095");
const oshiLevel=card=>{
  const level=stellaLevel(card);
  return level+(oshiIs(card,"S107-009")&&players.some(board=>board.level.includes(card))?3:0);
};

function oshiHandCost(p,stock,eligible,done,{resonance=false}={}){
  const board=players[p];
  const cards=board.hand.filter(card=>eligible(card)&&(!resonance||
    board.hand.some(other=>other!==card&&oshiAuditionCard(other))));
  if(board.stock.length<stock||!cards.length){done(false);return}
  stellaChoose(p,"コストとして控え室に置く手札",cards,card=>{
    if(!card){done(false);return}
    autoRulePay(p,stock);
    stellaMove(board,"hand",card,"waiting");
    const auditions=resonance?board.hand.filter(oshiAuditionCard):[];
    if(!resonance){done(true);return}
    stellaChoose(p,"共鳴で公開する個人間オーディション",auditions,shown=>
      stellaShow(p,"共鳴・手札を公開",[shown],()=>done(true)));
  },{optional:true});
}

function oshiStageCost(p,source,done){
  const board=players[p];
  stellaChoose(p,"コストとして控え室に置く他の《芸能界》",oshiOther(p,source),card=>{
    if(card)stellaMove(board,stellaStageSlot(board,card),card,"waiting");
    done(Boolean(card));
  },{optional:true});
}

function oshiTopTake(p,eligible,done){
  stellaRevealTop(p,top=>{
    if(top&&eligible(top))stellaMove(players[p],"deck",top,"hand");
    resolveBoardRules(p,done);
  });
}

function oshiMemoryLimit(actor,done){
  const board=players[actor];
  function discard(){
    if(board.memory.length<=4){done();return}
    stellaChoose(actor,"思い出を4枚残す・控え室に置くカード",[...board.memory],card=>{
      stellaMove(board,"memory",card,"waiting");
      discard();
    });
  }
  discard();
}

function oshiChristmasReveal(p,done){
  const board=players[p],revealed=[];
  function finish(){
    if(!revealed.length){done();return}
    stellaChoose(p,"公開した《芸能界》を手札に加える",revealed.filter(oshiAlly),card=>{
      for(const entry of revealed)stellaMove(board,"deck",entry,entry===card?"hand":"waiting");
      stellaChoose(p,"控え室に置く手札",board.hand,discard=>{
        if(discard)stellaMove(board,"hand",discard,"waiting");
        resolveBoardRules(p,done);
      });
    },{optional:true,shown:revealed});
  }
  function next(){
    const card=board.deck.at(-1-revealed.length);
    if(!card||revealed.length===3){finish();return}
    stellaConfirm(p,"山札の次のカードを公開する？",use=>{
      if(!use){finish();return}
      revealed.push(card);
      stellaShow(p,"公開したカード",[card],next);
    });
  }
  next();
}

const oshiAdditionalActions={
  "oshi-ai-encore":(p,card,done)=>{
    if(match.turn.player!==p||!oshiFront(p).includes(card)||
       oshiFront(1-p).some(other=>other.orientation!==180)){done();return}
    oshiHandCost(p,1,()=>true,paid=>{
      if(!paid){done();return}
      let amount=0;
      botRevealTop(p,top=>{
        amount=oshiLevel(top)+1;
        top.faceUp=true;
        players[p].waiting.push(top);
      },found=>found?botAbilityDamage(1-p,amount,done,card):done());
    });
  },
  "oshi-kana-valentine":(p,card,done)=>oshiStageCost(p,card,paid=>{
    if(!paid){done();return}
    const board=players[p];
    autoRuleAddTurnStat(card,"power",3000);
    function heal(){
      if(board.clock.length)botMove(board,"clock",board.clock.length-1,"stock");
      done();
    }
    function burn(){botAbilityDamage(1-p,1,()=>oshiTopTake(p,oshiAlly,done),card)}
    if(isBotControlled(p)){if(board.clock.length>=2)heal();else burn();return}
    const body=showResolution("有馬かな・解決する効果",[card]);
    deckButton(body,"クロックの上をストックへ",()=>{closeResolution();heal()});
    deckButton(body,"1ダメージと山札上の公開",()=>{closeResolution();burn()});
  }),
  "oshi-kana-memory-limit":(p,card,done)=>oshiMemoryLimit(p,()=>oshiMemoryLimit(1-p,done)),
  "oshi-kana-stock-reset":(p,card,done)=>oshiHandCost(p,1,()=>true,
    paid=>paid?resolveKoukei(p,done):done()),
  "oshi-aqua-backup":(p,card,done)=>{
    const board=players[p],rival=players[1-p];
    const targets=stellaStage(1-p).filter(target=>oshiLevel(target)>rival.level.length);
    if(!targets.length||!stellaStage(p).length){done();return}
    oshiHandCost(p,1,()=>true,paid=>{
      if(!paid){done();return}
      stellaChoose(p,"コストとして控え室に置く舞台のキャラ",stellaStage(p),cost=>{
        stellaMove(board,stellaStageSlot(board,cost),cost,"waiting");
        stellaChoose(p,"思い出に置く相手のキャラ",targets,target=>{
          if(target)stellaMove(rival,stellaStageSlot(rival,target),target,"memory");
          done();
        });
      });
    });
  },
  "oshi-ruby-entry":(p,card,done)=>{
    autoRuleAddTurnStat(card,"power",1500*stellaStage(p).filter(oshiAlly).length);
    done();
  },
  "oshi-akane-backup-soul":(p,card,done,context)=>{
    const targets=stellaStage(1-p);
    if(!targets.length){done();return}
    if(context.attacker)targets.sort((a,b)=>Number(b===context.attacker)-Number(a===context.attacker));
    oshiHandCost(p,1,oshiAlly,paid=>{
      if(!paid){done();return}
      stellaChoose(p,"ソウルを2減らす相手のキャラ",targets,target=>{
        if(target)autoRuleAddTurnStat(target,"soul",-2);
        done();
      });
    },{resonance:true});
  },
  "oshi-christmas-lock":(p,card,done)=>{
    autoRuleAddTurnStat(card,"power",3000);
    stellaChoose(p,"移動できなくする相手のキャラ",stellaStage(1-p),target=>{
      if(target)target.oshiLockedUntil=match.turn.number+1;
      done();
    });
  },
  "oshi-christmas-reveal":(p,card,done)=>oshiChristmasReveal(p,done),
  "oshi-mem-stock":(p,card,done)=>stellaRevealTop(p,top=>{
    if(top&&oshiLevel(top)>=2)stellaMove(players[p],"deck",top,"stock");
    resolveBoardRules(p,done);
  }),
  "oshi-mem-reorder":(p,card,done)=>oshiHandCost(p,1,()=>true,paid=>{
    if(!paid){done();return}
    autoRuleReorderTop(p,()=>stellaSalvage(p,oshiAlly,done),true);
  }),
  "oshi-ai-memory":(p,card,done)=>oshiHandCost(p,0,()=>true,paid=>{
    if(!paid){done();return}
    const board=players[p];
    stellaLookAndTake(p,4,target=>oshiLevel(target)>=1,false,()=>{
      if(board.memory.length>2){done();return}
      stellaChoose(p,"思い出にする聖夜の待ち合わせ アイ",board.waiting.filter(target=>oshiIs(target,"S121-027")),target=>{
        if(target)stellaMove(board,"waiting",target,"memory");
        done();
      },{optional:true});
    });
  }),
  "oshi-aqua-double":(p,card,done,context)=>{
    context.setTriggerChecks?.(2);
    done();
  },
  "oshi-akane-top":(p,card,done)=>{
    if(!oshiOther(p,card).length){done();return}
    frierenTopMove(p,p,false,()=>{autoRuleAddTurnStat(card,"power",1500);done()});
  },
  "oshi-akane-attack":(p,card,done)=>oshiStageCost(p,card,paid=>
    paid?oshiTopTake(p,target=>oshiAlly(target)||oshiAuditionCard(target),done):done()),
  "oshi-coffee-aqua":(p,card,done)=>{
    const board=players[p];
    if(!board.stock.length){done();return}
    stellaChoose(p,"クロックの下に置く《芸能界》",board.waiting.filter(oshiAlly),cost=>{
      if(!cost){done();return}
      autoRulePay(p,1);
      botMove(board,"waiting",board.waiting.indexOf(cost),"clock","bottom");
      resolveBoardRules(p,()=>frierenSearch(p,"山札のレベル1以下のキャラ",
        target=>botDefinition(target)?.type==="character"&&oshiLevel(target)<=1,done));
    },{optional:true});
  }
};

function oshiReverseActions(owner,source,target){
  const actions=[];
  if(oshiIs(source,"S133-082"))actions.push({
    location:botActionLocation(owner,source),label:"隠してきた激情 ルビー・共鳴",run:done=>oshiHandCost(owner,0,()=>true,paid=>{
      if(!paid){done();return}
      const board=players[owner];
      stellaChoose(owner,"手札に戻す《芸能界》",board.waiting.filter(oshiAlly),hand=>{
        if(!hand){done();return}
        stellaMove(board,"waiting",hand,"hand");
        stellaChoose(owner,"ストックに置く《芸能界》",board.waiting.filter(oshiAlly),stock=>{
          if(stock)stellaMove(board,"waiting",stock,"stock");
          done();
        },{optional:true});
      },{optional:true});
    },{resonance:true})
  });
  for(const support of stellaStage(owner).filter(card=>card!==source&&oshiIs(card,"S133-P01"))){
    actions.push({location:botActionLocation(owner,support),label:stellaName(support)+"・パワー＋500",run:done=>
      stellaChoose(owner,"パワーを上げる《芸能界》のキャラ",stellaStage(owner).filter(oshiAlly),card=>{
        if(card)autoRuleAddTurnStat(card,"power",500);
        done();
      })});
  }
  if(oshiIs(target,"S121-027")&&oshiLevel(source)<=0&&source.orientation!==180){
    actions.push({owner:1-owner,location:botActionLocation(1-owner,target),label:"聖夜の待ち合わせ アイ・相打ち",run:done=>{
      stellaConfirm(1-owner,"レベル0以下のバトル相手をリバースする？",use=>{
        if(!use||source.orientation===180||!stellaStage(owner).includes(source)){done();return}
        source.orientation=180;
        const slot=stellaStageSlot(players[owner],source);
        const sourceSlot=stellaStageSlot(players[1-owner],target);
        if(slot&&sourceSlot)
          autoRuleResolveReversals([{owner:1-owner,source:target,target:source,slot,sourceSlot}],done);
        else done();
      });
    }});
  }
  return actions;
}

function oshiAquaCover(p,target,done){
  const board=players[p];
  if(!oshiAlly(target)||!board.stock.length){done();return}
  stellaChoose(p,"アクアを思い出に置いてバトル中のキャラを手札に戻す",
    oshiOther(p,target).filter(card=>oshiIs(card,"S107-035")),source=>{
      if(source){
        autoRulePay(p,1);
        stellaMove(board,stellaStageSlot(board,source),source,"memory");
        stellaMove(board,stellaStageSlot(board,target),target,"hand");
      }
      done();
    },{optional:true});
}

function oshiCanMove(card){
  return !(isAutoRules()&&(card?.oshiLockedUntil>=match.turn.number||sfnActive(card,"paletteMovementLock")||sfnActive(card,"cpkLock")||botDefinition(card)?.cannotMove));
}

const oshiExperience=p=>players[p].level.reduce((sum,card)=>sum+oshiLevel(card),0);
function oshiEncoreHand(p,card){
  if(oshiIs(card,"S121-029")&&oshiMemoryPerformers(p).length>=2)return players[p].hand.filter(oshiAlly);
  if(sfnActive(card,"oshiRevengeEncore")||oshiIs(card,"S121-036")&&players[p].memory.length||
     oshiIs(card,"S133-071")&&oshiOtherCount(p,card)>=2)return players[p].hand.filter(oshiIsCharacter);
  const required=botDefinition(card)?.oshiEncoreExperience;
  return required!==undefined&&oshiExperience(p)>=required?players[p].hand.filter(oshiAlly):[];
}

function oshiHandEncore(p,slot,card,cost){
  const board=players[p];
  stellaMove(board,"hand",cost,"waiting");
  stellaMove(board,slot,card,"waiting");
  const entrant=stellaMove(board,"waiting",card,slot);
  if(entrant)entrant.orientation=90;
}

function oshiRemoveSource(p,card){
  const board=players[p],slot=stellaStageSlot(board,card);
  return slot&&stellaMove(board,slot,card,"waiting");
}

function oshiClockCost(p,done,onPay){
  const board=players[p];
  if(!board.stock.length){done(false);return}
  stellaChoose(p,"クロックの下に置く《芸能界》",board.waiting.filter(oshiAlly),card=>{
    if(!card){done(false);return}
    autoRulePay(p,1);
    botMove(board,"waiting",board.waiting.indexOf(card),"clock","bottom");
    onPay?.();
    resolveBoardRules(p,()=>done(board.level.length<4));
  },{optional:true});
}

function oshiKanaLookTwo(p,done){
  const board=players[p];
  botLookUpTo(p,2,viewed=>{
    const chosen=[];
    function finish(){
      stellaShow(p,"選んだカードを公開",chosen,()=>{
        for(const card of viewed)stellaMove(board,"deck",card,chosen.includes(card)?"hand":"waiting");
        resolveBoardRules(p,done);
      });
    }
    function choose(){
      const candidates=viewed.filter(card=>oshiAlly(card)&&!chosen.includes(card));
      stellaChoose(p,"手札に加える《芸能界》",candidates,card=>{
        if(!card){finish();return}
        chosen.push(card);
        choose();
      },{optional:true,shown:viewed.filter(card=>!chosen.includes(card))});
    }
    choose();
  });
}

function oshiSlotOptions(p,title,slots,done){
  if(!slots.length){done(null);return}
  if(isBotControlled(p)||slots.length===1){done(slots[0]);return}
  const body=showResolution(title,[]);
  for(const slot of slots)deckButton(body,labels[slot],()=>{closeResolution();done(slot)});
}

function oshiTournamentAbilityReady(p,card,id){
  const board=players[p],rival=players[1-p];
  switch(id){
    case "oshi-akane-xmas-bounce":return stellaStage(1-p).length>0;
    case "oshi-gotanda-mill":return card.orientation===0&&board.stock.length>=2;
    case "oshi-ruby-newyear-look":return board.stock.length>0;
    case "oshi-kana-more-move":return board.hand.length>0&&oshiOther(p,card).length>0&&
      botSlots.some(slot=>!rival[slot].length)&&stellaStage(1-p).some(oshiCanMove);
    case "oshi-miyazaki-salvage":return board.hand.length>0;
    case "oshi-ruby-report":return card.orientation===0;
    default:return true;
  }
}

const oshiTournamentActions={
  "oshi-akane-xmas-look":(p,card,done)=>oshiHandCost(p,0,()=>true,paid=>{
    if(paid)stellaLookAndTake(p,4,oshiAlly,false,done);
    else done();
  }),
  "oshi-akane-xmas-bounce":(p,card,done)=>{
    const rival=players[1-p];
    if(!oshiRemoveSource(p,card)){done();return}
    stellaChoose(p,"手札に戻す相手キャラ",stellaStage(1-p),target=>{
      if(target)stellaMove(rival,stellaStageSlot(rival,target),target,"hand");
      done();
    });
  },
  "oshi-gotanda-mill":(p,card,done)=>{
    autoRulePay(p,2);
    card.orientation=90;
    frierenMill(1-p,12,false,()=>done());
  },
  "oshi-ruby-newyear-power":(p,card,done)=>stellaRevealTop(p,top=>{
    if(!top||!oshiAlly(top)){done();return}
    oshiStageBuff(p,()=>true,2000,0,done);
  }),
  "oshi-ruby-newyear-look":(p,card,done)=>{
    autoRulePay(p,1);
    oshiRemoveSource(p,card);
    stellaLookAndTake(p,4,oshiAlly,false,done);
  },
  "oshi-kana-more-look":(p,card,done)=>oshiClockCost(p,paid=>paid?oshiKanaLookTwo(p,done):done()),
  "oshi-kana-more-move":(p,card,done)=>oshiHandCost(p,0,()=>true,paid=>{
    if(!paid){done();return}
    oshiRemoveSource(p,card);
    const rival=players[1-p];
    stellaChoose(p,"移動させる相手キャラ",stellaStage(1-p).filter(oshiCanMove),target=>{
      if(!target){done();return}
      oshiSlotOptions(p,"移動先の空き枠",botSlots.filter(slot=>!rival[slot].length),slot=>{
        if(slot)stellaMove(rival,stellaStageSlot(rival,target),target,slot);
        done();
      });
    });
  }),
  "oshi-miyazaki-mill":(p,card,done)=>stellaConfirm(p,"山札の上3枚を控え室に置く？",use=>
    use?frierenMill(p,3,false,()=>done()):done()),
  "oshi-miyazaki-salvage":(p,card,done)=>oshiHandCost(p,0,()=>true,paid=>{
    if(!paid){done();return}
    oshiRemoveSource(p,card);
    stellaSalvage(p,oshiAlly,done);
  }),
  "oshi-blade-look":(p,card,done)=>stellaLookAndTake(p,4,target=>target.cx,false,taken=>{
    if(!taken){done();return}
    stellaDiscard(p,()=>done());
  }),
  "oshi-ruby-report":(p,card,done)=>{
    card.orientation=90;
    autoRuleReorderTop(p,()=>{
      const board=players[p];
      if(board.memory.length>2){done();return}
      stellaChoose(p,"思い出にする“B小町”アイ",board.waiting.filter(target=>oshiIs(target,"S107-034")),target=>{
        if(target)stellaMove(board,"waiting",target,"memory");
        done();
      },{optional:true});
    },true);
  },
  "oshi-kana-fan-top":(p,card,done)=>frierenTopMove(p,p,false,()=>{
    autoRuleAddTurnStat(card,"power",3000);
    done();
  }),
  "oshi-kana-fan-take":(p,card,done)=>oshiStageCost(p,card,paid=>paid?oshiTopTake(p,oshiAlly,done):done()),
  "oshi-ruby-b-cx":(p,card,done)=>stellaRevealTop(p,top=>{
    if(!top||oshiLevel(top)<1){done();return}
    oshiStageBuff(p,oshiAlly,1000,1,done);
  })
};

function oshiStageBuff(p,eligible,power,soul,done){
  stellaChoose(p,"強化するキャラ",stellaStage(p).filter(eligible),target=>{
    if(target){
      autoRuleAddTurnStat(target,"power",power);
      autoRuleAddTurnStat(target,"soul",soul);
    }
    done();
  });
}

function oshiTournamentReversals(owner,source,target){
  const actions=botTriggeredActions(owner,source,"on_oshi_reverse",{opposingUid:target.uid}).map(action=>({owner,...action}));
  if(sfnActive(source,"oshiPieyonSalvage"))actions.push({owner,label:"バトル相手のリバース・回収",
    run:done=>oshiOptionalSalvage(owner,oshiIsCharacter,done)});
  for(const support of stellaStage(owner).filter(card=>card!==source&&oshiIs(card,"S107-038")))
    actions.push({owner,location:botActionLocation(owner,support),label:stellaName(support)+"・パワー＋1500",run:done=>sfnBuffOne(owner,oshiAlly,1500,done)});
  if(sfnActive(source,"oshiVisitSearch"))actions.push({owner,label:"観劇デート 黒川あかね・サーチ",
    run:done=>frierenSearch(owner,"山札から選ぶ《芸能界》",oshiAlly,done)});
  if(sfnActive(source,"oshiSpringRecover"))actions.push({owner,label:"Happy Spring Day MEMちょ・回収",run:done=>
    oshiOptionalSalvage(owner,oshiIsCharacter,done)});
  if(oshiIs(source,"S133-013")&&oshiLevel(target)>=2)actions.push({
    owner,label:stellaName(source)+"・山札上を公開して回収",run:done=>
      stellaRevealTop(owner,top=>{
        if(!top||!oshiAlly(top)){done();return}
        const board=players[owner];
        stellaChoose(owner,"手札に戻す《芸能界》",board.waiting.filter(oshiAlly),card=>{
          if(card)stellaMove(board,"waiting",card,"hand");
          done();
        },{optional:true});
      })
  });
  if(oshiIs(target,"S107-034"))actions.push({
    owner:1-owner,location:botActionLocation(1-owner,target),label:stellaName(target)+"・思い出と山札サーチ",run:done=>{
      const p=1-owner,board=players[p];
      const slot=stellaStageSlot(board,target);
      if(!slot){done();return}
      oshiClockCost(p,paid=>{
        if(!paid){done();return}
        frierenSearch(p,"山札から《芸能界》を選ぶ",oshiAlly,done);
      },()=>stellaMove(board,slot,target,"memory"));
    }
  });
  return actions;
}

function oshiMeltCover(p,target,done){
  const board=players[p];
  if(!oshiAlly(target)){done();return}
  const actions=oshiOther(p,target).filter(card=>oshiIs(card,"S107-095")).map(card=>({
    location:botActionLocation(p,card),label:stellaName(card)+"・バトル中のキャラを＋3000",run:next=>{
      if(!stellaStage(p).includes(target)){next();return}
      stellaConfirm(p,"メルトを控え室に置いてバトル中のキャラを強化する？",use=>{
        if(use&&oshiRemoveSource(p,card))autoRuleAddTurnStat(target,"power",3000);
        next();
      });
    }
  }));
  botResolveTriggered(p,actions,done);
}

const oshiHasCx=(p,number)=>players[p].cx.some(card=>oshiIs(card,number));
const oshiMemoryAi=p=>players[p].memory.some(card=>card.faceUp&&oshiIs(card,"S107-034"));
const oshiAllPerformers=p=>stellaStage(p).every(oshiAlly);
const oshiIsCharacter=card=>botDefinition(card)?.type==="character";
const oshiMemoryPerformers=p=>players[p].memory.filter(card=>card.faceUp&&oshiAlly(card));
const oshiRrHeal=(p,source,done)=>personaHeal(p,"クロックの上を回復する？",done);

function oshiOptionalSalvage(p,filter,done){
  const board=players[p];
  stellaChoose(p,"控え室から手札に戻すカード",autoRuleBotOrderOpening(p,board.waiting.filter(filter)),card=>{
    if(card)stellaMove(board,"waiting",card,"hand");
    done(Boolean(card));
  },{optional:true});
}

function oshiLookActors(p,max,limit,filter,done){
  const board=players[p];
  botLookUpTo(p,max,viewed=>{
    sfnChooseMany(p,"手札に加えるカード",autoRuleBotOrderOpening(p,viewed.filter(filter)),limit,picks=>{
      stellaShow(p,"選んだカードを公開",picks,()=>{
        for(const card of viewed)stellaMove(board,"deck",card,picks.includes(card)?"hand":"waiting");
        resolveBoardRules(p,()=>done(picks));
      });
    },{shown:viewed});
  });
}

function oshiPayTwo(p,done,{prefer=()=>false}={}){
  const board=players[p];
  if(board.hand.length<2){done(false);return}
  const choices=[...board.hand].sort((a,b)=>isBotControlled(p)?
    (Number(prefer(b))-Number(prefer(a))||
      Number(autoRuleBotKeepsCombo(p,a))-Number(autoRuleBotKeepsCombo(p,b))):0);
  sfnChooseMany(p,"コストで捨てる手札を2枚選ぶ",choices,2,picks=>{
    if(picks.length!==2){done(false);return}
    for(const card of picks)stellaMove(board,"hand",card,"waiting");
    done(true);
  });
}

function oshiRrPower(p,card){
  const own=match.turn.player===p,other=oshiOther(p,card).length;
  if(oshiIs(card,"S107-003")&&oshiAllPerformers(p))return 1000;
  if(oshiIs(card,"S121-067"))return 500*other;
  if(!own)return 0;
  if(oshiIs(card,"S107-002")&&other||oshiIs(card,"S107-068"))return 3000;
  if(oshiIs(card,"S121-001")&&oshiAllPerformers(p))return 1500;
  if(oshiIs(card,"S121-002")&&other>=2)return 2000;
  if(oshiIs(card,"S121-028")&&other>=3)return 2500;
  if(oshiIs(card,"S121-029")&&oshiMemoryPerformers(p).length>=2)return 5000;
  if(oshiIs(card,"S133-028")&&players[p].memory.length)return 3000;
  return 0;
}

Object.assign(oshiTournamentActions,{
  "oshi-sweet-kana":(p,source,done)=>{
    if(!oshiHasCx(p,"S107-031")||oshiExperience(p)<2){done();return}
    frierenMill(p,2,false,milled=>{
      const level=milled.reduce((sum,card)=>sum+oshiLevel(card),0);
      oshiOptionalSalvage(p,card=>oshiAlly(card)&&oshiLevel(card)<=level,()=>{
        if(level<2){done();return}
        oshiHandCost(p,0,()=>true,paid=>paid?stellaSalvage(p,oshiIsCharacter,done):done());
      });
    });
  },
  "oshi-b-mem-entry":(p,source,done)=>{
    if(oshiExperience(p)<3){done();return}
    const board=players[p];
    const options=[["上3枚まで確認して1枚を手札に",()=>botLookUpTo(p,3,viewed=>
      stellaChoose(p,"手札に加えるカード",viewed,taken=>{
        if(!taken){done();return}
        stellaMove(board,"deck",taken,"hand");
        const remaining=viewed.filter(card=>card!==taken);
        sfnChooseMany(p,"山札の上に戻す順番（上から）",remaining,remaining.length,order=>{
          if(order.length)board.deck.splice(-order.length,order.length,...order.reverse());
          done();
        },{optional:false});
      }))]];
    if(board.clock.some(oshiAlly)&&board.hand.length)options.push(["クロックの《芸能界》を手札へ",()=>
      oshiHandCost(p,0,()=>true,paid=>{
        if(!paid){done();return}
        stellaChoose(p,"クロックから手札に戻すキャラ",board.clock.filter(oshiAlly),card=>{
          if(card)stellaMove(board,"clock",card,"hand");
          done();
        });
      })]);
    sfnChoice(p,"“B小町”MEMちょ",options,done);
  },
  "oshi-rr-heal":oshiRrHeal,
  "oshi-stage-ruby-heal":(p,source,done)=>oshiMemoryAi(p)?oshiRrHeal(p,source,done):done(),
  "oshi-b-kana-cancel-grant":(p,source,done)=>{
    if(!oshiHasCx(p,"S107-030")||oshiExperience(p)<6){done();return}
    sfnPay(p,"1ストックでキャンセル時の能力を得る？",1,0,()=>true,()=>{
      sfnApply(source,"oshiKanaCancel");
      done();
    },done);
  },
  "oshi-acting-akane-salvage":(p,source,done)=>oshiHandCost(p,0,()=>true,paid=>{
    if(!paid){done();return}
    stellaRevealTop(p,top=>stellaSalvage(p,card=>oshiIsCharacter(card)&&oshiLevel(card)<=oshiLevel(top),done));
  }),
  "oshi-revenge-aqua-power":(p,source,done)=>{autoRuleAddTurnStat(source,"power",stellaStage(1-p).length*500);done()},
  "oshi-revenge-aqua-cx":(p,source,done)=>{
    if(!oshiHasCx(p,"S107-097")||!oshiAllPerformers(p)){done();return}
    oshiLookActors(p,4,1,card=>oshiAlly(card)||sfnEvent(card),done);
  },
  "oshi-perfect-trace":(p,source,done)=>{
    if(!oshiHasCx(p,"S107-098")||!source.markers?.length||!oshiMemoryAi(p)){done();return}
    sfnSortTop(p,1-p,2,()=>{
      const board=players[p];
      if(!board.clock.length){done();return}
      stellaConfirm(p,"クロック上をストックに置く？",use=>{
        if(use)stellaMove(board,"clock",board.clock.at(-1),"stock");
        done();
      });
    });
  },
  "oshi-actor-kana-dodge":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot?.startsWith("front")||!oshiCanMove(source)||!players[1-p][autoRuleOpposite(slot)].length){done();return}
    oshiSlotOptions(p,"有馬かなの移動先",botSlots.slice(0,3).filter(zone=>!board[zone].length),zone=>{
      if(zone)stellaMove(board,slot,source,zone);
      done();
    });
  },
  "oshi-actor-kana-salvage":(p,source,done)=>match.turn.player===p&&oshiAllPerformers(p)?
    stellaSalvage(p,oshiAlly,()=>stellaDiscard(p,done)):done(),
  "oshi-mem-plan":(p,source,done)=>{
    if(!oshiHasCx(p,"S121-023")||oshiExperience(p)<2){done();return}
    oshiHandCost(p,0,()=>true,paid=>paid?oshiLookActors(p,3,3,oshiAlly,done):done());
  },
  "oshi-ruby-color-draw":(p,source,done)=>sfnLoot(p,2,1,done,done),
  "oshi-ruby-color-cx":(p,source,done)=>{
    if(!oshiHasCx(p,"S121-024")||oshiExperience(p)<6||!oshiOther(p,source).length){done();return}
    oshiPayTwo(p,paid=>{
      if(!paid){done();return}
      botAbilityDamage(1-p,2,result=>{
        if(!result.cancelled||players[1-p].level.length>=4){done();return}
        stellaConfirm(p,"相手にもう一度2ダメージ？",use=>use?botAbilityDamage(1-p,2,done,source):done());
      },source);
    });
  },
  "oshi-aquarium-kana":(p,source,done)=>{
    if(!oshiHasCx(p,"S121-061")||oshiOther(p,source).length<3){done();return}
    oshiLookActors(p,4,1,oshiAlly,picks=>picks.some(card=>oshiLevel(card)>=2)?
      sfnSortTop(p,p,3,done,{mill:false}):done());
  },
  "oshi-nature-ruby-reverse":(p,source,done,{opposingUid}={})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target||oshiLevel(target)<2){done();return}
    sfnPay(p,"1ストックで控え室のキャラを回収する？",1,0,()=>true,
      ()=>stellaSalvage(p,oshiIsCharacter,done),done);
  },
  "oshi-actor-akane-power":(p,source,done)=>{
    if(oshiOther(p,source).length)autoRuleAddTurnStat(source,"power",3000);
    done();
  },
  "oshi-star-akane-cx":(p,source,done)=>{
    if(!oshiHasCx(p,"S121-097")||players[p].hand.length>5||oshiOther(p,source).length<2){done();return}
    oshiHandCost(p,1,()=>true,paid=>{
      if(!paid){done();return}
      const next=left=>{
        if(!left||players[1-p].level.length>=4){done();return}
        frierenMill(1-p,1,true,milled=>milled.length&&oshiLevel(milled[0])<=0?
          botAbilityDamage(1-p,1,()=>oshiRrHeal(p,source,()=>next(left-1)),source):next(left-1));
      };
      next(3);
    });
  },
  "oshi-spring-mem-cx":(p,source,done)=>{
    if(!oshiHasCx(p,"S133-023")){done();return}
    const others=stellaStage(p).filter(card=>card!==source);
    if(others.length<2){done();return}
    stellaChoose(p,"リバース時の回収効果を与えるキャラ",others,card=>{
      if(card)sfnApply(card,"oshiSpringRecover");
      done();
    });
  },
  "oshi-autumn-ruby-loot":(p,source,done)=>{
    if(source.orientation!==0||players[p].memory.length<3){done();return}
    source.orientation=90;
    stellaDraw(p,1,()=>stellaDiscard(p,done));
  },
  "oshi-white-aqua-cx":(p,source,done)=>{
    if(!oshiHasCx(p,"S133-057")||!oshiOther(p,source).length){done();return}
    frierenTopMove(p,p,true,()=>oshiOptionalSalvage(p,card=>oshiAlly(card)&&oshiLevel(card)<=players[p].memory.length,done));
  },
  "oshi-autumn-aqua-refresh":(p,source,done)=>{
    const board=players[p];
    if(board.deck.length>6||!board.waiting.length){done();return}
    stellaConfirm(p,"控え室のカードをすべて山札に戻してシャッフルする？",use=>{
      if(use){
        const returning=board.waiting.slice();
        for(const card of returning)stellaMove(board,"waiting",card,"deck");
        shuffle(board.deck);
      }
      done();
    });
  },
  "oshi-autumn-aqua-draw":(p,source,done)=>{
    if(source.orientation!==0||!oshiRemoveSource(p,source)){done();return}
    stellaDraw(p,1,done);
  },
  "oshi-halloween-akane-entry":(p,source,done)=>{
    const board=players[p];
    stellaChoose(p,"全てを見抜く瞳を回収",board.waiting.filter(card=>oshiIs(card,"S133-097")),target=>{
      if(!target){done();return}
      sfnChoice(p,"回収先",["hand","stock"].map(zone=>[labels[zone],()=>{
        stellaMove(board,"waiting",target,zone);done();
      }]),done);
    },{optional:true});
  },
  "oshi-halloween-akane-cx":(p,source,done)=>{
    if(!oshiHasCx(p,"S133-097")){done();return}
    oshiHandCost(p,2,()=>true,paid=>{
      if(!paid){done();return}
      botAbilityDamage(1-p,1,()=>players[1-p].level.length>=4?done():stellaRevealTop(p,top=>
        top?botAbilityDamage(1-p,oshiLevel(top)+1,done,source):done()),source);
    },{resonance:true});
  }
});

Object.assign(oshiTournamentActions,{
  "oshi-stage-ruby-clock":(p,source,done)=>{
    if(!oshiHasCx(p,"S107-062")){done();return}
    const board=players[p],rival=players[1-p];
    const names=new Set(board.memory.filter(card=>card.faceUp).map(stellaName));
    oshiHandCost(p,0,()=>true,paid=>{
      if(!paid){done();return}
      botLookUpTo(p,2,viewed=>{
        const picks=[];
        const select=(budget)=>{
          const candidates=viewed.filter(card=>oshiIsCharacter(card)&&!picks.includes(card)&&botEffectCard(card).power<=budget);
          stellaChoose(p,"相手のクロックに置くキャラ",candidates,card=>{
            if(card){
              picks.push(card);
              if(picks.length<2){select(budget-botEffectCard(card).power);return}
            }
            for(const rest of viewed.filter(entry=>!picks.includes(entry)))stellaMove(rival,"deck",rest,"waiting");
            for(const picked of picks)stellaMove(rival,"deck",picked,"clock");
            resolveBoardRules(1-p,done);
          },{optional:true,shown:viewed});
        };
        select(names.size*4000);
      },{owner:1-p});
    });
  },
  "oshi-newyear-ai-change":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    const isRuby=card=>oshiIs(card,"S133-030");
    const rubyInWaiting=board.waiting.some(isRuby);
    if(!slot||isBotControlled(p)&&!rubyInWaiting&&!board.hand.some(isRuby)){done();return}
    function revealMemory(){
      stellaChoose(p,"表にする思い出",board.memory.filter(card=>!card.faceUp),card=>{
        if(card)card.faceUp=true;
        done();
      },{optional:true});
    }
    oshiPayTwo(p,paid=>{
      if(!paid){done();return}
      stellaMove(board,slot,source,"memory");
      stellaChoose(p,"元の枠に出すHappy Summer ルビー",board.waiting.filter(isRuby),card=>{
        if(!card){revealMemory();return}
        const entrant=stellaMove(board,"waiting",card,slot);
        botStageEntry(p,entrant,"waiting",revealMemory);
      });
    },{prefer:card=>!rubyInWaiting&&isRuby(card)});
  },
  "oshi-newyear-ai-protect":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    stellaChoose(p,"相手の効果から守るキャラ",stellaStage(p),card=>{
      if(card)sfnApply(card,"oshiAiProtect");
      done();
    });
  },
  "oshi-summer-ruby-cx":(p,source,done)=>{
    const board=players[p];
    if(!oshiHasCx(p,"S133-058")||board.memory.length<4){done();return}
    for(const card of board.memory)card.faceUp=false;
    autoRuleAddTurnStat(source,"power",2000);
    render();
    const burn=()=>botAbilityDamage(1-p,4,done,source);
    const options=[
      ["相手に4ダメージ",burn],
      ["控え室のキャラを最大3枚回収",()=>sfnChooseMany(p,"手札に戻すキャラ",board.waiting.filter(oshiIsCharacter),3,picks=>{
        for(const card of picks)stellaMove(board,"waiting",card,"hand");
        done();
      })],
      ["手札の《芸能界》を捨てて2ダメージと回復",()=>oshiHandCost(p,0,oshiAlly,paid=>
        paid?botAbilityDamage(1-p,2,()=>oshiRrHeal(p,source,done),source):done())]
    ];
    if(isBotControlled(p)&&board.hand.length<3&&board.waiting.some(oshiIsCharacter))options.unshift(options.splice(1,1)[0]);
    sfnChoice(p,"Happy Summer ルビーのCXコンボ",options,done);
  }
});

function oshiRrDamageCancel(target,source,result,done){
  if(!result.cancelled){done();return}
  const owner=1-target,board=players[target];
  const battle=autoRuleFrontBattle?.[target];
  const defender=battle&&board[battle.slot].find(card=>card.uid===battle.uid);
  const finish=done;
  if(cpkIs(defender,"42"))done=()=>{
    if(!board[battle.slot].includes(defender))return finish();
    stellaConfirm(target,"芦花をストックに置く？",use=>{
      if(use)stellaMove(board,battle.slot,defender,"stock");
      finish();
    });
  };
  if(!source)return done();
  const attackerSlot=stellaStageSlot(players[owner],source);
  const actions=[...autoRuleCeliaCancelActions(owner,source),...paletteMiushinHealActions(owner,source),...paletteAiriCancel(owner,source)];
  if(sfnActive(source,"oshiKanaCancel")&&!sfnActive(source,"oshiKanaCancelUsed")){
    sfnApply(source,"oshiKanaCancelUsed");
    actions.push({label:"“B小町”有馬かな・キャンセル時追撃",run:next=>
      frierenMill(target,3,true,milled=>sfnDamage(owner,milled.filter(card=>oshiLevel(card)<=0).map(()=>2),next,source))});
  }
  const after=()=>frierenExpansionDamageCancel(target,source,result,done);
  const defending=oshiIs(defender,"S107-066")&&attackerSlot?.startsWith("front")&&
    autoRuleFrontBattle[owner]?.uid===source.uid;
  const theirEffect=next=>{
    if(!defending||!stellaStage(target).includes(defender)){next();return}
    stellaConfirm(target,"黒川あかねをストックに置く？",use=>{
      if(use)stellaMove(board,battle.slot,defender,"stock");
      next();
    });
  };
  botResolveTriggered(owner,actions,()=>theirEffect(after));
}

function oshiActorAkaneCover(p,defender,done){
  const board=players[p],actions=[];
  if(oshiAlly(defender))for(const source of stellaStage(p).filter(card=>card!==defender&&oshiIs(card,"S121-066"))){
    actions.push({label:"役者としての矜持 黒川あかね・味方を手札へ",run:next=>{
      const slot=stellaStageSlot(board,source),targetSlot=stellaStageSlot(board,defender);
      if(!slot||!targetSlot){next();return}
      sfnPay(p,"1ストックとあかねを控え室へ置く？",1,0,()=>true,()=>{
        stellaMove(board,slot,source,"waiting");
        stellaMove(board,targetSlot,defender,"hand");
        next();
      },next);
    }});
  }
  botResolveTriggered(p,actions,done);
}

const oshiNameHas=(card,...names)=>names.some(name=>stellaName(card).includes(name));
const oshiFirstStage=card=>oshiIs(card,"S107-029")||oshiIs(card,"S107-P11");
const oshiEventError=(p,def)=>{
  const stage=stellaStage(p);
  if(def.oshiEvent==="last-words"&&!stage.some(card=>oshiNameHas(card,"アクア","ルビー")))
    return "「アクア」か「ルビー」を含むキャラが必要です";
  if(["now","scandal"].includes(def.oshiEvent)&&!stage.some(oshiAlly))
    return "《芸能界》のキャラが必要です";
  return "";
};

const oshiEvents={
  "first-stage":(p,finish)=>{
    const board=players[p],allies=stellaStage(p);
    sfnChoice(p,"ファーストステージの効果",[
      ["山札からCXを探す",()=>frierenSearch(p,"山札から選ぶCX",card=>card.cx,finish)],
      ["キャラ1枚にパワー＋4000、このカードをストックへ",()=>stellaChoose(p,"強化するキャラ",allies,card=>{
        if(!card){finish();return}
        autoRuleAddTurnStat(card,"power",4000);
        finish("stock");
      })],
      ["4ストックでアタック時の3ダメージを付与",()=>{
        if(board.stock.length<4){finish();return}
        stellaChoose(p,"能力を付与するキャラ",allies,card=>{
          if(card){
            autoRulePay(p,4);
            card.oshiFirstStageCount=sfnActive(card,"oshiFirstStage")?card.oshiFirstStageCount+1:1;
            sfnApply(card,"oshiFirstStage");
          }
          finish();
        },{optional:true});
      }]
    ],finish);
  },
  "last-words":(p,finish)=>frierenSearch(p,"山札から選ぶ《芸能界》",oshiAlly,()=>{
    if(oshiMemoryAi(p)){finish("memory");return}
    frierenToMemory(p,"思い出に置くアイ",card=>oshiIs(card,"S107-034"),()=>finish("memory"));
  }),
  now:(p,finish)=>{
    const board=players[p];
    if(board.level.length<3){
      stellaLookAndTake(p,4,oshiAlly,false,()=>finish());
      return;
    }
    oshiHandCost(p,2,card=>oshiIs(card,"S107-096"),paid=>{
      if(!paid){finish();return}
      let remaining=2;
      function choose(){
        stellaChoose(p,"正面のソウルを－2するキャラ",stellaStage(p),card=>{
          if(card){
            card.oshiNowCount=sfnActive(card,"oshiNow")?card.oshiNowCount+1:1;
            sfnApply(card,"oshiNow");
          }
          if(--remaining)choose();
          else finish("memory");
        });
      }
      choose();
    });
  },
  "mother-child":(p,finish)=>{
    const board=players[p],stage=stellaStage(p),end=()=>finish("memory");
    if(!stage.some(card=>oshiNameHas(card,"気味の悪い子供 アクア"))||
       !stage.some(card=>oshiNameHas(card,"一緒に練習 ルビー&アイ","一緒に練習 ルビー＆アイ"))){end();return}
    stellaChoose(p,"舞台に出す絶対的センター アイ",board.hand.filter(card=>oshiNameHas(card,"絶対的センター アイ")),card=>{
      if(!card){end();return}
      frierenChooseSlot(p,card,"アイを置く枠",slot=>{
        if(board[slot].length)botMove(board,slot,0,"waiting");
        stellaMove(board,"hand",card,slot);
        sfnApply(card,"oshiCounterLock");
        botStageEntry(p,card,"hand",end);
      },end);
    },{optional:true});
  },
  attention:(p,finish)=>stellaRevealTop(p,card=>{
    if(card&&(oshiAlly(card)||botDefinition(card)?.type==="event"))stellaMove(players[p],"deck",card,"hand");
    resolveBoardRules(p,()=>finish("memory"));
  }),
  girl:(p,finish)=>frierenMill(p,2,false,cards=>oshiOptionalSalvage(p,
    card=>oshiAlly(card)&&oshiLevel(card)<=cards.reduce((sum,entry)=>sum+oshiLevel(entry),0),finish)),
  "ai-fan":(p,finish)=>stellaSalvage(p,oshiAlly,()=>finish("memory")),
  revenge:(p,finish)=>frierenMill(p,3,false,cards=>stellaSalvage(p,
    card=>oshiAlly(card)&&oshiLevel(card)<=cards.filter(oshiAlly).length,()=>finish())),
  past:(p,finish)=>{
    const board=players[p];
    stellaShow(0,"両プレイヤーの手札を公開",[...players[0].hand,...players[1].hand],()=>
      sfnChooseMany(p,"控え室から手札に戻すキャラ",autoRuleBotOrderOpening(p,board.waiting.filter(oshiAlly)),2,cards=>{
        for(const card of cards)stellaMove(board,"waiting",card,"hand");
        stellaChoose(p,"控え室に置く手札",board.hand,card=>{
          if(card)stellaMove(board,"hand",card,"waiting");
          finish("memory");
        });
      }));
  },
  scandal:(p,finish)=>sfnChoice(p,"スキャンダルで探す領域",[
    ["山札",()=>frierenSearch(p,"山札から選ぶ《芸能界》",oshiAlly,finish)],
    ["控え室",()=>oshiOptionalSalvage(p,oshiAlly,finish)]
  ],finish)
};

function oshiOpposingSoul(p,card){
  const slot=stellaStageSlot(players[p],card);
  if(!slot?.startsWith("front"))return 0;
  const source=players[1-p][autoRuleOpposite(slot)].at(-1);
  return sfnActive(source,"oshiNow")?-2*source.oshiNowCount:0;
}

function oshiMainStart(p,done){
  const board=players[p],actions=board.memory.filter(card=>card.faceUp&&oshiIs(card,"S121-096")).map(card=>({
    label:"アイ無限恒久永遠推し!!!を手札に戻す",
    run:next=>oshiHandCost(p,0,candidate=>candidate.cx,paid=>{
      if(paid)stellaMove(board,"memory",card,"hand");
      next();
    })
  }));
  botResolveTriggered(p,actions,done);
}

const oshiLookPrivate=(p,max,done)=>stellaLookAndTake(p,max,()=>true,false,done,undefined,{reveal:false});
const oshiCxIcon=(p,icon)=>players[p].cx.some(card=>botDefinition(card)?.triggers?.includes(icon));
const oshiOtherCount=(p,card)=>oshiOther(p,card).length;
const oshiSalvageAfterCost=(p,stock,cost,target,done)=>oshiHandCost(p,stock,cost,paid=>
  paid?stellaSalvage(p,target,done):done());
const oshiSearchAfterCost=(p,cost,target,done)=>oshiHandCost(p,0,cost,paid=>
  paid?frierenSearch(p,"山札から選ぶカード",target,done):done());
const oshiBuffSelf=(card,power,done)=>{autoRuleAddTurnStat(card,"power",power);done()};
const oshiBuffAny=(p,power,done)=>sfnBuffOne(p,()=>true,power,done);
const oshiCxCardIcon=(card,icon)=>card.cx&&botDefinition(card)?.triggers?.includes(icon);
const oshiChangeLevel=(card,amount)=>{
  card.botLevel=(botEffectCard(card).level??0)+amount;
  card.turnLevelBonus=(card.turnLevelBonus??0)+amount;
};
const oshiTopStock=(p,filter,done)=>stellaRevealTop(p,card=>{
  if(card&&filter(card))stellaMove(players[p],"deck",card,"stock");
  resolveBoardRules(p,done);
});
const oshiResonance=(p,done)=>stellaChoose(p,"共鳴で公開する個人間オーディション",
  players[p].hand.filter(oshiAuditionCard),card=>stellaShow(p,"共鳴で公開",card?[card]:[],()=>done(Boolean(card))),{optional:true});

function oshiRarePower(p,card){
  const own=match.turn.player===p,allies=oshiOther(p,card),memory=players[p].memory.length;
  let power=500*allies.filter(source=>oshiIs(source,"S121-006")).length;
  if(own)power+=1000*allies.filter(source=>oshiIs(source,"S107-010")).length;
  if(own)power+=500*allies.filter(source=>oshiIs(source,"S133-047")).length;
  if(oshiIs(card,"S107-077")&&players[p].hand.length>=5)power+=2000;
  if(oshiIs(card,"S107-007")&&own&&players[p].stock.length<=3)power+=2000;
  if(oshiIs(card,"S121-004"))power+=(allies.length?1500:0)+2000*players[p].level.filter(oshiAlly).length;
  if((oshiIs(card,"S121-007")||oshiIs(card,"S121-008"))&&own&&oshiExperience(p)>=2)power+=2000;
  if(oshiIs(card,"S121-036")&&memory)power+=own?3000:500;
  if(oshiIs(card,"S121-009")&&own&&oshiExperience(p)>=6)power+=5000;
  if(oshiIs(card,"S133-033")&&own&&memory>=2)power+=2000;
  if(oshiIs(card,"S133-036")&&memory>=4)power+=1500;
  if(oshiIs(card,"S133-065")&&own&&allies.length)power+=3000;
  if(oshiIs(card,"S133-071")&&own&&allies.length>=2)power+=3000;
  const slot=stellaStageSlot(players[p],card);
  const supports=slot==="front0"?["back0"]:slot==="front1"?["back0","back1"]:slot==="front2"?["back1"]:[];
  if(oshiMemoryPerformers(p).length>=2)
    power+=2000*supports.filter(zone=>players[p][zone].some(entry=>oshiIs(entry,"S121-038"))).length;
  power+=500*oshiLevel(card)*supports.filter(zone=>players[p][zone].some(entry=>oshiIs(entry,"S107-040"))).length;
  if(slot==="front1")power+=1500*oshiLevel(card)*stellaStage(p).filter(entry=>entry!==card&&oshiIs(entry,"S121-072")).length;
  if(sfnActive(card,"oshiRevengeEncore"))power+=1000;
  if(sfnActive(card,"oshiFrillPower"))power+=1000;
  if(sfnActive(card,"oshiIdolPower"))power+=2000;
  return power;
}

Object.assign(oshiTournamentActions,{
  "oshi-r-choice-swap":(p,source,done)=>oshiSalvageAfterCost(p,0,card=>oshiCxCardIcon(card,"チョイス"),card=>oshiCxCardIcon(card,"チョイス"),done),
  "oshi-r-door-swap":(p,source,done)=>oshiSalvageAfterCost(p,0,card=>oshiCxCardIcon(card,"カムバック"),card=>oshiCxCardIcon(card,"カムバック"),done),
  "oshi-r-kana-return":(p,source,done)=>frierenMill(p,2,false,cards=>{
    if(!cards.some(card=>oshiLevel(card)>=2)){done();return}
    stellaConfirm(p,"有馬かなを手札に戻す？",use=>{
      const board=players[p],slot=stellaStageSlot(board,source);
      if(use&&slot)stellaMove(board,slot,source,"hand");
      done();
    });
  }),
  "oshi-r-mem-bounce":(p,source,done)=>stellaChoose(p,"手札に戻す相手前列のキャラ",oshiFront(1-p).filter(card=>oshiLevel(card)<=0&&stellaCanTarget(card)),card=>{
    if(card){const rival=players[1-p];stellaMove(rival,stellaStageSlot(rival,card),card,"hand")}
    done();
  },{optional:true}),
  "oshi-r-mem-recover":(p,source,done)=>oshiSalvageAfterCost(p,1,()=>true,oshiIsCharacter,done),
  "oshi-r-mem-recover-leave":(p,source,done)=>oshiTournamentActions["oshi-r-mem-recover"](p,source,done),
  "oshi-r-mem-stock":(p,source,done)=>oshiHandCost(p,0,()=>true,paid=>{
    if(!paid){done();return}
    const board=players[p];
    stellaChoose(p,"ストックから手札に戻すキャラ",board.stock.filter(oshiIsCharacter),card=>{
      if(card)stellaMove(board,"stock",card,"hand");
      shuffle(board.stock);
      stellaShow(p,"ストックから選んだカードを公開",card?[card]:[],done);
    },{optional:true});
  }),
  "oshi-r-mem-choice":(p,source,done)=>{
    if(oshiCxIcon(p,"チョイス"))for(const card of stellaStage(p))autoRuleAddTurnStat(card,"power",500);
    done();
  },
  "oshi-r-light-choice":(p,source,done)=>{
    if(!oshiCxIcon(p,"チョイス")){done();return}
    sfnSortTop(p,p,2,()=>oshiBuffSelf(source,1000,done),{mill:false});
  },
  "oshi-r-light-experience":(p,source,done)=>oshiExperience(p)>=2?oshiBuffAny(p,500*oshiOtherCount(p,source),done):done(),
  "oshi-r-ruby-attack":(p,source,done)=>oshiOtherCount(p,source)?oshiBuffSelf(source,1500,done):done(),
  "oshi-r-ruby-memory":(p,source,done)=>{
    if(!oshiMemoryAi(p)){done();return}
    autoRuleAddTurnStat(source,"power",500);
    oshiTopStock(p,card=>oshiLevel(card)>=2||oshiNameHas(card,"復讐の仮面 アクア"),done);
  },
  "oshi-r-akane-remake-stock":(p,source,done)=>{
    if(oshiOtherCount(p,source)<4||players[p].stock.length<2){done();return}
    stellaConfirm(p,"2ストックで相手のストックを入れ替える？",use=>{
      if(!use){done();return}
      autoRulePay(p,2);
      const rival=players[1-p],count=rival.stock.length;
      while(rival.stock.length)stellaMove(rival,"stock",rival.stock.at(-1),"deck");
      shuffle(rival.deck);
      sfnStockTop(1-p,count,done);
    });
  },
  "oshi-r-ruby-clock-bottom":(p,source,done)=>stellaChoose(p,"山札の下に置くクロックのカード",players[p].clock.filter(oshiAlly),card=>{
    if(card){stellaMove(players[p],"clock",card,"deck","bottom");autoRuleAddTurnStat(source,"power",1500)}
    done();
  },{optional:true}),
  "oshi-r-ruby-bounce-self":(p,source,done)=>stellaRevealTop(p,card=>{
    if(!card||oshiLevel(card)<1){done();return}
    stellaConfirm(p,"ルビーを手札に戻す？",use=>{
      const board=players[p],slot=stellaStageSlot(board,source);
      if(use&&slot)stellaMove(board,slot,source,"hand");
      done();
    });
  }),
  "oshi-r-mem-buff":(p,source,done)=>sfnBuffOne(p,card=>card!==source&&oshiAlly(card),2000,done),
  "oshi-r-mem-deploy":(p,source,done)=>{
    if(oshiExperience(p)<2){done();return}
    oshiHandCost(p,0,oshiAlly,paid=>{
      if(!paid){done();return}
      stellaChoose(p,"舞台に出すコスト0のキャラ",players[p].waiting.filter(card=>oshiIsCharacter(card)&&botEffectCard(card).cost===0),card=>
        card?sfnDeployWaiting(p,card,done):done());
    });
  },
  "oshi-r-schedule-search":(p,source,done)=>{
    if(source.orientation!==0||!players[p].stock.length){done();return}
    oshiHandCost(p,1,()=>true,paid=>{
      if(!paid){done();return}
      source.orientation=90;
      frierenSearch(p,"山札から選ぶ《芸能界》",oshiAlly,done);
    });
  },
  "oshi-r-choice-ready":(p,source,done)=>{
    if(!oshiCxIcon(p,"チョイス")){done();return}
    sfnApply(source,"oshiChoiceReady");
    oshiBuffSelf(source,500,done);
  },
  "oshi-r-choice-stock":(p,source,done)=>sfnActive(source,"oshiChoiceReady")?oshiTopStock(p,card=>oshiLevel(card)>=1,done):done(),
  "oshi-r-kana-clock-stock":(p,source,done)=>{
    const board=players[p];
    if(!board.clock.length){done();return}
    oshiHandCost(p,0,()=>true,paid=>{
      if(paid)stellaMove(board,"clock",board.clock.at(-1),"stock");
      done();
    });
  },
  "oshi-r-ruby-cx-recover":(p,source,done)=>stellaChoose(p,"控え室に置く他のキャラ",stellaStage(p).filter(card=>card!==source),cost=>{
    if(!cost){done();return}
    const board=players[p];
    stellaMove(board,stellaStageSlot(board,cost),cost,"waiting");
    stellaSalvage(p,card=>card.cx,done);
  },{optional:true}),
  "oshi-r-ai-attack":(p,source,done)=>oshiOtherCount(p,source)>=2?oshiBuffSelf(source,4000,done):done(),
  "oshi-r-ai-memory-look":(p,source,done)=>oshiHandCost(p,1,()=>true,paid=>{
    if(!paid){done();return}
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    stellaMove(board,slot,source,"memory");
    oshiLookPrivate(p,2,()=>done());
  }),
  "oshi-r-twins-salvage":(p,source,done)=>oshiHasCx(p,"S121-062")||oshiHasCx(p,"S121-063")?
    oshiOptionalSalvage(p,oshiIsCharacter,done):done(),
  "oshi-r-lvl-down":(p,source,done)=>stellaRevealTop(p,top=>oshiAlly(top)?stellaChoose(p,"レベルを－1するキャラ",
    stellaStage(1-p).filter(stellaCanTarget),card=>{if(card)oshiChangeLevel(card,-1);done()}):done()),
  "oshi-r-lvl-zero-remove":(p,source,done)=>stellaRevealTop(p,top=>oshiAlly(top)?stellaChoose(p,"控え室に置く相手前列のキャラ",
    oshiFront(1-p).filter(card=>oshiLevel(card)<=0&&stellaCanTarget(card)),card=>{
      const rival=players[1-p];
      if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"waiting");
      done();
    },{optional:true}):done()),
  "oshi-r-aqua-look":(p,source,done)=>oshiLookPrivate(p,stellaStage(p).filter(oshiAlly).length,()=>done()),
  "oshi-r-aqua-burn":(p,source,done)=>{
    if(players[p].stock.length<2){done();return}
    oshiPayTwo(p,paid=>{
      if(!paid){done();return}
      autoRulePay(p,2);
      botAbilityDamage(1-p,2,done,source);
    });
  },
  "oshi-r-ruby-buff-top":(p,source,done)=>stellaRevealTop(p,top=>oshiAlly(top)?oshiBuffAny(p,1000,done):done()),
  "oshi-r-ruby-clock-cost":(p,source,done)=>{
    const board=players[p];
    if(!board.stock.length){done();return}
    stellaChoose(p,"クロックの下に置くキャラ",board.waiting.filter(oshiAlly),card=>{
      if(!card){done();return}
      autoRulePay(p,1);
      stellaMove(board,"waiting",card,"clock","bottom");
      resolveBoardRules(p,()=>stellaSalvage(p,oshiAlly,done));
    },{optional:true});
  },
  "oshi-r-legend-search":(p,source,done)=>oshiSearchAfterCost(p,oshiAlly,card=>oshiIs(card,"S133-028")||oshiIs(card,"S133-030"),done),
  "oshi-r-legend-buff":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    oshiBuffAny(p,1500,done);
  },
  "oshi-r-draw-ready":(p,source,done)=>{
    if(!oshiCxIcon(p,"ドロー")){done();return}
    sfnApply(source,"oshiDrawReady");
    oshiBuffSelf(source,1000,done);
  },
  "oshi-r-draw-double":(p,source,done,context)=>{
    if(!sfnActive(source,"oshiDrawReady")){done();return}
    autoRuleTriggerCount(p,1,count=>{if(count===2)context.setTriggerChecks?.(count);done()});
  },
  "oshi-r-audition-search":(p,source,done)=>oshiSearchAfterCost(p,oshiAlly,oshiAuditionCard,done),
  "oshi-r-audition-resonance":(p,source,done)=>oshiResonance(p,paid=>paid?oshiBuffSelf(source,2000,done):done()),
  "oshi-r-performer-resonance":(p,source,done)=>oshiResonance(p,paid=>
    paid?oshiSearchAfterCost(p,oshiAlly,oshiAlly,done):done()),
  "oshi-r-aqua-draw-sort":(p,source,done)=>oshiCxIcon(p,"ドロー")?sfnSortTop(p,p,2,done):done(),
  "oshi-r-frill-stock":(p,source,done)=>{
    if(!oshiCxIcon(p,"ドロー")){done();return}
    const board=players[p];
    sfnApply(source,"oshiFrillPower",1);
    sfnNumber(p,"ストックに置く枚数",1,count=>sfnStockTop(p,count,done),done);
  },
  "oshi-r-ai-backup":(p,source,done)=>{
    if(players[p].memory.length<3){done();return}
    sfnChooseMany(p,"レベルを下げるキャラ",stellaStage(p),2,cards=>{
      for(const card of cards)oshiChangeLevel(card,-1);
      done();
    });
  },
  "oshi-r-ruby-deploy":(p,source,done)=>{
    const board=players[p];
    if(board.memory.length<2||!board.stock.length){done();return}
    stellaChoose(p,"舞台に出すコスト0のキャラ",board.waiting.filter(card=>oshiIsCharacter(card)&&botEffectCard(card).cost===0),card=>{
      if(!card){done();return}
      autoRulePay(p,1);
      sfnDeployWaiting(p,card,done);
    },{optional:true});
  },
  "oshi-r-aqua-clock":(p,source,done)=>{
    if(oshiOtherCount(p,source)<2||!players[p].clock.length){done();return}
    oshiHandCost(p,0,()=>true,paid=>{
      if(!paid){done();return}
      const board=players[p];
      stellaChoose(p,"クロックから手札に戻すカード",board.clock,card=>{
        if(card)stellaMove(board,"clock",card,"hand");
        done();
      });
    });
  }
});

function oshiReplaceWithLower(p,done){
  const rival=players[1-p];
  stellaChoose(p,"入れ替える相手キャラ",stellaStage(1-p).filter(card=>oshiLevel(card)>=1&&stellaCanTarget(card)),card=>{
    const slot=card&&stellaStageSlot(rival,card);
    if(!slot){done();return}
    stellaChoose(1-p,"相手の控え室から入れ替えるキャラ",rival.waiting.filter(entry=>oshiIsCharacter(entry)&&oshiLevel(entry)<oshiLevel(card)),entry=>{
      if(!entry){done();return}
      stellaMove(rival,slot,card,"waiting");
      stellaMove(rival,"waiting",entry,slot);
      botStageEntry(1-p,entry,"waiting",done);
    });
  },{optional:true});
}
function oshiLevelBonus(card){
  if(!oshiIs(card,"S121-004"))return 0;
  const owner=players.findIndex(board=>botSlots.some(slot=>board[slot].includes(card)));
  return owner<0?0:players[owner].level.filter(oshiAlly).length;
}

Object.assign(oshiTournamentActions,{
  "oshi-r-kana-lock":(p,source,done)=>stellaChoose(p,"移動を禁止する相手のキャラ",stellaStage(1-p).filter(stellaCanTarget),card=>{
    if(card)card.oshiLockedUntil=match.turn.number+1;
    done();
  }),
  "oshi-r-kana-stock-reverse":(p,source,done,context)=>{
    const rival=players[1-p],target=stellaStage(1-p).find(card=>card.uid===context.opposingUid);
    if(!target||oshiLevel(target)>0){done();return}
    stellaConfirm(p,"相手のキャラをストックへ置き、下のストックを控え室へ？",use=>{
      if(use){
        stellaMove(rival,stellaStageSlot(rival,target),target,"stock");
        botMove(rival,"stock",0,"waiting");
      }
      done();
    });
  },
  "oshi-r-mem-bottom-reverse":(p,source,done,context)=>{
    const rival=players[1-p],target=stellaStage(1-p).find(card=>card.uid===context.opposingUid);
    if(!target||oshiLevel(target)>0){done();return}
    stellaConfirm(p,"相手のキャラを山札の下へ？",use=>{
      if(use)stellaMove(rival,stellaStageSlot(rival,target),target,"deck","bottom");
      done();
    });
  },
  "oshi-akane-reunion-bottom":(p,source,done,{opposingUid})=>{
    const rival=players[1-p],target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(players[p].stock.length>4||target?.orientation!==180){done();return}
    stellaConfirm(p,"リバースしたバトル相手を山札の下に置く？",use=>{
      if(use)stellaMove(rival,stellaStageSlot(rival,target),target,"deck","bottom");
      done();
    });
  },
  "oshi-r-mem-level-cost":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!board.stock.length){done();return}
    stellaChoose(p,"入れ替えるレベル置場のキャラ",board.level.filter(oshiAlly),card=>{
      if(!card){done();return}
      autoRulePay(p,1);
      stellaMove(board,"level",card,"waiting");
      stellaMove(board,slot,source,"level");
      stellaLookAndTake(p,4,entry=>oshiLevel(entry)>=1,false,()=>done());
    },{optional:true});
  },
  "oshi-r-exchange-level":(p,source,done)=>{
    const board=players[p];
    if(!board.level.length||!board.waiting.length){done();return}
    stellaChoose(p,"レストする他の《芸能界》",oshiOther(p,source).filter(card=>card.orientation===0),support=>{
      if(!support){done();return}
      stellaChoose(p,"入れ替えるレベル置場のカード",board.level,level=>{
        if(!level){done();return}
        stellaChoose(p,"入れ替える控え室のカード",board.waiting,waiting=>{
          if(waiting){
            support.orientation=90;
            stellaMove(board,"level",level,"waiting");
            stellaMove(board,"waiting",waiting,"level");
          }
          done();
        });
      });
    },{optional:true});
  },
  "oshi-r-mem-vs-level":(p,source,done,context)=>{
    const enemy=stellaStage(1-p).find(card=>card.uid===context.opposingUid);
    if(enemy&&oshiLevel(enemy)===2&&oshiExperience(p)>=2)autoRuleAddTurnStat(source,"power",6000);
    done();
  },
  "oshi-r-observe-entry":(p,source,done)=>oshiMemoryAi(p)?oshiHandCost(p,0,()=>true,paid=>
    paid?oshiReplaceWithLower(p,done):done()):done(),
  "oshi-r-observe-attack":(p,source,done)=>stellaChoose(p,"パワーを下げる相手前列のキャラ",oshiFront(1-p).filter(stellaCanTarget),card=>{
    if(card)autoRuleAddTurnStat(card,"power",-500*oshiOtherCount(p,source));
    done();
  }),
  "oshi-r-akane-plot-search":(p,source,done)=>oshiHandCost(p,0,()=>true,paid=>{
    if(!paid){done();return}
    const board=players[p];
    sfnChooseMany(p,"山札から選ぶ《芸能界》",autoRuleBotOrderOpening(p,board.deck.filter(oshiAlly)),2,chosen=>{
      for(const card of chosen)stellaMove(board,"deck",card,"hand");
      shuffle(board.deck);
      stellaShow(p,"山札から選んだカードを公開",chosen,()=>resolveBoardRules(p,done));
    });
  }),
  "oshi-r-frill-buff":(p,source,done)=>oshiCxIcon(p,"ドロー")?oshiBuffAny(p,1500,done):done(),
  "oshi-r-frill-encore":(p,source,done)=>{
    const board=players[p],cx=board.cx.find(card=>oshiIs(card,"S133-098"));
    if(p!==match.turn.player||!cx||!oshiOtherCount(p,source)){done();return}
    oshiResonance(p,paid=>{
      if(!paid){done();return}
      stellaMove(board,"cx",cx,"waiting");
      sfnChooseMany(p,"控え室から選ぶ《芸能界》",autoRuleBotOrderOpening(p,board.waiting.filter(oshiAlly)),2,cards=>{
        const [hand,stock]=cards;
        if(hand)stellaMove(board,"waiting",hand,"hand");
        if(stock)stellaMove(board,"waiting",stock,"stock","bottom");
        done();
      });
    });
  },
  "oshi-r-visit-akane-buff":(p,source,done)=>sfnBuffOne(p,oshiAlly,1500,done),
  "oshi-r-visit-akane-grant":(p,source,done)=>{
    if(!oshiHasCx(p,"S121-098")||!oshiOtherCount(p,source)){done();return}
    stellaChoose(p,"リバース時のサーチ能力を与えるキャラ",stellaStage(p).filter(card=>card!==source),card=>{
      if(card)sfnApply(card,"oshiVisitSearch");
      done();
    });
  },
  "oshi-r-ai-idol-attack":(p,source,done)=>oshiBuffSelf(source,1000*oshiOtherCount(p,source),done),
  "oshi-r-ai-idol-cx":(p,source,done)=>{
    if(!oshiHasCx(p,"S107-T12")||!oshiFront(p).includes(source)||oshiOtherCount(p,source)<4){done();return}
    oshiOptionalSalvage(p,oshiAlly,()=>stellaChoose(p,"次の相手ターンまでパワーを上げるキャラ",stellaStage(p),card=>{
      if(card)sfnApply(card,"oshiIdolPower",1);
      done();
    }));
  },
  "oshi-r-stage-akane":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    oshiHandCost(p,0,()=>true,paid=>{
      if(!paid){done();return}
      stellaMove(board,slot,source,"waiting");
      stellaChoose(p,"同じ枠に出す《芸能界》",board.hand.filter(card=>oshiAlly(card)&&oshiLevel(card)<=board.level.length),card=>{
        if(!card){done();return}
        stellaMove(board,"hand",card,slot);
        botStageEntry(p,card,"hand",done);
      },{optional:true});
    });
  },
  "oshi-r-hot-kana":(p,source,done)=>{
    if(oshiExperience(p)<6){done();return}
    const board=players[p];
    sfnChooseMany(p,"ストックに置く《芸能界》",board.waiting.filter(oshiAlly),2,cards=>{
      for(const card of cards)stellaMove(board,"waiting",card,"stock");
      oshiReplaceWithLower(p,done);
    });
  }
});

function oshiGrantReverse(p,source,power,done){
  const board=players[p];
  if(source.orientation!==0||!board.stock.length){done();return}
  stellaChoose(p,"能力を与える《芸能界》",stellaStage(p).filter(oshiAlly),card=>{
    if(card){
      autoRulePay(p,1);
      source.orientation=90;
      sfnApply(card,power);
    }
    done();
  });
}
function oshiReplaceSelf(p,source,targetNumber,destination,stock,done,onEntry){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||board.stock.length<stock){done();return}
  stellaChoose(p,"同じ枠に出すキャラ",board.waiting.filter(card=>oshiIs(card,targetNumber)),card=>{
    if(!card){done();return}
    autoRulePay(p,stock);
    stellaMove(board,slot,source,destination);
    stellaMove(board,"waiting",card,slot);
    onEntry?.(card);
    botStageEntry(p,card,"waiting",done);
  },{optional:true});
}
function oshiRareAttackActions(p,attacker){
  const actions=[];
  for(const source of stellaStage(p).filter(card=>card!==attacker&&oshiIs(card,"S107-040")&&oshiNameHas(attacker,"ルビー","有馬かな","MEMちょ"))){
    actions.push({location:botActionLocation(p,source),label:stellaName(source)+"・攻撃時強化",run:done=>oshiBuffAny(p,1000,done)});
    if(players[p].front1.includes(attacker)&&oshiNameHas(attacker,"“B小町”有馬かな"))
      actions.push({location:botActionLocation(p,source),label:"山札の上か下に置く",run:done=>oshiTopToEither(p,1-p,done)});
  }
  return actions;
}
function oshiTopToEither(p,owner,done){
  const board=players[owner],card=board.deck.at(-1);
  if(!card){done();return}
  if(isBotControlled(p)){
    if(owner!==p&&!card.cx)stellaMove(board,"deck",card,"deck","bottom");
    done();return;
  }
  const body=showResolution("山札の上を確認",[card]);
  deckButton(body,"山札の上に戻す",()=>{closeResolution();done()});
  deckButton(body,"山札の下に置く",()=>{closeResolution();stellaMove(board,"deck",card,"deck","bottom");done()});
}
function oshiRareTriggerActions(p,attacker,trigger){
  const board=players[p],actions=stellaStage(p).filter(card=>oshiIs(card,"S107-071")&&(card.markers?.length??0)<=2).map(source=>({
    location:botActionLocation(p,source),label:"お仕事デート 黒川あかね・マーカー",
    run:next=>stellaConfirm(p,"山札の上を確認して裏向きマーカーにする？",use=>{
      const card=board.deck.at(-1);
      if(!use||!card){next();return}
      function place(){
        board.deck.pop();
        card.faceUp=false;
        (source.markers??=[]).push({card,faceUp:false});
        resolveBoardRules(p,next);
      }
      if(isBotControlled(p)){place();return}
      const body=showResolution("マーカーに置く山札のカード",[card]);
      deckButton(body,"裏向きに置く",()=>{closeResolution();place()});
    })
  }));
  if(botTriggerIcons(p,trigger).includes("カムバック")){
    for(const source of stellaStage(p).filter(card=>oshiIs(card,"S133-047"))){
      actions.push({
        location:botActionLocation(p,source),label:stellaName(source)+"・ストック補充と手札交換",
        run:next=>sfnPay(p,"モデル撮影 ルビー・1ストックを払う？",1,0,()=>true,()=>
          sfnStockTop(p,1,()=>stellaConfirm(p,"1枚引いて手札を交換する？",use=>
            use?stellaDraw(p,1,()=>stellaDiscard(p,next)):next())),next)
      });
    }
  }
  for(let i=0;i<(sfnActive(attacker,"oshiAkaneTrigger")?attacker.oshiAkaneTriggerCount:0);i++)
    actions.push({location:botActionLocation(p,attacker),label:"CXを捨てて《芸能界》を回収",run:next=>oshiSalvageAfterCost(p,0,card=>card.cx,oshiAlly,next)});
  return actions;
}
function oshiRareMainReady(p,card,id){
  const board=players[p];
  if(id==="oshi-date-aqua-deploy")return oshiDateAquaReady(p,card);
  if(id==="oshi-r-aqua-visit-salvage")return card.orientation===0&&board.hand.some(oshiVisitCx);
  if(id==="oshi-r-stage-akane")return board.hand.length>0;
  if(id==="oshi-r-mem-level-cost")return board.stock.length>0&&board.level.some(oshiAlly);
  if(["oshi-r-legend-buff","oshi-r-ai-loot"].includes(id))return card.orientation===0;
  if(["oshi-r-pepper-main","oshi-r-needed-main"].includes(id))return board.stock.length>0;
  if(id==="oshi-r-date-akane")return card.orientation===0&&board.stock.length>0&&board.hand.some(oshiTraceAkane);
  if(["oshi-r-pieyon-grant","oshi-r-schedule-search","oshi-r-new-year-brainstorm","oshi-r-lead-brainstorm"].includes(id))
    return card.orientation===0&&board.stock.length>0;
  return true;
}
const oshiVisitCx=card=>oshiIs(card,"S121-061")||oshiIs(card,"S121-097");
const oshiTraceAkane=card=>oshiNameHas(card,"完璧なトレース 黒川あかね");

Object.assign(oshiTournamentActions,{
  "oshi-r-pieyon-change":(p,source,done)=>players[p].level.length>=2?
    oshiReplaceSelf(p,source,"S107-040","memory",1,done):done(),
  "oshi-r-pieyon-grant":(p,source,done)=>oshiGrantReverse(p,source,"oshiPieyonSalvage",done),
  "oshi-r-ai-loot":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    stellaChoose(p,"レストする他のキャラ",stellaStage(p).filter(card=>card!==source&&card.orientation===0),card=>{
      if(!card){done();return}
      card.orientation=source.orientation=90;
      stellaRevealTop(p,top=>{
        if(!top||!oshiAlly(top)&&botDefinition(top)?.type!=="event"){done();return}
        stellaMove(players[p],"deck",top,"hand");
        stellaDiscard(p,()=>resolveBoardRules(p,done));
      });
    },{optional:true});
  },
  "oshi-r-pepper-main":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!board.stock.length){done();return}
    autoRulePay(p,1);
    stellaMove(board,slot,source,"memory");
    stellaLookAndTake(p,3,oshiAlly,false,()=>done());
  },
  "oshi-r-pepper-memory":(p,source,done)=>{
    if(source.faceUp===false||players[p].stock.length<2){done();return}
    stellaConfirm(p,"2ストックと思い出を裏向きにして山札から補充する？",use=>{
      if(!use){done();return}
      autoRulePay(p,2);
      source.faceUp=false;
      oshiLookPrivate(p,2,()=>done());
    });
  },
  "oshi-r-date-akane":(p,source,done)=>{
    if(source.orientation!==0||!players[p].stock.length){done();return}
    stellaChoose(p,"公開する完璧なトレース 黒川あかね",players[p].hand.filter(oshiTraceAkane),card=>{
      if(!card){done();return}
      autoRulePay(p,1);
      source.orientation=90;
      stellaShow(p,"共鳴で公開",[card],()=>stellaLookAndTake(p,3,
        target=>oshiAlly(target)||oshiIs(target,"S107-096"),false,()=>done()));
    },{optional:true});
  },
  "oshi-r-genius-buff":(p,source,done)=>sfnBuffOne(p,oshiAlly,1500,done),
  "oshi-r-genius-grant":(p,source,done)=>{
    for(const card of stellaStage(p)){
      card.oshiAkaneTriggerCount=sfnActive(card,"oshiAkaneTrigger")?card.oshiAkaneTriggerCount+1:1;
      sfnApply(card,"oshiAkaneTrigger");
    }
    done();
  },
  "oshi-r-new-year-brainstorm":(p,source,done)=>{
    if(source.orientation!==0||!players[p].stock.length){done();return}
    autoRulePay(p,1);
    source.orientation=90;
    frierenMill(p,5,false,milled=>sfnChooseMany(p,"集中・回収するキャラ",autoRuleBotOrderOpening(p,players[p].waiting.filter(oshiIsCharacter)),
      milled.filter(oshiVisitCx).length,cards=>{
        for(const card of cards)stellaMove(players[p],"waiting",card,"hand");
        done();
      }));
  },
  "oshi-r-revenge-draw":(p,source,done)=>oshiHandCost(p,0,oshiAlly,paid=>paid?stellaDraw(p,1,done):done()),
  "oshi-r-revenge-grant":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!oshiHasCx(p,"S121-062")&&!oshiHasCx(p,"S121-063")){done();return}
    stellaConfirm(p,"ルビーを手札に戻して味方を強化する？",use=>{
      if(!use){done();return}
      stellaMove(board,slot,source,"hand");
      stellaChoose(p,"パワーと手札アンコールを付与するキャラ",stellaStage(p),card=>{
        if(card)sfnApply(card,"oshiRevengeEncore",1);
        done();
      });
    });
  },
  "oshi-r-aqua-visit-move":(p,source,done)=>{
    const board=players[p];
    if(board.front1.length){done();return}
    stellaChoose(p,"中央に移動する《芸能界》",stellaStage(p).filter(card=>oshiAlly(card)&&oshiCanMove(card)),card=>{
      if(card)stellaMove(board,stellaStageSlot(board,card),card,"front1");
      done();
    },{optional:true});
  },
  "oshi-r-aqua-visit-salvage":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    oshiHandCost(p,0,oshiVisitCx,paid=>{
      if(!paid){done();return}
      source.orientation=90;
      stellaSalvage(p,oshiAlly,done);
    });
  },
  "oshi-r-sheathe-entry":(p,source,done)=>sfnNumber(p,"引く枚数",1,count=>
    stellaDraw(p,count,()=>sfnBuffOne(p,card=>card!==source&&oshiAlly(card),2000,done)),done),
  "oshi-r-sheathe-change":(p,source,done)=>oshiHasCx(p,"S121-097")&&oshiOtherCount(p,source)>=2?
    oshiReplaceSelf(p,source,"S121-067","waiting",0,done,card=>{
      autoRuleAddTurnStat(card,"power",1500);
      sfnApply(card,"oshiEventsLocked");
    }):done(),
  "oshi-r-burn-mem-heal":(p,source,done)=>oshiRrHeal(p,source,()=>oshiBuffSelf(source,3000,done)),
  "oshi-r-burn-mem-cx":(p,source,done)=>{
    if(!oshiHasCx(p,"S133-024")||oshiExperience(p)<6){done();return}
    oshiHandCost(p,0,()=>true,paid=>{
      if(!paid){done();return}
      sfnApply(source,"oshiBurnMemShield",1);
      botAbilityDamage(1-p,2,done,source);
    });
  },
  "oshi-r-needed-main":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!board.stock.length){done();return}
    autoRulePay(p,1);
    stellaMove(board,slot,source,"memory");
    stellaChoose(p,"控え室に置く相手前列のキャラ",oshiFront(1-p).filter(card=>oshiLevel(card)<=1&&stellaCanTarget(card)),target=>{
      const rival=players[1-p];
      if(target)stellaMove(rival,stellaStageSlot(rival,target),target,"waiting");
      done();
    });
  },
  "oshi-r-needed-memory":(p,source,done)=>{
    if(!source.faceUp||players[p].level.length<3||!oshiHasCx(p,"S133-058")){done();return}
    oshiHandCost(p,1,()=>true,paid=>{
      if(!paid){done();return}
      source.faceUp=false;
      resolveKoukei(p,()=>{
        for(const card of stellaStage(p))autoRuleAddTurnStat(card,"power",1000);
        done();
      });
    });
  },
  "oshi-r-lead-draw-cx":(p,source,done)=>oshiCxIcon(p,"ドロー")?oshiTopToEither(p,p,()=>oshiBuffAny(p,1000,done)):done(),
  "oshi-r-lead-brainstorm":(p,source,done)=>{
    if(source.orientation!==0||!players[p].stock.length){done();return}
    autoRulePay(p,1);
    source.orientation=90;
    frierenMill(p,4,false,milled=>{
      let count=milled.filter(card=>oshiCxCardIcon(card,"ドロー")).length;
      function recover(){
        if(count--<=0){done();return}
        sfnSortTop(p,p,2,()=>oshiOptionalSalvage(p,oshiAlly,recover),{mill:false});
      }
      recover();
    });
  },
  "oshi-r-lie-recover":(p,source,done)=>{
    const board=players[p];
    if(!board.hand.some(card=>card.cx)||!stellaStage(p).some(card=>card!==source)){done();return}
    stellaChoose(p,"控え室に置く他のキャラ",stellaStage(p).filter(card=>card!==source),cost=>{
      if(!cost){done();return}
      oshiHandCost(p,0,card=>card.cx,paid=>{
        if(!paid){done();return}
        stellaMove(board,stellaStageSlot(board,cost),cost,"waiting");
        stellaSalvage(p,card=>card.cx,done);
      });
    },{optional:true});
  },
  "oshi-r-lie-resonance":(p,source,done)=>{
    if(!oshiFront(p).includes(source)){done();return}
    oshiResonance(p,paid=>{
      if(!paid){done();return}
      autoRuleAddTurnStat(source,"power",3000);
      sfnBuffOne(p,card=>card!==source,3000,done);
    });
  }
});

Object.assign(oshiTournamentActions,{
  "oshi-r-profile-change":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    stellaChoose(p,"マーカーとして置く完璧なトレース 黒川あかね",board.hand.filter(oshiTraceAkane),card=>{
      if(!card){done();return}
      board.hand.splice(board.hand.indexOf(card),1);
      card.faceUp=true;
      card.orientation=0;
      card.markers=[{card:source,faceUp:true}];
      card.oshiProfileReturn=source.uid;
      board[slot][board[slot].indexOf(source)]=card;
      botStageEntry(p,card,"marker",done);
    },{optional:true});
  }
});

function oshiRestoreProfile(p){
  const board=players[p];
  for(const slot of botSlots){
    const card=board[slot].at(-1);
    if(!card?.oshiProfileReturn)continue;
    const source=card.markers?.find(marker=>marker.card.uid===card.oshiProfileReturn)?.card;
    delete card.oshiProfileReturn;
    if(!source)continue;
    for(const marker of card.markers)if(marker.card!==source){
      marker.card.faceUp=true;
      board.waiting.push(marker.card);
    }
    delete card.markers;
    source.orientation=card.orientation;
    board[slot][board[slot].length-1]=source;
    card.orientation=0;
    board.hand.push(card);
  }
}

const oshiDateAquaCost=4;
const oshiProfilingAkane=card=>oshiIs(card,"S107-074");
const oshiDateAkaneMarkers=p=>stellaStage(p).filter(card=>oshiIs(card,"S107-071"))
  .flatMap(host=>(host.markers??[]).map((marker,index)=>({host,marker,index})));

function oshiDateAquaReady(p,source){
  return source.faceUp&&source.orientation===0&&stellaStage(p).includes(source)&&
    players[p].stock.length+oshiDateAkaneMarkers(p).length>=oshiDateAquaCost;
}

function oshiDateAquaDeploy(p,source,done){
  if(!oshiDateAquaReady(p,source)){done();return}
  const board=players[p],markers=oshiDateAkaneMarkers(p),spent=[];
  function pay(){
    const stock=oshiDateAquaCost-spent.length;
    autoRulePay(p,stock);
    for(const {host,marker} of spent){
      host.markers.splice(host.markers.indexOf(marker),1);
      marker.card.faceUp=true;
      board.waiting.push(marker.card);
    }
    source.orientation=90;
    recordBotBattleAction("お仕事デート アクアの起動・ストック−"+stock+"／マーカー−"+spent.length,p,
      spent.map(({marker})=>marker.card));
    stellaChoose(p,"舞台に出すプロファイリング 黒川あかね",board.hand.filter(oshiProfilingAkane),card=>{
      if(!card){done();return}
      frierenChooseSlot(p,card,"黒川あかねを置く枠を選ぶ",slot=>{
        if(board[slot].length)botMove(board,slot,0,"waiting");
        stellaMove(board,"hand",card,slot);
        botStageEntry(p,card,"hand",done);
      },done);
    },{optional:true});
  }
  function choosePayment(){
    const remaining=oshiDateAquaCost-spent.length;
    if(!remaining||!markers.length){pay();return}
    const body=showResolution("お仕事デート アクア・残り"+remaining+"ストック分",[]);
    for(const entry of markers){
      if(spent.includes(entry))continue;
      const label=stellaName(entry.host)+"（"+labels[stellaStageSlot(board,entry.host)]+"）のマーカー "+(entry.index+1);
      deckButton(body,label,()=>{closeResolution();spent.push(entry);choosePayment()});
    }
    if(board.stock.length>=remaining)
      deckButton(body,remaining+"ストックを払う",()=>{closeResolution();pay()});
    deckButton(body,"キャンセル",()=>{closeResolution();done()});
  }
  if(isBotControlled(p)){
    spent.push(...markers.slice(0,oshiDateAquaCost));
    pay();
  }else choosePayment();
}

oshiTournamentActions["oshi-date-aqua-deploy"]=oshiDateAquaDeploy;
