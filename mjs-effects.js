"use strict";

const mjsIs=(card,number)=>card?.id.startsWith("MJS/")&&sameBotCardNumber(card.id,"MJS/S137-"+number);
const mjsMagic=card=>sfnCharacter(card)&&botDefinition(card).traits?.includes("魔法");
const mjsOthers=(p,source)=>stellaStage(p).filter(card=>card!==source&&mjsMagic(card));

function mjsPower(p,card){
  const slot=stellaStageSlot(players[p],card);
  if(!slot||!card.faceUp)return 0;
  const own=match.turn.player===p, stage=stellaStage(p);
  const hanna=mjsIs(card,"T03");
  const others=stage.filter(source=>source!==card);
  let power=mjsMagic(card)?500*others.filter(source=>mjsIs(source,"T02")).length:0;
  if(hanna)power+=1000*others.filter(source=>mjsIs(source,"T11")).length;
  if(mjsIs(card,"T11")&&stage.some(source=>mjsIs(source,"T03")&&sfnFront(p,source)))power+=3000;
  if(own&&(mjsIs(card,"T06")||mjsIs(card,"T15")))power+=2000*others.filter(
    source=>mjsIs(source,"T10")&&mjsOthers(p,source).length>=2).length;
  if(own&&mjsIs(card,"T06"))power+=10000;
  if(own&&mjsIs(card,"T12")&&mjsOthers(p,card).length)power+=1500;
  if(own&&mjsIs(card,"T14")&&mjsOthers(p,card).length>=2)power+=2000;
  if(!own&&sfnActive(card,"mjs-reia"))power+=2000;
  if(slot.startsWith("front")){
    for(const source of stage.filter(source=>mjsIs(source,"T16"))){
      const back=stellaStageSlot(players[p],source);
      if(back.startsWith("back")&&Math.abs(Number(slot.at(-1))-Number(back.at(-1))-.5)===.5)
        power+=500*Math.max(0,stellaLevel(card));
    }
  }
  return power;
}

const mjsSoul=(p,card)=>mjsIs(card,"T11")&&stellaStage(p).includes(card)&&
  stellaStage(p).some(source=>mjsIs(source,"T03")&&sfnFront(p,source))?1:0;

function mjsTopToClock(p,done){
  botRevealTop(p,card=>{card.faceUp=true;players[p].clock.push(card);recordBotMovement(p,card,"deck","clock")},
    found=>found&&players[p].level.length<4?done(true):done(false));
}

function mjsEmmaRecover(p,source,done){
  const board=players[p];
  if(!board.deck.length&&!board.waiting.length&&!board.stock.length){done();return}
  sfnPay(p,"1ストックと山札上1枚をクロックに置く",1,0,()=>true,
    ()=>mjsTopToClock(p,found=>found?stellaSalvage(p,mjsMagic,done):done()),done);
}

function mjsEvent(p,done){
  const board=players[p];
  if(board.memory.length>2){done();return}
  sfnPay(p,"手札を1枚控え室に置いてCXを回収する",0,1,()=>true,()=>
    stellaSalvage(p,card=>card.cx,()=>done("memory")),done);
}

function mjsEventAttackStart(p,source,done){
  const board=players[p],choices=board.hand.filter(card=>mjsIs(card,"T09"));
  if(!source.faceUp||!board.memory.includes(source)||!board.cx.length){done();return}
  if(isBotControlled(p)&&!choices.length){done();return}
  stellaConfirm(p,"今のCXを控え室に置き、このカードを裏向きにする？",use=>{
    if(!use){done();return}
    botMove(board,"cx",0,"waiting");
    source.faceUp=false;
    stellaChoose(p,"CX置場に置く《この世の悪を排す》",choices,card=>{
      if(card)autoRuleResolvePlay(p,board.hand.indexOf(card),"cx",done);else done();
    },{optional:true});
  });
}

function mjsEmmaCombo(p,source,done){
  const board=players[p];
  if(match.turn.phase!=="climax"||!board.cx.some(card=>mjsIs(card,"T18"))||
    !sfnFront(p,source)||mjsOthers(p,source).length<2){done();return}
  const options=[["山札の上から4枚まで確認",()=>sfnLook(p,4,1,card=>mjsMagic(card)||mjsIs(card,"T08"),done)]];
  const hiro=board.hand.find(card=>mjsIs(card,"T06"));
  if(board.level.length>=2&&board.stock.length&&hiro)options.unshift(["1ストックで二階堂ヒロに入れ替える",()=>{
    autoRulePay(p,1);
    const slot=stellaStageSlot(board,source);
    stellaMove(board,slot,source,"waiting");
    stellaMove(board,"hand",hiro,slot);
    botStageEntry(p,hiro,"hand",()=>resolveBoardRules(p,done));
  }]);
  sfnChoice(p,"桜羽エマ・CXコンボ",options,done);
}

function mjsNanoka(p,source,done){
  if(source.stellaEntryTurn!==match.turn.number){done();return}
  const board=players[p],standing=mjsOthers(p,source).filter(card=>card.orientation===0);
  if(!board.stock.length||!board.hand.length||!standing.length){done();return}
  stellaChoose(p,"コストでレストする《魔法》のキャラ",standing,card=>{
    if(!card){done();return}
    sfnPay(p,"1ストックと手札1枚で《魔法》を2枚まで回収する",1,1,()=>true,()=>{
      card.orientation=90;
      sfnChooseMany(p,"控え室から手札に戻す《魔法》のキャラ",
        autoRuleBotOrderOpening(p,board.waiting.filter(mjsMagic)),2,picks=>{
          for(const pick of picks)stellaMove(board,"waiting",pick,"hand");
          done();
        });
    },done);
  },{optional:true});
}

const mjsActions=Object.freeze({
  "mjs-emma-recover":mjsEmmaRecover,
  "mjs-emma-attack":(p,source,done)=>sfnBuffOne(p,()=>true,1000,done),
  "mjs-emma-leave":mjsEmmaRecover,
  "mjs-noa-look":(p,source,done)=>{
    if(isBotControlled(p)){done();return}
    const top=players[p].deck.at(-1);
    stellaConfirm(p,"山札の一番上を確認する？",use=>{
      if(!use||!top){done();return}
      const body=showResolution("山札の一番上を確認",[top],effectChoiceImageUrl);
      deckButton(body,"元に戻す",()=>{closeResolution();done()});
    });
  },
  "mjs-coco-backup":(p,source,done,{defender})=>{
    if(defender&&stellaStage(p).some(mjsMagic))autoRuleAddTurnStat(defender,"power",1000);
    done();
  },
  "mjs-miria-attack":(p,source,done)=>{autoRuleAddTurnStat(source,"power",1000*mjsOthers(p,source).length);done()},
  "mjs-hiro-combo":(p,source,done)=>{
    if(!players[p].cx.some(card=>mjsIs(card,"T09"))||!mjsOthers(p,source).length){done();return}
    botAbilityDamage(1-p,2,()=>{if(stellaStage(p).includes(source))sfnApply(source,"mjs-hiro-stock",1);done()},source);
  },
  "mjs-hiro-stock":(p,source,done)=>stellaConfirm(p,"山札の上から1枚をストックに置く？",use=>use?sfnStockTop(p,1,done):done()),
  "mjs-alisa-entry":(p,source,done)=>{sfnApply(source,"mjs-alisa-lock");stellaHealOnPlay(p,source,done)},
  "mjs-alisa-attack":(p,source,done)=>sfnPay(p,"1ストックと手札1枚でパワー＋2000",1,1,()=>true,()=>{
    autoRuleAddTurnStat(source,"power",2000);sfnApply(source,"mjs-alisa-burn");done();
  },done),
  "mjs-alisa-burn":(p,source,done)=>{
    if(!sfnActive(source,"mjs-alisa-burn")){done();return}
    stellaConfirm(p,"相手に1ダメージを与える？",use=>use?botAbilityDamage(1-p,1,done,source):done());
  },
  "mjs-event-cx":mjsEventAttackStart,
  "mjs-shelly-search":(p,source,done)=>sfnPay(p,"手札の《魔法》を1枚控え室に置く",0,1,mjsMagic,
    ()=>frierenSearch(p,"遠野ハンナを手札に加える",card=>mjsIs(card,"T03"),done),done),
  "mjs-anan-look":(p,source,done)=>sfnPay(p,"手札のキャラを1枚控え室に置く",0,1,sfnCharacter,
    ()=>sfnLook(p,4,1,card=>(botEffectCard(card).level??0)>=1,done),done),
  "mjs-hiro-swap":(p,source,done)=>sfnPay(p,"1ストックと手札のCX1枚で控え室のCXを回収する",1,1,card=>card.cx,
    ()=>stellaSalvage(p,card=>card.cx,done),done),
  "mjs-nanoka-reverse":mjsNanoka,
  "mjs-emma-combo":mjsEmmaCombo,
  "mjs-margo-act":(p,source,done)=>{
    if(source.orientation!==0||!stellaStage(p).includes(source)){done();return}
    source.orientation=90;
    const board=players[p],top=board.deck.at(-1);
    const buff=()=>sfnBuffOne(p,()=>true,1000,done);
    if(!top||isBotControlled(p)){buff();return}
    const body=showResolution("山札の一番上を確認",[top],effectChoiceImageUrl);
    deckButton(body,"山札の上へ",()=>{closeResolution();buff()});
    deckButton(body,"山札の下へ",()=>{closeResolution();stellaMove(board,"deck",top,"deck","bottom");buff()});
  },
  "mjs-reia-entry":(p,source,done)=>sfnPay(p,"手札1枚でクロックの上から1枚までストックへ",0,1,()=>true,()=>{
    sfnApply(source,"mjs-reia",1);
    const board=players[p];
    stellaConfirm(p,"クロックの一番上をストックに置く？",use=>{
      if(use&&board.clock.length)botMove(board,"clock",board.clock.length-1,"stock");
      done();
    });
  },done),
  "mjs-pr-guess":(p,source,done)=>{
    const top=players[1-p].deck.at(-1);
    if(!top){done();return}
    const check=level=>stellaShow(0,"相手の山札上を公開",[top],()=>{
      if((botEffectCard(top).level??0)===level)autoRuleAddTurnStat(source,"power",5000);
      else sfnApply(source,"mjs-guess-miss");
      done();
    });
    sfnChoice(p,"相手の山札のレベルを宣言",Array.from({length:4},(_,level)=>["レベル"+level,()=>check(level)]),done);
  },
  "mjs-pr-encore":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(slot&&sfnActive(source,"mjs-guess-miss"))stellaMove(board,slot,source,"waiting");
    done();
  }
});
