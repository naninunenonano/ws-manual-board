"use strict";

const prdIs=(card,number)=>card?.id.startsWith("PRD/")&&sameBotCardNumber(card.id,"PRD/"+number);
const prdLand=card=>sfnCharacter(card)&&matchesPracticeTrait(card,"ランドソル");
const prdFestival=card=>prdLand(card)||sfnCharacter(card)&&matchesPracticeTrait(card,"プリコネ");
const prdOthers=(p,source,filter=prdLand)=>stellaStage(p).filter(card=>card!==source&&filter(card));
const prdCx=(p,number)=>players[p].cx.find(card=>prdIs(card,number));
const prdColors=cards=>new Set(cards.map(card=>botDefinition(card)?.color).filter(Boolean)).size;
const prdExperience=p=>players[p].level.reduce((sum,card)=>sum+(botDefinition(card)?.stats.level??0),0);
const prdSearch=(p,done)=>frierenSearch(p,"山札から《ランドソル》のキャラを選ぶ",prdLand,done);

function prdPower(p,card){
  if(!card?.faceUp||!stellaStageSlot(players[p],card))return 0;
  const board=players[p];
  const support=stellaStage(p).filter(ally=>ally!==card&&prdIs(ally,"W100-004")).length;
  const supportBonus=support&&prdLand(card)?support*500:0;
  let bonus=(card.prdPowerBonuses??[]).reduce((sum,entry)=>sum+(entry.until>=match.turn.number?entry.power:0),supportBonus);
  if(!card.id.startsWith("PRD/"))return bonus;
  const others=prdOthers(p,card);
  const own=match.turn.player===p;
  if(prdIs(card,"W100-030")&&own&&others.length)bonus+=3000;
  if(prdIs(card,"W100-003")&&board.stock.length<=2)bonus+=1500;
  if(prdIs(card,"W100-027")||prdIs(card,"W84-055")||prdIs(card,"W84-T01")){
    if(stellaStage(p).every(prdLand))bonus+=1000;
  }
  if(["W84-T05","W100-094"].some(number=>prdIs(card,number))&&others.length>=2)bonus+=1000;
  if(prdIs(card,"W100-028"))bonus+=others.filter(ally=>stellaStageSlot(board,ally)?.startsWith("back")).length*500;
  if(prdIs(card,"W100-E03S")&&stellaStage(p).every(prdFestival))bonus+=1500;
  if(prdIs(card,"W100-E04S")&&stellaStage(p).every(prdFestival))bonus+=2000;
  if(prdIs(card,"W100-E05S")&&own&&prdExperience(p)>=2)bonus+=6000;
  if(prdIs(card,"W100-E08S")&&own)bonus+=1000;
  if(prdIs(card,"W100-E10S")&&prdOthers(p,card,prdFestival).length>=4)bonus+=6000;
  if(prdIs(card,"W84-T10")&&stellaStage(p).some(ally=>prdIs(ally,"W84-T14"))&&stellaStage(p).some(ally=>prdIs(ally,"W84-T08")))bonus+=2000;
  if(prdIs(card,"W84-T06")&&own)bonus+=others.filter(ally=>prdIs(ally,"W84-T13")).length*2000;
  return bonus;
}
function prdBoostThroughOpponentTurn(p,card,power){
  (card.prdPowerBonuses??=[]).push({power,until:match.turn.number+Number(match.turn.player===p)});
}
function prdMoveToEmpty(p,source,slots,done,stock=0){
  const board=players[p],from=stellaStageSlot(board,source);
  const choices=slots.filter(slot=>!board[slot].length);
  if(!from||!choices.length||!oshiCanMove(source)||board.stock.length<stock){done();return}
  sfnChoice(p,"移動する枠を選ぶ",choices.map(slot=>[labels[slot],()=>{
    autoRulePay(p,stock);
    stellaMove(board,from,source,slot);done();
  }]),done,{optional:true});
}
function prdDuplex(p,source,done,{setTriggerChecks,hasDoubleTrigger}={},stock=1,discard=0){
  if(!setTriggerChecks||hasDoubleTrigger?.()){done();return}
  sfnPay(p,stock?"1ストックでトリガーチェックを2回":"トリガー2回のため控え室へ置く手札",
    stock,discard,()=>true,()=>{setTriggerChecks(2);done()},done);
}
function prdGrant(card,key){
  const grants=card.prdGrants??={};
  const active=grants[key]?.turn===match.turn.number;
  grants[key]={turn:match.turn.number,count:active?grants[key].count+1:1};
}
function prdGiftCount(card,key){
  const grant=card.prdGrants?.[key];
  return grant?.turn===match.turn.number?grant.count:0;
}
function prdAttackGifts(p,attacker,context){
  return Array.from({length:prdGiftCount(attacker,"double")},()=>({
    label:"モニカ・トリガーチェックを2回",run:done=>prdDuplex(p,attacker,done,context)
  }));
}
function prdReverseGifts(p,source){
  return Array.from({length:prdGiftCount(source,"salvage")},()=>({
    owner:p,label:"ツムギ・《ランドソル》を回収",run:done=>prdTakeWaiting(p,prdLand,"hand",done)
  }));
}
function prdTakeWaiting(p,eligible,destination,done,{optional=true}={}){
  const board=players[p];
  const cards=board.waiting.filter(eligible);
  stellaChoose(p,"控え室から選ぶカード",destination==="hand"?autoRuleBotOrderOpening(p,cards):cards,card=>{
    if(card)stellaMove(board,"waiting",card,destination);
    done();
  },{optional});
}
function prdPecorineCombo(p,source,done){
  const board=players[p],rival=players[1-p];
  if(!prdCx(p,"W100-022")||prdColors(board.level)<3){done();return}
  sfnPay(p,"CXコンボで控え室に置く手札",1,1,()=>true,()=>{
    autoRuleAddTurnStat(source,"power",4000);
    function repeat(left){
      if(!left||board.level.length>=4||rival.level.length>=4||!isMatchActive()){done();return}
      frierenMill(1-p,2,false,cards=>{
        const hits=cards.filter(card=>card.cx).length;
        if(!hits||rival.level.length>=4){repeat(left-1);return}
        botAbilityDamage(1-p,hits,()=>repeat(left-1),source);
      });
    }
    repeat(3);
  },done);
}
function prdLevelSwap(p,done){
  const board=players[p];
  const before=prdColors(board.level);
  const candidate=fixed=>card=>!isBotControlled(p)||prdColors(board.level.filter(c=>c!==fixed).concat(card))>before;
  const levels=board.level.filter(card=>board.waiting.some(candidate(card)));
  stellaChoose(p,"入れ替えるレベル置場のカード",levels,level=>{
    if(!level){done();return}
    stellaChoose(p,"レベル置場に置く控え室のカード",board.waiting.filter(candidate(level)),waiting=>{
      if(waiting){
        const index=board.level.indexOf(level);
        stellaMove(board,"level",level,"waiting");
        stellaMove(board,"waiting",waiting,"level");
        board.level.splice(index,0,board.level.pop());
      }
      done();
    },{optional:true});
  },{optional:true});
}
function prdPlaceInOwnSlot(p,source,number,from,done,{stock=0,to="waiting"}={}){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||board.stock.length<stock){done();return}
  stellaChoose(p,"同じ枠に登場させるキャラ",board[from].filter(c=>prdIs(c,number)),card=>{
    if(!card){done();return}
    autoRulePay(p,stock);
    stellaMove(board,slot,source,to);
    stellaMove(board,from,card,slot);
    botStageEntry(p,card,from,()=>autoRuleResolveWaiting(done));
  },{optional:true});
}
function prdFrontRetreat(p,card,done){
  const board=players[p],slot=stellaStageSlot(board,card);
  if(!slot||!sfnActive(card,"prdRetreat")){done();return}
  stellaConfirm(p,"アタックされたキャラを手札に戻す？",use=>{
    if(use)stellaMove(board,slot,card,"hand");
    done();
  });
}
function prdClockSearch(p,done){
  const board=players[p],candidates=board.waiting.filter(prdFestival);
  if(!board.stock.length){done();return}
  stellaChoose(p,"クロックの下に置くキャラ",candidates,card=>{
    if(!card){done();return}
    autoRulePay(p,1);
    stellaMove(board,"waiting",card,"clock","bottom");
    resolveBoardRules(p,()=>{
      if(board.level.length>=4){done();return}
      frierenSearch(p,"山札からレベル1以下のキャラを選ぶ",c=>sfnCharacter(c)&&stellaLevel(c)<=1,done);
    });
  },{optional:true});
}
function prdLoot(p,count,done){
  stellaDraw(p,count,()=>{
    const board=players[p],cards=[...board.hand];
    if(isBotControlled(p))cards.sort((a,b)=>Number(autoRuleBotKeepsCombo(p,a))-Number(autoRuleBotKeepsCombo(p,b)));
    sfnChooseMany(p,"控え室に置く手札",cards,Math.min(count,cards.length),picks=>{
      picks.forEach(card=>stellaMove(board,"hand",card,"waiting"));done();
    },{optional:false});
  });
}
function prdRunEffect(p,source,done){prdMoveToEmpty(p,source,botSlots.slice(0,3),done)}
function prdPaidSalvage(p,source,done){
  sfnPay(p,"回収のため控え室に置く手札",1,1,()=>true,()=>stellaSalvage(p,sfnCharacter,done),done);
}
function prdRest(p,source,stock,done,apply){
  if(!stellaStage(p).includes(source)||source.orientation!==0||players[p].stock.length<stock){done();return}
  autoRulePay(p,stock);
  source.orientation=90;apply();
}
function prdEvent(p,done,card){
  if(botDefinition(card).prdEvent==="td-salvage"){
    const board=players[p];
    sfnChooseMany(p,"控え室から手札に戻すキャラ",board.waiting.filter(sfnCharacter),2,picked=>{
      for(const ally of picked)stellaMove(board,"waiting",ally,"hand");
      done();
    });
    return;
  }
  const board=players[p];
  frierenMill(p,2,false,cards=>{
    const limit=cards.reduce((sum,entry)=>sum+stellaLevel(entry),0);
    stellaSalvage(p,c=>sfnCharacter(c)&&stellaLevel(c)<=limit,()=>{
      done("memory",null,next=>stellaRevealTop(p,top=>{
        if(top&&stellaLevel(top)>=2)stellaMove(board,"deck",top,"stock");
        resolveBoardRules(p,next);
      }));
    });
  });
}
function prdRedStockCx(p,source,done){
  autoRuleStockSoulCx(p,card=>botDefinition(card)?.color==="赤",done);
}
function prdBondKokkoro(p,source,done){
  sfnPay(p,"1ストックでコッコロを回収",1,0,()=>true,()=>stellaSalvage(p,c=>prdIs(c,"W84-T06"),done),done);
}
function prdShioriCombo(p,source,done){
  if(!prdCx(p,"W84-027")){done();return}
  stellaRevealTop(p,top=>{
    if(prdLand(top)){
      stellaMove(players[p],"deck",top,"stock");
      sfnApply(source,"prdRetreat",1);
    }
    resolveBoardRules(p,done);
  });
}

const prdActions=Object.freeze({
  "prd-monika-grant":(p,source,done)=>{
    if(!sfnFront(p,source)||!stellaStage(p).every(prdLand)){done();return}
    const targets=stellaStage(p);
    if(isBotControlled(p))targets.sort((a,b)=>Number(sfnFront(p,b)&&!prdGiftCount(b,"double"))-Number(sfnFront(p,a)&&!prdGiftCount(a,"double")));
    stellaChoose(p,"パワー＋1000とトリガー2回の能力を与えるキャラ",targets,card=>{
      if(card){autoRuleAddTurnStat(card,"power",1000);prdGrant(card,"double")}
      done();
    });
  },
  "prd-front-run":prdRunEffect,
  "prd-heal":stellaHealOnPlay,
  "prd-entry-1500":(p,source,done)=>{autoRuleAddTurnStat(source,"power",1500);done()},
  "prd-pecorine-combo":prdPecorineCombo,
  "prd-pecorine-back":(p,source,done)=>{
    const board=players[p],back=botSlots.slice(3).filter(slot=>!board[slot].length);
    stellaChoose(p,"レストして後列へ移動するキャラ",prdOthers(p,source),target=>{
      if(!target){done();return}
      target.orientation=90;
      if(!oshiCanMove(target)){done();return}
      const from=stellaStageSlot(board,target);
      sfnChoice(p,"移動する後列の枠",back.map(slot=>[labels[slot],()=>{
        stellaMove(board,from,target,slot);done();
      }]),done);
    });
  },
  "prd-pecorine-mill-deploy":(p,source,done)=>{
    const board=players[p],back=botSlots.slice(3);
    if(back.some(slot=>board[slot].some(card=>card!==source))){done();return}
    stellaConfirm(p,"山札の上を1枚控え室に置く？",use=>{
      if(!use){done();return}
      frierenMill(p,1,false,([card])=>{
        if(board.level.length>=4||!sfnCharacter(card)||stellaLevel(card)>0){done();return}
        sfnChoice(p,"後列に置く枠",back.map(slot=>[labels[slot],()=>{
          if(board[slot].length)stellaMove(board,slot,board[slot].at(-1),"waiting");
          if(stellaMove(board,"waiting",card,slot))botStageEntry(p,card,"waiting",done);
          else done();
        }]),done);
      });
    });
  },
  "prd-yuki-buff":(p,source,done)=>prdRest(p,source,0,done,()=>{
    stellaChoose(p,"次の相手ターン終了までパワー＋500",stellaStage(p).filter(prdLand),card=>{
      if(card)prdBoostThroughOpponentTurn(p,card,500);
      done();
    });
  }),
  "prd-kokkoro-choose":(p,source,done)=>{
    const options=[
      ["クロックを1枚まで控え室へ",()=>stellaHealOnPlay(p,source,done)],
      ["《ランドソル》の数まで山札を見て1枚まで手札へ",()=>sfnLook(p,stellaStage(p).filter(prdLand).length,1,()=>true,done,{reveal:false})]
    ];
    if(isBotControlled(p)&&!players[p].clock.length)options.reverse();
    sfnChoice(p,"コッコロの登場時能力",options,done);
  },
  "prd-back-run":(p,source,done)=>prdMoveToEmpty(p,source,botSlots.slice(3),done,1),
  "prd-search":(p,source,done)=>prdSearch(p,done),
  "prd-td-peco-cx":(p,source,done)=>prdCx(p,"W84-T11")?prdSearch(p,done):done(),
  "prd-kokkoro-cx":(p,source,done)=>prdCx(p,"W84-051")&&prdOthers(p,source).length>=2?
    sfnLook(p,3,1,prdLand,()=>sfnBuffOne(p,prdLand,1000,done)):done(),
  "prd-color-buff":(p,source,done)=>sfnBuffOne(p,prdLand,prdColors(players[p].level)*500,done),
  "prd-paid-salvage":prdPaidSalvage,
  "prd-cx-discard-salvage":(p,source,done)=>sfnPay(p,"控え室に置く手札のCX",0,1,c=>c.cx,()=>
    stellaSalvage(p,prdLand,done),done),
  "prd-yuni-memory":(p,source,done)=>{
    const board=players[p];
    if(board.memory.length>2){done();return}
    frierenToMemory(p,"思い出にするロゼッタ",c=>botDefinition(c)?.name==="愛玩鉱物ロゼッタ",done);
  },
  "prd-swap-level":(p,source,done)=>prdLevelSwap(p,done),
  "prd-paid-discard-double":(p,source,done,context)=>prdDuplex(p,source,done,context,0,1),
  "prd-paid-double":prdDuplex,
  "prd-land-1500":(p,source,done)=>{
    if(prdOthers(p,source).length)autoRuleAddTurnStat(source,"power",1500);
    done();
  },
  "prd-shiori-cx":prdShioriCombo,
  "prd-kyaru-cx":(p,source,done)=>{
    if(!prdCx(p,"W84-080")||prdExperience(p)<2){done();return}
    frierenMill(p,2,false,cards=>{
      const level=cards.reduce((total,card)=>total+stellaLevel(card),0);
      prdTakeWaiting(p,c=>prdLand(c)&&stellaLevel(c)<=level,"hand",()=>{
        autoRuleAddTurnStat(source,"power",1000);done();
      });
    });
  },
  "prd-legacy-pecorine-cx":(p,source,done)=>{
    if(!prdCx(p,"W84-025")||prdExperience(p)<4){done();return}
    botAbilityDamage(1-p,1,()=>{
      const stock=players[p].stock.length;
      if(players[1-p].level.length>=4){done();return}
      sfnPay(p,"すべてのストックを支払う？",stock,0,()=>true,()=>{
        const damage=stock>=5?3:stock>=3?1:0;
        if(damage)botAbilityDamage(1-p,damage,done,source);else done();
      },done);
    },source);
  },
  "prd-lab-reveal":(p,source,done)=>stellaRevealTop(p,top=>prdLand(top)?sfnBuffOne(p,sfnCharacter,2000,done):done()),
  "prd-lab-search":(p,source,done)=>sfnPay(p,"サーチのため控え室に置く手札",1,1,()=>true,()=>prdSearch(p,done),done),
  "prd-chika-encore":(p,source,done)=>{
    const cx=prdCx(p,"W100-110");
    if(!cx||!prdOthers(p,source).length){done();return}
    stellaConfirm(p,"「風纏う歌」を控え室に置いてサーチ？",use=>{
      if(!use){done();return}
      stellaMove(players[p],"cx",cx,"waiting");prdSearch(p,done);
    });
  },
  "prd-tsumugi-buff":(p,source,done)=>prdOthers(p,source).length>=2?sfnBuffOne(p,prdLand,1500,done):done(),
  "prd-tsumugi-grant":(p,source,done)=>{
    if(!prdCx(p,"W100-107")||!prdOthers(p,source).length){done();return}
    const targets=stellaStage(p).filter(prdLand);
    if(isBotControlled(p))targets.sort((a,b)=>Number(sfnFront(p,b))-Number(sfnFront(p,a)));
    stellaChoose(p,"リバース時の回収を与えるキャラ",targets,card=>{
      if(card)prdGrant(card,"salvage");
      done();
    });
  },
  "prd-nozomi-heal":(p,source,done)=>{
    const board=players[p];
    stellaChoose(p,"山札の下に置くクロックのキャラ",board.clock.filter(prdLand),card=>{
      if(card)stellaMove(board,"clock",card,"deck","bottom");
      done();
    },{optional:true});
  },
  "prd-nozomi-buff":(p,source,done)=>{prdBoostThroughOpponentTurn(p,source,1500);done()},
  "prd-yuuki-salvage":(p,source,done)=>sfnPay(p,"控え室に置く手札のCX",1,1,c=>c.cx,()=>stellaSalvage(p,c=>c.cx,done),done),
  "prd-yuuki-buff":(p,source,done)=>{
    if(prdExperience(p)<2){done();return}
    stellaChoose(p,"次の相手のターン終了まで＋1000",stellaStage(p),target=>{
      if(target)prdBoostThroughOpponentTurn(p,target,1000);
      done();
    });
  },
  "prd-yuni-top":(p,source,done)=>{
    if(!prdCx(p,"W100-053")||players[p].memory.filter(card=>prdIs(card,"W100-052")).length<2){done();return}
    sfnPay(p,"1ストックで相手の山札を操作する？",1,0,()=>true,()=>
      sfnSortTop(p,1-p,3,done),done);
  },
  "prd-chieru-yuni":(p,source,done)=>sfnPay(p,"1ストックで控え室のユニを登場させる？",1,0,()=>true,()=>{
    const board=players[p];
    stellaChoose(p,"登場させるユニ",board.waiting.filter(card=>prdIs(card,"W100-029")),card=>{
      if(card)stellaPlace(p,"waiting",card,done,{placed:entrant=>{entrant.prdYuniFromChieru=true}});
      else done();
    });
  },done),
  "prd-chieru-yuni-heal":(p,source,done)=>{
    if(!source.prdYuniFromChieru){done();return}
    delete source.prdYuniFromChieru;
    stellaHealOnPlay(p,source,done);
  },
  "prd-neneka-deploy":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||board.stock.length<3){done();return}
    stellaChoose(p,"登場させる《ランドソル》",autoRuleBotOrderOpening(p,board.waiting.filter(card=>
      prdLand(card)&&stellaLevel(card)<=board.level.length)),card=>{
      if(!card){done();return}
      autoRulePay(p,3);
      stellaMove(board,slot,source,"waiting");
      stellaMove(board,"waiting",card,slot);
      botStageEntry(p,card,"waiting",()=>autoRuleResolveWaiting(done));
    },{optional:true});
  },
  "prd-kyaru-return":(p,source,done)=>stellaRevealTop(p,top=>prdLand(top)?sfnReturnRival(p,2,done):done()),
  "prd-kyaru-burn":(p,source,done)=>prdCx(p,"W100-078")&&prdExperience(p)>=6?
    sfnPay(p,"2ストックで相手に4ダメージ？",2,0,()=>true,()=>botAbilityDamage(1-p,4,done,source),done):done(),
  "prd-kyaru-experience-recover":(p,source,done)=>prdExperience(p)>=2?
    sfnPay(p,"回収のため控え室に置く手札",0,1,()=>true,()=>stellaRevealTop(p,top=>
      stellaSalvage(p,c=>prdLand(c)&&stellaLevel(c)<=(top?stellaLevel(top):0),done)),done):done(),
  "prd-tsumugi-level3":(p,source,done,{opposingUid}={})=>{
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(target&&stellaLevel(target)>=3)autoRuleAddTurnStat(source,"power",6000);
    done();
  },
  "prd-fes-reset":(p,source,done)=>sfnPay(p,"2ストックで控え室を山札へ戻す？",2,0,()=>true,()=>{
    const board=players[p];
    while(board.waiting.length)botMove(board,"waiting",board.waiting.length-1,"deck");
    shuffle(board.deck);done();
  },done),
  "prd-fes-pecorine-change":(p,source,done)=>players[p].level.length>=3?
    prdPlaceInOwnSlot(p,source,"W100-002","hand",done,{stock:1,to:"hand"}):done(),
  "prd-fes-kokkoro-buff":(p,source,done)=>sfnBuffOne(p,prdFestival,3000,done),
  "prd-fes-kokkoro-change":(p,source,done)=>prdPlaceInOwnSlot(p,source,"W84-029","waiting",done),
  "prd-fes-kyaru-swap":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!oshiCanMove(source)||!stellaStage(p).every(prdFestival)||!board.stock.length){done();return}
    stellaChoose(p,"キャルと入れ替えてスタンドするキャラ",prdOthers(p,source,prdFestival).filter(oshiCanMove),target=>{
      if(!target){done();return}
      const other=stellaStageSlot(board,target);
      autoRulePay(p,1);
      stellaMove(board,slot,source,other);
      stellaMove(board,other,target,slot);
      source.orientation=0;
      target.orientation=0;
      done();
    },{optional:true});
  },
  "prd-fes-kyaru-cx":(p,source,done)=>prdCx(p,"W100-078")&&prdOthers(p,source,prdFestival).length>=2?
    sfnPay(p,"2ダメージのため控え室に置く手札",0,1,()=>true,()=>botAbilityDamage(1-p,2,done,source),done):done(),
  "prd-fes-sheffy":(p,source,done)=>{
    if(!stellaStage(p).every(prdFestival)){done();return}
    stellaConfirm(p,"山札の上を1枚控え室に置く？",use=>{
      if(!use){done();return}
      frierenMill(p,1,false,([card])=>{
        if(sfnCharacter(card)&&stellaLevel(card)<=2)sfnApply(source,"prdRetreat");
        done();
      });
    });
  },
  "prd-fes-rei-look":(p,source,done)=>sfnPay(p,"上から4枚見るため控え室に置く手札",0,1,()=>true,()=>
    sfnLook(p,4,1,prdFestival,done),done),
  "prd-fes-lili-search":(p,source,done)=>prdClockSearch(p,done),
  "prd-fes-clear-reveal":(p,source,done)=>sfnPay(p,"回収のため控え室に置く手札",0,1,()=>true,()=>{
    stellaRevealTop(p,top=>{
      if(!top){done();return}
      const level=stellaLevel(top);
      stellaSalvage(p,c=>sfnCharacter(c)&&stellaLevel(c)<=level,()=>{
        if(level<3){done();return}
        stellaConfirm(p,"公開したカードをストックに置く？",use=>{
          if(use)stellaMove(players[p],"deck",top,"stock");
          resolveBoardRules(p,done);
        });
      });
    });
  },done),
  "prd-fes-precia-loot":(p,source,done)=>{
    if(prdOthers(p,source,prdFestival).length<2){done();return}
    stellaConfirm(p,"2枚引いて手札を2枚捨てる？",use=>use?prdLoot(p,2,done):done());
  },
  "prd-fes-precia-stock":(p,source,done)=>prdOthers(p,source,prdFestival).length>=4?
    prdTakeWaiting(p,prdFestival,"stock",done):done(),
  "prd-td-unit-look":(p,source,done)=>sfnPay(p,"上から3枚見るため控え室に置く手札",1,1,()=>true,()=>
    sfnLook(p,3,1,()=>true,done,{reveal:false}),done),
  "prd-td-boost":(p,source,done)=>sfnBuffOne(p,sfnCharacter,1000,done),
  "prd-td-atk-2500":(p,source,done)=>sfnBuffOne(p,sfnCharacter,2500,done),
  "prd-td-bond":prdBondKokkoro,
  "prd-td-loot":(p,source,done)=>{
    if(!players[p].stock.length){done();return}
    autoRulePay(p,1);prdLoot(p,1,done);
  },
  "prd-td-draw-if-low":(p,source,done)=>prdRest(p,source,1,done,()=>
    players[p].hand.length<=2?stellaDraw(p,1,done):done()),
  "prd-td-kyaru-bounce":(p,source,done)=>prdLoot(p,1,()=>botResolveWind(p,done)),
  "prd-td-kyaru-burn":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で1ダメージ",1,1,()=>true,()=>
    botAbilityDamage(1-p,1,done,source),done),
  "prd-td-red-stock":prdRedStockCx
});
