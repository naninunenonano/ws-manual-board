"use strict";

const sakuraIs=(card,number)=>card?.id.startsWith("CCS/")&&sameBotCardNumber(card.id,"CCS/"+number);
const sakuraAnniversary=card=>sfnCharacter(card)&&matchesPracticeTrait(card,"Anniversary");
const sakuraClear=card=>sfnCharacter(card)&&matchesPracticeTrait(card,"クリアカード編");
const sakuraEligible=card=>sakuraAnniversary(card)||sfnEvent(card);
const sakuraOthers=(p,source,filter=sakuraAnniversary)=>stellaStage(p).filter(card=>card!==source&&filter(card)).length;
const sakuraCx=(p,number)=>players[p].cx.some(card=>sakuraIs(card,number));
const sakuraExperienceCard=card=>sfnEvent(card)&&["クロウカード","さくらカード","固着"].includes(botDefinition(card)?.name);
const sakuraExperience=p=>new Set(players[p].level.filter(sakuraExperienceCard).map(stellaName)).size;

function sakuraYueSupports(p,card){
  if(!players[p].level.some(sfnEvent))return [];
  const slot=stellaStageSlot(players[p],card);
  const rear={front0:["back0"],front1:["back0","back1"],front2:["back1"]}[slot]??[];
  return rear.flatMap(zone=>players[p][zone].filter(source=>source.faceUp&&sakuraIs(source,"W113-084")));
}

function sakuraEncoreActions(p){
  const front=botSlots.slice(0,3).flatMap(zone=>players[p][zone].filter(card=>card.faceUp));
  return front.flatMap(card=>sakuraYueSupports(p,card).map(()=>({
    location:botActionLocation(p,card),label:stellaName(card)+"・1ストックでレスト",
    run:done=>{
      if(!front.some(entry=>entry.uid===card.uid&&stellaStageSlot(players[p],entry))||
        botSlots.slice(0,3).some(zone=>players[p][zone].some(ally=>ally.faceUp&&ally!==card&&ally.orientation===90))){
        done();return;
      }
      sfnPay(p,"1ストックでレストする？",1,0,()=>true,()=>{
        card.orientation=90;done();
      },done);
    }
  })));
}

function sakuraPower(p,card){
  return 500*sakuraYueSupports(p,card).length+sakuraOwnPower(p,card);
}

function sakuraOwnPower(p,card){
  if(!card?.id.startsWith("CCS/")||!card.faceUp||!stellaStageSlot(players[p],card))return 0;
  if(sakuraIs(card,"W113-086"))return (sakuraOthers(p,card)>=2?8000:0)+
    (match.turn.player!==p&&sfnActive(card,"greatPerformance")?2000:0);
  if(sakuraIs(card,"W113-074")&&players[p].stock.length<=2)return 1500;
  if(sakuraIs(card,"W113-002")&&match.turn.player===p)return 3000;
  if(sakuraIs(card,"W113-096")&&sakuraOthers(p,card)>=4)return 6000;
  if(sakuraIs(card,"W66-003")&&sakuraOthers(p,card,sakuraClear)>=2)return 2000;
  if(match.turn.player!==p)return 0;
  if(["W113-001","W113-052"].some(n=>sakuraIs(card,n)))return 4000;
  if(["W113-003","W113-050"].some(n=>sakuraIs(card,n)))return 2000;
  return sakuraIs(card,"W113-018")&&players[p].level.some(sfnEvent)?9000:0;
}
function sakuraSoul(p,card){
  return sakuraIs(card,"W113-001")&&card.faceUp&&players[p].front1.includes(card)?1:0;
}
function sakuraFinish(p,source,done){
  if(!sakuraCx(p,"W113-024")){done();return}
  sfnPay(p,"1ストックと手札1枚でCXコンボ",1,1,()=>true,()=>{
    const experience=sakuraExperience(p);
    if(experience<2){done();return}
    botAbilityDamage(1-p,2,()=>{
      if(experience<3||players[1-p].level.length>=4){done();return}
      sfnReturnRival(p,3,done);
    },source);
  },done);
}
function sakuraLevelSwap(p,done){
  const board=players[p];
  const has=name=>board.level.some(card=>sakuraExperienceCard(card)&&stellaName(card)===name);
  const waiting=isBotControlled(p)?board.waiting.filter(card=>sakuraExperienceCard(card)&&!has(stellaName(card))):board.waiting;
  const level=isBotControlled(p)?board.level.filter(card=>!sakuraExperienceCard(card)):board.level;
  if(!level.length||!waiting.length){done();return}
  stellaChoose(p,"入れ替えるレベル置場のカード",level,previous=>{
    if(!previous){done();return}
    stellaChoose(p,"レベル置場に置く控え室のカード",waiting,next=>{
      if(next){
        const index=board.level.indexOf(previous);
        stellaMove(board,"waiting",next,"level");
        stellaMove(board,"level",previous,"waiting");
        board.level.splice(index,0,board.level.pop());
      }
      done();
    },{optional:true});
  },{optional:true});
}
function sakuraRun(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  const slots=botSlots.slice(0,3).filter(zone=>!board[zone].length&&
    players[1-p][autoRuleOpposite(zone)].some(card=>card.faceUp));
  if(!slot||!slots.length||!oshiCanMove(source)){done();return}
  sfnChoice(p,"移動する前列の枠",slots.map(zone=>[labels[zone],()=>{
    stellaMove(board,slot,source,zone);done();
  }]),done,{optional:true});
}
function sakuraMillCollect(p,left,done){
  if(!left||players[p].level.length>=4){done();return}
  const board=players[p];
  stellaConfirm(p,"山札の上から1枚を控え室に置く？",use=>{
    if(!use){done();return}
    botRevealTop(p,card=>{
      card.faceUp=true;
      board.waiting.push(card);
      recordBotMovement(p,card,"deck","waiting");
      if(sakuraEligible(card))stellaMove(board,"waiting",card,"hand");
    },found=>found?sakuraMillCollect(p,left-1,done):done());
  });
}
function sakuraClockRecover(p,source,done){
  const board=players[p];
  stellaChoose(p,"クロックに置く手札",board.hand,card=>{
    if(!card){done();return}
    stellaMove(board,"hand",card,"clock");
    stellaSalvage(p,sakuraExperienceCard,()=>{
      sfnApply(source,"sakuraLevel");
      autoRuleAddTurnStat(source,"power",1500);
      resolveBoardRules(p,done);
    });
  },{optional:true});
}
function sakuraColorExempt(p,definition){
  return definition.cardNumber==="CCS/W113-P01"||definition.type==="event"&&stellaStage(p).some(c=>sakuraIs(c,"W113-051"));
}
function sakuraEventError(p,definition){
  if(!definition.sakuraEvent)return "";
  const required=definition.sakuraEvent==="search"?3:1;
  return stellaStage(p).filter(card=>sfnCharacter(card)&&sfnNamed(card,"桜")).length>=required
    ?"": "カード名に「桜」を含むキャラが"+required+"枚必要です";
}
function sakuraEvent(p,done,card){
  const board=players[p],rival=players[1-p];
  switch(botDefinition(card).sakuraEvent){
    case "draw": stellaDraw(p,1,done);return;
    case "look": sfnLook(p,4,1,sakuraEligible,()=>done());return;
    case "search":
      frierenSearch(p,"《Anniversary》のキャラを選ぶ",sakuraAnniversary,()=>sfnBuffOne(p,sfnCharacter,1000,done));return;
    case "salvage":
      stellaSalvage(p,sfnCharacter,()=>{
        if(!board.level.some(sfnEvent)){done();return}
        stellaConfirm(p,"山札の上をストックに置く？",use=>use?sfnStockTop(p,1,done):done());
      });return;
    case "sakura-card": {
      const options=[
        ["《Anniversary》がいれば1枚引く",()=>stellaStage(p).some(sakuraAnniversary)?stellaDraw(p,1,done):done()],
        ["相手キャラを入れ替えてパワー＋1000",()=>stellaChoose(p,"入れ替える相手のキャラ",
          stellaStage(1-p).filter(entry=>stellaCanTarget(entry)&&stellaLevel(entry)>=1),target=>{
            const buff=()=>sfnBuffOne(p,sfnCharacter,1000,done);
            if(!target){buff();return}
            const slot=stellaStageSlot(rival,target);
            stellaChoose(1-p,"控え室から入れ替えるキャラ",rival.waiting.filter(entry=>
              sfnCharacter(entry)&&stellaLevel(entry)<stellaLevel(target)),replacement=>{
              if(!replacement){buff();return}
              stellaMove(rival,slot,target,"waiting");
              stellaMove(rival,"waiting",replacement,slot);
              botStageEntry(1-p,replacement,"waiting",buff);
            });
          })]
      ];
      sfnChoice(p,"さくらカードの効果",options,done);return;
    }
    default: done();
  }
}
function sakuraSalvageSoulCx(p,done){
  const board=players[p];
  stellaChoose(p,"控え室から手札に戻すキャラ",board.waiting.filter(card=>
    sfnCharacter(card)&&stellaLevel(card)<=board.level.length),card=>{
    if(card)stellaMove(board,"waiting",card,"hand");
    sfnChooseMany(p,"ソウル＋1するキャラ",stellaStage(p),2,picks=>{
      picks.forEach(ally=>autoRuleAddTurnStat(ally,"soul",1));done();
    });
  },{optional:true});
}

function sakuraButterfly(p,source,done){
  sfnPay(p,"控え室に置く手札のCX",0,1,c=>c.cx,()=>
    stellaSalvage(p,c=>sfnCharacter(c)&&stellaLevel(c)>=1,done),done);
}
function sakuraShadow(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||!board.stock.length){done();return}
  stellaConfirm(p,"1ストック、山札上をクロック、桜を山札の下に置く？",use=>{
    if(!use){done();return}
    autoRulePay(p,1);
    botRevealTop(p,top=>{
      top.faceUp=true;
      board.clock.push(top);
      recordBotMovement(p,top,"deck","clock");
      stellaMove(board,slot,source,"deck","bottom");
    },found=>{
      if(!found||board.level.length>=4){done();return}
      sfnLook(p,2,2,sakuraEligible,done);
    });
  });
}
const sakuraActions=Object.freeze({
  "ccs-friends-guard":(p,source,done)=>{sfnApply(source,"greatPerformance",1);done()},
  "ccs-yue-buff":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    sfnBuffOne(p,sakuraAnniversary,1500,done);
  },
  "ccs-school-remove":(p,source,done)=>{
    const rival=players[1-p];
    const front=botSlots.slice(0,3).flatMap(zone=>rival[zone].filter(card=>card.faceUp&&sfnCharacter(card)));
    if(front.length>1){done();return}
    stellaChoose(p,"控え室に置く相手の前列キャラ",front.filter(card=>stellaCanTarget(card)&&
      botDefinition(card).stats.cost<=0),target=>{
      if(target)stellaMove(rival,stellaStageSlot(rival,target),target,"waiting");
      done();
    },{optional:true});
  },
  "ccs-school-stock":(p,source,done)=>{
    const board=players[p];
    stellaConfirm(p,"山札の上をクロックに置いてストックを増やす？",use=>{
      if(!use){done();return}
      botRevealTop(p,card=>{
        card.faceUp=true;
        board.clock.push(card);
        recordBotMovement(p,card,"deck","clock");
      },found=>found&&isMatchActive()?sfnStockTop(p,1,done):done());
    });
  },

  "ccs-photo-look":(p,source,done)=>sakuraCx(p,"W113-023")&&sakuraOthers(p,source)>=2
    ?sfnLook(p,4,1,sakuraEligible,done):done(),
  "ccs-journey-finish":sakuraFinish,
  "ccs-heal":stellaHealOnPlay,
  "ccs-guardian-heal":(p,source,done)=>{
    if(sakuraExperience(p)<2){done();return}
    const board=players[p];
    sfnChoice(p,"守護者の経験",[
      ["クロックの上を1枚まで控え室へ",()=>stellaHealOnPlay(p,source,done)],
      ["クロックを任意枚数控え室へ置き、その枚数だけ1ダメージ",()=>sfnNumber(p,
        "控え室に置くクロックの枚数",board.clock.length,count=>{
          for(let i=0;i<count;i++)botMove(board,"clock",board.clock.length-1,"waiting");
          function repeat(left){
            if(!left||board.level.length>=4){done();return}
            botDamage(p,1,()=>repeat(left-1));
          }
          repeat(count);
        },done)]
    ],done);
  },
  "ccs-christmas-look":(p,source,done)=>sfnLook(p,stellaStage(p).filter(sakuraAnniversary).length,1,()=>true,done,{reveal:false}),
  "ccs-christmas-stock":(p,source,done)=>{
    if(sakuraOthers(p,source)<4){done();return}
    stellaConfirm(p,"山札の上をストックに置く？",use=>{
      autoRuleAddTurnStat(source,"power",4500);
      if(use)sfnStockTop(p,1,done);else done();
    });
  },
  "ccs-entry-1500":(p,source,done)=>{autoRuleAddTurnStat(source,"power",1500);done()},
  "ccs-butterfly-salvage":sakuraButterfly,
  "ccs-butterfly-salvage-leave":sakuraButterfly,
  "ccs-brother-salvage":(p,source,done)=>sfnPay(p,"1ストックと控え室に置く手札のCX",1,1,c=>c.cx,()=>
    stellaSalvage(p,c=>c.cx,done),done),
  "ccs-brother-buff":(p,source,done)=>stellaChoose(p,"パワー＋1000と《怪獣》を与えるキャラ",
    stellaStage(p).filter(sakuraAnniversary),card=>{
      if(card){autoRuleAddTurnStat(card,"power",1000);sfnApply(card,"sakuraMonster")}
      done();
    }),
  "ccs-shadow-look":sakuraShadow,
  "ccs-clear-look":(p,source,done)=>{
    const hand=players[p].hand;
    const before=hand.length;
    sfnLook(p,3,1,sfnEvent,()=>hand.length>before?stellaDiscard(p,()=>done()):done());
  },
  "ccs-clear-lock":(p,source,done)=>stellaChoose(p,"他の枠に移動できなくする相手キャラ",
    stellaStage(1-p).filter(stellaCanTarget),target=>{
      if(target)target.oshiLockedUntil=match.turn.number+1;
      done();
    }),
  "ccs-sky-salvage":(p,source,done)=>sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>
    frierenMill(p,2,false,milled=>{
      const level=milled.reduce((sum,c)=>sum+stellaLevel(c),0);
      stellaSalvage(p,c=>sakuraAnniversary(c)&&stellaLevel(c)<=level,done);
    }),done),
  "ccs-first-step":(p,source,done)=>sakuraCx(p,"W113-071")&&sakuraOthers(p,source)>=2?sakuraMillCollect(p,2,done):done(),
  "ccs-level-swap":(p,source,done)=>sakuraLevelSwap(p,done),
  "ccs-tomoyo-swap":(p,source,done)=>{
    const key=source.uid+":ccs-tomoyo-swap";
    if(match.bot.uses[key]){done();return}
    match.bot.uses[key]=1;
    sakuraLevelSwap(p,done);
  },
  "ccs-attack-1500":(p,source,done)=>sfnBuffOne(p,sakuraAnniversary,1500,done),
  "ccs-clock-recover":sakuraClockRecover,
  "ccs-moon-run":sakuraRun,
  "ccs-rival-power":(p,source,done)=>{autoRuleAddTurnStat(source,"power",1000*stellaStage(1-p).length);done()},
  "ccs-discard-cx":(p,source,done)=>sfnPay(p,"控え室に置く手札のCX",0,1,c=>c.cx,()=>
    stellaSalvage(p,sakuraAnniversary,done),done),
  "ccs-yukito-buff":(p,source,done)=>{if(sakuraOthers(p,source))autoRuleAddTurnStat(source,"power",2000);done()},
  "ccs-yukito-reveal":(p,source,done)=>{
    if(!sakuraOthers(p,source)){done();return}
    stellaRevealTop(p,top=>{
      if(sfnCharacter(top)&&stellaLevel(top)>=2)stellaMove(players[p],"deck",top,"hand");
      resolveBoardRules(p,done);
    });
  },
  "ccs-loot-two":(p,source,done)=>{
    if(sakuraOthers(p,source)<2){done();return}
    stellaConfirm(p,"2枚引いて手札を2枚捨てる？",use=>{
      if(!use){done();return}
      stellaDraw(p,2,()=>{
        const board=players[p],cards=board.hand.slice();
        if(isBotControlled(p))cards.sort((a,b)=>Number(autoRuleBotKeepsCombo(p,a))-Number(autoRuleBotKeepsCombo(p,b)));
        sfnChooseMany(p,"控え室に置く手札",cards,Math.min(2,cards.length),picks=>{
          picks.forEach(card=>stellaMove(board,"hand",card,"waiting"));done();
        },{optional:false});
      });
    });
  },
  "ccs-promo-salvage":(p,source,done)=>sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>stellaSalvage(p,sakuraExperienceCard,done),done),
  "ccs-cheer-look":(p,source,done)=>sakuraCx(p,"W66-023")&&sakuraOthers(p,source,sakuraClear)>=2
    ?sfnLook(p,3,1,()=>true,done,{reveal:false}):done(),
  "ccs-cx-yellow-stock":(p,source,done)=>autoRuleStockSoulCx(p,c=>botDefinition(c)?.color==="黄",done),
  "ccs-cx-level-salvage":(p,source,done)=>sakuraSalvageSoulCx(p,done)
});
