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
  if(p===1&&(players[p].clock.length>=5||players[p].hand.length>=6)){done();return}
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
  if(p===1){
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
      owner:p,label:stellaName(target)+"・相手をリバース",
      run:next=>{
        const card=board[sourceSlot].find(card=>card.uid===source.uid);
        if(!card||card.orientation===180){next();return}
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
  if(p===1&&prefer)candidates.sort((a,b)=>prefer(b)-prefer(a));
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
  if(p===1&&(allies.length<2||!allies.some(card=>card.uid!==source.uid&&card.orientation===0))){done();return}
  stellaConfirm(p,"パワー3000とソウル1を味方に移す？",use=>{
    if(!use){done();return}
    if(p===1)allies.sort((a,b)=>Number(b.uid!==source.uid&&b.orientation===0)-Number(a.uid!==source.uid&&a.orientation===0));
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
        if(p===1){place(board.hand.some(card=>personaIs(card,"092"))?"stock":"hand");return}
        const body=showResolution("選んだイベントをどこに置く？",[card]);
        deckButton(body,"手札",()=>{closeResolution();place("hand")});
        deckButton(body,"ストック",()=>{closeResolution();place("stock")});
      });
    },{optional:true});
  }
  if(p===1){choose(board.waiting.some(card=>personaIs(card,"092"))?"waiting":"deck");return}
  const body=showResolution("指定イベントを探す領域を選ぶ",[]);
  deckButton(body,"山札",()=>{closeResolution();choose("deck")});
  deckButton(body,"控え室",()=>{closeResolution();choose("waiting")});
}

function personaChooseHidden(p,done){
  const rival=players[1-p],cards=personaMemory(1-p);
  if(!cards.length){done();return}
  function remove(card){stellaMove(rival,"memory",card,"waiting");done()}
  if(p===1||cards.length===1){remove(cards[0]);return}
  const body=showResolution("控え室に置く相手の裏向きの思い出",[]);
  cards.forEach((card,index)=>deckButton(body,"裏向きのカード "+(index+1),()=>{closeResolution();remove(card)}));
}

function personaWonderCombo(p,source,done){
  if(personaCx(p,"094")&&personaHasDouble(p,source,"061")){
    (source.gainedAbilities??=[]).push("persona-wonder-burn","persona-wonder-direct");
  }
  done();
}
function personaWonderBurn(p,source,done,{attackType}){
  if(!source.gainedAbilities?.includes("persona-wonder-burn")){done();return}
  if(p===1&&attackType==="direct"&&personaMemory(1-p).length&&players[p].hand.length>=2){done();return}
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
  if(p===1&&personaFront.some(slot=>board[slot].some(card=>card.orientation===0&&
      card.gainedAbilities?.includes("persona-wonder-direct")))&&board.hand.length>=2){done();return}
  const candidates=board.waiting.filter(personaAlly);
  if(p===1&&!candidates.length){done();return}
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
  stellaChoose(p,"集中・控え室から手札に戻すキャラ",autoRuleBotOrderOpening(p,board.waiting.filter(personaAlly)),card=>{
    if(card)stellaMove(board,"waiting",card,"hand");
    const stage=stellaStage(p);
    if(p===1)stage.sort((a,b)=>Number(b.orientation===0&&personaFront.includes(stellaStageSlot(board,b)))-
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
    if(p===1){(canBounce&&stellaStage(target).some(card=>front(card)&&stellaCanTarget(card))?bounce:mill)();return}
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
  if(p===1)allies.sort((a,b)=>Number(personaFront.includes(stellaStageSlot(board,a)))-Number(personaFront.includes(stellaStageSlot(board,b))));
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
  if(p===1){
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
  if(p===1&&!attacks){done();return}
  stellaPayCombo(p,"総攻撃・前列の《怪盗》"+attacks+"枚につき山札を公開",3,personaPhantomThief,()=>{
    function finish(){
      shuffle(board.deck);
      done();
    }
    function reveal(left){
      if(!left||players[target].level.length>=4){finish();return}
      stellaRevealTop(p,top=>{
        if(!top||board.level.length>=4){finish();return}
        const amount=top.cx?0:Math.max(0,personaLevel(top));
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

const personaActions={
  "persona-arsene-encore":personaArseneEncore,
  "persona-joker":personaJoker,"persona-queen":personaQueen,
  "persona-wonder-heal":(p,source,done)=>personaHeal(p,"クロックの上1枚を控え室に置く？",done),
  "persona-wonder-combo":personaWonderCombo,"persona-wonder-burn":personaWonderBurn,
  "persona-wonder-direct":personaWonderDirect,"persona-navi-direct":personaNaviDirect,
  "persona-violet-double":(p,source,done,context)=>{context.setTriggerChecks?.(2);done()},
  "persona-violet-move":personaVioletMove,
  "persona-cattle":(p,source,done)=>stellaPayCombo(p,"手札1枚を捨てて山札を4枚まで見る",0,()=>true,
    ()=>stellaLookAndTake(p,4,card=>personaAlly(card)||personaIs(card,"092"),false,done),done),
  "persona-ryuji":(p,source,done)=>{
    if(p===1&&!players[p].waiting.some(card=>personaIs(card,"092"))){done();return}
    stellaPayCombo(p,"手札を捨てて指定イベントを回収",0,()=>true,()=>stellaSalvage(p,card=>personaIs(card,"092"),done),done);
  },
  "persona-morgana-blink":stellaTonaBlink,
  "persona-morgana-cx":(p,source,done)=>stellaPayCombo(p,"CXを捨てて控え室のCXを回収",1,card=>card.cx,
    ()=>stellaSalvage(p,card=>card.cx,done),done),
  "persona-front-combo":personaFrontCombo,"persona-ann-entry":personaAnnEntry,"persona-ann-direct":personaAnnDirect,
  "persona-closer-attack":(p,source,done,{opposingUid})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(personaOther(p,source).length&&target&&personaLevel(target)===2)autoRuleAddTurnStat(source,"power",3000);
    done();
  },
  "persona-yusuke":personaYusuke,"persona-wind":personaWind,
  "persona-wind-draw":(p,source,done)=>stellaPayCombo(p,"手札を1枚捨てて1枚引く",0,()=>true,()=>stellaDraw(p,1,done),done)
};

function personaDirectPriority(p,plan,planning=false){
  if(plan.type!=="direct"||!personaIs(plan.attacker,"061")||!personaMemory(1-p).length||players[p].hand.length<2)return 0;
  const ready=plan.attacker.gainedAbilities?.includes("persona-wonder-direct")||
    planning&&personaHasDouble(p,plan.attacker,"061")&&players[p].hand.some(card=>personaIs(card,"094"));
  return ready?12000:0;
}
