"use strict";

const sbyIs=(card,number)=>card?.id?.startsWith("SBY/")&&sameBotCardNumber(card.id,"SBY/"+number);
const sbyAlly=card=>{
  const definition=botDefinition(card);
  return definition?.type==="character"&&definition.traits?.includes("思春期");
};
const sbyChoiceCx=(p,card)=>card?.cx&&botTriggerIcons(p,card).includes("チョイス");
const sbyHasCx=(p,number)=>players[p].cx.some(card=>sbyIs(card,number));
const sbyAllies=p=>stellaStage(p).filter(sbyAlly);
const sbyHeal=(p,card,done)=>personaHeal(p,"クロックの一番上を控え室へ置く？",done);
const sbyOwnTurnBonus=(p,card)=>match.turn.player===p&&sbyIs(card,"W136-002")&&stellaStage(p).every(sbyAlly);

function sbyPower(p,card){
  const board=players[p],slot=stellaStageSlot(board,card);
  if(!slot)return 0;
  const supports={front0:["back0"],front1:["back0","back1"],front2:["back1"]}[slot]??[];
  const assist=sbyAlly(card)?supports.filter(zone=>board[zone].some(entry=>entry.faceUp&&sbyIs(entry,"W136-005"))).length*stellaLevel(card)*500:0;
  const rear=sbyIs(card,"W114-002")?sbyAllies(p).filter(entry=>entry!==card&&!sfnFront(p,entry)).length*1000:0;
  return assist+rear+(sbyOwnTurnBonus(p,card)?3000:0)+(sfnActive(card,"sbyStagePower")?2000:0);
}
function sbySalvage(p,filter,done,{optional=false}={}){
  const board=players[p];
  stellaChoose(p,"控え室から手札に戻すカード",autoRuleBotOrderOpening(p,board.waiting.filter(filter)),card=>{
    if(card)stellaMove(board,"waiting",card,"hand");
    done();
  },{optional});
}
function sbyLookCombo(p,done){
  const board=players[p],take=card=>sbyAlly(card)||sbyIs(card,"W136-021");
  botLookUpTo(p,3,viewed=>stellaChoose(p,"手札に加えるカード",autoRuleBotOrderOpening(p,viewed.filter(take)),chosen=>{
    stellaShow(p,"選んだカードを公開",chosen?[chosen]:[],()=>{
      if(chosen)stellaMove(board,"deck",chosen,"hand");
      const remaining=viewed.filter(card=>card!==chosen);
      sfnChooseMany(p,"山札の上に残す順番（上から）",remaining,2,keep=>{
        for(const card of remaining)if(!keep.includes(card))stellaMove(board,"deck",card,"waiting");
        for(const card of [...keep].reverse())stellaMove(board,"deck",card,"deck");
        resolveBoardRules(p,done);
      });
    });
  },{optional:true,shown:viewed}));
}
function sbyMaiMemory(p,card,done){
  const board=players[p],slot=stellaStageSlot(board,card);
  if(!slot||board.memory.length>1){done();return}
  stellaConfirm(p,"麻衣を思い出にする？",use=>{
    if(use)stellaMove(board,slot,card,"memory");
    done();
  });
}
function sbySacrifice(p,card){
  const board=players[p],slot=stellaStageSlot(board,card);
  return slot&&stellaMove(board,slot,card,"waiting");
}
function sbySwapNodoka(p,card,done){
  const board=players[p],slot=stellaStageSlot(board,card);
  if(!slot){done();return}
  stellaChoose(p,"コストで控え室に置く卯月",stellaStage(p).filter(c=>sbyIs(c,"W136-005")),cost=>{
    if(!cost){done();return}
    sfnPay(p,"コストで捨てる手札",0,1,()=>true,()=>{
      sbySacrifice(p,cost);
      stellaChoose(p,"同じ枠に出す卯月",board.waiting.filter(c=>sbyIs(c,"W136-008")),entry=>{
        if(!entry){done();return}
        stellaMove(board,slot,card,"waiting");
        stellaMove(board,"waiting",entry,slot);
        botStageEntry(p,entry,"waiting",()=>botDispatch(entry,"sby_swap_entry",done,p));
      });
    },done);
  },{optional:true});
}
function sbyReplaceStock(p,done){
  const rival=players[1-p],count=rival.stock.length;
  while(rival.stock.length)botMove(rival,"stock",rival.stock.length-1,"deck");
  shuffle(rival.deck);
  sfnStockTop(1-p,count,done);
}
function sbySong(p,done){
  const board=players[p];
  const searchName=card=>botDefinition(card)?.type==="character"&&/のどか|卯月/.test(stellaName(card));
  const searches=[
    ["「のどか」か「卯月」を手札へ",()=>frierenSearch(p,"山札からキャラを選ぶ",searchName,done)],
    ["チョイスのCXを手札へ",()=>frierenSearch(p,"山札からチョイスCXを選ぶ",card=>sbyChoiceCx(p,card),done)]
  ];
  const desired=board.level.length>=3?"W136-023":"W136-022";
  if(isBotControlled(p)&&!board.hand.some(card=>sbyIs(card,desired))&&board.deck.some(card=>sbyIs(card,desired))){
    frierenSearch(p,"山札からチョイスCXを選ぶ",card=>sbyIs(card,desired),done);return;
  }
  sfnChoice(p,"アイドルソング",searches,done);
}

function sbyUzukiStock(p,card,done){
  sfnApply(card,"sbyStagePower",1);
  stellaConfirm(p,"山札の上をストックへ置く？",use=>use?sfnStockTop(p,1,done):done());
}
const sbyActions={
  "sby-mai-recover":(p,card,done)=>sfnPay(p,"回収の手札コスト",0,1,()=>true,()=>
    stellaRevealTop(p,top=>top?sbySalvage(p,c=>sbyAlly(c)&&stellaLevel(c)<=stellaLevel(top),done):done()),done),
  "sby-mai-reverse":(p,card,done)=>{
    const slot=stellaStageSlot(players[p],card);
    if(!slot){done();return}
    sfnPay(p,"手札を捨て、麻衣を思い出へ",1,1,sbyAlly,()=>
      stellaLookAndTake(p,2,()=>true,false,done,undefined,{reveal:false}),done,
      {extra:()=>stellaMove(players[p],slot,card,"memory")});
  },
  "sby-uzuki-look":(p,card,done)=>sbyHasCx(p,"W136-022")&&sbyAllies(p).filter(other=>other!==card).length>=3?sbyLookCombo(p,done):done(),
  "sby-nodoka-heal":sbyHeal,
  "sby-nodoka-end":(p,card,done)=>{
    if(!sbyHasCx(p,"W136-023")){done();return}
    const board=players[p],options=[
      ["4ダメージ",()=>sfnPay(p,"1ストックと手札1枚を払う",1,1,()=>true,()=>sfnDamage(p,[4],done,card),done)],
      ["卯月と入れ替える",()=>sbySwapNodoka(p,card,done)]
    ];
    if(isBotControlled(p)&&board.hand.length>=3&&board.stock.length>=3&&
       stellaStage(p).some(entry=>sbyIs(entry,"W136-005"))&&board.waiting.some(entry=>sbyIs(entry,"W136-008")))options.reverse();
    sfnChoice(p,"アタック終了時のCXコンボ",options,done,{optional:true});
  },
  "sby-kaede-cx-swap":(p,card,done)=>sfnPay(p,"捨てるチョイスCX",0,1,c=>sbyChoiceCx(p,c),
    ()=>sbySalvage(p,c=>sbyChoiceCx(p,c),done),done),
  "sby-uzuki-grant":(p,card,done)=>{
    if(card.orientation!==0||!players[p].cx.some(cx=>sbyChoiceCx(p,cx))){done();return}
    stellaConfirm(p,"卯月をレストして味方を強化する？",use=>{
      if(!use){done();return}
      card.orientation=90;
      const targets=[...stellaStage(p)].sort((a,b)=>Number(sfnFront(p,b))-Number(sfnFront(p,a)));
      sfnChooseMany(p,"強化するキャラを最大2枚選ぶ",targets,2,picks=>{
        for(const target of picks){autoRuleAddTurnStat(target,"power",1000);sfnApply(target,"sbyDouble")}
        done();
      });
    });
  },
  "sby-return-uzuki-stock":sbyUzukiStock,
  "sby-return-uzuki-swap-stock":sbyUzukiStock,
  "sby-return-uzuki-end":(p,card,done)=>{
    const board=players[p],cx=board.cx.find(entry=>sbyIs(entry,"W136-023"));
    if(!cx){done();return}
    sfnPay(p,"3ストックと手札2枚を払う",3,2,()=>true,()=>sfnDamage(p,[2,2],done,card),done,
      {extra:()=>stellaMove(board,"cx",cx,"waiting")});
  },
  "sby-uzuki-entry":(p,card,done)=>{autoRuleAddTurnStat(card,"power",3000);done()},
  "sby-kaede-loot":(p,card,done)=>stellaLookAndTake(p,4,c=>sbyChoiceCx(p,c),false,
    taken=>taken?stellaDiscard(p,done):done()),
  "sby-kaede-power":(p,card,done)=>{if(sbySacrifice(p,card))stellaAllyPower(p,done,2000,()=>true);else done()},
  "sby-nodoka-reverse-grant":(p,card,done)=>sfnChooseMany(p,"能力を与えるキャラ",stellaStage(p),2,picks=>{
    for(const target of picks)sfnApply(target,"sbyStockReverse");
    done();
  }),
  "sby-cooking-sort":(p,card,done)=>sfnSortTop(p,p,2,done,{mill:false}),
  "sby-cooking-loot":(p,card,done)=>sbyAllies(p).filter(other=>other!==card).length<2?done():
    stellaConfirm(p,"1枚引いて手札を交換する？",use=>use?stellaDraw(p,1,()=>stellaDiscard(p,done)):done()),
  "sby-miori-side":(p,card,done)=>stellaChoose(p,"サイドでソウルが減らないキャラ",stellaStage(p),target=>{
    if(target)sfnApply(target,"sbySide");
    done();
  }),
  "sby-miori-lock":(p,card,done)=>{
    if(!sbySacrifice(p,card)){done();return}
    stellaChoose(p,"カウンターを封じるキャラ",stellaStage(p),target=>{
      if(target)sfnApply(target,"sbyCounter");
      done();
    });
  },
  "sby-dance-entry":(p,card,done)=>{
    const options=[
      ["クロックを回復",()=>sbyHeal(p,card,done)],
      ["相手の山札を10枚削り自身＋3000",()=>frierenMill(1-p,10,false,()=>{
        autoRuleAddTurnStat(card,"power",3000);
        done();
      })]
    ];
    if(isBotControlled(p)&&!players[p].clock.length)options.reverse();
    sfnChoice(p,"踊る気持ち 豊浜 のどか",options,done);
  },
  "sby-sunset-stock":(p,card,done)=>stellaRevealTop(p,top=>{
    if(top&&stellaLevel(top)<=1)stellaMove(players[p],"deck",top,"stock");
    resolveBoardRules(p,done);
  }),
  "sby-memories-search":(p,card,done)=>sfnPay(p,"1ストックとクロックのコスト",1,0,()=>true,()=>
    botRevealTop(p,top=>{top.faceUp=true;players[p].clock.push(top)},found=>found?
      frierenSearch(p,"レベル1以下のキャラを選ぶ",c=>botDefinition(c)?.type==="character"&&stellaLevel(c)<=1,done):done()),done),
  "sby-memories-move":sbyMaiMemory,
  "sby-memories-reverse":sbyMaiMemory,
  "sby-best-mai-entry":(p,card,done)=>{
    autoRuleAddTurnStat(card,"power",3000);
    if(players[p].memory.some(entry=>entry.faceUp&&botDefinition(entry)?.color==="赤")){done();return}
    frierenToMemory(p,"思い出に置く麻衣",entry=>sbyIs(entry,"W114-047"),done);
  },
  "sby-tears-deploy":(p,card,done)=>{
    const board=players[p];
    stellaChoose(p,"舞台に出す手札のキャラ",board.hand.filter(entry=>botDefinition(entry)?.type==="character"&&
      stellaLevel(entry)<=board.level.length),entry=>{
      if(!entry){done();return}
      frierenChooseSlot(p,entry,"舞台に置く枠",slot=>{
        if(board[slot].length)botMove(board,slot,0,"waiting");
        stellaMove(board,"hand",entry,slot);
        autoRuleAddTurnStat(entry,"power",2000);
        botStageEntry(p,entry,"hand",done);
      },done);
    },{optional:true});
  },
  "sby-tears-stock":(p,card,done)=>sfnPay(p,"2ストックで相手のストックを入れ替える？",2,0,()=>true,
    ()=>sbyReplaceStock(p,done),done),
  "sby-world-lock":(p,card,done)=>stellaChoose(p,"移動を禁止する相手キャラ",stellaStage(1-p).filter(stellaCanTarget),target=>{
    if(target)target.oshiLockedUntil=match.turn.number+1;
    done();
  }),
  "sby-world-look":(p,card,done)=>{
    if(!players[p].stock.length||!sbySacrifice(p,card)){done();return}
    autoRulePay(p,1);
    stellaLookAndTake(p,4,sbyAlly,false,done);
  }
};

function sbyTriggerActions(p){
  return stellaStage(p).filter(card=>sbyIs(card,"W114-001")).map(card=>({
    location:botActionLocation(p,card),label:stellaName(card)+"・山札上の確認と強化",
    run:done=>sfnSortTop(p,p,1,()=>stellaAllyPower(p,done,1000,()=>true))
  }));
}
