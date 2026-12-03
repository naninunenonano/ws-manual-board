"use strict";

const stellaScenario="stella-sora-mirror";
const stellaDeck={
  title:"ステラソラ同士（DAQBE）",
  cards:[
    ["004",4],["003",2],["094",1],["076",1],["013",2],["024",4],["023",1],
    ["002",4],["019",1],["008",3],["001",3],["T03",4],["025",1],["071",4],
    ["077",1],["068",3],["030",3],["031",4,true],["032",4,true]
  ].map(([number,num,cx=false])=>({id:"STS/W140-"+number,num,cx}))
};
const stellaTrialScenario="stella-level-zero-trial";
const trialReductions=new Set(["094","013","023","030"].map(n=>"STS/W140-"+n));
const stellaTrialDeck={
  title:"ステラソラ・Lv0追加4種",
  cards:[
    ...stellaDeck.cards
      .map(card=>trialReductions.has(card.id)?{...card,num:card.num-1}:card)
      .filter(card=>card.num>0),
    ...["038","040","007","016"].map(number=>({id:"STS/W140-"+number,num:1,cx:false}))
  ]
};
const stellaCustomScenario="stella-custom";
const isStellaDeck=scenario=>scenario===stellaScenario||scenario===stellaTrialScenario||scenario===stellaCustomScenario;
const isDeckMirror=scenario=>scenario===redBlueScenario||isStellaDeck(scenario);
const stellaIs=(card,number)=>sameBotCardNumber(card.id,"STS/W140-"+number);
const stellaAlly=card=>["巡遊者","魔王"].some(trait=>matchesPracticeTrait(card,trait));
const stellaStage=p=>botSlots.flatMap(slot=>players[p][slot].filter(card=>card.faceUp));
const stellaName=card=>botCardInfo(card)?.name??card.id;

function stellaChoose(p,title,cards,done,{optional=false,shown=[]}={}){
  if(!cards.length){
    if(p===1||!shown.length){done(null);return}
    const body=showResolution(title+"・選べるカードなし",shown,effectChoiceImageUrl);
    deckButton(body,"確認して進む",()=>{closeResolution();done(null)});
    return;
  }
  if(p===1){done(cards[0]);return}
  const body=showResolution(title,[]);
  for(const card of shown.length?shown:cards){
    const index=cards.indexOf(card);
    const button=effectCardButton(body,card,index<0?stellaName(card):(index+1)+"．"+stellaName(card),()=>{
      closeResolution();done(card);
    });
    button.disabled=index<0;
  }
  if(optional)deckButton(body,"選ばない",()=>{closeResolution();done(null)});
}
function stellaConfirm(p,title,done){
  if(p===1){done(true);return}
  const body=showResolution(title,[]);
  for(const [label,value] of [["使う",true],["使わない",false]])
    deckButton(body,label,()=>{closeResolution();done(value)});
}
function stellaMove(board,from,card,to,position="top"){
  const index=board[from].findIndex(entry=>entry.uid===card.uid);
  return index<0?null:botMove(board,from,index,to,position);
}
function stellaDiscard(p,done,onlyCx=false){
  const board=players[p];
  const candidates=board.hand.filter(card=>!onlyCx||card.cx);
  const choices=p===1&&candidates.some(card=>card.id.startsWith("PRS/"))?personaDiscardOrder(p,candidates):candidates;
  stellaChoose(p,"控え室に置く手札を選ぶ",choices,card=>{
    if(card)stellaMove(board,"hand",card,"waiting");
    done(card);
  });
}
function stellaSalvage(p,test,done){
  const board=players[p];
  stellaChoose(p,"控え室から手札に戻すカードを選ぶ",autoRuleBotOrderOpening(p,board.waiting.filter(test)),card=>{
    if(card)stellaMove(board,"waiting",card,"hand");
    done();
  });
}
function stellaShow(p,title,cards,done){
  if(!cards.length){done();return}
  if(isAutoRules())autoRuleLog(title+"："+cards.map(stellaName).join("、"));
  if(p===1){done();return}
  const body=showResolution(title,cards);
  deckButton(body,"確認して進む",()=>{closeResolution();done()});
}
function stellaRevealTop(p,done){
  resolveBoardRules(p,()=>{
    const top=players[p].deck.at(-1);
    stellaShow(p,"山札の上を公開",top?[top]:[],()=>done(top));
  });
}
function stellaLookAndTake(p,max,filter,stockSecond,done,prefer,{reveal=true}={}){
  const board=players[p];
  botLookUpTo(p,max,viewed=>{
    const candidates=autoRuleBotOrderOpening(p,viewed.filter(filter));
    if(p===1&&prefer)candidates.sort((a,b)=>Number(prefer(b))-Number(prefer(a)));
    stellaChoose(p,"手札に加えるカード",candidates,hand=>{
      function finish(stock){
        function move(){
          for(const card of viewed)stellaMove(board,"deck",card,card===hand?"hand":card===stock?"stock":"waiting");
          resolveBoardRules(p,()=>done(Boolean(hand)));
        }
        if(reveal)stellaShow(p,"選んだカードを公開",[hand,stock].filter(Boolean),move);
        else move();
      }
      if(stockSecond&&hand)stellaChoose(p,"ストックに置くカード",candidates.filter(card=>card!==hand),finish,{optional:true,shown:viewed});
      else finish(null);
    },{optional:true,shown:viewed});
  });
}

function stellaT03(p,source,done){
  autoRuleAddTurnStat(source,"power",2000);
  (source.gainedAbilities??=[]).push("STS/W140-T03:loot");
  done();
}
function stellaT03Attack(p,source,done){
  if(!source.gainedAbilities?.includes("STS/W140-T03:loot")){done();return}
  stellaCharacterConsole(p,done);
}
function stellaCharacterConsole(p,done){
  stellaRevealTop(p,top=>{
    if(!top||!stellaAlly(top)){done();return}
    stellaMove(players[p],"deck",top,"hand");
    resolveBoardRules(p,()=>stellaDiscard(p,done));
  });
}
function stellaT03Retreat(p,source,done){
  const board=players[p];
  stellaChoose(p,"レストする他のキャラを選ぶ",stellaStage(p).filter(card=>card.uid!==source.uid&&stellaAlly(card)),target=>{
    if(!target){done();return}
    target.orientation=90;
    const from=botSlots.find(slot=>board[slot].includes(target));
    const destinations=["back0","back1"].filter(slot=>!board[slot].length);
    function move(slot){stellaMove(board,from,target,slot);done()}
    if(!destinations.length||!oshiCanMove(target)){done();return}
    if(p===1||destinations.length===1){move(destinations[0]);return}
    const body=showResolution("空いている後列を選ぶ",[target]);
    for(const slot of destinations)deckButton(body,labels[slot],()=>{closeResolution();move(slot)});
  });
}
function stellaReis(p,source,done){
  const board=players[p],others=stellaStage(p).filter(card=>card.uid!==source.uid);
  const sacrifices=p===1?others.filter(card=>
    ["back0","back1"].some(slot=>board[slot].includes(card))||
    botSlots.slice(0,3).some(slot=>board[slot].some(entry=>entry.uid!==card.uid&&entry.orientation===0))):others;
  if(!sacrifices.length||!board.hand.some(card=>card.cx)){done();return}
  stellaChoose(p,"使うなら、控え室に置く手札のCXを選ぶ",board.hand.filter(card=>card.cx),cx=>{
    if(!cx){done();return}
    function pay(card){
      if(!card){done();return}
      stellaMove(board,"hand",cx,"waiting");
      stellaMove(board,botSlots.find(slot=>board[slot].includes(card)),card,"waiting");
      const eligible=board.waiting.filter(entry=>entry.cx);
      if(eligible.length===1){stellaMove(board,"waiting",eligible[0],"hand");done();return}
      stellaSalvage(p,entry=>entry.cx,done);
    }
    stellaChoose(p,"続けて、控え室に置く舞台のキャラを選ぶ",sacrifices,pay,{optional:true});
  },{optional:true});
}
function stellaShimiao(p,source,done){
  stellaLookAndTake(p,3,card=>{
    const def=botDefinition(card);
    return def?.type==="event"||def?.type==="character"&&def.keywords?.includes("回想");
  },false,added=>{if(added)stellaDiscard(p,done);else done()});
}
function stellaFreesia(p,source,done){
  if(!players[p].hand.length){done();return}
  stellaConfirm(p,"手札1枚を控え室に置いて山札の上を公開する？",use=>{
    if(!use){done();return}
    stellaDiscard(p,()=>stellaRevealTop(p,top=>{
      const level=top?.cx?0:botDefinition(top)?.stats?.level;
      if(level==null){done();return}
      stellaSalvage(p,card=>stellaAlly(card)&&(botDefinition(card).stats.level??Infinity)<=level,done);
    }));
  });
}
function stellaTeresa(p,source,done){
  const board=players[p],slot=botSlots.find(zone=>board[zone].includes(source));
  if(!slot||source.orientation!==0||!board.hand.length){done();return}
  stellaConfirm(p,"手札1枚とスタンドのテレサを控え室に置いて使う？",use=>{
    if(!use){done();return}
    stellaDiscard(p,()=>{
      stellaMove(board,slot,source,"waiting");
      stellaSalvage(p,card=>botDefinition(card)?.type==="character"&&botDefinition(card).stats.level>=1,()=>{
        const markers=botSlots.flatMap(zone=>board[zone]).reduce((sum,card)=>sum+(card.markers?.length??0),0);
        if(markers+board.memory.length>2){done();return}
        stellaChoose(p,"思い出に置くテレサ",board.waiting.filter(card=>stellaIs(card,"077")),card=>{
          if(card)stellaMove(board,"waiting",card,"memory");
          done();
        },{optional:true});
      });
    });
  });
}
function stellaVerge(p,done){
  const board=players[p];
  const stage=stellaStage(p);
  const back=["back0","back1"].flatMap(slot=>board[slot]).filter(card=>card.faceUp);
  const candidates=p===1?(back.length?back:stage.length>1?stage:[]):stage;
  stellaChoose(p,"ヴェルジュ・控え室に置く舞台のキャラ",candidates,card=>{
    if(!card){done("memory");return}
    stellaMove(board,botSlots.find(slot=>board[slot].includes(card)),card,"waiting");
    stellaLookAndTake(p,4,entry=>stellaAlly(entry)||botDefinition(entry)?.type==="event",true,()=>done("memory"));
  },{optional:true});
}
function stellaMemoryActions(p){
  const board=players[p];
  if(!board.hand.some(card=>card.cx))return [];
  return board.memory.filter(card=>stellaIs(card,"030")).map(card=>({
    label:stellaName(card)+"・記憶でキャラを回収",
    run:done=>{
      if(!board.hand.some(entry=>entry.cx)){done();return}
      stellaConfirm(p,"記憶・手札のCX1枚を控え室に置いてキャラを回収する？",use=>{
        if(use)stellaDiscard(p,()=>stellaSalvage(p,stellaAlly,done),true);
        else done();
      });
    }
  }));
}
function stellaStageSlot(board,card){
  return botSlots.find(slot=>board[slot].some(entry=>entry.uid===card.uid));
}
function stellaDiscardForAbility(p,done){
  const board=players[p];
  stellaChoose(p,"コストにする手札を選ぶ",board.hand,card=>{
    if(card)stellaMove(board,"hand",card,"waiting");
    done(card);
  },{optional:true,shown:board.hand});
}
function stellaShiaRecover(p,source,done){
  const board=players[p];
  const character=card=>botDefinition(card)?.type==="character";
  if(!board.stock.length||!board.hand.length||
    !(board.waiting.some(character)||character(board.stock.at(-1))||board.hand.some(character))){
    done();return;
  }
  stellaChoose(p,"シア・1ストックと手札1枚でキャラを回収",board.hand,discarded=>{
    if(!discarded){done();return}
    autoRulePay(p,1);
    stellaMove(board,"hand",discarded,"waiting");
    stellaSalvage(p,character,done);
  },{optional:true});
}
function stellaOtohaBackup(p,source,done,{attacker,defender}){
  const board=players[p];
  const allies=stellaStage(p).filter(stellaAlly);
  const enemies=stellaStage(1-p).filter(card=>botDefinition(card)?.type==="character"&&
    !botDefinition(card).keywords?.includes("相手の効果に選ばれない"));
  if(!board.stock.length||!allies.length||!enemies.length){done();return}
  function pay(ally){
    if(!ally){done();return}
    autoRulePay(p,1);
    stellaMove(board,stellaStageSlot(board,ally),ally,"waiting");
    stellaChoose(p,"オトハ・ソウルを－1する相手キャラ",p===1?[attacker]:enemies,target=>{
      autoRuleAddTurnStat(target,"soul",-1);
      done();
    });
  }
  if(p===1){
    const sacrifice=allies.find(card=>card!==defender&&stellaStageSlot(board,card).startsWith("back"))??
      allies.find(card=>card!==defender&&botDefinition(card).stats.power<=1000);
    pay(enemies.includes(attacker)&&botStats(1-p,attacker).soul>0?sacrifice:null);
    return;
  }
  stellaChoose(p,"オトハ・1ストックと舞台のキャラ1枚を支払う",allies,pay,{optional:true});
}
function stellaKohakuDeploy(p,source,done){
  const board=players[p];
  const eligible=card=>stellaAlly(card)&&botDefinition(card)?.type==="character"&&botEffectCard(card).level<=0;
  if(p===1&&!board.waiting.some(eligible)&&!board.hand.some(eligible)){done();return}
  stellaDiscardForAbility(p,discarded=>{
    if(!discarded){done();return}
    const targets=board.waiting.filter(eligible);
    stellaChoose(p,"控え室から登場させるキャラ",targets,target=>{
      if(!target){done();return}
      function place(slot){
        if(board[slot].length)botMove(board,slot,board[slot].length-1,"waiting");
        const entrant=stellaMove(board,"waiting",target,slot);
        botStageEntry(p,entrant,"waiting",()=>resolveBoardRules(p,done));
      }
      if(p===1){place(botSlots.find(slot=>!board[slot].length)??"front0");return}
      const body=showResolution("登場させる枠を選ぶ",[target],effectChoiceImageUrl);
      for(const slot of botSlots){
        const current=board[slot].at(-1);
        deckButton(body,labels[slot]+(current?"（"+stellaName(current)+"を控え室へ）":""),()=>{
          closeResolution();place(slot);
        });
      }
    },{shown:targets});
  });
}
function stellaKohakuSwap(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||!board.stock.length||!oshiCanMove(source)){done();return}
  const targets=stellaStage(p).filter(card=>card.uid!==source.uid&&stellaAlly(card)&&oshiCanMove(card));
  function swap(target){
    if(!target){done();return}
    const other=stellaStageSlot(board,target);
    autoRulePay(p,1);
    source.orientation=target.orientation=0;
    [board[slot],board[other]]=[board[other],board[slot]];
    done();
  }
  if(p===1){
    const opposing=slot.startsWith("front")?players[1-p][autoRuleOpposite(slot)].at(-1):null;
    const threat=opposing?botStats(1-p,opposing).power??0:0;
    const currentPower=botStats(p,source).power??0;
    const upgrade=opposing&&threat>=currentPower&&targets.find(card=>
      stellaStageSlot(board,card).startsWith("back")&&(botStats(p,card).power??0)>threat);
    swap(upgrade);
    return;
  }
  stellaChoose(p,"1ストック：コハクと入れ替えるキャラ",targets,swap,{optional:true,shown:targets});
}
function stellaLaarPrepare(p,source,done){
  if(!stellaStageSlot(players[p],source)||!stellaStage(p).every(stellaAlly)){done();return}
  stellaConfirm(p,"ラール・山札の上から1枚を控え室に置く？",use=>{
    if(!use){done();return}
    botRevealTop(p,card=>{
      card.faceUp=true;
      players[p].waiting.push(card);
      const definition=botDefinition(card);
      if(definition?.type==="character"&&botEffectCard(card).level<=2)(source.gainedAbilities??=[]).push("laar-retreat");
      autoRuleLog("ラール・"+stellaName(card)+"を控え室へ");
    },done);
  });
}
function stellaLaarRetreat(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||!source.gainedAbilities?.includes("laar-retreat")){done();return}
  stellaConfirm(p,"ラールを手札に戻す？",use=>{
    if(use)stellaMove(board,slot,source,"hand");
    done();
  });
}
function stellaCoronisStock(p,source,done){
  const board=players[p];
  stellaRevealTop(p,top=>{
    const slot=stellaStageSlot(board,source);
    if(slot&&top&&botDefinition(top)?.type==="character"&&botEffectCard(top).level<=0){
      stellaMove(board,slot,source,"stock");
    }
    done();
  });
}
function stellaCoronisReveal(p,source,done){
  const board=players[p];
  if(!board.stock.length){done();return}
  const targets=stellaStage(p).filter(card=>card.uid!==source.uid&&stellaAlly(card));
  stellaChoose(p,"1ストック：控え室に置く他のキャラ",targets,target=>{
    if(!target){done();return}
    autoRulePay(p,1);
    stellaMove(board,stellaStageSlot(board,target),target,"waiting");
    function reveal(left){
      if(!left||board.level.length>=4){done();return}
      stellaRevealTop(p,top=>{
        if(!top||board.level.length>=4){done();return}
        const type=botDefinition(top)?.type;
        if(type==="event"||type==="character"&&stellaAlly(top)){
          stellaMove(board,"deck",top,"hand");
          resolveBoardRules(p,()=>reveal(left-1));
        }else reveal(left-1);
      });
    }
    reveal(2);
  },{optional:true,shown:targets});
}
function stellaFirenHoliday(p,source,done){
  const board=players[p],milled=[];
  stellaDiscardForAbility(p,discarded=>{
    if(!discarded){done();return}
    function finish(){
      if(board.level.length>=4){done();return}
      const level=milled.reduce((sum,card)=>sum+(card.cx?0:botEffectCard(card).level??0),0);
      const candidates=board.waiting.filter(card=>botDefinition(card)?.type==="character"&&stellaAlly(card)&&botEffectCard(card).level<=level);
      stellaChoose(p,"控え室からLv"+level+"以下のキャラを回収",candidates,target=>{
        if(target)stellaMove(board,"waiting",target,"hand");
        if(!milled.some(card=>card.cx)){done();return}
        stellaConfirm(p,"フィレン・山札の上1枚をストックに置く？",use=>{
          if(!use){done();return}
          botRevealTop(p,card=>{card.faceUp=false;board.stock.push(card)},done);
        });
      },{optional:true,shown:candidates});
    }
    function mill(left){
      if(!left||board.level.length>=4){finish();return}
      botRevealTop(p,card=>{
        card.faceUp=true;board.waiting.push(card);milled.push(card);
      },found=>{if(found)mill(left-1);else finish()});
    }
    mill(2);
  });
}
const stellaAllyOrEvent=card=>stellaAlly(card)||botDefinition(card)?.type==="event";
const stellaOthers=(p,source)=>stellaStage(p).filter(card=>card.uid!==source.uid&&stellaAlly(card)).length;
const stellaHasMarker=card=>Boolean(card.markers?.length);

function stellaLookAndTakeSeveral(p,max,limit,done){
  const board=players[p];
  botLookUpTo(p,max,viewed=>{
    const candidates=autoRuleBotOrderOpening(p,viewed.filter(stellaAlly)),picked=[];
    function finish(){
      stellaShow(p,"選んだカードを公開",picked,()=>{
        for(const card of viewed)stellaMove(board,"deck",card,picked.includes(card)?"hand":"waiting");
        resolveBoardRules(p,done);
      });
    }
    function choose(){
      if(picked.length>=limit){finish();return}
      stellaChoose(p,"手札に加えるカード（残り"+(limit-picked.length)+"枚まで）",
        candidates.filter(card=>!picked.includes(card)),card=>{
          if(!card){finish();return}
          picked.push(card);
          choose();
        },{optional:true,shown:viewed.filter(card=>!picked.includes(card))});
    }
    choose();
  });
}

function stellaTrialAyameExit(p,source,done){
  const board=players[p];
  if(!board.stock.length||(!board.deck.length&&!board.waiting.length)){done();return}
  if(p===1&&board.level.length===3&&board.clock.length>=6){done();return}
  stellaConfirm(p,"巡遊者 アヤメ・1ストックを払い、山札の上1枚をクロックに置く？",use=>{
    if(!use){done();return}
    autoRulePay(p,1);
    botRevealTop(p,top=>{
      top.faceUp=true;
      board.clock.push(top);
      recordBotMovement(p,top,"deck","clock");
    },found=>{
      if(!found||board.level.length>=4){done();return}
      stellaLookAndTakeSeveral(p,2,2,done);
    });
  });
}

function stellaPayCombo(p,title,cost,filter,apply,done){
  const board=players[p];
  const candidates=board.hand.filter(filter);
  if(board.stock.length<cost||!candidates.length){done();return}
  if(p===1){
    candidates.sort((a,b)=>Number(Boolean(b.cx))-Number(Boolean(a.cx))||
      (botEffectCard(b).level??0)-(botEffectCard(a).level??0));
    if(candidates.some(card=>card.id.startsWith("PRS/")))candidates.splice(0,candidates.length,...personaDiscardOrder(p,candidates));
  }
  stellaChoose(p,title+"・"+(cost?cost+"ストックと":"")+"控え室に置く手札",candidates,card=>{
    if(!card){done();return}
    autoRulePay(p,cost);
    stellaMove(board,"hand",card,"waiting");
    apply();
  },{optional:true});
}

function stellaHealOnPlay(p,source,done){
  const board=players[p];
  if(stellaIs(source,"T18"))autoRuleAddTurnStat(source,"power",1500);
  const top=board.clock.at(-1);
  if(!top){done();return}
  stellaConfirm(p,"クロックの一番上を控え室に置く？",use=>{
    if(use)stellaMove(board,"clock",top,"waiting");
    done();
  });
}

function stellaMistyCombo(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  stellaConfirm(p,"ミスティを手札に戻して控え室のキャラをストックに置く？",use=>{
    if(!use){done();return}
    stellaMove(board,slot,source,"hand");
    stellaChoose(p,"ストックに置くキャラ",board.waiting.filter(stellaAlly),card=>{
      if(card)stellaMove(board,"waiting",card,"stock");
      done();
    });
  });
}

function stellaSeinaSplit(p,source,done,context){
  if((botStats(p,source).soul??0)>4){done();return}
  stellaPayCombo(p,"通常ダメージをソウルの回数の1点に分ける",3,card=>stellaIs(card,"028"),()=>{
    context.splitAttackDamage?.();
    done();
  },done);
}

function stellaFuyukaCombo(p,source,done){
  const target=1-p,level=players[target].level.length;
  if(level<2){done();return}
  const damage=level>=3?3:2;
  stellaPayCombo(p,"相手に"+damage+"ダメージ",damage===3?1:0,()=>true,
    ()=>botAbilityDamage(target,damage,done,source),done);
}

function stellaShiaStand(p,source,done){
  if(stellaHasMarker(source))source.orientation=0;
  done();
}

function stellaKohakuMill(p,source,done){
  const board=players[p];
  function mill(remaining){
    if(!remaining||board.level.length>=4){done();return}
    stellaConfirm(p,"山札の上1枚を控え室に置く？",use=>{
      if(!use){done();return}
      let revealed;
      botRevealTop(p,card=>{
        revealed=card;
        card.faceUp=true;
        board.waiting.push(card);
        recordBotMovement(p,card,"deck","waiting");
      },found=>{
        if(!found){done();return}
        stellaShow(p,"控え室に置いたカード",[revealed],()=>{
          if(!stellaAllyOrEvent(revealed)||!stellaMove(board,"waiting",revealed,"hand")){done();return}
          mill(remaining-1);
        });
      });
    });
  }
  mill(2);
}

function stellaNazunaCombo(p,source,done){
  const board=players[p];
  stellaRevealTop(p,top=>{
    if(!top){done();return}
    const level=top.cx?0:botEffectCard(top).level;
    const candidates=autoRuleBotOrderOpening(p,board.waiting.filter(card=>
      botDefinition(card)?.type==="character"&&botEffectCard(card).level<=level));
    stellaChoose(p,"控え室から手札に戻すキャラ（Lv"+level+"以下）",candidates,card=>{
      if(card)stellaMove(board,"waiting",card,"hand");
      if(level!==0||!stellaHasMarker(source)){done();return}
      stellaConfirm(p,"公開した山札の上1枚をストックに置く？",use=>{
        if(use)stellaMove(board,"deck",top,"stock");
        resolveBoardRules(p,done);
      });
    },{optional:true});
  });
}

function stellaChitoseCombo(p,source,done){
  if(!stellaHasMarker(source)){done();return}
  const board=players[p],target=1-p,rival=players[target];
  const blue=card=>botDefinition(card)?.color==="青";
  const count=Math.max(0,rival.waiting.filter(card=>card.cx).length-2);
  const options=[];
  if(board.stock.length>=1&&board.hand.length)options.push({
    label:"1ストックと手札1枚で3ダメージ",
    run:()=>stellaPayCombo(p,"相手に3ダメージ",1,()=>true,()=>botAbilityDamage(target,3,done,source),done)
  });
  if(board.stock.length>=3&&board.hand.some(blue))options.push({
    label:"3ストックと青の手札1枚で1ダメージ×"+count,
    run:()=>stellaPayCombo(p,"相手に1ダメージ×"+count,3,blue,()=>{
      function repeat(left){
        if(!left||rival.level.length>=4){done();return}
        botAbilityDamage(target,1,()=>repeat(left-1),source);
      }
      repeat(count);
    },done)
  });
  if(!options.length){done();return}
  if(p===1){(count>=3?options.at(-1):options[0]).run();return}
  const body=showResolution("チトセ・CXコンボ",[]);
  for(const option of options)deckButton(body,option.label,()=>{closeResolution();option.run()});
  deckButton(body,"使わない",()=>{closeResolution();done()});
}

function stellaAyameCombo(p,source,done){
  stellaRevealTop(p,top=>{
    if(!top){done();return}
    stellaLookAndTakeSeveral(p,4,botTriggerIcons(p,top).includes("ソウル")?2:1,done);
  });
}

function stellaReverseActions(p,source,target){
  return (stellaIs(source,"095")||stellaIs(source,"042"))?botTriggeredActions(p,source,"on_battle_opponent_reverse",{opposingUid:target.uid}):[];
}

function stellaCalmCx(p,source,done){
  const board=players[p];
  stellaChoose(p,"穏やかな時間・ストックに置くLv1以下のキャラ",board.waiting.filter(card=>
    botDefinition(card)?.type==="character"&&botEffectCard(card).level<=1),card=>{
    if(card)stellaMove(board,"waiting",card,"stock");
    for(const ally of stellaStage(p))autoRuleAddTurnStat(ally,"soul",1);
    done();
  },{optional:true});
}

function stellaFreesiaCombo(p,source,done){
  if(!stellaHasMarker(source)){done();return}
  const board=players[p],cx=board.cx.find(card=>stellaIs(card,"100"));
  if(!cx){done();return}
  stellaConfirm(p,"CXを控え室に置いて山札を4枚まで見る？",use=>{
    if(!use){done();return}
    stellaMove(board,"cx",cx,"waiting");
    stellaLookAndTakeSeveral(p,4,4,done);
  });
}

function stellaTrialKohakuCombo(p,source,done){
  if(!stellaHasMarker(source)){done();return}
  const target=1-p;
  stellaPayCombo(p,"相手に2ダメージ",1,stellaAlly,()=>{
    botAbilityDamage(target,2,result=>{
      if(result.cancelled||!result.cards.length||players[target].level.length>=4){done();return}
      stellaConfirm(p,"相手の山札の上1枚をクロックに置く？",use=>{
        if(!use){done();return}
        botRevealTop(target,card=>{
          card.faceUp=true;
          players[target].clock.push(card);
          recordBotMovement(target,card,"deck","clock");
        },done);
      });
    },source);
  },done);
}

const stellaMemoryTotal=p=>players[p].memory.length+
  botSlots.flatMap(slot=>players[p][slot]).reduce((count,card)=>count+(card.markers?.length??0),0);
const stellaRecallCard=card=>Boolean(botMarkerAbility(card,"own_character_enter_stage"));
const stellaLevel=card=>(botEffectCard(card).level??0)+oshiLevelBonus(card)+Number(sfnActive(card,"purpleRebellionLevel"));
const stellaCanTarget=card=>botDefinition(card)?.type==="character"&&
  !players.some((board,p)=>navelProtectedMeryl(p,card)&&stellaStageSlot(board,card))&&
  !botDefinition(card).keywords?.includes("相手の効果に選ばれない")&&!sfnActive(card,"masterPower")&&!sfnActive(card,"oshiAiProtect");

function stellaPlace(p,from,card,done,{placed,optional=false}={}){
  const board=players[p];
  function place(zone){
    if(!board[from].some(entry=>entry.uid===card.uid)){done();return}
    const occupant=board[zone].at(-1);
    if(occupant)stellaMove(board,zone,occupant,"waiting");
    const entrant=stellaMove(board,from,card,zone);
    if(!entrant){done();return}
    placed?.(entrant);
    botStageEntry(p,entrant,from,()=>autoRuleResolveWaiting(done));
  }
  if(p===1){place(botSlots.find(zone=>!board[zone].length)??"back0");return}
  const body=showResolution("舞台に置く枠を選ぶ",[card]);
  for(const zone of botSlots)deckButton(body,labels[zone]+(board[zone].length?"・入れ替え":""),()=>{
    closeResolution();place(zone);
  });
  if(optional)deckButton(body,"置かない",()=>{closeResolution();done()});
}

function stellaChoiceCount(p,title,max,done){
  if(p===1||!max){done(max);return}
  const body=showResolution(title,[]);
  for(let n=0;n<=max;n++)deckButton(body,n+"枚",()=>{closeResolution();done(n)});
}

function stellaDraw(p,count,done){
  const board=players[p];
  function next(left){
    if(!left||board.level.length>=4){done();return}
    botRevealTop(p,card=>{card.faceUp=true;board.hand.push(card)},found=>next(found?left-1:0),{draw:true});
  }
  next(count);
}

function stellaMillChoice(p,source,done){
  if(stellaIs(source,"011")&&!stellaStage(p).some(stellaAlly)){done();return}
  function mill(target){frierenMill(target,3,false,()=>done())}
  if(p===1){mill(p);return}
  const body=showResolution(stellaName(source)+"・どちらの山札を3枚控え室に置く？",[]);
  for(const [label,target] of [["自分の山札",p],["相手の山札",1-p]])deckButton(body,label,()=>{
    closeResolution();mill(target);
  });
}

function stellaAllyPower(p,done,amount,filter=stellaAlly){
  stellaChoose(p,"パワー＋"+amount+"を与えるキャラ",stellaStage(p).filter(filter),card=>{
    if(card)autoRuleAddTurnStat(card,"power",amount);
    done();
  });
}

function stellaKanaEntry(p,source,done){
  stellaPayCombo(p,"山札を並べ替えて控え室のキャラを回収",1,()=>true,
    ()=>autoRuleReorderTop(p,()=>stellaSalvage(p,stellaAlly,done),true),done);
}
function stellaKanaStock(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  stellaConfirm(p,"カナーチェをストックに置く？",use=>{
    if(use)stellaMove(board,slot,source,"stock");
    done();
  });
}
function stellaSeinaLoot(p,source,done){
  stellaLookAndTake(p,3,card=>card.cx&&botTriggerIcons(p,card).filter(icon=>icon==="ソウル").length===2,
    false,took=>took?stellaDiscard(p,()=>done()):done());
}
function stellaNanohaDeploy(p,source,done){
  const board=players[p];
  if(!board.stock.length){done();return}
  stellaConfirm(p,"1ストックで控え室のコスト0以下のキャラを登場させる？",use=>{
    if(!use){done();return}
    autoRulePay(p,1);
    function attach(){
      const host=stellaStage(p).find(card=>card.uid===source.uid);
      if(!host){done();return}
      stellaChoose(p,"表向きマーカーにするナノハ",board.waiting.filter(card=>stellaIs(card,"017")),card=>{
        if(card){
          board.waiting.splice(board.waiting.indexOf(card),1);
          (host.markers??=[]).push({card,faceUp:true});
        }
        done();
      },{optional:true});
    }
    const candidates=board.waiting.filter(card=>stellaAlly(card)&&botDefinition(card).stats.cost<=0);
    if(p===1)candidates.sort((a,b)=>Number(stellaIs(a,"017"))-Number(stellaIs(b,"017")));
    stellaChoose(p,"控え室から出すキャラ",candidates,card=>{
      if(!card){attach();return}
      stellaPlace(p,"waiting",card,attach,{placed:entrant=>{entrant.stellaTemporaryTurn=match.turn.number}});
    },{optional:true});
  });
}
function stellaEndActions(p){
  const board=players[p];
  return stellaStage(p).filter(card=>card.stellaTemporaryTurn===match.turn.number).map(card=>({
    label:stellaName(card)+"・ターン終了時に控え室へ",
    run:next=>{
      const slot=stellaStageSlot(board,card),live=slot&&board[slot].find(entry=>entry.uid===card.uid);
      if(live?.stellaTemporaryTurn===match.turn.number)stellaMove(board,slot,live,"waiting");
      autoRuleResolveWaiting(next);
    }
  }));
}
function stellaCaramelStock(p,source,done){
  const live=stellaStage(p).find(card=>card.uid===source.uid);
  if(!stellaHasMarker(live??{})){done();return}
  stellaStockFromWaiting(p,source,done);
}
function stellaChisiaPermit(p,source,done){
  if(match.turn.phase!=="main"){done();return}
  const board=players[p];
  stellaPayCombo(p,"控え室からプレイするために手札を捨てる",0,card=>stellaLevel(card)>=1,()=>{
    stellaChoose(p,"このメインフェイズ中に控え室からプレイできるキャラ",board.waiting.filter(card=>
      stellaAlly(card)&&stellaLevel(card)<=board.level.length),card=>{
      if(card)(match.bot.stellaWaitingPlays??=[]).push({p,uid:card.uid,turn:match.turn.number});
      done();
    });
  },done);
}
function stellaWaitingPlays(p){
  if(match.turn.phase!=="main"||match.turn.player!==p)return [];
  const board=players[p];
  return board.waiting.filter(card=>match.bot.stellaWaitingPlays?.some(entry=>
    entry.p===p&&entry.uid===card.uid&&entry.turn===match.turn.number)&&
    !autoRuleLegalPlay(p,card,"main","character",{ignoreColor:true}));
}
function stellaPlayWaiting(p,done){
  const board=players[p];
  stellaChoose(p,"控え室からプレイするキャラ",stellaWaitingPlays(p),card=>{
    if(!card){done();return}
    stellaPlace(p,"waiting",card,done,{optional:true,placed:entrant=>{
      autoRulePay(p,autoRulePlayCost(p,botDefinition(entrant)));
      autoRuleLog(stellaName(card)+"を控え室からプレイ");
    }});
  },{optional:true});
}
function stellaJinglinReverse(p,source,done){
  const board=players[p];
  if(source.stellaEntryTurn!==match.turn.number||!board.stock.length){done();return}
  const allies=stellaStage(p).filter(card=>card.uid!==source.uid&&card.orientation===0&&stellaAlly(card));
  function look(){
    autoRulePay(p,1);
    stellaLookAndTake(p,4,stellaAlly,false,done);
  }
  function salvage(){
    stellaChoose(p,"レストするキャラ",allies,card=>{
      if(!card){done();return}
      card.orientation=90;
      autoRulePay(p,1);
      stellaSalvage(p,stellaAlly,done);
    },{optional:true});
  }
  if(p===1){(allies.some(card=>stellaStageSlot(board,card).startsWith("back"))&&board.waiting.some(stellaAlly)?salvage:look)();return}
  const body=showResolution("ジンリン・1ストックで使う効果を選ぶ",[]);
  deckButton(body,"山札を4枚まで見る",()=>{closeResolution();look()});
  if(allies.length)deckButton(body,"味方をレストして控え室から回収",()=>{closeResolution();salvage()});
  deckButton(body,"使わない",()=>{closeResolution();done()});
}
function stellaTiriaDraw(p,source,done){
  stellaConfirm(p,"2枚引いて手札を2枚控え室に置く？",use=>{
    if(!use){done();return}
    stellaDraw(p,2,()=>stellaDiscard(p,()=>stellaDiscard(p,()=>done())));
  });
}
function stellaTonaBlink(p,source,done){
  const target=1-p,rival=players[target];
  stellaChoose(p,"思い出を経由して舞台に戻す相手キャラ",stellaStage(target).filter(stellaCanTarget),card=>{
    if(!card){done();return}
    stellaMove(rival,stellaStageSlot(rival,card),card,"memory");
    stellaPlace(target,"memory",card,done);
  },{optional:true});
}
function stellaTonaSearch(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  stellaPayCombo(p,"トーナを控え室に置いてキャラを探す",0,()=>true,()=>{
    stellaMove(board,slot,source,"waiting");
    frierenSearch(p,"手札に加えるキャラ",stellaAlly,done);
  },done);
}
function stellaTeresaClock(p,source,done){
  const board=players[p];
  stellaMove(board,stellaStageSlot(board,source),source,"clock");
  resolveBoardRules(p,()=>players[p].level.length>=4?done():stellaLookAndTake(p,4,stellaAlly,false,done));
}
function stellaGrayStock(p,source,done){
  if(match.turn.number!==1||match.firstPlayer!==p){done();return}
  botRevealTop(p,card=>{card.faceUp=false;players[p].stock.push(card);recordBotMovement(p,card,"deck","stock")},done);
}
function stellaReisenRemove(p,source,done){
  stellaConfirm(p,"山札の上1枚を公開する？",use=>{
    if(!use){done();return}
    stellaRevealTop(p,top=>{
      if(!top||!stellaAlly(top)){done();return}
      const rival=players[1-p];
      const targets=botSlots.slice(0,3).flatMap(slot=>rival[slot]).filter(card=>
        stellaCanTarget(card)&&(botStats(1-p,card).power??Infinity)<=8000);
      stellaChoose(p,"控え室に置く相手前列のキャラ",targets,card=>{
        if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"waiting");
        done();
      });
    });
  });
}

function stellaRecallExit(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||stellaMemoryTotal(p)>1||stellaIs(source,"T16")&&source.stellaEntryTurn!==match.turn.number){done();return}
  stellaConfirm(p,stellaName(source)+"を思い出にする？",use=>{
    if(use)stellaMove(board,slot,source,"memory");
    done();
  });
}
function stellaRecallNanoha(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||stellaMemoryTotal(p)||!stellaStage(p).every(stellaAlly)){done();return}
  stellaPayCombo(p,"ナノハを思い出にしてキャラを回収",0,()=>true,()=>{
    stellaMove(board,slot,source,"memory");
    stellaSalvage(p,stellaAlly,done);
  },done);
}
function stellaRecallJinglin(p,source,done){
  if(stellaMemoryTotal(p)>2){done();return}
  frierenToMemory(p,"同名カードを思い出にする",card=>stellaIs(card,"047"),done);
}
function stellaToMemory(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||!board.stock.length||stellaIs(source,"050")&&board.level.length<2){done();return}
  autoRulePay(p,1);
  stellaMove(board,slot,source,"memory");
  if(stellaIs(source,"049")){stellaLookAndTake(p,3,stellaAlly,false,done);return}
  if(stellaIs(source,"050")){
    stellaChoose(p,"同じ枠に置く怪力無双 フユカ",board.hand.filter(card=>stellaIs(card,"037")),card=>{
      if(!card){done();return}
      const entrant=stellaMove(board,"hand",card,slot);
      botStageEntry(p,entrant,"effect",done);
    },{optional:true});
    return;
  }
  done();
}
function stellaRecallBoost(p,source,done){
  const board=players[p],key=source.uid+":stella-recall-boost";
  if(stellaMemoryTotal(p)>1||match.bot.uses[key]){done();return}
  const allies=stellaStage(p).filter(card=>stellaRecallCard(card)&&(p===0||card.uid!==source.uid));
  stellaChoose(p,"思い出にする回想キャラ",allies,card=>{
    if(card){
      match.bot.uses[key]=1;
      stellaMove(board,stellaStageSlot(board,card),card,"memory");
      if(stellaStageSlot(board,source))autoRuleAddTurnStat(source,"power",2500);
    }
    done();
  },{optional:true});
}
function stellaKanacheSalvage(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||!source.faceUp||source.orientation!==0){done();return}
  stellaMove(board,slot,source,"memory");
  const candidates=board.waiting.filter(card=>sfnCharacter(card)&&stellaAlly(card));
  if(candidates.length===1){
    stellaMove(board,"waiting",candidates[0],"hand");
    done();return;
  }
  stellaSalvage(p,card=>sfnCharacter(card)&&stellaAlly(card),done);
}
function stellaKanacheOrder(p,done){
  const deck=players[p].deck;
  const top=deck.at(-1);
  if(p===1||!top){done();return}
  function finish(seen=0,swap=false){
    closeResolution();
    if(swap){
      const i=deck.length-1;
      [deck[i],deck[i-1]]=[deck[i-1],deck[i]];
    }
    if(seen)autoRuleLog("山札上"+seen+"枚を確認"+(swap?"して入れ替え":""));
    done();
  }
  const start=showResolution("山札の上から2枚まで見る",[]);
  deckButton(start,"見ない",()=>finish());
  deckButton(start,"1枚見る",()=>{
    const first=showResolution("山札の一番上",[top],effectChoiceImageUrl);
    deckButton(first,"この順番にする",()=>finish(1));
    if(deck.length<2)return;
    deckButton(first,"次の1枚を見る",()=>{
      const order=showResolution("山札の上2枚（1番が一番上）",[top,deck.at(-2)],effectChoiceImageUrl);
      deckButton(order,"この順番にする",()=>finish(2));
      deckButton(order,"上下を入れ替える",()=>finish(2,true));
    });
  });
}
function stellaMarkerAttack(p,host,marker,done,context){
  if(stellaIs(marker,"024")){stellaKanacheOrder(p,done);return}
  if(stellaIs(marker,"046")){
    stellaConfirm(p,"1枚引いて手札を1枚控え室に置く？",use=>
      use?stellaDraw(p,1,()=>stellaDiscard(p,()=>done())):done());
    return;
  }
  if(stellaIs(marker,"078")){
    stellaChoose(p,"相手のイベントと助太刀を封じるキャラ",stellaStage(p),card=>{
      if(card)card.stellaCounterLock=match.turn.number;
      done();
    });
    return;
  }
  if(stellaIs(marker,"020")){
    const board=players[p];
    botLookUpTo(p,3,viewed=>{
      if(!viewed.length){done();return}
      stellaShow(p,"山札の上から公開",viewed,()=>stellaChoose(p,"手札に加えるキャラ",viewed.filter(stellaAlly),card=>{
        for(const entry of viewed)stellaMove(board,"deck",entry,entry===card?"hand":"waiting");
        resolveBoardRules(p,()=>stellaDiscard(p,()=>done()));
      },{optional:true,shown:viewed}));
    });
    return;
  }
  const stock=stellaIs(marker,"081")?1:2;
  if(players[p].stock.length<stock||stock===1&&(!context.setTriggerChecks||context.hasDoubleTrigger?.())){done();return}
  stellaConfirm(p,stock===1?"1ストックでトリガーチェックを2回にする？":"2ストックで相手に1ダメージ？",use=>{
    if(!use){done();return}
    autoRulePay(p,stock);
    if(stock===1){context.setTriggerChecks(2);done()}
    else botAbilityDamage(1-p,1,done,host);
  });
}

function stellaStockFromWaiting(p,source,done){
  const board=players[p];
  stellaChoose(p,"控え室からストックに置くキャラ",board.waiting.filter(stellaAlly),card=>{
    if(card)stellaMove(board,"waiting",card,"stock");
    done();
  },{optional:true});
}
function stellaReverseMoves(p,source,target,slot,sourceSlot){
  const moves=[];
  if(stellaIs(source,"012")&&match.turn.player===p&&stellaOthers(p,source)>=2){
    moves.push({owner:p,source,target,slot,clockTopSwap:true});
  }
  if(stellaIs(target,"074")&&stellaStage(1-p).every(stellaAlly)&&stellaLevel(source)<=0){
    moves.push({owner:1-p,source:target,target:source,slot:sourceSlot,zone:"deck",position:"bottom",optional:true,anyOrientation:true});
  }
  return moves;
}
function stellaCanActivate(p,card,ability){
  if(ability.id==="stella-to-memory")return players[p].stock.length>0&&(!stellaIs(card,"050")||players[p].level.length>=2);
  if(ability.id==="stella-tona-search")return players[p].hand.length>0;
  if(ability.id==="stella-recall-boost")return stellaMemoryTotal(p)<=1&&!match.bot.uses[card.uid+":stella-recall-boost"]&&
    stellaStage(p).some(stellaRecallCard);
  if(ability.id==="stella-teresa-rest")return card.orientation===0;
  return true;
}
function stellaBotMainAction(p,done){
  const board=players[p],stage=stellaStage(p);
  const rear=stage.filter(card=>stellaStageSlot(board,card).startsWith("back"));
  const source=rear.find(card=>stellaIs(card,"050")&&board.level.length>=2&&board.stock.length&&board.hand.some(entry=>stellaIs(entry,"037")))
    ?? rear.find(card=>stellaIs(card,"049")&&board.hand.length<=3&&board.stock.length&&board.deck.length)
    ?? rear.find(card=>["020","081"].some(n=>stellaIs(card,n))&&stellaMemoryTotal(p)<=1&&board.stock.length&&
      board.hand.some(entry=>!autoRuleLegalPlay(p,entry,"main","character")))
    ?? rear.find(card=>stellaIs(card,"072")&&board.hand.length>0&&board.hand.length<=3&&board.deck.some(stellaAlly))
    ?? rear.find(card=>stellaIs(card,"073")&&board.clock.length<=5&&board.hand.length<=3&&board.deck.length);
  if(!source)return false;
  const action=stellaIs(source,"072")?stellaTonaSearch:stellaIs(source,"073")?stellaTeresaClock:stellaToMemory;
  action(p,source,done);
  return true;
}

function stellaNazunaRecoversCx(card){
  const definition=botDefinition(card);
  return definition?.type==="character"&&definition.stats.level<=0;
}

function stellaNazunaOrder(p,source,done){
  if(p===0){frierenTopMove(p,p,false,done);return}
  resolveBoardRules(p,()=>{
    const board=players[p],top=board.deck.at(-1);
    if(top&&board.stock.length&&board.hand.length){
      const canRecoverCx=board.waiting.some(card=>card.cx);
      const canRecoverCharacter=board.waiting.some(stellaAlly);
      const preferCx=canRecoverCx&&(!canRecoverCharacter||!board.hand.some(card=>card.cx));
      const canRecoverPreferred=preferCx||canRecoverCharacter;
      if(canRecoverPreferred&&stellaNazunaRecoversCx(top)!==preferCx)botMove(board,"deck",board.deck.length-1,"deck","bottom");
    }
    done();
  });
}

function stellaNazunaRecover(p,source,done){
  stellaPayCombo(p,"山札の上を公開して控え室から回収",1,()=>true,()=>{
    stellaRevealTop(p,top=>{
      if(!top){done();return}
      const recoverCx=stellaNazunaRecoversCx(top);
      stellaSalvage(p,recoverCx?card=>card.cx:stellaAlly,done);
    });
  },done);
}

function stellaNanohaCx(p,source,done){
  if(!players[p].stock.length){done();return}
  stellaConfirm(p,"1ストックで山札を4枚まで見る？",use=>{
    if(!use){done();return}
    autoRulePay(p,1);
    stellaLookAndTake(p,4,stellaAlly,false,done);
  });
}

function stellaNanohaRetreat(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  const rear=["back0","back1"];
  const emptyRear=()=>rear.filter(zone=>!board[zone].length);
  const others=stellaStage(p).filter(card=>card.uid!==source.uid&&botDefinition(card)?.type==="character");
  function retreat(){
    const destinations=emptyRear();
    if(!destinations.length||!oshiCanMove(source)){done();return}
    function move(zone){
      stellaMove(board,slot,source,zone);
      done();
    }
    if(p===1||destinations.length===1){move(destinations[0]);return}
    const body=showResolution("移動先の後列を選ぶ",[source]);
    for(const zone of destinations)deckButton(body,labels[zone],()=>{closeResolution();move(zone)});
  }
  function payStock(){
    autoRulePay(p,1);
    retreat();
  }
  function sacrifice(card){
    stellaMove(board,stellaStageSlot(board,card),card,"waiting");
    retreat();
  }
  if(p===1){
    const threat=slot.startsWith("front")&&players[1-p][autoRuleOpposite(slot)].at(-1);
    if(!threat||!autoRuleReadyAttacker(threat)||!oshiCanMove(source)||
      (botStats(1-p,threat).power??0)<(botStats(p,source).power??0)){done();return}
    if(board.stock.length&&emptyRear().length){payStock();return}
    const expendable=others.find(card=>rear.includes(stellaStageSlot(board,card))&&card.orientation===180);
    if(expendable)sacrifice(expendable);
    else done();
    return;
  }
  if(!board.stock.length&&!others.length){done();return}
  const body=showResolution("巡遊者 ナノハ・後列へ移動するためのコスト",[source]);
  if(board.stock.length)deckButton(body,"1ストック払う",()=>{closeResolution();payStock()});
  if(others.length)deckButton(body,"他の舞台のキャラを控え室へ",()=>{
    closeResolution();
    stellaChoose(p,"控え室に置くキャラ",others,card=>card?sacrifice(card):done(),{optional:true});
  });
  deckButton(body,"使わない",()=>{closeResolution();done()});
}

const stellaActions={
  "stella-trial-ayame-power":(p,source,done)=>stellaAllyPower(p,done,1000,card=>botDefinition(card)?.type==="character"),
  "stella-trial-ayame-exit":stellaTrialAyameExit,
  "stella-nazuna-top-or-bottom":stellaNazunaOrder,"stella-nazuna-recover":stellaNazunaRecover,
  "stella-chitose-console":(p,source,done)=>stellaCharacterConsole(p,done),
  "stella-chitose-cycle":(p,source,done)=>stellaPayCombo(p,"対応特徴の手札1枚を捨てて1枚引く",0,stellaAlly,
    ()=>stellaDraw(p,1,done),done),
  "stella-nanoha-cx-look":stellaNanohaCx,"stella-nanoha-retreat":stellaNanohaRetreat,
  "stella-kana-entry":stellaKanaEntry,"stella-kana-stock":stellaKanaStock,
  "stella-seina-loot":stellaSeinaLoot,"stella-seina-loot-reverse":stellaSeinaLoot,"stella-nanoha-deploy":stellaNanohaDeploy,
  "stella-mill-choice":stellaMillChoice,"stella-caramel-stock":stellaCaramelStock,
  "stella-chisia-mill":(p,source,done)=>stellaChoiceCount(p,"山札の上を何枚控え室に置く？",2,n=>frierenMill(p,n,false,()=>done())),
  "stella-chisia-permit":stellaChisiaPermit,
  "stella-kashimira-power":(p,source,done)=>stellaAllyPower(p,done,1500),
  "stella-jinglin-reverse":stellaJinglinReverse,
  "stella-flora-attack":(p,source,done)=>{if(stellaOthers(p,source)>=2)autoRuleAddTurnStat(source,"power",2000);done()},
  "stella-flora-exit":(p,source,done)=>stellaPayCombo(p,"手札を捨てて山札を4枚まで見る",0,()=>true,
    ()=>stellaLookAndTake(p,4,card=>stellaLevel(card)>=1,false,done),done),
  "stella-tiria-draw":stellaTiriaDraw,"stella-tiria-stock":stellaStockFromWaiting,
  "stella-tona-blink":stellaTonaBlink,"stella-tona-search":stellaTonaSearch,
  "stella-teresa-clock":stellaTeresaClock,
  "stella-teresa-rest":(p,source,done)=>{source.orientation=90;stellaAllyPower(p,done,1500,()=>true)},
  "stella-gray-stock":stellaGrayStock,"stella-reisen-remove":stellaReisenRemove,
  "stella-reisen-power":(p,source,done)=>stellaAllyPower(p,done,3000),
  "stella-recall-exit":stellaRecallExit,"stella-recall-exit-reverse":stellaRecallExit,"stella-recall-nanoha":stellaRecallNanoha,
  "stella-recall-jinglin":stellaRecallJinglin,"stella-to-memory":stellaToMemory,
  "stella-td-minerva":(p,source,done)=>{autoRuleAddTurnStat(source,"power",5500);done()},
  "stella-recall-boost":stellaRecallBoost,
  "stella-recall-jinglin-salvage":(p,source,done)=>stellaPayCombo(p,"控え室からキャラを回収",1,()=>true,
    ()=>stellaSalvage(p,stellaAlly,()=>stellaAllyPower(p,done,1000,card=>card.uid!==source.uid&&stellaAlly(card))),done),
  "stella-recall-nazuna-salvage":(p,source,done)=>stellaPayCombo(p,"CXを捨ててキャラを回収",0,card=>card.cx,
    ()=>stellaSalvage(p,stellaAlly,done),done),

  "stella-standby-play":(p,source,done)=>oshiStandby(p,done),
  "stella-calm-play":stellaCalmCx,"stella-combo-heal":stellaHealOnPlay,
  "stella-misty-combo":stellaMistyCombo,"stella-seina-split":stellaSeinaSplit,
  "stella-minerva-combo":(p,source,done)=>stellaLookAndTake(p,6,stellaAllyOrEvent,false,done),
  "stella-fuyuka-combo":stellaFuyukaCombo,"stella-shia-combo":stellaShiaStand,
  "stella-kohaku-mill":stellaKohakuMill,"stella-nazuna-combo":stellaNazunaCombo,
  "stella-chitose-combo":stellaChitoseCombo,"stella-ayame-combo":stellaAyameCombo,
  "stella-freesia-combo":stellaFreesiaCombo,
  "stella-trial-seina-combo":(p,source,done)=>stellaLookAndTake(p,4,stellaAlly,false,done),
  "stella-trial-kohaku-combo":stellaTrialKohakuCombo,
  "shia-recover-entry":stellaShiaRecover,"shia-recover-leave":stellaShiaRecover,
  "otoha-backup-soul":stellaOtohaBackup,
  "kohaku-deploy":stellaKohakuDeploy,"kohaku-swap":stellaKohakuSwap,
  "laar-prepare":stellaLaarPrepare,
  "coronis-stock":stellaCoronisStock,"coronis-reveal":stellaCoronisReveal,
  "firen-holiday":stellaFirenHoliday,
  "t03-entry":stellaT03,"t03-attack":stellaT03Attack,"reis-cx":stellaReis,
  "shimiao-look":stellaShimiao,"freesia-reveal":stellaFreesia,"teresa-recall":stellaTeresa
};
function stellaPower(p,card){
  if(!botCatalog||!stellaStageSlot(players[p],card))return 0;
  const ownTurn=match.turn.player===p,other=stellaOthers(p,card);
  let power=0;
  if(stellaAlly(card)){
    power+=1500*botSlots.slice(0,3).filter(slot=>players[p][slot].some(source=>
      source.faceUp&&stellaIs(source,"037"))).length;
  }
  if(stellaIs(card,"036")&&stellaHasMarker(card))power+=4500;
  if(stellaIs(card,"084")&&other>=2)power+=4000;
  if(ownTurn){
    if(stellaAlly(card))for(const marker of card.markers??[]){
      if(!marker.faceUp)continue;
      if([ "015","049","082" ].some(n=>stellaIs(marker.card,n)))power+=1500;
      if([ "047","077" ].some(n=>stellaIs(marker.card,n)))power+=1000;
    }
    if(stellaIs(card,"010")&&stellaHasMarker(card))power+=3000;
    if(stellaIs(card,"044")&&stellaHasMarker(card))power+=8000;
    if(stellaIs(card,"042"))power+=2000;
    if(stellaIs(card,"012")&&other>=2){
      const slot=stellaStageSlot(players[p],card);
      const opponent=slot.startsWith("front")&&players[1-p][autoRuleOpposite(slot)].at(-1);
      power+=6000+(opponent?.faceUp&&botDefinition(opponent)?.color==="赤"?4000:0);
    }
    if(stellaIs(card,"051")||stellaIs(card,"059")&&other>=1)power+=3000;
    if(stellaIs(card,"069"))power+=2000;
    if(stellaIs(card,"095"))power+=1000*other;
    if(stellaIs(card,"T06")&&other>=2)power+=4000;
  }
  if(stellaStage(p).every(stellaAlly)){
    if(stellaIs(card,"071"))power+=3000;
    if(stellaIs(card,"068"))power+=ownTurn?500:1500;
  }
  return power;
}
