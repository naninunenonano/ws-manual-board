"use strict";

const purpleAlly=card=>card?.id.startsWith("OS11/")&&sfnCharacter(card);

const purpleOthers=(p,source)=>stellaStage(p).filter(card=>card!==source&&purpleAlly(card));

function purplePower(p,card){
  if(!card?.id.startsWith("OS11/")||!card.faceUp||!stellaStageSlot(players[p],card))return 0;
  const number=botDefinition(card)?.cardNumber;
  const others=purpleOthers(p,card);
  const own=match.turn.player===p;
  const support=1000*others.filter(c=>purpleIs(c,"045")).length+500*others.filter(c=>purpleIs(c,"080")||purpleIs(c,"019")&&purpleRearHas(p,"053")).length;
  switch(number){
    case "OS11/R11-002":return support+(500*others.length);
    case "OS11/R11-004":return support+(own&&others.length?3000:0);
    case "OS11/R11-006":return support+(1000*((card.markers?.length??0)+Number(others.length>=2)));
    case "OS11/R11-018":return support+(own&&players[p].memory.length?3000:0);
    case "OS11/R11-029":return support+(purpleMemoryHas(p,"037")?1000:0);
    case "OS11/R11-034":return support+(others.length>=2?1000:0);
    case "OS11/R11-033":case "OS11/R11-P02S":case "OS11/R11-035":return support+(stellaStage(p).every(purpleAlly)?1000:0);
    case "OS11/R11-037":return support+(own?3000:0);
    case "OS11/R11-041":return support+(own?6000:0);
    case "OS11/R11-062":return support+(own?1000:0);
    case "OS11/R11-067":return support+(others.length>=2?3000:0);
    case "OS11/R11-089":return support+(purpleMemoryHas(p,"081")?3000:0);
    case "OS11/R11-094":return support+(stellaStage(p).some(c=>c!==card&&stellaName(c).includes("メリル"))?7500:0);
    case "OS11/R11-095":return support+(others.length>=4?6000:0);
    case "OS11/R11-019":return support+(own&&purpleRearHas(p,"053")?2000:0);
    case "OS11/R11-022":return support+(purpleRearHas(p,"045")?4000:0);
    case "OS11/R11-069":return support+(others.some(c=>purpleIs(c,"091")&&sfnFront(p,c))?4500:0);
    case "OS11/R11-091":return support+2000*others.filter(c=>purpleIs(c,"069")).length;
    case "OS11/R11-057":return support+(own&&others.length>=2?2000:0);
    case "OS11/R11-073":return support+500*others.filter(c=>!sfnFront(p,c)).length;
    case "OS11/R11-078":return support+(purpleRearHas(p,"053")?2000:0);
    default:return support;
  }
}

function purpleFindCx(p,source,done){
  const board=players[p],count=board.hand.length;
  sfnLook(p,3,1,card=>card.cx,()=>{
    if(board.hand.length>count)stellaDiscard(p,done);
    else done();
  });
}

function purpleKeikoPump(p,source,done){
  sfnBuffOne(p,purpleAlly,1500,done);
}

function purpleRecoverSoulCx(p,done){
  const board=players[p];
  const targets=board.waiting.filter(card=>sfnCharacter(card)&&botTriggerIcons(p,card).includes("ソウル"));
  stellaChoose(p,"控え室から手札に戻すキャラ",targets,card=>{
    if(card)stellaMove(board,"waiting",card,"hand");
    sfnChooseMany(p,"ソウル＋1を与えるキャラ",stellaStage(p).filter(sfnCharacter),2,picks=>{
      for(const ally of picks)autoRuleAddTurnStat(ally,"soul",1);
      done();
    });
  },{optional:true});
}

function purpleHaruhimeShot(p,source,done){
  function mill(left){
    if(!left||players.some(board=>board.level.length>=4)){done();return}
    frierenMill(p,1,false,([card])=>{
      if(!card){done();return}
      const next=()=>mill(left-1);
      if(botTriggerIcons(p,card).includes("ショット"))botAbilityDamage(1-p,1,next,source);
      else next();
    });
  }
  sfnPay(p,"1ストックで春姫のCXコンボを使う？",1,0,()=>true,()=>mill(2),done);
}

const purpleIs=(card,n)=>card?.id.startsWith("OS11/")&&sameBotCardNumber(card.id,"OS11/R11-"+n);
const purpleMemoryHas=(p,n)=>players[p].memory.some(card=>card.faceUp&&purpleIs(card,n));

function purpleSearch(p,eligible,max,destination,done){
  const board=players[p];
  sfnChooseMany(p,"山札から選ぶカード",board.deck.filter(eligible),max,picks=>{
    for(const card of picks)stellaMove(board,"deck",card,destination);
    shuffle(board.deck);
    stellaShow(p,"山札から選んだカードを公開",picks,()=>resolveBoardRules(p,done));
  });
}

function purpleWaitingTo(p,eligible,destination,done,{optional=false}={}){
  const board=players[p];
  stellaChoose(p,"控え室から選ぶカード",board.waiting.filter(eligible),card=>{
    if(card)stellaMove(board,"waiting",card,destination);
    done();
  },{optional});
}

function purpleRevealMove(p,eligible,destination,done){
  stellaRevealTop(p,card=>{
    if(card&&eligible(card))stellaMove(players[p],"deck",card,destination);
    resolveBoardRules(p,done);
  });
}

function purpleSelfMemory(p,source,done,limited){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||limited&&board.memory.length>2){done();return}
  function move(){
    stellaMove(board,slot,source,"memory");
    done();
  }
  if(limited)stellaConfirm(p,"このカードを思い出にする？",use=>use?move():done());
  else move();
}

function purpleReverseOpponent(p,source,uid,max,done){
  const rival=players[1-p],target=stellaStage(1-p).find(card=>card.uid===uid);
  if(!target||navelProtectedMeryl(1-p,target)||autoRuleCannotReverse(1-p,target)||target.orientation===180||stellaLevel(target)>max){done();return}
  stellaConfirm(p,"バトル相手をリバースする？",use=>{
    if(!use){done();return}
    target.orientation=180;
    autoRuleResolveReversals([{owner:p,source,target,slot:stellaStageSlot(rival,target),
      sourceSlot:stellaStageSlot(players[p],source)}],done);
  });
}

function purpleLookAndDiscard(p,eligible,done){
  const count=players[p].hand.length;
  sfnLook(p,3,1,eligible,()=>players[p].hand.length>count?stellaDiscard(p,done):done());
}

const purpleRearHas=(p,n)=>stellaStage(p).some(c=>purpleIs(c,n)&&!sfnFront(p,c));

function purpleOpposingSoul(p,card){
  let bonus=0;
  if(purpleIs(card,"069")&&stellaStage(p).some(c=>purpleIs(c,"091")&&sfnFront(p,c)))bonus++;
  if(purpleIs(card,"091"))bonus+=purpleOthers(p,card).filter(c=>purpleIs(c,"069")).length;
  const slot=stellaStageSlot(players[p],card);
  if(!slot?.startsWith("front"))return slot?bonus:0;
  const opposing=players[1-p][autoRuleOpposite(slot)].at(-1);
  return bonus+(opposing?.faceUp&&sfnActive(opposing,"purpleKeikoSoul")?-2:0);
}

function purpleDiscardDeploy(p,cost,target,done){
  sfnPay(p,"控え室に置く手札",0,1,cost,()=>{
    stellaChoose(p,"控え室から舞台に置くキャラ",players[p].waiting.filter(target),card=>
      card?stellaPlace(p,"waiting",card,done):done());
  },done);
}

function purpleClockSearch(p,source,done){
  sfnPay(p,"1ストックと山札上1枚をクロックへ",1,0,()=>true,()=>botRevealTop(p,card=>{
    const board=players[p];
    card.faceUp=true;
    board.clock.push(card);
    recordBotMovement(p,card,"deck","clock");
  },found=>found?purpleSearch(p,card=>sfnCharacter(card)&&stellaLevel(card)<=1,1,"hand",done):done()),done);
}

function purpleSpendCx(p,n,apply,done){
  const board=players[p],card=board.cx.find(entry=>purpleIs(entry,n));
  if(!card){done();return}
  stellaConfirm(p,"対応CXを控え室に置く？",use=>{
    if(use&&stellaMove(board,"cx",card,"waiting"))apply();
    else done();
  });
}

function purpleRevealCost(p,n,stock,apply,done){
  if(players[p].stock.length<stock){done();return}
  stellaChoose(p,"共鳴で公開するカード",players[p].hand.filter(card=>purpleIs(card,n)),card=>{
    if(!card){done();return}
    autoRulePay(p,stock);
    stellaShow(p,"共鳴で公開", [card],apply);
  },{optional:true});
}

function purpleLookPrivate(p,max,done){
  botLookUpTo(p,max,viewed=>{
    stellaChoose(p,"手札に加えるカード",viewed,card=>{
      for(const entry of viewed)stellaMove(players[p],"deck",entry,entry===card?"hand":"waiting");
      resolveBoardRules(p,done);
    },{optional:true});
  });
}

function purpleHapimare(p,done){
  stellaChoose(p,"思い出から舞台に置く最愛のトラウマ 舞亜",players[p].memory.filter(card=>card.faceUp&&purpleIs(card,"054")),
    card=>card?stellaPlace(p,"memory",card,done,{placed:entrant=>autoRuleAddTurnStat(entrant,"power",2000)}):done());
}

function purpleTriggerActions(p,attacker,trigger){
  const actions=autoRuleBoardActions(p,"own_cx_trigger");
  if(botTriggerIcons(p,trigger).includes("ショット")){
    actions.push(...autoRuleBoardActions(p,"own_shot_trigger"));
    if(attacker)actions.push(...botTriggeredActions(p,attacker,"own_attacker_shot"));
  }
  for(let i=0;i<(attacker?.purpleHinaTriggers??0);i++)actions.push({label:"将来の夢 ひな・CXトリガー時",run:done=>
    sfnPay(p,"控え室に置く手札のCX",0,1,card=>card.cx,()=>stellaSalvage(p,purpleAlly,done),done)});
  return actions;
}

function purpleFlashAttackEnd(p,source){
  return Array.from({length:source.purpleFlashBurns??0},()=>({label:"未来を切り開く選択 春姫・追加能力",run:done=>
    purpleActions["purple-akane-shin-burn"](p,source,done)}));
}

function purpleDrawStart(p){
  const returns=match.bot.purpleReturns??[];
  const pending=returns.filter(entry=>entry.p===p&&entry.turn===match.turn.number);
  if(pending.length)match.bot.purpleReturns=returns.filter(entry=>!pending.includes(entry));
  return pending.map(()=>({label:"甘くて幸せな悪い夢のお話 弥生・舞台に戻す",run:done=>{
    stellaChoose(p,"思い出から舞台に置く弥生",players[p].memory.filter(c=>c.faceUp&&purpleIs(c,"021")),card=>
      card?stellaPlace(p,"memory",card,done):done());
  }}));
}

function purpleHandEncore(p,card){
  if(purpleIs(card,"058")||purpleIs(card,"092"))return players[p].hand.filter(sfnCharacter);
  if(purpleIs(card,"069")&&stellaStage(p).some(c=>purpleIs(c,"091")&&sfnFront(p,c)))return players[p].hand.filter(purpleAlly);
  return [];
}

function purplePlaceOpenMemory(p,card,done){
  const board=players[p],slots=botSlots.filter(slot=>!board[slot].length);
  sfnChoice(p,"思い出から置く枠",slots.map(slot=>[labels[slot],()=>{
    const entrant=stellaMove(board,"memory",card,slot);
    if(entrant)botStageEntry(p,entrant,"memory",done);
    else done();
  }]),done);
}

function purpleChooseLook(p,viewed,eligible,done){
  const board=players[p];
  stellaChoose(p,"手札に加えるカード",viewed.filter(eligible),card=>{
    stellaShow(p,"手札に加えるカードを公開",card?[card]:[],()=>{
      const milled=viewed.filter(entry=>entry!==card);
      for(const entry of viewed)stellaMove(board,"deck",entry,entry===card?"hand":"waiting");
      done(card,milled);
    });
  },{optional:true});
}

function purpleNestEvent(p,done){
  const board=players[p];
  stellaChoose(p,"思い出に置く楽しい日々 ひな",stellaStage(p).filter(c=>purpleIs(c,"028")),card=>{
    if(!card){done();return}
    stellaMove(board,stellaStageSlot(board,card),card,"memory");
    sfnBuffOne(p,sfnCharacter,1000,()=>stellaSalvage(p,purpleAlly,()=>done("memory")));
  });
}

function purpleArrival(p,done,event){
  const stage=stellaStage(p);
  if(!stage.some(c=>purpleIs(c,"071"))||!stage.some(c=>purpleIs(c,"001"))){done();return}
  stellaChoose(p,"能力を付与する最後のデート 透＆有栖",stage.filter(c=>purpleIs(c,"096")),card=>{
    if(card){
      autoRuleAddTurnStat(card,"power",3000);
      sfnApply(card,"purpleArrivalCounter");
      (card.purpleArrivalEvents??=[]).push(event.uid);
    }
    done();
  });
}

function purpleArrivalAttackEnd(p,source){
  const board=players[p];
  return (source.purpleArrivalEvents??[]).map(()=>({label:"夢の終着点・共鳴",run:done=>{
    const hosts=stellaStage(p).filter(c=>purpleIs(c,"001"));
    const markers=board.waiting.filter(c=>purpleIs(c,"017"));
    const slot=stellaStageSlot(board,source);
    if(!slot||!hosts.length||!markers.length){done();return}
    stellaChoose(p,"共鳴で公開する舞亜＆咲",board.hand.filter(c=>purpleIs(c,"070")),reveal=>{
      if(!reveal){done();return}
      stellaChoose(p,"マーカーを置く景子",hosts,host=>stellaChoose(p,"マーカーにする弥生",markers,marker=>{
        board.waiting.splice(board.waiting.indexOf(marker),1);
        marker.faceUp=true;
        (host.markers??=[]).push({card:marker,faceUp:true});
        stellaMove(board,slot,source,"waiting");
        stellaShow(p,"共鳴で公開",[reveal],()=>stellaChoose(p,"舞台に置く迎えてくれる仲間 有子",
          board.waiting.filter(c=>purpleIs(c,"090")),card=>card?stellaPlace(p,"waiting",card,done):done()));
      }));
    },{optional:true});
  }}));
}

function purpleNestReversals(p,source){
  const board=players[p];
  if(!matchesPracticeTrait(source,"Nest")||!purpleOthers(p,source).some(c=>purpleIs(c,"045")))return [];
  return board.memory.filter(c=>c.faceUp&&purpleIs(c,"048")).map(()=>({
    owner:p,label:"一線を越えたなにか・回収と手札交換",run:done=>stellaSalvage(p,purpleAlly,()=>stellaDiscard(p,done))
  }));
}

function purplePhaseCards(p,timing){
  const board=players[p];
  const zones=timing==="main"?[[board.clock,"clock_main_start"],[board.memory,"memory_main_start"]]:
    [[board.memory,"memory_climax_start"],[board.waiting,"waiting_climax_start"],[stellaStage(p),"at_climax_start"]];
  return zones.flatMap(([cards,when])=>cards.filter(c=>c.faceUp).flatMap(card=>botTriggeredActions(p,card,when)));
}

function purpleStockEncoreCost(p){
  return stellaStage(1-p).some(c=>purpleIs(c,"016")||navelIs(c,"001"))?2:3;
}

function purpleItsukiEnd(p){
  return stellaStage(p).filter(card=>sfnActive(card,"purpleItsukiReturn")).map(card=>({
    label:"咎人の境界線 樹・思い出へ",run:done=>purpleSelfMemory(p,card,done,false)
  }));
}

const purpleActions=Object.freeze({
  "purple-ruler-shot":(p,source,done)=>purpleOthers(p,source).length>=2?
    sfnPay(p,"控え室に置く春姫",0,1,card=>sfnCharacter(card)&&stellaName(card).includes("春姫"),()=>{
      sfnApply(source,"purpleRulerShot");
      done();
    },done):done(),
  "purple-shin-shot-recover":(p,source,done)=>purpleWaitingTo(p,sfnCharacter,"hand",done,{optional:true}),
  "purple-shin-bond":(p,source,done)=>sfnPay(p,"絆のコストで捨てる手札",0,1,()=>true,()=>
    stellaSalvage(p,card=>purpleIs(card,"002")||purpleIs(card,"019"),done),done),
  "purple-hina-search":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で同OSをサーチ",1,1,()=>true,()=>
    purpleSearch(p,purpleAlly,1,"hand",done),done),
  "purple-hina-search-memory":(p,source,done)=>purpleActions["purple-hina-search"](p,source,done),
  "purple-hina-cx-exchange":(p,source,done)=>{
    const filter=card=>purpleIs(card,"027")||purpleIs(card,"050");
    sfnPay(p,"手札から控え室に置く対応CX",0,1,filter,()=>stellaSalvage(p,filter,done),done);
  },
  "purple-hina-cx-exchange-memory":(p,source,done)=>purpleActions["purple-hina-cx-exchange"](p,source,done),
  "purple-kotoko-clock-deploy":(p,source,done)=>{
    const board=players[p];
    stellaChoose(p,"クロックに置く転校生 メリル",stellaStage(p).filter(c=>purpleIs(c,"016")),card=>{
      if(!card){done();return}
      stellaMove(board,stellaStageSlot(board,card),card,"clock");
      resolveBoardRules(p,()=>stellaChoose(p,"舞台に置くひび割れから差し込む光 メリル",
        board.clock.filter(c=>purpleIs(c,"006")),entrant=>entrant?stellaPlace(p,"clock",entrant,done):done()));
    },{optional:true});
  },
  "purple-kotoko-rebellion":(p,source,done)=>{
    if(!sfnFront(p,source)||!purpleOthers(p,source).length){done();return}
    sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>stellaChoose(p,"舞台に置く同OSのレベル1以下のキャラ",
      players[p].waiting.filter(c=>purpleAlly(c)&&stellaLevel(c)<=1),card=>
        card?stellaPlace(p,"waiting",card,done,{placed:entrant=>sfnApply(entrant,"purpleRebellionLevel",1)}):done(),
      {optional:true}),done);
  },
  "purple-itsuki-hina":(p,source,done)=>{
    const board=players[p];
    if(source.orientation!==0||purpleOthers(p,source).filter(c=>matchesPracticeTrait(c,"Nest")).length<2){done();return}
    source.orientation=90;
    stellaChoose(p,"思い出から舞台に置くひな",board.memory.filter(c=>c.faceUp&&sfnCharacter(c)&&
      stellaName(c).includes("ひな")&&stellaLevel(c)<=board.level.length&&botDefinition(c).stats.cost===0),
      card=>card?stellaPlace(p,"memory",card,done,{placed:entrant=>{
        autoRuleAddTurnStat(entrant,"soul",1);
        sfnApply(entrant,"purpleItsukiReturn");
      }}):done(),{optional:true});
  },
  "purple-akane-resonance":(p,source,done)=>purpleRevealCost(p,"078",0,()=>frierenMill(p,1,true,()=>
    stellaChoose(p,"アタック時能力を与えるキャラ",stellaStage(p).filter(purpleAlly),card=>{
      if(card)card.purpleAkaneOrders=(card.purpleAkaneOrders??0)+1;
      done();
    })),done),
  "purple-maia-reverse-look":(p,source,done)=>p===match.turn.player&&purpleOthers(p,source).length>=2?
    sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>purpleLookPrivate(p,3,done),done):done(),
  "purple-maia-shift":(p,source,done)=>{
    const board=players[p],index=board.clock.indexOf(source);
    if(index<0){done();return}
    stellaChoose(p,"シフトで交換する赤の手札",board.hand.filter(card=>botDefinition(card)?.color==="赤"),card=>{
      if(card){
        stellaMove(board,"hand",card,"clock");
        stellaMove(board,"clock",source,"hand");
        board.clock.splice(index,0,board.clock.pop());
      }
      done();
    },{optional:true});
  },
  "purple-yuri-look-stage":(p,source,done)=>purpleLookPrivate(p,stellaStage(p).filter(purpleAlly).length,done),
  "purple-aoi-start-resonance":(p,source,done)=>purpleOthers(p,source).length?purpleRevealCost(p,"053",0,()=>
    sfnChoice(p,"共鳴で解決する効果",[
      ["このカードのソウル＋1",()=>{autoRuleAddTurnStat(source,"soul",1);done()}],
      ["同OSのキャラを2枚までパワー＋500",()=>sfnChooseMany(p,"パワーを与えるキャラ",stellaStage(p).filter(purpleAlly),2,picks=>{
        for(const card of picks)autoRuleAddTurnStat(card,"power",500);
        done();
      })]
    ],done),done):done(),
  "purple-arisu-dream":(p,source,done)=>{
    if(!purpleOthers(p,source).length){done();return}
    const board=players[p];
    const look=next=>botLookUpTo(p,3,viewed=>{
      purpleChooseLook(p,viewed,purpleAlly,(chosen,milled)=>{
        resolveBoardRules(p,()=>{
          if(!milled.some(card=>card.cx)){next();return}
          stellaConfirm(p,"山札上1枚をストックに置く？",use=>use?sfnStockTop(p,1,next):next());
        });
      });
    });
    const memory=next=>board.memory.length>2?next():purpleWaitingTo(p,purpleAlly,"memory",next,{optional:true});
    sfnChoice(p,"先に解決する効果",[
      ["山札の上を見る",()=>look(()=>memory(done))],
      ["控え室から思い出へ",()=>memory(()=>look(done))]
    ],done);
  },
  "purple-stock-swap-entry":(p,source,done)=>sfnPay(p,"2ストックで相手のストックを作り直す",2,0,()=>true,()=>
    resolveKoukei(p,done),done),
  "purple-stock-swap-memory":(p,source,done)=>purpleActions["purple-stock-swap-entry"](p,source,done),
  "purple-return-at-climax":(p,source,done)=>{
    const board=players[p];
    if(board.level.length<2||!board.stock.length||!board.memory.includes(source)){done();return}
    stellaChoose(p,"1ストックと一緒に控え室に置くキャラ",stellaStage(p).filter(sfnCharacter),card=>{
      if(!card){done();return}
      autoRulePay(p,1);
      stellaMove(board,stellaStageSlot(board,card),card,"waiting");
      purplePlaceOpenMemory(p,source,done);
    },{optional:true});
  },

  "purple-hina-nest-memory":(p,card,done)=>purpleActions["purple-hina-nest-event"](p,card,done),
  "purple-luca-rin-attack-stock":(p,card,done)=>purpleActions["purple-luca-rin-stock"](p,card,done),
  "purple-rin-memory-rest":(p,source,done)=>{
    if(!purpleMemoryHas(p,"028")||source.orientation!==0){done();return}
    source.orientation=90;
    sfnBuffOne(p,sfnCharacter,1000,done);
  },
  "purple-future-haruhime":(p,source,done)=>sfnPay(p,"控え室に置く同じOSのキャラ",0,1,purpleAlly,()=>
    stellaChoose(p,"能力を与える必殺の奇襲 葵",stellaStage(p).filter(card=>purpleIs(card,"083")),card=>{
      if(card)card.purpleFlashBurns=(card.purpleFlashBurns??0)+1;
      done();
    }),done),
  "purple-haruhime-shot-recover":(p,source,done)=>sfnPay(p,"1ストックでキャラを回収",1,0,()=>true,()=>
    stellaSalvage(p,purpleAlly,done),done),
  "purple-yayoi-return-memory":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    stellaConfirm(p,"弥生を思い出にする？",use=>{
      if(use&&stellaMove(board,slot,source,"memory")){
        (match.bot.purpleReturns??=[]).push({p,turn:match.turn.number+(p===match.turn.player?2:1)});
      }
      done();
    });
  },
  "purple-rin-deploy-itsuki":(p,source,done)=>purpleDiscardDeploy(p,purpleAlly,card=>purpleIs(card,"045"),done),
  "purple-hina-clock-search":purpleClockSearch,
  "purple-hina-memory-search":purpleClockSearch,
  "purple-hina-memory-pump":purpleKeikoPump,
  "purple-hina-grant-cx":(p,source,done)=>{
    for(const ally of stellaStage(p).filter(sfnCharacter))ally.purpleHinaTriggers=(ally.purpleHinaTriggers??0)+1;
    done();
  },
  "purple-keiko-seed-memory":(p,source,done)=>players[p].memory.length<=2?
    purpleWaitingTo(p,card=>purpleIs(card,"046"),"memory",done,{optional:true}):done(),
  "purple-keiko-reverse-clock":(p,source,done,{opposingUid})=>{
    const rival=players[1-p],target=stellaStage(1-p).find(c=>c.uid===opposingUid);
    if(!target||stellaLevel(target)<=rival.level.length||!rival.clock.length){done();return}
    stellaConfirm(p,"バトル相手を相手のクロック上と入れ替える？",use=>{
      if(use){
        stellaMove(rival,"clock",rival.clock.at(-1),"waiting");
        stellaMove(rival,stellaStageSlot(rival,target),target,"clock");
      }
      resolveBoardRules(1-p,done);
    });
  },
  "purple-kotoko-encore-cx":(p,source,done)=>purpleSpendCx(p,"050",()=>{
    stellaMove(players[p],"waiting",source,"hand");
    done();
  },done),
  "purple-keiko-deploy-singer":(p,source,done)=>{
    const board=players[p];
    if(!board.memory.includes(source)||board.level.length<2){done();return}
    sfnPay(p,"1ストックと思い出の景子を控え室へ",1,0,()=>true,()=>{
      stellaMove(board,"memory",source,"waiting");
      stellaChoose(p,"舞台に置く歌に乗せるメッセージ 景子",board.hand.filter(c=>purpleIs(c,"047")),card=>
        card?stellaPlace(p,"hand",card,done):done(),{optional:true});
    },done);
  },
  "purple-maia-self-search":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    sfnPay(p,"1ストックと手札1枚を払い舞亜を思い出へ",1,1,()=>true,()=>{
      stellaMove(board,slot,source,"memory");
      purpleSearch(p,purpleAlly,1,"hand",done);
    },done);
  },
  "purple-maia-memory-swap":(p,source,done)=>{
    const board=players[p];
    if(!board.memory.includes(source)||!stellaStage(p).every(purpleAlly)){done();return}
    stellaChoose(p,"思い出と入れ替える控え室のキャラ",board.waiting.filter(purpleAlly),card=>{
      if(card){
        stellaMove(board,"memory",source,"waiting");
        stellaMove(board,"waiting",card,"memory");
      }
      done();
    },{optional:true});
  },
  "purple-saki-farewell":(p,source,done)=>{
    if(!purpleOthers(p,source).length){done();return}
    const look=next=>sfnLook(p,4,1,purpleAlly,next);
    const salvage=next=>stellaSalvage(p,purpleAlly,next);
    sfnChoice(p,"先に解決する効果",[
      ["山札の上を見る",()=>look(()=>salvage(done))],
      ["控え室から回収",()=>salvage(()=>look(done))]
    ],done);
  },
  "purple-saki-climax-pump":(p,source,done)=>sfnBuffOne(p,purpleAlly,500,done),
  "purple-saki-memory-recover":(p,source,done)=>{
    const key=source.uid+":purple-saki-memory";
    if(match.bot.uses[key]){done();return}
    match.bot.uses[key]=true;
    sfnPay(p,"手札1枚で思い出に置いた時の効果を使う",0,1,()=>true,()=>
      purpleWaitingTo(p,purpleAlly,"hand",done,{optional:true}),done);
  },
  "purple-maia-change":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    sfnPay(p,"手札1枚を控え室に置き舞亜を思い出へ",0,1,()=>true,()=>{
      stellaMove(board,slot,source,"memory");
      stellaChoose(p,"同じ枠に置く最愛のトラウマ 舞亜",board.memory.filter(card=>card.faceUp&&purpleIs(card,"054")),card=>{
        const entrant=card&&stellaMove(board,"memory",card,slot);
        if(entrant)botStageEntry(p,entrant,"memory",done);
        else done();
      });
    },done);
  },
  "purple-maia-front-pump":(p,source,done,{opposingUid})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(target&&stellaLevel(target)>=3){
      autoRuleAddTurnStat(source,"power",4000);
      autoRuleAddTurnStat(source,"soul",1);
    }
    done();
  },
  "purple-arisu-trigger-look":(p,source,done)=>sfnPay(p,"控え室に置く手札のCX",0,1,card=>card.cx,()=>
    purpleLookPrivate(p,2,done),done),
  "purple-ariko-deploy":(p,source,done)=>purpleDiscardDeploy(p,card=>card.cx,card=>
    purpleAlly(card)&&stellaLevel(card)<=players[p].level.length&&botDefinition(card).stats.cost===0,done),
  "purple-ariko-main-memory":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    sfnPay(p,"1ストックとこのカードを思い出へ",1,0,()=>true,()=>{
      stellaMove(board,slot,source,"memory");
      sfnLook(p,4,1,purpleAlly,done);
    },done);
  },
  "purple-aoi-recover-flash":(p,source,done)=>{
    const board=players[p],cards=board.waiting.filter(c=>purpleIs(c,"098"));
    stellaChoose(p,"控え室から移動する交差する閃光",cards,card=>{
      if(!card){done();return}
      sfnChoice(p,"交差する閃光の移動先",["hand","stock"].map(zone=>[labels[zone],()=>{
        stellaMove(board,"waiting",card,zone);
        done();
      }]),done);
    },{optional:true});
  },
  "purple-aoi-resonance":(p,source,done)=>{
    if(!purpleOthers(p,source).some(card=>purpleIs(card,"059")&&sfnFront(p,card))){done();return}
    purpleRevealCost(p,"053",1,()=>
      botAbilityDamage(1-p,2,()=>{autoRuleAddTurnStat(source,"power",3000);done()},source),done);
  },
  "purple-natsuki-search-stock":(p,source,done)=>{
    const board=players[p];
    if(board.memory.filter(card=>card.faceUp&&purpleAlly(card)).length<2){done();return}
    stellaChoose(p,"ストックに置く手札",board.hand,card=>{
      if(!card){done();return}
      stellaMove(board,"hand",card,"stock");
      purpleSearch(p,purpleAlly,2,"hand",done);
    },{optional:true});
  },
  "purple-pair-encore-salvage":(p,source,done)=>p===match.turn.player?
    purpleSpendCx(p,"075",()=>stellaSalvage(p,purpleAlly,done),done):done(),
  "purple-aoi-rest-pump":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    sfnBuffOne(p,sfnCharacter,1000,done);
  },
  "purple-aoi-stock-pump":(p,source,done)=>purpleRevealMove(p,purpleAlly,"stock",()=>
    sfnBuffOne(p,sfnCharacter,1000,done)),
  "purple-natsuki-ally-pump":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",500*purpleOthers(p,source).length);
    done();
  },

  "purple-keiko-search-mill":(p,source,done)=>purpleSearch(p,purpleAlly,1,"waiting",done),
  "purple-keiko-sacrifice":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!source.faceUp){done();return}
    sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>{
      stellaMove(board,slot,source,"waiting");
      stellaSalvage(p,purpleAlly,done);
    },done);
  },
  "purple-yuri-look":(p,source,done)=>{
    const board=players[p];
    if(source.stellaEntryTurn!==match.turn.number||!board.stock.length){done();return}
    stellaChoose(p,"レストする同じOSのキャラ",purpleOthers(p,source).filter(card=>card.orientation===0),card=>{
      if(!card){done();return}
      autoRulePay(p,1);
      card.orientation=90;
      sfnLook(p,2,2,c=>purpleAlly(c)||purpleIs(c,"024"),done);
    },{optional:true});
  },
  "purple-rin-mill-stock":(p,source,done)=>frierenMill(p,2,false,milled=>{
    if(milled.some(card=>card.cx))purpleWaitingTo(p,purpleAlly,"stock",done,{optional:true});
    else done();
  }),
  "purple-yuri-haruhime":(p,source,done)=>purpleWaitingTo(p,card=>purpleIs(card,"003"),"hand",()=>
    purpleRevealMove(p,purpleAlly,"hand",done),{optional:true}),
  "purple-meryl-marker":(p,source,done)=>{
    const board=players[p];
    if(!stellaStageSlot(board,source)){done();return}
    stellaConfirm(p,"山札の一番上を見てマーカーにする？",use=>{
      if(!use){done();return}
      botLookUpTo(p,1,([card])=>{
        if(!card){done();return}
        board.deck.splice(board.deck.indexOf(card),1);
        card.faceUp=false;
        (source.markers??=[]).push({card,faceUp:false});
        resolveBoardRules(p,done);
      });
    });
  },
  "purple-rin-burn":(p,source,done)=>purpleOthers(p,source).length>=2?
    sfnPay(p,"1ストックと手札1枚で3ダメージ",1,1,()=>true,()=>botAbilityDamage(1-p,3,done,source),done):done(),
  "purple-meryl-double":(p,source,done,{setTriggerChecks,hasDoubleTrigger})=>{
    if(!setTriggerChecks||hasDoubleTrigger?.()){done();return}
    sfnPay(p,"1ストックでトリガーチェックを2回",1,0,()=>true,()=>{setTriggerChecks(2);done()},done);
  },
  "purple-keiko-pick-and-pump":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で回収",1,1,()=>true,()=>
    stellaSalvage(p,purpleAlly,()=>sfnBuffOne(p,card=>card!==source&&purpleAlly(card),1000,done)),done),
  "purple-meryl-burn":(p,source,done)=>stellaConfirm(p,"相手に1ダメージを与える？",use=>
    use?botAbilityDamage(1-p,1,done,source):done()),
  "purple-yayoi-salvage-pump":(p,source,done)=>purpleWaitingTo(p,purpleAlly,"hand",()=>
    sfnBuffOne(p,sfnCharacter,1000,done),{optional:true}),
  "purple-yayoi-memory-pump":(p,source,done)=>purpleMemoryHas(p,"037")?
    sfnBuffOne(p,card=>card!==source&&purpleAlly(card),2000,done):done(),
  "purple-kotoko-clock-stock":(p,source,done)=>sfnPay(p,"手札1枚を捨てクロック上をストックへ",0,1,()=>true,()=>{
    const board=players[p],top=board.clock.at(-1);
    if(top)stellaMove(board,"clock",top,"stock");
    done();
  },done),
  "purple-limited-self-memory":(p,source,done)=>purpleSelfMemory(p,source,done,true),
  "purple-self-memory":(p,source,done)=>purpleSelfMemory(p,source,done,false),
  "purple-yayoi-leave-look":(p,source,done)=>sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>
    sfnLook(p,4,1,card=>stellaLevel(card)>=1,done),done),
  "purple-hina-nest-event":(p,source,done)=>sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>
    stellaSalvage(p,card=>purpleIs(card,"048"),done),done),
  "purple-tatsuya-front-pump":(p,source,done,{opposingUid})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(target&&stellaLevel(target)>=3)autoRuleAddTurnStat(source,"power",6000);
    done();
  },
  "purple-tatsuya-reverse-stock":(p,source,done,{opposingUid})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target||stellaLevel(target)<2){done();return}
    stellaConfirm(p,"山札の上を1枚ストックにする？",use=>use?sfnStockTop(p,1,done):done());
  },
  "purple-keiko-soul-lock":(p,source,done)=>{
    if(purpleOthers(p,source).length)sfnApply(source,"purpleKeikoSoul",1);
    done();
  },
  "purple-maia-burn-clock":(p,source,done)=>purpleOthers(p,source).length>=2?
    sfnPay(p,"2ストックと手札1枚で2ダメージ",2,1,()=>true,()=>
      botAbilityDamage(1-p,2,()=>{sfnApply(source,"purpleMaiaClock");done()},source),done):done(),
  "purple-maia-find-event":(p,source,done)=>purpleLookAndDiscard(p,sfnEvent,done),
  "purple-maia-seed-memory":(p,source,done)=>{
    if(players[p].memory.length>2){done();return}
    purpleWaitingTo(p,card=>purpleIs(card,"052"),"memory",done,{optional:true});
  },
  "purple-maia-plain-salvage":(p,source,done)=>sfnPay(p,"1ストックと手札1枚でキャラを回収",1,1,()=>true,()=>
    stellaSalvage(p,sfnCharacter,done),done),
  "purple-reverse-level-one":(p,source,done,context)=>purpleReverseOpponent(p,source,context.opposingUid,1,done),
  "purple-reverse-level-zero":(p,source,done,context)=>purpleReverseOpponent(p,source,context.opposingUid,0,done),
  "purple-akane-shin-burn":(p,source,done)=>stellaRevealTop(p,card=>{
    if(!card||stellaLevel(card)>0){done();return}
    stellaConfirm(p,"相手に3ダメージを与える？",use=>use?botAbilityDamage(1-p,3,done,source):done());
  }),
  "purple-saki-memory-salvage":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!source.faceUp){done();return}
    sfnPay(p,"1ストックとこのカードを思い出へ置く",1,0,()=>true,()=>{
      stellaMove(board,slot,source,"memory");
      stellaSalvage(p,card=>purpleIs(card,"058"),done);
    },done);
  },
  "purple-pair-loot":(p,source,done)=>purpleOthers(p,source).length>=2?
    sfnNumber(p,"引く枚数を選ぶ",2,count=>stellaDraw(p,count,()=>stellaDiscard(p,done)),done):done(),
  "purple-maia-backup":(p,source,done,{defender})=>{
    if(defender)defender.botBackupReverse={zone:"memory",turn:match.turn.number};
    done();
  },
  "purple-saki-search-two":(p,source,done)=>sfnPay(p,"控え室に置く手札を3枚選ぶ",0,3,()=>true,()=>
    purpleSearch(p,purpleAlly,2,"hand",done),done),
  "purple-arisu-salvage-loot":(p,source,done)=>stellaSalvage(p,purpleAlly,()=>stellaDiscard(p,done)),
  "purple-luca-rin-stock":(p,source,done)=>purpleWaitingTo(p,card=>purpleIs(card,"004"),"stock",done,{optional:true}),
  "purple-date-look":(p,source,done)=>botLookUpTo(p,3,viewed=>{
    const board=players[p];
    stellaChoose(p,"手札に加えるカード",viewed,card=>{
      for(const entry of viewed)stellaMove(board,"deck",entry,entry===card?"hand":"waiting");
      resolveBoardRules(p,done);
    },{optional:true});
  }),
  "purple-date-burn":(p,source,done)=>sfnPay(p,"2ストックと手札1枚で1ダメージ",2,1,()=>true,()=>
    botAbilityDamage(1-p,1,done,source),done),

  "purple-cx-stock":(p,source,done)=>autoRuleStockSoulCx(p,card=>sfnCharacter(card)&&stellaLevel(card)<=1,done),
  "purple-cx-recover":(p,source,done)=>purpleRecoverSoulCx(p,done),
  "purple-yuri-backup-bonus":(p,source,done,{defender})=>{
    if(defender&&stellaStage(p).some(purpleAlly))autoRuleAddTurnStat(defender,"power",1000);
    done();
  },
  "purple-fuyuto-early-remove":(p,source,done,{defender})=>{
    const board=players[p],rival=players[1-p];
    const targets=stellaStage(1-p).filter(card=>sfnCharacter(card)&&stellaLevel(card)>rival.level.length);
    if(board.stock.length<2){done();return}
    const costs=stellaStage(p).filter(sfnCharacter);
    if(isBotControlled(p)){
      if(!targets.length){done();return}
      costs.sort((a,b)=>Number(a===defender)-Number(b===defender)||botStats(p,a).power-botStats(p,b).power);
    }
    stellaChoose(p,"控え室に置いて助太刀の追加効果を使うキャラ",costs,card=>{
      if(!card){done();return}
      autoRulePay(p,2);
      stellaMove(board,stellaStageSlot(board,card),card,"waiting");
      stellaChoose(p,"控え室に置く相手のキャラ",targets,target=>{
        if(target)stellaMove(rival,stellaStageSlot(rival,target),target,"waiting");
        done();
      });
    },{optional:true});
  },
  "purple-keiko-entry-pump":purpleKeikoPump,
  "purple-keiko-attack-pump":purpleKeikoPump,
  "purple-yayoi-swap":roseSwapCx,
  "purple-keiko-loot":(p,source,done)=>{
    if(purpleOthers(p,source).length<2){done();return}
    sfnPay(p,"控え室に置く手札を2枚選ぶ",0,2,()=>true,()=>
      sfnNumber(p,"引く枚数を選ぶ",2,count=>stellaDraw(p,count,done),done),done);
  },
  "purple-kotoko-reveal":(p,source,done)=>stellaRevealTop(p,card=>{
    if(card?.cx)sfnApply(source,"purpleCannotAttack");
    done();
  }),
  "purple-kotoko-run":(p,source,done)=>{
    const board=players[p],from=stellaStageSlot(board,source);
    if(!from){done();return}
    const open=botSlots.slice(0,3).filter(slot=>!board[slot].length);
    if(isBotControlled(p))open.sort((a,b)=>Number(!players[1-p][autoRuleOpposite(b)].length)-Number(!players[1-p][autoRuleOpposite(a)].length));
    sfnChoice(p,"琴子の移動先",open.map(slot=>[labels[slot],()=>{
      stellaMove(board,from,source,slot);
      done();
    }]),done,{optional:true});
  },
  "purple-akane-find-cx":purpleFindCx,
  "purple-saki-retreat":(p,source,done)=>stellaChoose(p,"レストするキャラ",purpleOthers(p,source),card=>
    roseMoveToRear(p,card,90,done)),
  "purple-alice-loot":(p,source,done)=>{
    if(purpleOthers(p,source).length<2){done();return}
    stellaConfirm(p,"2枚引いて手札を2枚捨てる？",use=>{
      if(use)stellaDraw(p,2,()=>sfnChooseMany(p,"控え室に置く手札",players[p].hand,2,picks=>{
        for(const card of picks)stellaMove(players[p],"hand",card,"waiting");
        done();
      },{optional:false}));
      else done();
    });
  },
  "purple-haruhime-heal":(p,source,done)=>{
    const board=players[p];
    if(!board.clock.length){done();return}
    stellaConfirm(p,"クロックの上から1枚を控え室に置く？",use=>{
      if(use)botMove(board,"clock",board.clock.length-1,"waiting");
      done();
    });
  },
  "purple-haruhime-double":(p,source,done,{setTriggerChecks})=>{setTriggerChecks?.(2);done()},
  "purple-haruhime-shot":purpleHaruhimeShot,
  "purple-meryl-buff":(p,source,done)=>sfnBuffOne(p,card=>card!==source&&purpleAlly(card),1000,done),
  "purple-meryl-stock":(p,source,done,{opposingUid})=>{
    const rival=players[1-p],target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target||stellaLevel(target)>0){done();return}
    stellaConfirm(p,"バトル相手をストックに置く？",use=>{
      if(use&&stellaMove(rival,stellaStageSlot(rival,target),target,"stock"))botMove(rival,"stock",0,"waiting");
      done();
    });
  },
  "purple-saki-memory":roseLimitMemory,
  "purple-saki-find-cx":purpleFindCx,
  "purple-ariko-recover":(p,source,done)=>sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>{
    const board=players[p];
    frierenMill(p,4,false,milled=>{
      const souls=milled.flatMap(card=>botTriggerIcons(p,card)).filter(icon=>icon==="ソウル").length;
      const choices=board.waiting.filter(card=>purpleAlly(card)&&stellaLevel(card)<=souls);
      stellaChoose(p,"控え室から手札に戻すキャラ",choices,card=>{
        if(card)stellaMove(board,"waiting",card,"hand");
        done();
      },{optional:true});
    });
  },done),
  "purple-pr-alice-draw":(p,source,done)=>sfnPay(p,"控え室に置く同じOSのキャラ",0,1,purpleAlly,()=>stellaDraw(p,1,done),done),
  "purple-pr-alice-cx":(p,source,done)=>sfnPay(p,"1ストックと手札のCXを払ってCXを回収",1,1,card=>card.cx,()=>stellaSalvage(p,card=>card.cx,done),done),
  "purple-pr-ladies-look":(p,source,done)=>sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>sfnLook(p,4,1,purpleAlly,done),done),
  "purple-pr-ladies-bounce":(p,source,done)=>{
    const board=players[p],rival=players[1-p],slot=stellaStageSlot(board,source);
    if(!slot||!source.faceUp){done();return}
    stellaMove(board,slot,source,"waiting");
    stellaChoose(p,"相手の手札に戻すキャラ",stellaStage(1-p).filter(sfnCharacter),target=>{
      if(target)stellaMove(rival,stellaStageSlot(rival,target),target,"hand");
      done();
    });
  }
});

function purpleKotodama(p,done){
  const allies=stellaStage(p).filter(sfnCharacter);
  if(isBotControlled(p))allies.sort((a,b)=>Number(sfnFront(p,b)&&b.orientation===0)-Number(sfnFront(p,a)&&a.orientation===0));
  stellaChoose(p,"アタック時能力を与えるキャラ",allies,card=>{
    if(card)sfnApply(card,"purpleKotodama");
    done("stock-bottom");
  });
}

function purpleKotodamaAttack(p,source,context){
  if(!sfnActive(source,"purpleKotodama"))return [];
  return [{label:"言霊・トリガーチェック2回",run:done=>{
    if(context.hasDoubleTrigger()){done();return}
    sfnPay(p,"1ストックでトリガーチェックを2回にする？",1,0,()=>true,()=>{
      context.setTriggerChecks(2);
      done();
    },done);
  }}];
}
