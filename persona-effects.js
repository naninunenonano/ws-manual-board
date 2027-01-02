"use strict";

const personaIs=(card,number)=>card?.id?.startsWith("PRS/")&&sameBotCardNumber(card.id,"PRS/S138-"+number);
const personaAlly=card=>["Anniversary","怪盗"].some(trait=>matchesPracticeTrait(card,trait));
const personaOther=(p,source)=>stellaStage(p).filter(card=>card.uid!==source.uid&&personaAlly(card));
const personaCx=(p,number)=>players[p].cx.some(card=>personaIs(card,number));
const personaMemory=p=>players[p].memory.filter(card=>!card.faceUp);
const personaLevel=card=>botEffectCard(card).level??0;
const personaArsene=card=>["P5/S45-001","P5/S45-001SP","PRS/S138-127S"].includes(card?.id);
const personaPhantomThief=card=>matchesPracticeTrait(card,"怪盗");
const personaFront=["front0","front1","front2"];
const personaHasDouble=(p,source,number)=>personaFront.some(slot=>
  players[p][slot].some(card=>card.faceUp&&card.uid!==source.uid&&personaIs(card,number)));

const personaCopies=(cards,number)=>cards.filter(card=>personaIs(card,number)).length;
const personaFrontCards=p=>personaFront.map(slot=>players[p][slot].at(-1)).filter(Boolean);

function personaNeedsGoBeyond(p){
  const board=players[p];
  return board.level.length>=2&&!personaCopies(board.hand,"094")&&personaCopies(board.waiting,"094")>0;
}

function personaBotKeep(p,card){
  const board=players[p],level=board.level.length,hand=board.hand;
  const first=(number,count=1)=>count>0&&hand.filter(entry=>personaIs(entry,number)).slice(0,count).includes(card);
  if(level<=1&&first("073",2-personaCopies(personaFrontCards(p),"073")))return true;
  if(level<=1&&first("096"))return true;
  if(first("092")||first("094"))return true;
  if(personaNeedsGoBeyond(p)&&
    (card===hand.find(entry=>entry.cx)&&personaCopies(hand,"072")||first("072")&&hand.some(entry=>entry.cx)))return true;
  const missing=Math.max(0,2-personaCopies(personaFrontCards(p),"061"));
  return (level>=1||personaCopies(hand,"094"))&&missing>0&&first("061",missing);
}

function personaRecoveryPriority(p,card){
  const board=players[p],front=personaFrontCards(p),hand=board.hand;
  const missing=(number,count)=>personaCopies([...front,...hand],number)<count;
  if(board.level.length<=1&&personaIs(card,"073")&&missing("073",2))return 40;
  if(personaIs(card,"072")&&missing("072",1)&&board.hand.some(entry=>entry.cx)&&personaNeedsGoBeyond(p))return 45;
  if(board.level.length>=1&&personaIs(card,"061")&&missing("061",2))return 35;
  if(personaIs(card,"094")&&!personaCopies(hand,"094")&&board.level.length>=2)return 35;
  if(personaIs(card,"092")&&!personaCopies(hand,"092"))return 25;
  if(personaIs(card,"096")&&!personaCopies(hand,"096")&&board.level.length<=1)return 25;
  return 0;
}

function personaBotLevelClock(p){
  const board=players[p],rival=players[1-p],hand=board.hand,level=board.level.length;
  if(board.clock.length!==6||board.deck.length<2)return -1;
  const front=personaFrontCards(p).filter(autoRuleReadyAttacker);
  const early=level===0&&hand.some(card=>personaIs(card,"073"));
  const missing=Math.max(0,2-personaCopies(front,"061"));
  const rivalNearEnd=rival.level.length>=3||rival.level.length===2&&rival.clock.length>=5;
  const finish=level===2&&rivalNearEnd&&personaCopies(hand,"061")>=missing&&
    personaCopies(hand,"094")>0&&board.stock.length>=missing*2+1;
  if(!early&&!finish)return -1;
  const spare=hand.filter(card=>!personaBotKeep(p,card));
  const isRed=card=>botDefinition(card)?.color==="赤";
  const hasRed=[...board.level,...board.clock].some(isRed);
  const choices=spare.filter(card=>hasRed||isRed(card));
  return hand.indexOf(choices.find(card=>!card.cx&&botDefinition(card)?.stats.level>level)??choices[0]);
}

function personaDiscardOrder(p,cards){
  return [...cards].sort((a,b)=>Number(personaBotKeep(p,a))-Number(personaBotKeep(p,b)));
}

function personaWonderStockReserve(p){
  const board=players[p],front=personaCopies(personaFrontCards(p),"061");
  const hand=personaCopies(board.hand,"061");
  if(board.level.length<2||!front&&!hand)return 0;
  if(front+hand<2)return personaCopies(board.hand,"092")&&personaCopies(board.hand,"094")?hand*2:0;
  if(front>=2&&board.level.length>=3&&personaCopies(board.hand,"094"))return 1;
  return 2*Math.max(0,2-front);
}

function personaBotHasResourceCombo(p,hand=players[p].hand){
  const board=players[p],front=personaFrontCards(p);
  const canPlayCx=number=>hand.some(card=>personaIs(card,number)&&
    !autoRuleLegalPlay(p,card,"climax","climax",{planning:true}));
  if(personaCopies(front.filter(autoRuleReadyAttacker),"073")>=2&&canPlayCx("096")){
    const total=match.decks[p].cards.reduce((sum,card)=>sum+(personaIs(card,"092")?card.num:0),0);
    const outside=zones.filter(zone=>zone!=="deck").flatMap(zone=>board[zone]);
    if(personaCopies(board.waiting,"092")||board.deck.length&&total>personaCopies(outside,"092"))return true;
  }
  return board.level.length>=2&&canPlayCx("094")&&personaCopies([...front,...hand],"061")>=2&&
    board.stock.length>=personaWonderStockReserve(p);
}

function personaBotHasFollowUp(p,hand=players[p].hand){
  return personaBotHasResourceCombo(p,hand)||autoRuleBotCanDevelop(p,hand);
}

function personaBotMayDeploy(p,card){
  const board=players[p],level=board.level.length;
  if(level===2&&personaIs(card,"060")){
    const reserve=personaWonderStockReserve(p);
    if(reserve>0&&board.stock.length-2<reserve)return false;
  }
  if(level<3||!personaCopies(board.hand,"094"))return true;
  const front=personaCopies(personaFrontCards(p),"061"),missing=Math.max(0,2-front);
  if(personaCopies(board.hand,"061")<missing||board.stock.length<missing*2)return true;
  if(personaIs(card,"061")&&missing>0)return true;
  const needFlame=personaCopies(board.hand,"092")>0&&
    (!personaMemory(1-p).length||personaFront.every(slot=>players[1-p][slot].length));
  return board.hand.length>missing+1+Number(needFlame)+2;
}

function personaBotPlaysFlame(p){
  const board=players[p],rival=players[1-p],hand=board.hand;
  const readyWonder=personaFrontCards(p).filter(autoRuleReadyAttacker);
  const canChase=board.level.length>=3&&personaCopies(readyWonder,"061")>=2&&
    personaCopies(hand,"094")>0&&hand.length>=4;
  const open=personaFront.some(slot=>!rival[slot].length);
  const hidden=personaMemory(1-p).length;
  if(canChase&&(hidden||rival.hand.length)&&(hidden===0||!open&&personaFrontCards(1-p).some(stellaCanTarget)))return true;
  return personaCopies(hand,"092")>=2&&hand.length<=5&&board.deck.length>0;
}

function personaPower(p,card){
  const board=players[p];
  const arsene=personaArsene(card);
  if(!card?.faceUp||!arsene&&!card.id.startsWith("PRS/")||!stellaStageSlot(board,card))return 0;
  if(arsene)return stellaStage(p).filter(ally=>ally.uid!==card.uid&&personaPhantomThief(ally)).length*500;
  if(personaIs(card,"059"))return board.stock.length<=3?3000:0;
  if(personaIs(card,"060"))return personaOther(p,card).length>=2?2000:0;
  if(personaIs(card,"084"))return match.turn.player===p&&personaOther(p,card).length?3500:0;
  return 0;
}

function personaStockCost(p,title,apply,done){
  if(!players[p].stock.length){done();return}
  stellaConfirm(p,title,use=>{
    if(!use){done();return}
    autoRulePay(p,1);
    apply();
  });
}

function personaJoker(p,source,done){
  if(isBotControlled(p)&&(players[p].clock.length>=5||players[p].hand.length>=6||
      players[p].stock.length<=personaWonderStockReserve(p))){done();return}
  personaStockCost(p,"1ストックと山札上1枚をクロックへ置いてLv1以下を探す？",()=>{
    botRevealTop(p,card=>{
      card.faceUp=true;
      players[p].clock.push(card);
      recordBotMovement(p,card,"deck","clock");
    },found=>{
      if(!found||players[p].level.length>=4){done();return}
      frierenSearch(p,"手札に加えるLv1以下のキャラ",card=>botDefinition(card)?.type==="character"&&personaLevel(card)<=1,done);
    });
  },done);
}

function personaHeal(p,title,done){
  const board=players[p];
  if(!board.clock.length){done();return}
  stellaConfirm(p,title,use=>{
    if(use)botMove(board,"clock",board.clock.length-1,"waiting");
    done();
  });
}

function personaQueen(p,source,done){
  if(!personaOther(p,source).length){done();return}
  personaHeal(p,"クロックの上1枚を控え室に置く？",()=>stellaLookAndTake(p,3,
    card=>botDefinition(card)?.type==="event",false,took=>took?stellaDiscard(p,()=>done()):done()));
}

function personaVioletMove(p,source,done){
  const board=players[p],from=stellaStageSlot(board,source);
  if(!personaFront.includes(from)||!players[1-p][autoRuleOpposite(from)].at(-1)?.faceUp||!oshiCanMove(source)){done();return}
  const slots=personaFront.filter(slot=>!board[slot].length);
  if(!slots.length){done();return}
  function move(slot){stellaMove(board,from,source,slot);done()}
  if(isBotControlled(p)){
    const safe=slots.find(slot=>!players[1-p][autoRuleOpposite(slot)].length);
    if(safe)move(safe);else done();
    return;
  }
  const body=showResolution("移動先の空いている前列を選ぶ",[source]);
  for(const slot of slots)deckButton(body,labels[slot],()=>{closeResolution();move(slot)});
  deckButton(body,"移動しない",()=>{closeResolution();done()});
}

function personaEncoreLocked(card){
  return isAutoRules()&&card?.personaNoEncoreTurn===match.turn.number;
}

function personaReverseActions(owner,source,target,slot,sourceSlot){
  const actions=[];
  if(personaIs(source,"084")||personaIs(target,"084"))actions.push({
    owner:personaIs(source,"084")?owner:1-owner,label:"クローザー・アンコールを封じる",
    run:next=>{
      const card=players[1-owner][slot].find(card=>card.uid===target.uid);
      if(card)card.personaNoEncoreTurn=match.turn.number;
      next();
    }
  });
  if(personaIs(target,"069")||personaIs(target,"073")){
    const p=1-owner,board=players[owner];
    const limit=personaIs(target,"073")?1:players[p].waiting.filter(card=>personaIs(card,"069")).length;
    if(personaLevel(source)<=limit&&source.orientation!==180)actions.push({
      owner:p,location:labels[slot],label:stellaName(target)+"・相手をリバース",
      run:next=>{
        const card=board[sourceSlot].find(card=>card.uid===source.uid);
        if(!card||card.orientation===180||autoRuleCannotReverse(owner,card)){next();return}
        stellaConfirm(p,"バトル相手をリバースする？",use=>{
          if(!use){next();return}
          card.orientation=180;
          autoRuleResolveReversals([{owner:p,source:target,target:card,slot:sourceSlot,sourceSlot:slot}],next);
        });
      }
    });
  }
  return actions;
}

function personaBounce(p,title,eligible,done,{optional=true,prefer}={}){
  const rival=players[1-p];
  const candidates=stellaStage(1-p).filter(card=>stellaCanTarget(card)&&eligible(card));
  if(isBotControlled(p)&&prefer)candidates.sort((a,b)=>prefer(b)-prefer(a));
  stellaChoose(p,title,candidates,card=>{
    if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"hand");
    done();
  },{optional});
}

function personaAnnEntry(p,source,done){
  const rival=players[1-p];
  personaBounce(p,"手札に戻すLv1以下の相手前列キャラ",card=>
    personaFront.includes(stellaStageSlot(rival,card))&&personaLevel(card)<=1,done,{prefer:personaLevel});
}
function personaAnnDirect(p,source,done,{attackType}){
  if(attackType!=="direct"){done();return}
  const allies=stellaStage(p);
  if(isBotControlled(p)&&(allies.length<2||!allies.some(card=>card.uid!==source.uid&&card.orientation===0))){done();return}
  stellaConfirm(p,"パワー3000とソウル1を味方に移す？",use=>{
    if(!use){done();return}
    if(isBotControlled(p))allies.sort((a,b)=>Number(b.uid!==source.uid&&b.orientation===0)-Number(a.uid!==source.uid&&a.orientation===0));
    autoRuleAddTurnStat(source,"power",-3000);
    autoRuleAddTurnStat(source,"soul",-1);
    stellaChoose(p,"パワーとソウルを与えるキャラ",allies,card=>{
      if(card){autoRuleAddTurnStat(card,"power",3000);autoRuleAddTurnStat(card,"soul",1)}
      done();
    });
  });
}

function personaFrontCombo(p,source,done){
  if(!personaCx(p,"096")||!personaHasDouble(p,source,"073")){done();return}
  const board=players[p];
  autoRuleAddTurnStat(source,"power",2500);
  function choose(zone){
    stellaChoose(p,"イベントを探す",board[zone].filter(card=>personaIs(card,"092")),card=>{
      if(zone==="deck")shuffle(board.deck);
      if(!card){done();return}
      stellaShow(p,"選んだイベントを公開",[card],()=>{
        function place(dest){stellaMove(board,zone,card,dest);resolveBoardRules(p,done)}
        if(isBotControlled(p)){place(board.hand.some(card=>personaIs(card,"092"))?"stock":"hand");return}
        const body=showResolution("選んだイベントをどこに置く？",[card]);
        deckButton(body,"手札",()=>{closeResolution();place("hand")});
        deckButton(body,"ストック",()=>{closeResolution();place("stock")});
      });
    },{optional:true});
  }
  if(isBotControlled(p)){choose(board.waiting.some(card=>personaIs(card,"092"))?"waiting":"deck");return}
  const body=showResolution("指定イベントを探す領域を選ぶ",[]);
  deckButton(body,"山札",()=>{closeResolution();choose("deck")});
  deckButton(body,"控え室",()=>{closeResolution();choose("waiting")});
}

function personaChooseHidden(p,done){
  const rival=players[1-p],cards=personaMemory(1-p);
  if(!cards.length){done();return}
  function remove(card){stellaMove(rival,"memory",card,"waiting");done()}
  if(isBotControlled(p)||cards.length===1){remove(cards[0]);return}
  const body=showResolution("控え室に置く相手の裏向きの思い出",[]);
  cards.forEach((card,index)=>deckButton(body,"裏向きのカード "+(index+1),()=>{closeResolution();remove(card)}));
}

function personaWonderCombo(p,source,done){
  if(personaCx(p,"094")&&personaHasDouble(p,source,"061")){
    (source.gainedAbilities??=[]).push("persona-wonder-burn","persona-wonder-direct");
  }
  done();
}
function personaWonderBurn(p,source,done){
  if(!source.gainedAbilities?.includes("persona-wonder-burn")){done();return}
  personaStockCost(p,"1ストックで相手に2ダメージ？",()=>botAbilityDamage(1-p,2,done,source),done);
}
function personaWonderDirect(p,source,done){
  if(players[p].hand.length<2||!personaMemory(1-p).length){done();return}
  stellaConfirm(p,"手札2枚と裏向きの思い出1枚を控え室に置いて相手に2ダメージを2回？",use=>{
    if(!use){done();return}
    stellaDiscard(p,()=>stellaDiscard(p,()=>personaChooseHidden(p,()=>{
      botAbilityDamage(1-p,2,()=>{
        if(players[1-p].level.length>=4){done();return}
        botAbilityDamage(1-p,2,done,source);
      },source);
    })));
  });
}
function personaNaviDirect(p,source,done){
  if(!personaMemory(1-p).length){done();return}
  const board=players[p];
  const activeWonder=personaFront.some(slot=>!players[1-p][autoRuleOpposite(slot)].length&&
    board[slot].some(card=>card.orientation===0&&card.gainedAbilities?.includes("persona-wonder-direct")));
  const preparing=board.level.length>=2&&personaCopies(board.hand,"094")&&
    personaCopies([...board.hand,...personaFrontCards(p)],"061")>0&&!personaCopies(board.hand,"092");
  if(isBotControlled(p)&&personaMemory(1-p).length===1&&(preparing||activeWonder&&board.hand.length>=2)){done();return}
  const candidates=board.waiting.filter(personaAlly);
  if(isBotControlled(p)&&!candidates.length){done();return}
  stellaConfirm(p,"相手の裏向きの思い出1枚を控え室に置いてキャラをストックに置く？",use=>{
    if(!use){done();return}
    personaChooseHidden(p,()=>stellaChoose(p,"ストックに置く控え室のキャラ",candidates,card=>{
      if(card)stellaMove(board,"waiting",card,"stock");
      done();
    },{optional:true}));
  });
}

function personaNaviHits(p,left,done){
  if(!left){done();return}
  const board=players[p];
  const candidates=autoRuleBotOrderOpening(p,board.waiting.filter(personaAlly));
  const nextPlay=isBotControlled(p)&&!personaBotHasFollowUp(p)?
    candidates.find(card=>personaBotHasFollowUp(p,[...board.hand,card])):null;
  stellaChoose(p,"集中・控え室から手札に戻すキャラ",nextPlay?[nextPlay]:candidates,card=>{
    if(card)stellaMove(board,"waiting",card,"hand");
    const stage=stellaStage(p);
    if(isBotControlled(p))stage.sort((a,b)=>Number(b.orientation===0&&personaFront.includes(stellaStageSlot(board,b)))-
      Number(a.orientation===0&&personaFront.includes(stellaStageSlot(board,a))));
    stellaChoose(p,"ソウル＋1を与えるキャラ",stage,ally=>{
      if(ally)autoRuleAddTurnStat(ally,"soul",1);
      personaNaviHits(p,left-1,done);
    });
  },{optional:true});
}

function personaEvent(p,done){
  const rival=players[1-p],board=players[p],target=1-p;
  function resolve(){
    function mill(){
      frierenMill(p,3,false,milled=>{
        const max=milled.filter(card=>!botTriggerIcons(p,card).includes("ソウル")).length;
        stellaChoose(p,"控え室から手札に戻すキャラ（Lv"+max+"以下）",
          autoRuleBotOrderOpening(p,board.waiting.filter(card=>personaAlly(card)&&personaLevel(card)<=max)),card=>{
            if(card)stellaMove(board,"waiting",card,"hand");
            done();
          },{optional:true});
      });
    }
    const front=card=>personaFront.includes(stellaStageSlot(rival,card));
    const canBounce=board.level.length>=2&&stellaStage(target).some(stellaCanTarget);
    function bounce(){
      if(board.level.length<2){done();return}
      personaBounce(p,"手札へ戻す相手キャラ",()=>true,done,{optional:false,prefer:card=>Number(front(card))*10+personaLevel(card)});
    }
    if(isBotControlled(p)){
      const open=personaFront.some(slot=>!rival[slot].length);
      const blockedWonder=personaFront.some(slot=>personaIs(board[slot].at(-1),"061")&&
        rival[autoRuleOpposite(slot)].some(stellaCanTarget));
      (canBounce&&(!open||blockedWonder)&&stellaStage(target).some(card=>front(card)&&stellaCanTarget(card))?bounce:mill)();
      return;
    }
    const body=showResolution("闇夜を翔ける反逆の炎・効果を選ぶ",[]);
    deckButton(body,"山札を3枚削って控え室から回収",()=>{closeResolution();mill()});
    deckButton(body,"相手キャラを手札に戻す（Lv2以上）",()=>{closeResolution();bounce()});
  }
  if(personaMemory(target).length||!rival.hand.length){resolve();return}
  stellaChoose(target,"裏向きで思い出にする手札を選ぶ",rival.hand,card=>{
    if(!card){resolve();return}
    botMove(rival,"hand",rival.hand.indexOf(card),"memory","top",{faceUp:false});
    stellaConfirm(target,"山札から1枚引く？",use=>use?stellaDraw(target,1,resolve):resolve());
  });
}

function personaYusuke(p,source,done){
  const target=1-p,rival=players[target],board=players[p];
  const targets=stellaStage(target).filter(card=>stellaCanTarget(card)&&personaLevel(card)>rival.level.length);
  if(!targets.length){done();return}
  const allies=stellaStage(p);
  if(!allies.length){done();return}
  if(isBotControlled(p))allies.sort((a,b)=>Number(personaFront.includes(stellaStageSlot(board,a)))-Number(personaFront.includes(stellaStageSlot(board,b))));
  stellaPayCombo(p,"追加で舞台のキャラを控え室に置き早出しを除去",1,()=>true,()=>{
    stellaChoose(p,"控え室に置く舞台のキャラ",allies,ally=>{
      if(!ally){done();return}
      stellaMove(board,stellaStageSlot(board,ally),ally,"waiting");
      stellaChoose(p,"思い出にするレベル超過の相手キャラ",targets,card=>{
        if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"memory");
        done();
      });
    });
  },done);
}

function personaWind(p,source,done){
  const targets=stellaStage(p).filter(personaAlly);
  if(source.orientation!==0||!targets.length){done();return}
  if(isBotControlled(p)){
    const board=players[p];
    const score=card=>{
      const slot=stellaStageSlot(board,card);
      if(!personaFront.includes(slot)||card.orientation!==0)return -1;
      const rival=players[1-p][autoRuleOpposite(slot)].at(-1);
      const power=botStats(p,card).power??0,defence=rival?(botStats(1-p,rival).power??0):0;
      return Number(power<=defence&&power+personaLevel(card)*2000>defence)*100+personaLevel(card);
    };
    targets.sort((a,b)=>score(b)-score(a));
  }
  source.orientation=90;
  stellaChoose(p,"レベル×2000のパワーを与えるキャラ",targets,card=>{
    if(card)autoRuleAddTurnStat(card,"power",personaLevel(card)*2000);
    done();
  });
}

function personaArseneEncore(p,source,done){
  if(match.turn.player!==p||personaFront.some(slot=>players[1-p][slot].some(card=>card.orientation!==180))){
    done();
    return;
  }
  const board=players[p],target=1-p;
  const attacks=personaFront.flatMap(slot=>board[slot]).filter(card=>card.faceUp&&personaPhantomThief(card)).length;
  if(isBotControlled(p)&&!attacks){done();return}
  stellaPayCombo(p,"総攻撃・前列の《怪盗》"+attacks+"枚につき山札を公開",3,personaPhantomThief,()=>{
    function finish(){
      shuffle(board.deck);
      done();
    }
    function reveal(left){
      if(!left||players[target].level.length>=4){finish();return}
      stellaRevealTop(p,top=>{
        if(!top||board.level.length>=4){finish();return}
        const amount=top.cx?autoRuleLuminaliaCount(p):Math.max(0,personaLevel(top));
        botMove(board,"deck",board.deck.length-1,"deck","bottom");
        if(amount)botAbilityDamage(target,amount,()=>reveal(left-1),source);
        else reveal(left-1);
      });
    }
    reveal(attacks);
  },done);
}

function personaArseneClockIndex(p){
  const board=players[p];
  if(board.level.length!==2||[...board.level,...board.clock].some(card=>botDefinition(card)?.color==="黄"))return -1;
  const copies=board.hand.filter(personaArsene);
  return copies.length>=2?board.hand.indexOf(copies[0]):-1;
}

function personaPayExchange(p,title,apply,done){
  stellaPayCombo(p,title,0,card=>!isBotControlled(p)||!personaBotKeep(p,card),apply,done);
}

const personaActions={
  "persona-arsene-encore":personaArseneEncore,
  "persona-joker":personaJoker,"persona-queen":personaQueen,
  "persona-wonder-heal":(p,source,done)=>personaHeal(p,"クロックの上1枚を控え室に置く？",done),
  "persona-wonder-combo":personaWonderCombo,"persona-wonder-burn":personaWonderBurn,
  "persona-wonder-direct":personaWonderDirect,"persona-navi-direct":personaNaviDirect,
  "persona-violet-double":(p,source,done,context)=>{context.setTriggerChecks?.(2);done()},
  "persona-violet-move":personaVioletMove,
  "persona-cattle":(p,source,done)=>personaPayExchange(p,"手札1枚を捨てて山札を4枚まで見る",
    ()=>stellaLookAndTake(p,4,card=>personaAlly(card)||personaIs(card,"092"),false,done),done),
  "persona-ryuji":(p,source,done)=>{
    if(isBotControlled(p)&&!players[p].waiting.some(card=>personaIs(card,"092"))){done();return}
    personaPayExchange(p,"手札を捨てて指定イベントを回収",()=>stellaSalvage(p,card=>personaIs(card,"092"),done),done);
  },
  "persona-morgana-blink":stellaTonaBlink,
  "persona-morgana-cx":(p,source,done)=>{
    const board=players[p];
    const missing=card=>card.cx&&personaRecoveryPriority(p,card)>0;
    if(isBotControlled(p)&&(board.stock.length<=personaWonderStockReserve(p)||!board.waiting.some(missing))){done();return}
    const recoveringGoBeyond=personaNeedsGoBeyond(p);
    stellaPayCombo(p,"CXを捨てて控え室のCXを回収",1,card=>card.cx&&(!isBotControlled(p)||recoveringGoBeyond||!personaBotKeep(p,card)),
      ()=>stellaSalvage(p,card=>card.cx,done),done);
  },
  "persona-front-combo":personaFrontCombo,"persona-ann-entry":personaAnnEntry,"persona-ann-direct":personaAnnDirect,
  "persona-closer-attack":(p,source,done,{opposingUid})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(personaOther(p,source).length&&target&&personaLevel(target)===2)autoRuleAddTurnStat(source,"power",3000);
    done();
  },
  "persona-yusuke":personaYusuke,"persona-wind":personaWind,
  "persona-wind-draw":(p,source,done)=>personaPayExchange(p,"手札を1枚捨てて1枚引く",()=>stellaDraw(p,1,done),done)
};

function personaDirectPriority(p,plan,planning=false){
  if(plan.type!=="direct"||!personaIs(plan.attacker,"061")||!personaMemory(1-p).length||players[p].hand.length<2)return 0;
  const ready=plan.attacker.gainedAbilities?.includes("persona-wonder-direct")||
    planning&&personaHasDouble(p,plan.attacker,"061")&&players[p].hand.some(card=>personaIs(card,"094"));
  return ready?12000:0;
}
