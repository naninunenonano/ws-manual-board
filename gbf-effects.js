"use strict";

const gbfIs=(card,no)=>card?.id.startsWith("GBF/")&&sameBotCardNumber(card.id,"GBF/S134-"+no);
const gbfAlly=card=>sfnCharacter(card)&&botDefinition(card).traits?.includes("グラブル");
const gbfOthers=(p,source)=>stellaStage(p).filter(card=>card!==source&&gbfAlly(card));
const gbfAll=p=>stellaStage(p).every(gbfAlly);
const gbfCx=(p,no)=>players[p].cx.some(card=>gbfIs(card,no));
const gbfAngelTarget=card=>gbfIs(card,"004")||gbfIs(card,"016");
const gbfSearch=(p,done)=>frierenSearch(p,"《グラブル》を山札から選ぶ",gbfAlly,done);
const gbfChoice=card=>card.cx&&botDefinition(card)?.triggers?.includes("チョイス");

function gbfPower(p,card){
  if(!card?.faceUp||!stellaStageSlot(players[p],card))return 0;
  const boosted=(card.gbfPowerBonuses??[]).reduce((sum,until)=>sum+(until>=match.turn.number?1000:0),0);
  if(!card.id.startsWith("GBF/"))return boosted;
  const own=match.turn.player===p;
  const allies=gbfOthers(p,card);
  let power=boosted;
  if(gbfAlly(card))power+=500*allies.filter(c=>gbfIs(c,"T02")&&own).length;
  if(gbfIs(card,"004")&&own&&allies.length>=2)power+=4000;
  if(gbfIs(card,"005")&&allies.length>=2)power+=2000;
  if(gbfIs(card,"016")&&own)power+=6000;
  if(gbfIs(card,"055")&&own)power+=2000;
  if(gbfIs(card,"013")&&own&&allies.length>=2)power+=3500;
  if(gbfIs(card,"056")&&gbfAll(p))power+=2000;
  if((gbfIs(card,"026")||gbfIs(card,"P02S"))&&allies.length>=2)power+=5000;
  if(gbfIs(card,"097")&&own)power+=3000;
  if(gbfIs(card,"T07")&&allies.length>=2)power+=2000;
  return power;
}
function gbfClockTop(p,done,apply){
  const board=players[p];
  botRevealTop(p,card=>{
    card.faceUp=true;
    board.clock.push(card);
    recordBotMovement(p,card,"deck","clock");
  },found=>found&&board.level.length<4?apply():done());
}
function gbfBelial(p,source,done){
  const board=players[p];
  if(!board.deck.length&&!board.waiting.length){done();return}
  sfnPay(p,"1ストックと山札の上をクロックに置く？",1,0,()=>true,()=>gbfClockTop(p,done,()=>{
    sfnChoice(p,"ベリアルの効果を選ぶ",[
      ["山札からレベル1以下のキャラをサーチ",()=>frierenSearch(p,"サーチするキャラ",c=>sfnCharacter(c)&&stellaLevel(c)<=1,done)],
      ["控え室の《グラブル》を回収し、自身のパワー＋1000",()=>{
        autoRuleAddTurnStat(source,"power",1000);
        stellaSalvage(p,gbfAlly,done);
      }]
    ],done);
  }),done);
}
function gbfStash(p,eligible,done){
  stellaChoose(p,"思い出にするカード",players[p].waiting.filter(eligible),card=>{
    if(card)stellaMove(players[p],"waiting",card,"memory");
    done();
  },{optional:true});
}
function gbfAngelMarkers(p,source){
  if(!gbfIs(source,"002"))return [];
  const board=players[p];
  return board.memory.filter(card=>card.faceUp&&gbfAngelTarget(card)).map(card=>({
    location:botActionLocation(p,card),label:stellaName(card)+"・サンダルフォンのマーカー",
    run:done=>stellaConfirm(p,"このカードを表向きのマーカーにする？",use=>{
      const i=board.memory.indexOf(card);
      if(use&&i>=0&&stellaStage(p).includes(source)){
        board.memory.splice(i,1);
        (source.markers??=[]).push({card,faceUp:true});
      }
      done();
    })
  }));
}
function gbfAngelReverse(p,target){
  if(!gbfAngelTarget(target))return [];
  const board=players[p];
  return stellaStage(p).filter(card=>gbfIs(card,"014")).map(card=>({
    owner:p,label:"ルシフェル・リバースした味方を思い出にする",run:done=>{
      const key=card.uid+":gbf-memory";
      const slot=stellaStageSlot(board,target);
      if(!slot||match.bot.uses[key]){done();return}
      match.bot.uses[key]=1;
      stellaConfirm(p,"リバースした味方を思い出にする？",use=>{
        if(use)stellaMove(board,slot,target,"memory");
        done();
      });
    }
  }));
}
function gbfTripleZero(p,source,done){
  if(!gbfCx(p,"023")||gbfOthers(p,source).length<3){done();return}
  const rival=players[1-p];
  sfnPay(p,"1ストックと控え室に置く《グラブル》の手札",1,1,gbfAlly,()=>{
    const n=new Set((source.markers??[]).map(marker=>stellaName(marker.card))).size;
    const options=isBotControlled(p)?[...rival.waiting].sort((a,b)=>Number(a.cx)-Number(b.cx)):rival.waiting;
    sfnChooseMany(p,"相手の山札の上に置く順番（上から）",isBotControlled(p)?options.filter(c=>!c.cx):options,n,chosen=>{
      for(const card of chosen.reverse())stellaMove(rival,"waiting",card,"deck");
      botAbilityDamage(1-p,4,done,source);
    });
  },done);
}
function gbfStory(p,done){
  if(stellaStage(p).filter(card=>botDefinition(card)?.traits?.some(t=>["天司","堕天司","星の民"].includes(t))).length<3){
    done();return;
  }
  sfnChoice(p,"イベントの効果を選ぶ",[
    ["指定のCXを控え室から回収",()=>stellaSalvage(p,c=>["021","022","023"].some(n=>gbfIs(c,n)),done)],
    ["キャラを回収し山札の上を公開",()=>prdTakeWaiting(p,gbfAlly,"hand",()=>stellaRevealTop(p,top=>{
      if(sfnCharacter(top)&&stellaLevel(top)<=2)gbfStash(p,gbfAngelTarget,done);
      else done();
    }))]
  ],done);
}
function gbfEvent(p,done,card){
  if(gbfIs(card,"020")){gbfStory(p,done);return}
  sfnLook(p,4,1,gbfAlly,()=>done("deck-bottom"));
}
function gbfSieteBurn(p,source,done){
  const hand=players[p].hand;
  if(gbfOthers(p,source).length<3||hand.length<2){done();return}
  stellaChoose(p,"控え室に置く《空を守らんとする者達》",hand.filter(c=>gbfIs(c,"051")),cx=>{
    if(!cx){done();return}
    sfnPay(p,"追加で控え室に置く手札",0,1,c=>c!==cx,()=>{
      stellaMove(players[p],"hand",cx,"waiting");
      botAbilityDamage(1-p,3,done,source);
    },done);
  },{optional:true});
}
function gbfActives(p,done,{brainstormHit=false}={}){
  if(!isMatchActive()||players.some(board=>board.level.length>=4)){done();return}
  const own=match.turn.player===p;
  const stage=stellaStage(p);
  const effects=stage.filter(card=>own||gbfIs(card,"056")||gbfIs(card,"057"))
    .flatMap(card=>botTriggeredActions(p,card,"gbf_on_act"));
  if(brainstormHit&&own)for(const card of stage){
    effects.push(...botTriggeredActions(p,card,"gbf_brainstorm_hit"));
  }
  botResolveTriggered(p,[...effects,...palettePannyaActions(p)],done);
}
function gbfStartAct(p,source,done){
  const key=source.uid+":gbf-siete-draw",board=players[p];
  if(match.bot.uses[key]||!stellaStage(p).includes(source)||!board.deck.length&&!board.waiting.length){done();return}
  match.bot.uses[key]=1;
  gbfClockTop(p,done,()=>stellaDraw(p,1,()=>gbfActives(p,done)));
}
function gbfGalleonBurn(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  const key=source.uid+":gbf-galleon-burn";
  if(!slot||board.level.length<2||match.bot.uses[key]){done();return}
  match.bot.uses[key]=1;
  sfnPay(p,"1ストックとガレヲンを山札の下に置いて1ダメージ？",1,0,()=>true,()=>{
    stellaMove(board,slot,source,"deck","bottom");
    botAbilityDamage(1-p,1,done,source);
  },done);
}
function gbfLimited(p,source,key,done,apply){
  const id=source.uid+":"+key;
  if(match.bot.uses[id]){done();return}
  match.bot.uses[id]=1;
  apply();
}
function gbfSacrificeSalvage(p,source,done,eligible){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot){done();return}
  sfnPay(p,"回収のため控え室へ置く手札",0,1,()=>true,()=>{
    stellaMove(board,slot,source,"waiting");
    stellaSalvage(p,eligible,()=>gbfActives(p,done));
  },done);
}
function gbfStockReverse(p,source,done,{opposingUid}={}){
  const board=players[1-p],target=stellaStage(1-p).find(c=>c.uid===opposingUid);
  if(!target){done();return}
  stellaConfirm(p,"バトル相手をストックに置く？",use=>{
    if(use&&stellaMove(board,stellaStageSlot(board,target),target,"stock"))botMove(board,"stock",0,"waiting");
    done();
  });
}
function gbfPercival(p,source,done){
  const rival=players[1-p];
  sfnChoice(p,"パーシヴァルの効果を選ぶ",[
    ["控え室のキャラを1枚まで手札へ",()=>prdTakeWaiting(p,sfnCharacter,"hand",done)],
    ["相手のストックを山札に戻して入れ替える",()=>{
      const count=rival.stock.length;
      while(rival.stock.length)botMove(rival,"stock",rival.stock.length-1,"deck");
      shuffle(rival.deck);
      autoRuleAddTurnStat(source,"power",1000);
      sfnStockTop(1-p,count,done);
    }]
  ],done);
}
function gbfVikala(p,source,done){
  if(p!==match.turn.player||!sfnFront(p,source)||!gbfCx(p,"053")||!gbfOthers(p,source).length){done();return}
  const mill=next=>stellaConfirm(p,"山札の上から3枚を控え室に置く？",use=>use?frierenMill(p,3,false,next):next());
  const search=next=>frierenSearch(p,"《十二神将》を山札から選ぶ",card=>gbfAlly(card)&&
    botDefinition(card).traits.includes("十二神将"),next);
  sfnChoice(p,"ビカラのCXコンボ・処理順",[
    ["山札を削ってからサーチ",()=>mill(()=>search(done))],
    ["サーチしてから山札を削る",()=>search(()=>mill(done))]
  ],done);
}
function gbfZeta(p,source,done){
  if(!gbfCx(p,"086")||gbfOthers(p,source).length<3){done();return}
  sfnNumber(p,"控え室に置く山札の枚数",3,n=>frierenMill(p,n,false,cards=>{
    const level=cards.filter(gbfAlly).length;
    prdTakeWaiting(p,card=>gbfAlly(card)&&stellaLevel(card)<=level,"hand",()=>{
      const fronts=stellaStage(1-p).filter(card=>sfnFront(1-p,card)&&stellaCanTarget(card));
      stellaChoose(p,"パワー−500を与える相手の前列キャラ",fronts,card=>{
        if(card)autoRuleAddTurnStat(card,"power",-500);
        done();
      });
    });
  }));
}
function gbfRestAct(p,source,done,action){
  if(!stellaStage(p).includes(source)||source.orientation!==0){done();return}
  source.orientation=90;
  action(()=>gbfActives(p,done));
}
const gbfActions=Object.freeze({
  "gbf-heal":stellaHealOnPlay,
  "gbf-galleon-burn":gbfGalleonBurn,
  "gbf-sandalphon-heal":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",3000);
    stellaHealOnPlay(p,source,done);
  },
  "gbf-triple-zero":gbfTripleZero,
  "gbf-lu-oh-search":(p,source,done)=>sfnPay(p,"サーチのため控え室へ置く手札",1,1,()=>true,()=>gbfSearch(p,done),done),
  "gbf-lu-oh-leave":(p,source,done)=>gbfActions["gbf-lu-oh-search"](p,source,done),
  "gbf-lucifer-cx":(p,source,done)=>gbfCx(p,"022")&&gbfAll(p)?sfnLook(p,6,1,gbfAlly,done):done(),
  "gbf-lucio-memory":(p,source,done)=>gbfOthers(p,source).length>=2?
    gbfStash(p,card=>card===source,done):done(),
  "gbf-raziel-swap":(p,source,done)=>sfnPay(p,"控え室へ置くチョイスCX",0,1,gbfChoice,()=>stellaSalvage(p,gbfChoice,done),done),
  "gbf-okto-swap":(p,source,done)=>sfnPay(p,"控え室へ置くCX",1,1,c=>c.cx,()=>stellaSalvage(p,c=>c.cx,done),done),
  "gbf-okto-stock":(p,source,done,context)=>{
    const target=stellaStage(1-p).find(c=>c.uid===context.opposingUid);
    if(target&&stellaLevel(target)<=0)gbfStockReverse(p,source,done,context);else done();
  },
  "gbf-threo-stock":(p,source,done,context)=>match.turn.player===p&&gbfOthers(p,source).length>=2?
    gbfStockReverse(p,source,done,context):done(),
  "gbf-threo-trigger":(p,source,done,context)=>sfnPay(p,"1ストックでトリガー3回？",1,0,()=>true,()=>{
    context.setTriggerChecks?.(3);done();
  },done),
  "gbf-backup-stock":(p,source,done)=>gbfAll(p)?stellaConfirm(p,"山札の上をストックに置く？",use=>use?sfnStockTop(p,1,done):done()):done(),
  "gbf-revenge-cx":(p,source,done)=>gbfCx(p,"021")&&gbfAll(p)?
    prdTakeWaiting(p,gbfAlly,"hand",()=>gbfStash(p,gbfAngelTarget,done)):done(),
  "gbf-anila-draw":(p,source,done)=>sfnPay(p,"控え室へ置く《グラブル》の手札",0,1,gbfAlly,()=>stellaDraw(p,1,done),done),
  "gbf-anila-look":(p,source,done)=>sfnPay(p,"控え室へ置く手札",0,1,()=>true,()=>sfnLook(p,4,1,gbfAlly,done),done),
  "gbf-belial":gbfBelial,
  "gbf-orologia-sort":(p,source,done)=>sfnSortTop(p,p,2,done,{mill:false}),
  "gbf-siete-recover":(p,source,done)=>sfnTakeWaiting(p,c=>gbfIs(c,"051"),done),
  "gbf-siete-burn":(p,source,done)=>gbfOthers(p,source).length>=3?
    gbfLimited(p,source,"gbf-siete-burn",done,()=>gbfSieteBurn(p,source,done)):done(),
  "gbf-siete-draw":gbfStartAct,
  "gbf-baz-lock":(p,source,done)=>stellaChoose(p,"枠を移動できなくする相手キャラ",stellaStage(1-p).filter(stellaCanTarget),card=>{
    if(card)card.oshiLockedUntil=match.turn.number+1;
    done();
  }),
  "gbf-baz-salvage":(p,source,done)=>gbfSacrificeSalvage(p,source,done,gbfAlly),
  "gbf-narmaya-salvage":(p,source,done)=>gbfSacrificeSalvage(p,source,done,sfnCharacter),
  "gbf-narmaya-power":(p,source,done)=>gbfRestAct(p,source,done,next=>
    stellaChoose(p,"パワー＋1000を与えるキャラ",stellaStage(p),card=>{
      if(card)(card.gbfPowerBonuses??=[]).push(match.turn.number+1);
      next();
    })),
  "gbf-vikala-cx":gbfVikala,
  "gbf-zeta-act":(p,source,done)=>gbfLimited(p,source,"gbf-zeta",done,()=>{autoRuleAddTurnStat(source,"power",3000);done()}),
  "gbf-zeta-cx":gbfZeta,
  "gbf-ilsa-loot":(p,source,done)=>gbfOthers(p,source).length>=3?
    gbfRestAct(p,source,done,next=>stellaDraw(p,1,()=>stellaDiscard(p,next))):done(),
  "gbf-bea-act":(p,source,done)=>gbfLimited(p,source,"gbf-bea",done,()=>{
    autoRuleAddTurnStat(source,"power",1000);sfnApply(source,"gbfBea");done();
  }),
  "gbf-bea-end":(p,source,done,context)=>{
    const slot=stellaStageSlot(players[p],source);
    const rival=slot?.startsWith("front")?players[1-p][autoRuleOpposite(slot)].at(-1):null;
    if(!sfnActive(source,"gbfBea")||rival&&rival.orientation!==180){done();return}
    stellaRevealTop(p,card=>{
      if(gbfAlly(card))stellaMove(players[p],"deck",card,"hand");
      resolveBoardRules(p,done);
    });
  },
  "gbf-cassius-act":(p,source,done)=>gbfLimited(p,source,"gbf-cassius",done,()=>{
    autoRuleAddTurnStat(source,"power",1500);
    stellaConfirm(p,"山札の上をストックに置く？",use=>use?sfnStockTop(p,1,done):done());
  }),
  "gbf-cassius-cx":(p,source,done)=>gbfCx(p,"052")?
    sfnPay(p,"2ストックと手札1枚で2ダメージ",2,1,()=>true,()=>botAbilityDamage(1-p,2,result=>{
      if(!result.cancelled||players[1-p].level.length>=4){done();return}
      stellaConfirm(p,"もう一度2ダメージ？",use=>use?botAbilityDamage(1-p,2,done,source):done());
    },source),done):done(),
  "gbf-percival":gbfPercival,
  "gbf-percival-burn":(p,source,done)=>sfnPay(p,"1ストックと手札2枚で追撃？",1,2,()=>true,()=>
    frierenMill(p,4,false,cards=>sfnDamage(p,Array(cards.filter(c=>c.cx).length).fill(2),done,source)),done),
  "gbf-wilnas":(p,source,done)=>sfnPay(p,"3ストックと手札2枚で4ダメージ",3,2,()=>true,()=>botAbilityDamage(1-p,4,done,source),done),
  "gbf-quatre":(p,source,done)=>{
    if(!stellaStage(p).some(gbfAlly)){done();return}
    frierenMill(p,2,false,cards=>{
      if(!cards.some(c=>c.cx)){done();return}
      const board=players[p];
      sfnChoice(p,"カトルを置く先",[
        ["手札へ",()=>{stellaMove(board,"waiting",source,"hand");done()}],
        ["ストックへ",()=>{stellaMove(board,"waiting",source,"stock");done()}]
      ],done,{optional:true});
    });
  },
  "gbf-td-vira":(p,source,done)=>sfnPay(p,"控え室へ置く手札",0,1,()=>true,()=>stellaRevealTop(p,card=>
    card?stellaSalvage(p,c=>sfnCharacter(c)&&stellaLevel(c)<=stellaLevel(card),done):done()),done),
  "gbf-td-gran":(p,source,done)=>gbfCx(p,"T14")&&gbfOthers(p,source).length>=2?
    sfnLook(p,4,1,c=>gbfAlly(c)||sfnEvent(c),done):done(),
  "gbf-td-djeeta":(p,source,done)=>gbfCx(p,"T15")&&gbfOthers(p,source).length?
    sfnPay(p,"1ストックと手札1枚で1ダメージ",1,1,()=>true,()=>botAbilityDamage(1-p,1,()=>
      players[1-p].level.length<4?sfnSortTop(p,1-p,2,done):done(),source),done):done()
});
