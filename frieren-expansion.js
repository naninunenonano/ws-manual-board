"use strict";

const sfnCharacter=card=>botDefinition(card)?.type==="character";
const sfnEvent=card=>botDefinition(card)?.type==="event";
const sfnEligible=card=>frierenAlly(card)||sfnEvent(card);
const sfnNamed=(card,name)=>botDefinition(card)?.name?.includes(name)||navelNameMatches(card,name);
const sfnFront=(p,card)=>stellaStageSlot(players[p],card)?.startsWith("front")??false;
const sfnActive=(card,key)=>card?.frierenUntil?.[key]>=(match?.turn?.number??Infinity);
const sfnApply=(card,key,turns=0)=>{(card.frierenUntil??={})[key]=match.turn.number+turns};
const sfnAllies=p=>stellaStage(p).filter(frierenAlly);
const sfnFreeEvent=(p,card,done)=>autoRuleResolveEvent(p,players[p].hand.indexOf(card),botDefinition(card),
  autoRuleEventEffect(botDefinition(card)),done,{free:true});
const sfnOwnEncore=p=>match.turn.player===p;

function sfnChooseMany(p,title,candidates,limit,done,{optional=true,shown=[]}={}){
  const picks=[];
  function next(){
    if(picks.length>=limit){done(picks);return}
    stellaChoose(p,title,candidates.filter(card=>!picks.includes(card)),card=>{
      if(!card){done(picks);return}
      picks.push(card);next();
    },{optional,shown:shown.filter(card=>!picks.includes(card))});
  }
  next();
}
function sfnChoice(p,title,options,done,{optional=false}={}){
  if(!options.length){done();return}
  if(p===1){options[0][1]();return}
  const body=showResolution(title,[]);
  for(const [label,run] of options)deckButton(body,label,()=>{closeResolution();run()});
  if(optional)deckButton(body,"使わない",()=>{closeResolution();done()});
}
function sfnPay(p,title,stock,count,filter,apply,done,{extra}={}){
  const board=players[p],candidates=board.hand.filter(filter);
  if(board.stock.length<stock||candidates.length<count){done();return}
  if(p===1)candidates.sort((a,b)=>Number(autoRuleBotKeepsCombo(p,a))-Number(autoRuleBotKeepsCombo(p,b)));
  const paid=cards=>{
    if(cards.length<count){done();return}
    autoRulePay(p,stock);
    for(const card of cards)stellaMove(board,"hand",card,"waiting");
    extra?.();apply();
  };
  if(count){sfnChooseMany(p,title,candidates,count,paid);return}
  stellaConfirm(p,title,use=>{if(use)paid([]);else done()});
}
function sfnStockTop(p,count,done){
  const board=players[p];
  if(!count||board.level.length>=4){done();return}
  botRevealTop(p,card=>{card.faceUp=false;board.stock.push(card)},found=>{
    if(found)sfnStockTop(p,count-1,done);else done();
  });
}
function sfnNumber(p,title,max,apply,done){
  if(p===1||max===0){apply(max);return}
  sfnChoice(p,title,Array.from({length:max+1},(_,n)=>[n+"枚",()=>apply(n)]),done);
}
function sfnLoot(p,draw,discard,then,done){
  const board=players[p];
  sfnNumber(p,"引く枚数を選ぶ",draw,n=>stellaDraw(p,n,()=>{
    const candidates=[...board.hand];
    if(p===1)candidates.sort((a,b)=>Number(autoRuleBotKeepsCombo(p,a))-Number(autoRuleBotKeepsCombo(p,b)));
    sfnChooseMany(p,"控え室に置く手札",candidates,Math.min(discard,candidates.length),picks=>{
      for(const card of picks)stellaMove(board,"hand",card,"waiting");
      then();
    },{optional:false});
  }),done);
}
function sfnBuffOne(p,eligible,power,done){
  stellaChoose(p,"パワーを与えるキャラ",stellaStage(p).filter(eligible),card=>{
    if(card)autoRuleAddTurnStat(card,"power",power);
    done();
  });
}
function sfnLook(p,max,limit,eligible,done,{stock=false,reveal=true}={}){
  const board=players[p];
  botLookUpTo(p,max,viewed=>{
    const choices=autoRuleBotOrderOpening(p,viewed.filter(eligible));
    sfnChooseMany(p,"手札に加えるカード",choices,limit,picked=>{
      function finish(dest){
        stellaShow(p,"選んだカードを公開",reveal?picked:[],()=>{
          for(const card of viewed)stellaMove(board,"deck",card,picked.includes(card)?dest:"waiting");
          resolveBoardRules(p,()=>done(dest==="stock"&&picked.length>0));
        });
      }
      if(!stock||!picked.length){finish("hand");return}
      const options=[["手札へ",()=>finish("hand")],["ストックへ",()=>finish("stock")]];
      if(p===1&&board.hand.length>=5)options.reverse();
      sfnChoice(p,"選んだカードの行き先",options,done);
    },{shown:viewed});
  });
}
function sfnSortTop(actor,owner,max,done,{mill=true,limit=max}={}){
  const board=players[owner];
  botLookUpTo(actor,max,viewed=>{
    if(!viewed.length){done();return}
    function place(chosen){
      if(!mill&&chosen.length<viewed.length){done();return}
      const cut=viewed.filter(card=>!chosen.includes(card)).slice(0,limit);
      const order=[...chosen,...viewed.filter(card=>!chosen.includes(card)&&!cut.includes(card))];
      board.deck.splice(-viewed.length,viewed.length,...order.reverse());
      for(const card of cut){card.faceUp=true;board.waiting.push(card);recordBotMovement(owner,card,"deck","waiting")}
      resolveBoardRules(owner,done);
    }
    if(actor===1&&owner!==actor&&mill){
      const cut=viewed.filter(card=>card.cx).slice(0,limit);
      place(viewed.filter(card=>!cut.includes(card)));
    }else sfnChooseMany(actor,"山札の上に残す順番（上から）",viewed,viewed.length,place);
  },{owner});
}
function sfnMillRecover(p,count,rank,done){
  frierenMill(p,count,false,milled=>{
    const max=milled.reduce((sum,card)=>sum+rank(card),0);
    stellaSalvage(p,card=>frierenAlly(card)&&stellaLevel(card)<=max,done);
  });
}
function sfnReturnRival(p,count,done){
  const rival=players[1-p];
  const candidates=p===1?[...rival.waiting].sort((a,b)=>Number(a.cx)-Number(b.cx)):rival.waiting;
  sfnChooseMany(p,"相手の山札に戻すカード",candidates,count,cards=>{
    for(const card of cards)stellaMove(rival,"waiting",card,"deck");
    shuffle(rival.deck);
    resolveBoardRules(1-p,done);
  });
}
function sfnDamage(p,amounts,done,source){
  const [first,...rest]=amounts;
  if(!first||!isMatchActive()||players.some(board=>board.level.length>=4)){done();return}
  botAbilityDamage(1-p,first,()=>sfnDamage(p,rest,done,source),source);
}
function sfnTakeWaiting(p,eligible,done){
  const board=players[p];
  stellaChoose(p,"控え室から選ぶカード",board.waiting.filter(eligible),card=>{
    if(!card){done();return}
    sfnChoice(p,"選んだカードの行き先",[
      ["手札へ",()=>{stellaMove(board,"waiting",card,"hand");done()}],
      ["ストックへ",()=>{stellaMove(board,"waiting",card,"stock");done()}]
    ],done);
  },{optional:true});
}
function sfnDeployWaiting(p,card,done,onPlaced){
  const board=players[p];
  frierenChooseSlot(p,card,"舞台に置く枠",slot=>{
    if(board[slot].length)botMove(board,slot,0,"waiting");
    const entrant=stellaMove(board,"waiting",card,slot);
    if(!entrant){done();return}
    onPlaced?.(entrant);
    botStageEntry(p,entrant,"waiting",done);
  },done);
}
function sfnDiscardCx(p,number){
  const board=players[p],cx=board.cx.find(card=>!number||frierenIs(card,number));
  if(cx){stellaMove(board,"cx",cx,"waiting");return true}
  return false;
}
function sfnPlayCxCost(p,number,title,stock,count,filter,apply,done){
  if(!frierenNamedCx(p,number)){done();return}
  sfnPay(p,title,stock,count,filter,apply,done,{extra:()=>sfnDiscardCx(p,number)});
}

function frierenExpansionEventError(p,def){
  const allies=sfnAllies(p);
  switch(def?.frierenEvent){
    case "submission": return allies.length>=2?"":"特徴キャラが2枚以上必要です";
    case "illusion":case "ornament":case "flight":case "grapes":case "quiet":
      return allies.length?"":"《冒険者》か《魔法》のキャラが必要です";
    case "clean":return stellaStage(p).some(card=>sfnNamed(card,"フェルン"))?"":"「フェルン」を含むキャラが必要です";
    default:return "";
  }
}
function frierenExpansionEvent(p,finish,card,{attacker,target}={}){
  const board=players[p],rival=players[1-p];
  const stage=stellaStage(p);
  const select=(title,choices,apply)=>stellaChoose(p,title,choices,apply,{optional:true});
  const done=()=>finish();
  const actions={
    barrier:()=>{
      const buff=()=>sfnBuffOne(p,sfnCharacter,1500,done);
      if(sfnAllies(p).length<5){buff();return}
      select("ダメージを与えられなくするバトル中のキャラ",[stellaCanTarget(attacker)?attacker:null,target].filter(Boolean),chosen=>{
        if(chosen)sfnApply(chosen,"noDamage");buff();
      });
    },
    submission:()=>sfnTakeWaiting(p,c=>frierenIs(c,"S128-026"),()=>{
      sfnChooseMany(p,"リバースしなくなる相手のキャラ",stellaStage(1-p).filter(stellaCanTarget),3,picks=>{
        for(const chosen of picks)sfnApply(chosen,"noReverse");
        done();
      });
    }),
    illusion:()=>sfnChooseMany(p,"パワー−2000する相手前列",stellaStage(1-p).filter(c=>sfnFront(1-p,c)&&stellaCanTarget(c)),3,picks=>{
      for(const chosen of picks)autoRuleAddTurnStat(chosen,"power",-2000);
      finish("memory");
    }),
    birthday:()=>sfnMillRecover(p,2,stellaLevel,()=>finish("memory")),
    ornament:()=>stellaConfirm(p,"1枚引いて手札1枚を捨てる？",use=>{
      const recover=()=>stellaSalvage(p,frierenAlly,done);
      if(use)stellaDraw(p,1,()=>stellaDiscard(p,recover));else recover();
    }),
    flight:()=>stellaLookAndTake(p,4,frierenAlly,false,done),
    flowers:()=>stellaSalvage(p,sfnCharacter,()=>{
      if(!rival.stock.length){done();return}
      stellaConfirm(p,"相手のストックを山札に戻し、シャッフルして補充する？",use=>{
        if(!use){done();return}
        // These cards remain private until the replacement stock has been formed.
        const count=rival.stock.length;
        while(rival.stock.length)botMove(rival,"stock",rival.stock.length-1,"deck");
        shuffle(rival.deck);
        sfnStockTop(1-p,count,done);
      });
    }),
    grapes:()=>select("入れ替える相手のキャラ",stellaStage(1-p).filter(c=>stellaCanTarget(c)&&stellaLevel(c)>=1),targetCard=>{
      const end=()=>finish("stock");
      if(!targetCard){end();return}
      const slot=stellaStageSlot(rival,targetCard);
      stellaChoose(1-p,"入れ替えに使う控え室のキャラ",rival.waiting.filter(c=>sfnCharacter(c)&&stellaLevel(c)<stellaLevel(targetCard)),replacement=>{
        if(!replacement){end();return}
        stellaMove(rival,slot,targetCard,"waiting");
        const entrant=stellaMove(rival,"waiting",replacement,slot);
        if(entrant)botStageEntry(1-p,entrant,"waiting",end);else end();
      });
    }),
    zoltraak:()=>sfnDamage(p,[3],done),
    lightning:()=>stage.some(c=>frierenIs(c,"S136-004"))?sfnDamage(p,[1,1,1,1,3],done):done(),
    silver:()=>sfnMillRecover(p,3,c=>Number(!botTriggerIcons(p,c).includes("ソウル")),done),
    inferno:()=>{
      if(!stage.some(c=>frierenIs(c,"S136-004"))||rival.level.length!==2||rival.clock.length<4){done();return}
      stellaChoose(p,"レベル置場に置く相手のクロック",rival.clock,chosen=>{
        if(chosen){
          stellaMove(rival,"clock",chosen,"level");
          while(rival.clock.length)botMove(rival,"clock",0,"waiting");
          recordBotBattleAction("レベル3にアップ",1-p,[chosen]);
          frierenExpansionLevelUp(1-p,done);
        }else done();
      });
    },
    dispel:()=>botLookUpTo(p,4,viewed=>stellaChoose(p,"相手の控え室へ置くCX",viewed.filter(c=>c.cx),chosen=>{
      if(chosen)stellaMove(rival,"deck",chosen,"waiting");
      shuffle(rival.deck);resolveBoardRules(1-p,done);
    },{optional:true,shown:viewed}),{owner:1-p}),
    wing:()=>select("魔法をマーカーにするキャラ",stage.filter(c=>!stellaHasMarker(c)),chosen=>{
      if(!chosen){done();return}
      autoRuleAddTurnStat(chosen,"power",2000);
      sfnApply(chosen,"returnWing");
      finish("marker",chosen);
    }),
    quiet:()=>frierenSearch(p,"山札から選ぶシュタルク",c=>sfnCharacter(c)&&sfnNamed(c,"シュタルク"),()=>{
      frierenSearch(p,"山札から選ぶフェルン",c=>sfnCharacter(c)&&sfnNamed(c,"フェルン"),()=>stellaDiscard(p,done));
    }),
    clean:()=>{
      const end=()=>finish("stock-bottom");
      const replace=()=>{
        const count=board.stock.length;
        while(board.stock.length)botMove(board,"stock",board.stock.length-1,"waiting");
        const candidates=p===1?[...board.waiting].sort((a,b)=>Number(a.cx)-Number(b.cx)):board.waiting;
        const take=cards=>{
          for(const chosen of cards)stellaMove(board,"waiting",chosen,"stock");
          shuffle(board.stock);end();
        };
        sfnChooseMany(p,"ストックに置くカード",candidates,count,take,{optional:false});
      };
      sfnChoice(p,"服の汚れを落とす魔法",[
        ["ストックを組み直す",replace],
        ["山札から特徴キャラを控え室へ",()=>select("控え室へ置くキャラ",board.deck.filter(frierenAlly),chosen=>{
          if(chosen)stellaMove(board,"deck",chosen,"waiting");
          shuffle(board.deck);resolveBoardRules(p,end);
        })]
      ],done);
    },
    time:()=>{
      const blue=c=>sfnCharacter(c)&&botDefinition(c).color==="青";
      if(stage.filter(blue).length<2){done();return}
      const recover=next=>stellaSalvage(p,blue,next);
      sfnChoice(p,"積み重ねた時間",[
        ["青のキャラを回収",()=>recover(done)],
        ["回収して手札を捨て、味方のアンコールを付与",()=>recover(()=>stellaDiscard(p,()=>{
          select("アンコールを付与するキャラ",stage,chosen=>{
            if(chosen)sfnApply(chosen,"freeEncore");done();
          });
        }))]
      ],done);
    },
    tongue:()=>sfnPay(p,"助けるキャラのためにイベントを払う",0,1,sfnEvent,()=>{
      if(target){autoRuleAddTurnStat(target,"power",1000);sfnApply(target,"oppositeSoul")}
      done();
    },done)
  };
  (actions[botDefinition(card).frierenEvent]??done)();
}

const frierenExpansionActions={
  "sfn-heal":(p,source,done)=>personaHeal(p,"クロック上を回復する？",done),
  "sfn-td-look":(p,source,done)=>sfnLook(p,3,1,()=>true,done),
  "sfn-td-burn":(p,source,done)=>{
    if(frierenOther(p,source).length<2){done();return}
    if(!frierenNamedCx(p,"S108-T20")){done();return}
    sfnPay(p,"4ダメージの手札コスト",0,2,()=>true,()=>
      sfnDamage(p,[4],()=>sfnBuffOne(p,frierenAlly,2000,done),source),done);
  },
  "sfn-memory-himmel-enter":(p,source,done)=>{
    if(frierenOther(p,source).length){autoRuleAddTurnStat(source,"power",1500);sfnApply(source,"memoryHimmelLook")}
    done();
  },
  "sfn-memory-himmel-look":(p,source,done)=>sfnActive(source,"memoryHimmelLook")?frierenTopMove(p,p,false,done):done(),
  "sfn-ten-years-top":(p,source,done)=>{
    if(source.orientation!==0){done();return}
    source.orientation=90;
    frierenTopMove(p,p,true,()=>sfnBuffOne(p,sfnCharacter,2000,done));
  },
  "sfn-regret-power":(p,source,done)=>{
    if(frierenOther(p,source).length&&!sfnActive(source,"regretPower")){
      sfnApply(source,"regretPower");autoRuleAddTurnStat(source,"power",3000);
    }
    done();
  },
  "sfn-regret-return":(p,source,done)=>frierenNamedCx(p,"S128-024")?sfnReturnRival(p,2,done):done(),
  "sfn-serie-search":(p,source,done)=>{
    const board=players[p];
    if(!board.stock.length||!board.deck.length){done();return}
    stellaConfirm(p,"ストック1枚と山札上のクロックでLv1以下を探す？",use=>{
      if(!use){done();return}
      autoRulePay(p,1);
      botRevealTop(p,top=>{top.faceUp=true;board.clock.push(top);recordBotMovement(p,top,"deck","clock")},()=>
        board.level.length>=4?done():frierenSearch(p,"Lv1以下のキャラ",c=>sfnCharacter(c)&&stellaLevel(c)<=1,done));
    });
  },
  "sfn-serie-event":(p,source,done)=>{
    if(!players[p].waiting.some(sfnEvent)){done();return}
    sfnPay(p,"イベントを回収するコスト",1,1,sfnEvent,()=>stellaSalvage(p,sfnEvent,done),done);
  },
  "sfn-aura-loot":(p,source,done)=>sfnLoot(p,2,1,done,done),
  "sfn-aura-scale":(p,source,done)=>{
    const slot=stellaStageSlot(players[p],source),rival=players[1-p];
    if(!sfnFront(p,source)||!frierenNamedCx(p,"S128-044")||frierenOther(p,source).length<4){done();return}
    const target=rival[autoRuleOpposite(slot)].at(-1);
    if(!target||!stellaCanTarget(target)){done();return}
    const mine=botStats(p,source).power,theirs=botStats(1-p,target).power;
    if(mine===theirs){done();return}
    const owner=mine>theirs?1-p:p,card=mine>theirs?target:source;
    stellaMove(players[owner],stellaStageSlot(players[owner],card),card,"clock");
    resolveBoardRules(owner,done);
  },
  "sfn-flamme-power":(p,source,done)=>{autoRuleAddTurnStat(source,"power",stellaStage(1-p).length*1000);done()},
  "sfn-flamme-loot":(p,source,done)=>sfnPlayCxCost(p,"S128-045","CXを控え室に置いて回収する？",0,0,()=>true,()=>{
    sfnLook(p,2,2,sfnEligible,()=>{
      const rival=players[1-p];
      stellaChoose(p,"控え室へ置く相手のレベル0以下のキャラ",stellaStage(1-p).filter(c=>stellaCanTarget(c)&&stellaLevel(c)<=0),chosen=>{
        if(chosen)stellaMove(rival,stellaStageSlot(rival,chosen),chosen,"waiting");
        done();
      },{optional:true});
    });
  },done),
  "sfn-bracelet-reorder":(p,source,done)=>sfnSortTop(p,p,2,done),
  "sfn-bracelet-reverse":(p,source,done,{opposingUid}={})=>{
    const other=stellaStage(1-p).find(c=>c.uid===opposingUid);
    if(!other||stellaLevel(other)>0||other.orientation===180||sfnActive(other,"noReverse")){done();return}
    stellaConfirm(p,"バトル相手をリバースする？",use=>{
      if(!use){done();return}
      other.orientation=180;
      autoRuleResolveReversals([{owner:p,source,target:other,slot:stellaStageSlot(players[1-p],other),
        sourceSlot:stellaStageSlot(players[p],source)}],done);
    });
  },
  "sfn-birthday-stark":(p,source,done)=>sfnPlayCxCost(p,"S128-067","手札1枚とCXを控え室へ",0,1,()=>true,()=>{
    const board=players[p];
    source.orientation=0;
    const pick=()=>sfnChoice(p,"シュタルクの連動",[
      ["控え室のカードをストックへ",()=>stellaChoose(p,"ストックに置くカード",board.waiting,chosen=>{
        if(chosen)stellaMove(board,"waiting",chosen,"stock");done();
      },{optional:true})],
      ["次の相手ターンまで大活躍",()=>{sfnApply(source,"greatPerformance",1);done()}]
    ],done);
    stellaChoose(p,"不器用な誕生日 フェルン",board.waiting.filter(c=>frierenIs(c,"S128-052")),
      chosen=>chosen?sfnDeployWaiting(p,chosen,pick):pick(),{optional:true});
  },done),
  "sfn-sein-power":(p,source,done)=>sfnBuffOne(p,frierenAlly,sfnAllies(p).length*500,done),
  "sfn-sein-stock":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!sfnOwnEncore(p)||!sfnFront(p,source)||frierenOther(p,source).length<2||!frierenNamedCx(p,"S128-068")||
      players[1-p][autoRuleOpposite(slot)].at(-1)?.orientation!==180){done();return}
    sfnNumber(p,"山札からストックへ置く枚数",1,n=>sfnStockTop(p,n,()=>{
      stellaChoose(p,"ストックから手札に加えるカード",autoRuleBotOrderOpening(p,board.stock),chosen=>{
        if(chosen)stellaMove(board,"stock",chosen,"hand");
        shuffle(board.stock);done();
      });
    }),done);
  },
  "sfn-warrior-stand":(p,source,done)=>sfnPlayCxCost(p,"S128-069","CXを控え室に置いてスタンドする？",0,0,()=>true,()=>{
    source.orientation=0;done();
  },done),
  "sfn-trio-entry":(p,source,done)=>sfnLoot(p,2,2,()=>
    sfnNumber(p,"山札からストックに置く枚数",1,n=>sfnStockTop(p,n,done),done),done),
  "sfn-trio-burn":(p,source,done)=>{
    if(!frierenNamedCx(p,"S128-070")){done();return}
    stellaConfirm(p,"相手に1ダメージ？",use=>use?sfnDamage(p,[1],done,source):done());
  },
  "sfn-steady-reorder":(p,source,done)=>{
    const key=source.uid+":sfn-steady-reorder", count=match.bot.uses[key]??0;
    if(count>=3){done();return}
    match.bot.uses[key]=count+1;
    sfnSortTop(p,p,2,done,{mill:false});
  },
  "sfn-winter-look":(p,source,done)=>sfnPay(p,"Lv1以上を探すための手札",0,1,()=>true,()=>
    sfnLook(p,4,1,c=>stellaLevel(c)>=1,done),done),
  "sfn-mage-cx":(p,source,done)=>{
    if(!sfnFront(p,source)||frierenOther(p,source).length<2||!frierenNamedCx(p,"S128-108")){done();return}
    stellaSalvage(p,c=>frierenIs(c,"S128-066")||frierenIs(c,"S128-104"),()=>{
      autoRuleAddTurnStat(source,"power",1000);done();
    });
  },
  "sfn-favorite-magic":(p,source,done)=>{
    if(!frierenNamedCx(p,"S128-109")||players[p].waiting.filter(c=>sfnEvent(c)&&sfnNamed(c,"魔法")).length<3){
      done();return;
    }
    const options=[
      ["相手の山札を12枚削る",()=>frierenMill(1-p,12,false,()=>{autoRuleAddTurnStat(source,"power",1500);done()})],
      ["相手の山札上2枚を操作",()=>sfnSortTop(p,1-p,2,done,{limit:1})]
    ];
    if(players[p].hand.length>=2)options.unshift(["手札2枚で3ダメージ",()=>sfnPay(p,"3ダメージの手札コスト",0,2,()=>true,()=>
      sfnDamage(p,[3],done,source),done)]);
    sfnChoice(p,"勇者連動の効果",options,done);
  },
  "sfn-festival":(p,source,done)=>frierenNamedCx(p,"S128-110")&&frierenOther(p,source).length?
    sfnMillRecover(p,2,stellaLevel,done):done(),
  "sfn-repay-cx":(p,source,done)=>{if(frierenNamedCx(p,"S128-111"))sfnApply(source,"repay");done()},
  "sfn-repay-burn":(p,source,done)=>sfnActive(source,"repay")?
    sfnPay(p,"2ダメージのコスト",1,1,()=>true,()=>sfnDamage(p,[2],done,source),done):done(),
  "sfn-elf-look":(p,source,done)=>{
    if(!frierenNamedCx(p,"S136-024")){done();return}
    sfnLook(p,4,1,sfnEligible,stocked=>{if(stocked)autoRuleAddTurnStat(source,"power",2000);done()},{stock:true});
  },
  "sfn-elf-stock":(p,source,done)=>{
    const board=players[p],top=board.stock.at(-1);
    if(!top||frierenOther(p,source).length<2){done();return}
    if(p===1){if(!top.cx)botMove(board,"stock",board.stock.length-1,"stock","bottom");done();return}
    const body=showResolution("ストックの上1枚",[top]);
    deckButton(body,"上に戻す",()=>{closeResolution();done()});
    deckButton(body,"下に置く",()=>{closeResolution();botMove(board,"stock",board.stock.length-1,"stock","bottom");done()});
  },
  "sfn-exam-cx":(p,source,done)=>{
    const board=players[p];
    if(!frierenNamedCx(p,"S136-023")){done();return}
    const options=[
      ["最大5枚をストックに置く",()=>sfnNumber(p,"ストックに置く枚数",5,n=>sfnStockTop(p,n,done),done)],
      ["アンコール開始時の雷の能力を得る",()=>{sfnApply(source,"examLightning");done()}]
    ];
    const fire=board.hand.find(c=>frierenIs(c,"S136-020")&&!autoRuleLegalPlay(p,c,"main","event",{planning:true,ignoreStock:true}));
    const thunder=board.hand.some(c=>frierenIs(c,"S136-018")&&!autoRuleLegalPlay(p,c,"main","event",{planning:true,ignoreStock:true}));
    const rival=players[1-p];
    if(fire)options[rival.level.length===2&&rival.clock.length>=4?"unshift":"push"](["業火を無料で使う",()=>sfnFreeEvent(p,fire,done)]);
    if(p===1&&thunder&&board.stock.length>=8&&rival.level.length>=3){
      const activate=options.findIndex(([label])=>label.includes("雷の能力"));
      options.unshift(options.splice(activate,1)[0]);
    }
    sfnChoice(p,"魔法の高みで選ぶ効果",options,done);
  },
  "sfn-exam-lightning":(p,source,done)=>{
    if(!sfnOwnEncore(p)||!sfnActive(source,"examLightning")||!sfnFront(p,source)||!players[p].cx.length){done();return}
    const board=players[p];
    const candidates=()=>board.hand.filter(c=>frierenIs(c,"S136-018")&&
      !autoRuleLegalPlay(p,c,"main","event",{planning:true,ignoreStock:true}));
    if(!candidates().length){done();return}
    sfnPay(p,"雷を使うために黄の手札を払う",8,1,c=>botDefinition(c)?.color==="黄"&&
      (!frierenIs(c,"S136-018")||candidates().length>1),()=>{
      stellaChoose(p,"無料で使う破滅の雷",candidates(),chosen=>chosen?sfnFreeEvent(p,chosen,done):done(),{optional:true});
    },done,{extra:()=>sfnDiscardCx(p)});
  },
  "sfn-daily-himmel":(p,source,done)=>{
    if(!frierenOther(p,source).length){done();return}
    sfnPlayCxCost(p,"S136-022","対応CXを控え室に置いて回収する？",0,0,()=>true,()=>{
      const board=players[p];
      sfnChooseMany(p,"手札に戻すキャラ",autoRuleBotOrderOpening(p,board.waiting.filter(frierenAlly)),2,picks=>{
        for(const c of picks)stellaMove(board,"waiting",c,"hand");
        done();
      });
    },done);
  },
  "sfn-heart-frieren":(p,source,done)=>{
    if(!frierenNamedCx(p,"S136-025")){done();return}
    const board=players[p];
    function reveal(n){
      if(!n||board.level.length>=4){done();return}
      stellaRevealTop(p,top=>{
        if(top&&sfnEligible(top))stellaMove(board,"deck",top,"hand");
        resolveBoardRules(p,()=>reveal(n-1));
      });
    }
    reveal(2);
  },
  "sfn-pet-look":(p,source,done)=>sfnPay(p,"控え室に置くイベントかCX",0,1,c=>c.cx||sfnEvent(c),
    ()=>sfnLook(p,4,1,frierenAlly,done),done),
  "sfn-pet-cx":(p,source,done)=>{autoRuleAddTurnStat(source,"power",500);sfnApply(source,"petTrigger");done()},
  "sfn-pet-trigger":(p,source,done,context)=>sfnActive(source,"petTrigger")?
    sfnPay(p,"1ストックでトリガーを2回",1,0,()=>true,()=>{context.setTriggerChecks?.(2);done()},done):done(),
  "sfn-methode-heal":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",3000);
    personaHeal(p,"クロック上を回復する？",done);
  },
  "sfn-methode-cx":(p,source,done)=>{
    if(!frierenNamedCx(p,"S136-049")||players[p].hand.length>6||
      !stellaStage(p).some(c=>c!==source&&sfnFront(p,c)&&frierenIs(c,"S136-027"))){done();return}
    sfnSortTop(p,1-p,2,()=>{
      sfnApply(source,"methodeCancel",1);done();
    });
  },
  "sfn-founder-power":(p,source,done)=>sfnBuffOne(p,c=>matchesPracticeTrait(c,"魔法"),players[p].level.length*1000,done),
  "sfn-founder-cx":(p,source,done)=>{
    if(!frierenNamedCx(p,"S136-050")||!stellaStage(p).some(c=>c!==source&&matchesPracticeTrait(c,"魔法"))){done();return}
    const allies=stellaStage(p).filter(c=>c!==source);
    if(p===1)allies.sort((a,b)=>Number(sfnFront(p,b))-Number(sfnFront(p,a))||botStats(p,b).power-botStats(p,a).power);
    stellaChoose(p,"リバース時に回収する能力を与えるキャラ",allies,chosen=>{
      if(chosen)sfnApply(chosen,"founderReverse");
      done();
    });
  },
  "sfn-disciple-trigger":(p,source,done,context)=>{
    const board=players[p],options=[];
    const activate=()=>{context.setTriggerChecks?.(2);done()};
    if(board.stock.length)options.push(["1ストックを払う",()=>{autoRulePay(p,1);activate()}]);
    if(board.deck.length||board.waiting.length)options.push(["山札の上をクロックに置く",()=>
      botRevealTop(p,top=>{top.faceUp=true;board.clock.push(top);recordBotMovement(p,top,"deck","clock")},found=>found?activate():done())]);
    sfnChoice(p,"トリガーを2回行うためのコスト",options,done,{optional:true});
  },
  "sfn-steps-entry":(p,source,done)=>{
    const options=[["クロックを回復",()=>personaHeal(p,"クロック上を回復する？",done)]];
    if(frierenOther(p,source).length>=2)options[players[p].clock.length?"push":"unshift"](
      ["次の相手ターンまで正面のソウル−2",()=>{sfnApply(source,"oppositeSoul",1);done()}]);
    sfnChoice(p,"歩幅を合わせて・登場時",options,done);
  },
  "sfn-date-cx":(p,source,done)=>{
    if(!frierenOther(p,source).length){done();return}
    sfnPlayCxCost(p,"S136-075","対応CXを控え室に置いて回収する？",0,0,()=>true,()=>
      sfnLook(p,4,1,frierenAlly,()=>stellaSalvage(p,c=>frierenIs(c,"S136-073"),done)),done);
  },
  "sfn-master-stand":(p,source,done)=>sfnPlayCxCost(p,"S136-074","1ストックと対応CXでスタンドする？",1,0,()=>true,()=>{
    source.orientation=0;sfnApply(source,"masterPower",1);done();
  },done),
  "sfn-master-marker":(p,source,done)=>{
    const board=players[p],targets=stellaStage(p).filter(c=>c!==source&&frierenIs(c,"S136-056"));
    const red=board.clock.filter(c=>sfnCharacter(c)&&botDefinition(c)?.color==="赤");
    if(!targets.length||!red.length){done();return}
    sfnPay(p,"マーカーを置くために同名を捨てる",0,1,c=>frierenIs(c,"S136-058"),()=>
      stellaChoose(p,"マーカーを置くシュタルク",targets,host=>stellaChoose(p,"マーカーにする赤のクロック",red,marker=>{
        if(marker){
          board.clock.splice(board.clock.indexOf(marker),1);
          (host.markers??=[]).push({card:marker,faceUp:true});
          recordBotBattleAction("クロックのカードを表向きマーカーへ",p,[marker]);
        }
        done();
      })),done);
  },
  "sfn-master-top":(p,source,done)=>{
    const board=players[p],top=board.deck.at(-1);
    if(!top){done();return}
    const mill=()=>{stellaMove(board,"deck",top,"waiting");resolveBoardRules(p,done)};
    if(p===1){if(top.cx)done();else mill();return}
    const body=showResolution("山札の上1枚",[top]);
    deckButton(body,"山札の上に戻す",()=>{closeResolution();done()});
    deckButton(body,"控え室に置く",()=>{closeResolution();mill()});
  },
  "sfn-expert-search":(p,source,done)=>{
    const board=players[p];
    if(!sfnOwnEncore(p)||!frierenNamedCx(p,"S136-097")||!sfnFront(p,source)||stellaStage(p).length<2){done();return}
    sfnChooseMany(p,"山札から選ぶキャラ",autoRuleBotOrderOpening(p,board.deck.filter(frierenAlly)),board.level.length>=2?1:2,picks=>{
      stellaShow(p,"山札から選んだカードを公開",picks,()=>{
        stellaChoose(p,"手札に加えるキャラ",picks,keep=>{
          for(const c of picks)stellaMove(board,"deck",c,c===keep?"hand":"waiting");
          shuffle(board.deck);resolveBoardRules(p,done);
        },{optional:true});
      });
    });
  },
  "sfn-detour-cx":(p,source,done)=>players[p].level.length>=1?
    sfnPlayCxCost(p,"S136-100","対応CXを控え室へ置いて登場する？",0,0,()=>true,()=>sfnDeployWaiting(p,source,done),done):done(),
  "sfn-opening-fern":(p,source,done)=>{
    const front=sfnFront(p,source);
    if(!sfnOwnEncore(p)||!front&&(players[p].stock.length<3||!players[p].hand.length)){done();return}
    sfnPlayCxCost(p,"S136-098","対応CXを控え室へ置いてアンコール連動を使う？",0,0,()=>true,()=>{
      if(front){sfnDamage(p,[2],()=>stellaSalvage(p,c=>frierenIs(c,"S136-095"),done),source);return}
      sfnPay(p,"後列連動の追加コスト",3,1,()=>true,()=>
        sfnSortTop(p,1-p,2,()=>sfnDamage(p,[4],done,source)),done);
    },done);
  },
  "sfn-biography-cx":(p,source,done)=>players[p].level.length>=2?
    sfnPlayCxCost(p,"S136-099","1ストック、手札とCXで登場する？",1,1,()=>true,()=>
      sfnDeployWaiting(p,source,done,c=>autoRuleAddTurnStat(c,"power",3000)),done):done(),
  "sfn-biography-return":(p,source,done)=>stellaStage(p).length>=3?
    stellaRevealTop(p,top=>top&&sfnEligible(top)?sfnReturnRival(p,3,done):done()):done(),
  "sfn-quiet-stock":(p,source,done)=>{
    const board=players[p];
    stellaChoose(p,"ストックに置く一番好きな魔法 フリーレン",board.waiting.filter(c=>frierenIs(c,"S128-074")),chosen=>{
      if(chosen)stellaMove(board,"waiting",chosen,"stock");done();
    },{optional:true});
  },
  "sfn-quiet-cx":(p,source,done)=>{
    const board=players[p],eligible=c=>frierenIs(c,"S108-T19");
    if(!frierenNamedCx(p,"S128-109")||!stellaStage(p).every(frierenAlly)){done();return}
    const options=[
      ["控え室から防御魔法を回収",()=>stellaSalvage(p,eligible,done)],
      ["山札から防御魔法を探す",()=>frierenSearch(p,"防御魔法",eligible,done)]
    ];
    if(p===1&&!board.waiting.some(eligible))options.reverse();
    sfnChoice(p,"防御魔法を探す領域",options,done);
  },
  "sfn-cx-draw-spread":(p,source,done)=>sfnNumber(p,"クライマックスで引く枚数",1,n=>stellaDraw(p,n,()=>
    sfnChooseMany(p,"ソウル＋1を与えるキャラ",stellaStage(p),2,chosen=>{
      for(const c of chosen)autoRuleAddTurnStat(c,"soul",1);
      done();
    })),done)
};

function frierenExpansionLevelUp(p,done){
  if(isAutoRules()){
    autoRuleCollectWaiting();
    for(const card of players[p].memory.filter(c=>c.faceUp&&oshiIs(c,"S107-070")))
      waitingAbilities.push({p,card,run:next=>oshiTournamentActions["oshi-r-pepper-memory"](p,card,next)});
    for(const card of players[p].memory.filter(c=>botDefinition(c)?.frierenEvent==="birthday")){
      waitingAbilities.push({p,card,run:next=>{
        const board=players[p];
        if(!board.memory.includes(card)){next();return}
        sfnPay(p,"誕生日プレゼントを手札に戻すコスト",0,1,()=>true,()=>{
          stellaMove(board,"memory",card,"hand");next();
        },next);
      }});
    }
  }
  done();
}
function frierenExpansionStartMain(){
  if(!isMatchActive()||!isAutoRules()||match.turn?.phase!=="main")return false;
  const p=match.turn.player,board=players[p],top=board.clock.at(-1);
  const id=botDefinition(top)?.frierenEvent;
  const key="sfn-main-start:"+match.turn.number;
  if(match.bot.uses[key])return false;
  match.bot.uses[key]=true;
  if(board.hand.length<5||!["lightning","inferno"].includes(id))return false;
  runRuleOperation(done=>sfnPay(p,"アラームの手札コスト",0,1,()=>true,()=>{
    if(id==="lightning")sfnLook(p,3,1,sfnEligible,done);
    else stellaSalvage(p,c=>sfnCharacter(c)&&botDefinition(c).color==="黄",done);
  },done));
  return true;
}
function frierenExpansionPower(p,card){
  if(!stellaStage(p).includes(card))return 0;
  const spec=botDefinition(card)?.frierenPowerBoost;
  let power=(sfnActive(card,"masterPower")?2500:0)+(sfnActive(card,"socialFernPower")?1000*card.socialFernBoost:0);
  if(sfnActive(card,"strongestEisen")&&match.turn.player!==p)power+=2000;
  if(spec&&(!spec.ownTurn||match.turn.player===p)){
    const count=frierenOther(p,card).length;
    if(count>=spec.min&&(!spec.all||stellaStage(p).every(frierenAlly)))power+=spec.base+count*spec.perAlly;
  }
  return power;
}
function frierenExpansionSoul(p,card){
  if(!sfnFront(p,card))return 0;
  const slot=stellaStageSlot(players[p],card);
  const opposite=players[1-p][autoRuleOpposite(slot)].at(-1);
  return (sfnActive(opposite,"oppositeSoul")?-2:0)-(slot==="front1"&&sfnActive(opposite,"strongestEisen")?1:0);
}
function frierenExpansionGreatPerformance(p){
  const center=players[1-p].front1.at(-1);
  return center?.faceUp&&center.orientation!==180&&sfnActive(center,"greatPerformance");
}
function frierenExpansionStandout(p,slot){
  return frierenExpansionGreatPerformance(p)?"front1":autoRuleOpposite(slot);
}
function frierenExpansionFront(p,attacker,defender,done){
  const board=players[p],actions=botTriggeredActions(p,defender,"on_front_defence");
  for(const source of stellaStage(p)){
    if(source===defender)continue;
    const himmel=frierenIs(source,"S128-001")&&frierenAlly(defender);
    const stark=frierenIs(source,"S128-051")&&stellaStage(p).every(frierenAlly);
    if(!himmel&&!stark)continue;
    actions.push({label:stellaName(source)+"・他のキャラへのフロント",run:next=>{
      if(!stellaStage(p).includes(source)||!stellaStage(p).includes(defender)){next();return}
      sfnPay(p,himmel?"1ストックと自身を控え室へ置き、味方を手札へ戻す？":"自身を控え室へ置き、味方のリバースを防ぐ？",
        himmel?1:0,0,()=>true,()=>{
          stellaMove(board,stellaStageSlot(board,source),source,"waiting");
          if(himmel)stellaMove(board,stellaStageSlot(board,defender),defender,"hand");
          else sfnApply(defender,"noReverse");
          next();
        },next);
    }});
  }
  botResolveTriggered(p,actions,done);
}
function frierenExpansionReverse(owner,source,target){
  const handlesReverse=botDefinition(source)?.effects?.some(effect=>
    effect.timing==="on_battle_opponent_reverse"&&effect.id.startsWith("sfn-"));
  const actions=handlesReverse?
    botTriggeredActions(owner,source,"on_battle_opponent_reverse",{opposingUid:target.uid}):[];
  if(sfnActive(source,"founderReverse")&&players[owner].cx.length){
    actions.push({label:"ゼーリエから得た回収能力",run:next=>{
      if(!players[owner].cx.length){next();return}
      sfnPay(owner,"CXを控え室へ置いて魔法キャラを探す？",0,0,()=>true,()=>
        sfnLook(owner,4,2,c=>matchesPracticeTrait(c,"魔法"),next),next,{extra:()=>sfnDiscardCx(owner)});
    }});
  }
  if(sfnActive(source,"returnWing")){
    actions.push({label:"黒金の翼を手札へ戻す",run:next=>{
      const marker=source.markers?.find(x=>frierenIs(x.card,"S136-047"));
      if(!marker){next();return}
      stellaConfirm(owner,"黒金の翼を操る魔法を手札へ？",use=>{
        if(use){source.markers.splice(source.markers.indexOf(marker),1);players[owner].hand.push(marker.card)}
        next();
      });
    }});
  }
  return actions.map(action=>({owner,...action}));
}
function frierenExpansionDamageCancel(target,source,result,done){
  if(!result.cancelled||!source||match.turn.player===target){done();return}
  const slot=stellaStageSlot(players[1-target],source);
  const opposite=slot?.startsWith("front")?players[target][autoRuleOpposite(slot)].at(-1):null;
  const key=opposite?.uid+":sfn-methode-cancel";
  if(!sfnActive(opposite,"methodeCancel")||match.bot.uses[key]){done();return}
  match.bot.uses[key]=1;
  stellaConfirm(target,"メトーデの効果で相手に3ダメージ？",use=>
    use?sfnDamage(target,[3],done,opposite):done());
}
function frierenExpansionTrigger(p,trigger,done){
  const board=players[p],icons=botTriggerIcons(p,trigger);
  const icon=icons.find(x=>["フォーカス","ドロー","ゲート"].includes(x));
  const gateEvent=board.waiting.some(c=>frierenIs(c,"S136-095"));
  if(!icon||!(/^(SFN|OSK)\//.test(trigger.id)||icon==="ゲート"&&gateEvent))return false;
  if(icon==="ドロー"){
    stellaConfirm(p,"ドロー・1枚引く？",use=>use?stellaDraw(p,1,done):done());
    return true;
  }
  const filter=icon==="フォーカス"?c=>sfnEvent(c)||sfnCharacter(c)&&botDefinition(c).stats.cost<=0:
    c=>c.cx||frierenIs(c,"S136-095");
  stellaSalvage(p,filter,done);
  return true;
}
function frierenExpansionChoiceIcons(p,card,icons){
  if(![ "S128-002","S128-011","S128-010" ].some(n=>frierenIs(card,n))||!frierenNamedCx(p,"S128-023"))return icons;
  const support=stellaStage(p).some(source=>frierenIs(source,"S128-013")&&frierenOther(p,source).length>=2);
  return support&&!icons.includes("チョイス")?[...icons,"チョイス"]:icons;
}
function frierenExpansionHandEncore(p,card){
  const hand=players[p].hand;
  if(sfnActive(card,"starkEncore")||frierenIs(card,"S136-057"))return hand.filter(sfnCharacter);
  return frierenIs(card,"S108-081")&&frierenOther(p,card).length>=2?hand.filter(sfnEventOrCx):[];
}
function frierenExpansionLeave(p,card,from,to){
  if(to!=="waiting"||!sfnActive(card,"freeEncore")||autoRuleEncoreLocked(p,card))return;
  waitingAbilities.push({p,card,run:done=>{
    const board=players[p];
    if(!board.waiting.includes(card)){done();return}
    stellaConfirm(p,"積み重ねた時間・元の枠にレストで戻す？",use=>{
      if(!use){done();return}
      if(board[from].length)botMove(board,from,0,"waiting");
      const entrant=stellaMove(board,"waiting",card,from);
      if(!entrant){done();return}
      entrant.orientation=90;
      botStageEntry(p,entrant,"waiting",done);
    });
  }});
}

Object.assign(frierenExpansionActions,{
  "sfn-birthday-fern":(p,source,done)=>{
    const board=players[p];
    if(source.orientation!==0||board.stock.length<3){done();return}
    stellaChoose(p,"表向きのマーカーにする誕生日プレゼント",board.hand.filter(c=>botDefinition(c)?.frierenEvent==="birthday"),marker=>{
      if(!marker){done();return}
      autoRulePay(p,3);
      board.hand.splice(board.hand.indexOf(marker),1);
      (source.markers??=[]).push({card:marker,faceUp:true});
      source.orientation=90;
      sfnDamage(p,[2],done,source);
    },{optional:true});
  },
  "sfn-resolve-stark-encore":(p,source,done)=>stellaChoose(p,"手札アンコールを与えるシュタルク",
    stellaStage(p).filter(c=>sfnNamed(c,"シュタルク")),chosen=>{if(chosen)sfnApply(chosen,"starkEncore");done()}),
  "sfn-resolve-stark-marker":(p,source,done)=>{
    if(!sfnOwnEncore(p)||stellaMemoryTotal(p)>3){done();return}
    const board=players[p];
    stellaChoose(p,"マーカーにする特徴キャラ",board.waiting.concat(board.memory).filter(c=>c.faceUp&&frierenAlly(c)),marker=>{
      if(marker){
        const from=board.waiting.includes(marker)?"waiting":"memory";
        board[from].splice(board[from].indexOf(marker),1);
        (source.markers??=[]).push({card:marker,faceUp:true});
      }
      done();
    },{optional:true});
  }
});

function autoRuleHandEncoreCards(p,card){
  return [...new Set([...oshiEncoreHand(p,card),...frierenExpansionHandEncore(p,card),...purpleHandEncore(p,card),...navelHandEncore(p,card),...(mjsIs(card,"T05")?players[p].hand.filter(mjsMagic):[])])];
}
function frierenExpansionBotEvent(p,card){
  const board=players[p],rival=players[1-p];
  switch(botDefinition(card)?.frierenEvent){
    case "zoltraak":return true;
    case "lightning":return stellaStage(p).some(c=>frierenIs(c,"S136-004"));
    case "inferno":return rival.level.length===2&&rival.clock.length>=4&&stellaStage(p).some(c=>frierenIs(c,"S136-004"));
    case "illusion":return stellaStage(1-p).some(c=>stellaCanTarget(c)&&sfnFront(1-p,c));
    case "flowers":return rival.stock.length>=3||board.hand.length<=3&&board.waiting.some(sfnCharacter);
    case "grapes":return stellaStage(1-p).some(c=>stellaLevel(c)>=2&&stellaCanTarget(c));
    case "birthday":case "silver":return board.hand.length<=5;
    case "quiet":return board.hand.length<=5;
    case "dispel":return rival.deck.length>0;
    case "wing":return stellaStage(p).some(c=>sfnFront(p,c)&&!stellaHasMarker(c));
    case "clean":return board.stock.some(c=>c.cx);
    default:return false;
  }
}
function frierenExpansionClimaxScore(p,card){
  const board=players[p];
  if(frierenIs(card,"S136-099")&&board.level.length>=2&&board.stock.length&&board.hand.length>=2&&
    board.waiting.some(c=>frierenIs(c,"S136-082")))return 5;
  if(frierenIs(card,"S136-100")&&board.level.length>=1&&board.waiting.some(c=>frierenIs(c,"S136-079")))return 5;
  if(frierenIs(card,"S128-109")&&stellaStage(p).some(c=>frierenIs(c,"S136-087"))&&stellaStage(p).every(frierenAlly))return 2;
  if(frierenIs(card,"S136-098")&&stellaStage(p).some(c=>frierenIs(c,"S136-081")&&
    (sfnFront(p,c)||board.stock.length>=3&&board.hand.length>=2)))return 5;
  return 0;
}

Object.assign(frierenExpansionActions,{
  "sfn-party-himmel-recover":(p,source,done)=>{
    const board=players[p],standing=stellaStage(p).filter(card=>card.orientation===0);
    if(!board.stock.length||standing.length<2){done();return}
    if(p===1)standing.sort((a,b)=>Number(sfnFront(p,a))-Number(sfnFront(p,b)));
    sfnChooseMany(p,"レストするキャラ",standing,2,chosen=>{
      if(chosen.length!==2){done();return}
      autoRulePay(p,1);
      for(const card of chosen)card.orientation=90;
      frierenMill(p,3,false,milled=>{
        const level=milled.filter(frierenAlly).length;
        stellaChoose(p,"手札に戻す特徴キャラ",board.waiting.filter(card=>frierenAlly(card)&&stellaLevel(card)<=level),card=>{
          if(card)stellaMove(board,"waiting",card,"hand");
          done();
        },{optional:true});
      });
    });
  },
  "sfn-kiss-search":(p,source,done)=>sfnPay(p,"山札サーチのコスト",1,1,()=>true,
    ()=>frierenSearch(p,"山札から特徴キャラを選ぶ",frierenAlly,done),done),
  "sfn-kiss-stock":(p,source,done)=>{
    const board=players[p];
    stellaChoose(p,"ストックに置く手札",board.hand,card=>{
      if(card)stellaMove(board,"hand",card,"stock");
      done();
    },{optional:true});
  },
  "sfn-strongest-eisen-entry":(p,source,done)=>{sfnApply(source,"strongestEisen",1);done()},
  "sfn-shopping-salvage":(p,source,done)=>sfnPay(p,"イベントかCXを控え室へ",0,1,sfnEventOrCx,
    ()=>stellaSalvage(p,frierenAlly,done),done),
  "sfn-magic-life-entry":(p,source,done)=>{
    const board=players[p];
    autoRuleAddTurnStat(source,"power",1500);
    const options=[["山札を確認",()=>sfnLook(p,sfnAllies(p).length,1,()=>true,done)]];
    if(board.clock.length&&board.hand.length)options.push(["クロック上をストックに置く",()=>
      sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>{
        stellaMove(board,"clock",board.clock.at(-1),"stock");
        done();
      },done)]);
    sfnChoice(p,"フェルンの登場時能力",options,done);
  },
  "sfn-ubel-memory":(p,source,done)=>{
    const board=players[p],rival=players[1-p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    stellaMove(board,slot,source,"clock");
    resolveBoardRules(p,()=>{
      if(board.level.length>=4){done();return}
      stellaChoose(p,"思い出に置く相手のキャラ",stellaStage(1-p).filter(stellaCanTarget),card=>{
        if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"memory");
        done();
      });
    });
  },
  "sfn-appeasing-fern-top":(p,source,done)=>frierenOther(p,source).length>=2?
    sfnSortTopToWaiting(p,done):done(),
  "sfn-alert-fern-entry":(p,source,done)=>personaHeal(p,"クロック上を回復する？",()=>{
    const rival=players[1-p],targets=stellaStage(1-p).filter(stellaCanTarget);
    if(!targets.length){done();return}
    sfnPay(p,"相手キャラを戻すために特徴キャラを捨てる",0,1,frierenAlly,()=>
      stellaChoose(p,"手札に戻す相手のキャラ",targets,card=>{
        if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"hand");
        done();
      }),done);
  })
});

function sfnEventOrCx(card){return card.cx||sfnEvent(card)}

function sfnSortTopToWaiting(p,done){
  const board=players[p];
  resolveBoardRules(p,()=>{
    const card=board.deck.at(-1);
    if(!card||board.level.length>=4){done();return}
    const mill=()=>{stellaMove(board,"deck",card,"waiting");resolveBoardRules(p,done)};
    if(p===1){if(card.cx)done();else mill();return}
    const body=showResolution("自分の山札の上1枚",[card]);
    deckButton(body,"山札の上に戻す",()=>{closeResolution();done()});
    deckButton(body,"控え室に置く",()=>{closeResolution();mill()});
  });
}

Object.assign(frierenExpansionActions,{
  "sfn-heiter-backup":(p,source,done)=>sfnAntiEarlyBackup(p,"stock",done),
  "sfn-return-fern-backup":(p,source,done)=>sfnAntiEarlyBackup(p,"waiting",done),
  "sfn-hunt-event":(p,source,done)=>{
    if(!sfnActive(source,"huntEvent")){
      sfnApply(source,"huntEvent");
      source.botLevel=stellaLevel(source)+1;
      source.turnLevelBonus=(source.turnLevelBonus??0)+1;
      autoRuleAddTurnStat(source,"power",1000);
    }
    done();
  },
  "sfn-hunt-attack":(p,source,done)=>sfnActive(source,"huntEvent")?sfnStockRevealedLevel(p,done):done(),
  "sfn-date-stark-stock":(p,source,done)=>frierenOther(p,source).length&&!players[p].cx.length?
    sfnStockRevealedLevel(p,done):done(),
  "sfn-date-stark-power":(p,source,done)=>{
    const slot=stellaStageSlot(players[p],source);
    const opposite=slot?.startsWith("front")?players[1-p][autoRuleOpposite(slot)].at(-1):null;
    if(opposite&&stellaLevel(opposite)===2)autoRuleAddTurnStat(source,"power",3000);
    done();
  },
  "sfn-meaning-himmel-recover":(p,source,done)=>{
    const board=players[p];
    if(!board.clock.length){done();return}
    sfnPay(p,"クロックのカードを手札に戻すコスト",0,1,frierenAlly,()=>{
      stellaMove(board,"clock",board.clock.at(-1),"hand");
      done();
    },done);
  },
  "sfn-meaning-himmel-reverse":(p,source,done,{opposingUid}={})=>{
    const rival=players[1-p];
    const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(match.turn.player!==p||!stellaStage(p).every(frierenAlly)||!target||target.orientation!==180){done();return}
    stellaConfirm(p,"リバースした相手を山札の上に置く？",use=>{
      if(use)stellaMove(rival,stellaStageSlot(rival,target),target,"deck");
      done();
    });
  }
});

function sfnAntiEarlyBackup(p,destination,done){
  const board=players[p],rival=players[1-p];
  const targets=stellaStage(1-p).filter(card=>stellaCanTarget(card)&&stellaLevel(card)>rival.level.length);
  const payByHand=destination==="stock";
  if(!targets.length||board.stock.length<(payByHand?1:2)){done();return}
  const costs=payByHand?board.hand:stellaStage(p);
  stellaChoose(p,payByHand?"追加コストで捨てる手札":"追加コストで控え室に置く舞台のキャラ",costs,cost=>{
    if(!cost){done();return}
    autoRulePay(p,payByHand?1:2);
    stellaMove(board,payByHand?"hand":stellaStageSlot(board,cost),cost,"waiting");
    stellaChoose(p,"相手プレイヤーよりレベルが高いキャラ",targets,card=>{
      if(card)stellaMove(rival,stellaStageSlot(rival,card),card,destination);
      done();
    });
  },{optional:true});
}

function sfnStockRevealedLevel(p,done){
  const board=players[p];
  resolveBoardRules(p,()=>{
    const card=board.deck.at(-1);
    if(!card||board.level.length>=4){done();return}
    stellaShow(p,"山札の上を公開",[card],()=>{
      if(!card.cx&&stellaLevel(card)>=1)stellaMove(board,"deck",card,"stock");
      resolveBoardRules(p,done);
    });
  });
}

Object.assign(frierenExpansionActions,{
  "sfn-apprentice-stock":(p,source,done)=>frierenExpansionActions["sfn-kiss-stock"](p,source,done),
  "sfn-apprentice-event":(p,source,done)=>sfnPay(p,"イベント回収のコスト",1,1,card=>card.cx,
    ()=>stellaSalvage(p,sfnEvent,done),done),
  "sfn-social-fern-entry":(p,source,done)=>{
    const board=players[p];
    resolveBoardRules(p,()=>{
      const card=board.deck.at(-1);
      if(!card||board.level.length>=4){done();return}
      stellaShow(p,"山札の上を公開",[card],()=>{
        if(!sfnEligible(card)){done();return}
        stellaMove(board,"deck",card,"hand");
        stellaDiscard(p,()=>resolveBoardRules(p,done));
      });
    });
  },
  "sfn-social-fern-cx":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot){done();return}
    stellaConfirm(p,"フェルンを手札に戻して味方を強化する？",use=>{
      if(!use){done();return}
      stellaMove(board,slot,source,"hand");
      stellaChoose(p,"次の相手ターン終了まで強化するキャラ",stellaStage(p),card=>{
        if(card){
          card.socialFernBoost=(sfnActive(card,"socialFernPower")?card.socialFernBoost:0)+1;
          sfnApply(card,"socialFernPower",1);
        }
        done();
      });
    });
  },
  "sfn-land-entry":(p,source,done)=>sfnBuffOne(p,frierenAlly,1500,done),
  "sfn-land-draw":(p,source,done)=>frierenMill(p,2,false,milled=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!milled.some(card=>!card.cx&&stellaLevel(card)>=2)){done();return}
    stellaConfirm(p,"ラントを手札に戻す？",use=>{
      if(use)stellaMove(board,slot,source,"hand");
      done();
    });
  }),
  "sfn-genau-entry":(p,source,done)=>{
    const rival=players[1-p];
    stellaChoose(p,"パワーを－1000する相手前列",stellaStage(1-p).filter(card=>
      stellaStageSlot(rival,card).startsWith("front")&&stellaCanTarget(card)),card=>{
        if(card)autoRuleAddTurnStat(card,"power",-1000);
        done();
      });
  },
  "sfn-genau-exchange":(p,source,done)=>{
    const board=players[p];
    if(!board.stock.length){done();return}
    stellaConfirm(p,"1ストックで山札と手札のCXを交換する？",use=>{
      if(!use){done();return}
      autoRulePay(p,1);
      function finish(){shuffle(board.deck);resolveBoardRules(p,done)}
      stellaChoose(p,"山札から交換するCX",board.deck.filter(card=>card.cx),fromDeck=>{
        if(!fromDeck){finish();return}
        stellaChoose(p,"手札から交換するCX",board.hand.filter(card=>card.cx),fromHand=>{
          if(!fromHand){finish();return}
          stellaShow(p,"交換するCXを公開",[fromDeck,fromHand],()=>{
            stellaMove(board,"hand",fromHand,"deck");
            stellaMove(board,"deck",fromDeck,"hand");
            finish();
          });
        },{optional:true});
      },{optional:true});
    });
  },
  "sfn-examiner-genau-power":(p,source,done)=>stellaChoose(p,"ソウルに応じて強化する味方",
    frierenOther(p,source),card=>{if(card)autoRuleAddTurnStat(card,"power",botStats(p,card).soul*1000);done()}),
  "sfn-examiner-genau-trigger":(p,source,done,{trigger}={})=>{
    if(!trigger||!botTriggerIcons(p,trigger).includes("トレジャー")){done();return}
    stellaChoose(p,"控え室から回収するキャラ",players[p].waiting.filter(sfnCharacter),card=>{
      if(card)stellaMove(players[p],"waiting",card,"hand");
      done();
    },{optional:true});
  }
});

Object.assign(frierenExpansionActions,{
  "sfn-fern-stark-entry":(p,source,done)=>stellaChoose(p,"トリガーチェックを2回にするキャラ",
    stellaStage(p),card=>{if(card)sfnApply(card,"fernStarkDouble");done()}),
  "sfn-fern-stark-look":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!board.stock.length){done();return}
    autoRulePay(p,1);
    stellaMove(board,slot,source,"waiting");
    sfnLook(p,4,1,frierenAlly,done);
  },
  "sfn-elder-sister-event":(p,source,done)=>{
    if(!sfnActive(source,"elderSisterEvent")&&frierenOther(p,source).length){
      sfnApply(source,"elderSisterEvent");
      autoRuleAddTurnStat(source,"power",3000);
    }
    done();
  },
  "sfn-elder-sister-attack":(p,source,done)=>{
    for(const card of stellaStage(p))sfnApply(card,"elderSisterTrigger");
    done();
  }
});

Object.assign(frierenExpansionActions,{
  "sfn-ubel-console":(p,source,done)=>{
    const board=players[p],rival=players[1-p];
    resolveBoardRules(p,()=>{
      const top=board.deck.at(-1);
      if(!top||board.level.length>=4){done();return}
      stellaShow(p,"山札上を公開",[top],()=>{
        if(!sfnEligible(top)){done();return}
        const targets=rival.front0.concat(rival.front1,rival.front2).filter(card=>stellaCanTarget(card)&&stellaLevel(card)<=3);
        stellaChoose(p,"控え室に置く相手の前列",targets,card=>{
          if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"waiting");
          done();
        },{optional:true});
      });
    });
  },
  "sfn-fern-frieren-loot":(p,source,done)=>{
    if(source.orientation!==0||frierenOther(p,source).length<3){done();return}
    source.orientation=90;
    stellaDraw(p,1,()=>stellaDiscard(p,done));
  },
  "sfn-north-fern-encore":(p,source,done)=>{
    const board=players[p];
    if(match.turn.player!==p||!board.cx.some(card=>botTriggerIcons(p,card).includes("ドロー"))||
      stellaStage(p).some(card=>card!==source&&frierenIs(card,"S108-077"))){done();return}
    stellaConfirm(p,"アンコールステップ開始時に1枚引く？",use=>use?stellaDraw(p,1,done):done());
  }
});

function sfnQueueDrawAbilities(p){
  if(match.turn.player!==p||!["main","attack"].includes(match.turn.phase))return;
  for(const card of stellaStage(p).filter(source=>frierenIs(source,"S108-077"))){
    const key="sfn-north-fern:"+match.turn.number+":"+card.uid;
    const count=match.bot.uses[key]??0;
    if(count>=3)continue;
    match.bot.uses[key]=count+1;
    waitingAbilities.push({p,card,run:done=>sfnBuffOne(p,sfnCharacter,1000,done)});
  }
}
