"use strict";

const paletteColors=cards=>new Set(cards.map(card=>botDefinition(card)?.color).filter(Boolean));
const paletteHasCx=(p,number)=>players[p].cx.some(card=>paletteIs(card,number));
const paletteFrontCombo=(p,source,number)=>sfnFront(p,source)&&paletteOthers(p,source).length>0&&paletteHasCx(p,number);
const paletteTriggeredConditions=Object.freeze({
  "palette-mio-combo":p=>paletteHasCx(p,"018"),
  "palette-mio-guard":(p,source)=>paletteMioGuards(source).includes(match.turn.number),
  "palette-ange-shingo-combo":p=>paletteHasCx(p,"040"),
  "palette-konami-reverse-combo":(p,source)=>paletteHasCx(p,"041")&&paletteOthers(p,source).length>0,
  "palette-sana-memory":p=>players[p].memory.length===0,
  "palette-sana-trade":(p,source,{opposingUid})=>stellaStage(1-p).some(card=>
    card.uid===opposingUid&&card.orientation!==180&&stellaLevel(card)<=1),
  "palette-sana-memory-combo":p=>paletteHasCx(p,"072")&&players[p].memory.length>=2,
  "palette-anzu-combo":p=>paletteHasCx(p,"073"),
  "palette-tina-encore":(p,source)=>match.turn.player===p&&paletteHasCx(p,"099")&&paletteOthers(p,source).length>0,
  "palette-tina-combo":(p,source)=>paletteFrontCombo(p,source,"099"),
  "palette-tina-gain-stock":(_p,source)=>source.gainedAbilities?.includes("palette-tina-stock"),
  "palette-tina-gain-salvage":(_p,source)=>source.gainedAbilities?.includes("palette-tina-salvage"),
  "palette-yuri-combo":p=>paletteHasCx(p,"100")
});

function paletteMioGuards(card){
  return (card.paletteMioGuardUntil??[]).filter(turn=>turn>=match.turn.number);
}

function palettePartnerPower(p,card){
  const stage=stellaStage(p);
  const support=paletteAlly(card)?stage.filter(source=>source.uid!==card.uid&&paletteIs(source,"077")).length*500:0;
  if(paletteIs(card,"067"))return support+(paletteColors(stage.filter(sfnCharacter)).size>=4?1500:0);
  return support+paletteMioGuards(card).length*1500;
}

function paletteRankaPump(p,source,done){
  if(source.orientation!==0||!stellaStageSlot(players[p],source)){done();return}
  source.orientation=90;
  stellaRevealTop(p,top=>{
    if(!top||!botTriggerIcons(p,top).includes("ソウル")){done();return}
    sfnChooseMany(p,"パワーを＋2000するキャラ",stellaStage(p).filter(sfnCharacter),2,picks=>{
      for(const card of picks)autoRuleAddTurnStat(card,"power",2000);
      done();
    });
  });
}

function paletteSanaMemory(p,source,done){
  const board=players[p];
  const first=board.waiting.filter(card=>paletteIs(card,"058"));
  const second=board.waiting.filter(card=>paletteIs(card,"076"));
  if(!first.length&&!second.length){done();return}
  stellaConfirm(p,"控え室のみうと新吾を思い出にする？",use=>{
    if(!use){done();return}
    stellaChoose(p,"思い出にする せめてもの償い みう",first,miu=>{
      stellaChoose(p,"思い出にする 瓜生新吾",second,shingo=>{
        for(const card of [miu,shingo].filter(Boolean))stellaMove(board,"waiting",card,"memory");
        done();
      });
    });
  });
}

function paletteSanaTrade(p,source,done,{opposingUid}){
  const rival=players[1-p];
  const target=stellaStage(1-p).find(card=>card.uid===opposingUid);
  if(!target||target.orientation===180||stellaLevel(target)>1||sfnActive(target,"noReverse")){done();return}
  stellaConfirm(p,"レベル1以下のバトル相手をリバースする？",use=>{
    if(!use){done();return}
    target.orientation=180;
    autoRuleResolveReversals([{owner:p,source,target,slot:stellaStageSlot(rival,target),
      sourceSlot:stellaStageSlot(players[p],source)}],done);
  });
}

function paletteTinaEncore(p,source,done){
  const board=players[p];
  const cx=board.cx.find(card=>paletteIs(card,"099"));
  const slot=stellaStageSlot(board,source);
  if(!cx||!slot||!paletteOthers(p,source).length){done();return}
  stellaConfirm(p,"ティナと対応CXを控え室に置いて連動を使う？",use=>{
    if(!use){done();return}
    stellaMove(board,"cx",cx,"waiting");
    stellaMove(board,slot,source,"waiting");
    stellaSalvage(p,paletteAlly,()=>stellaChoose(p,"思い出にする 全てのはじまりの場所で ティナ",
      board.waiting.filter(card=>paletteIs(card,"090")),card=>{
        if(card)stellaMove(board,"waiting",card,"memory");
        (match.bot.paletteTinaReturns??=[]).push({player:p,turn:match.turn.number+2});
        done();
      },{optional:true}));
  });
}

function paletteTinaDrawActions(p){
  const pending=match.bot.paletteTinaReturns??[];
  const now=pending.filter(entry=>entry.player===p&&entry.turn===match.turn.number);
  if(!now.length)return [];
  match.bot.paletteTinaReturns=pending.filter(entry=>entry.player!==p||entry.turn>match.turn.number);
  return now.map(()=>({location:labels.memory,label:"全てのはじまりの場所で ティナ・思い出から登場",
    run:done=>stellaChoose(p,"思い出から舞台に置くティナ",players[p].memory.filter(card=>paletteIs(card,"090")),card=>{
      if(card)stellaPlace(p,"memory",card,done);
      else done();
    })
  }));
}

const paletteActions=Object.freeze({
  "palette-ranka-pump":paletteRankaPump,
  "palette-mio-entry":(p,source,done)=>sfnLoot(p,2,1,done,done),
  "palette-mio-combo":(p,source,done)=>stellaRevealTop(p,top=>{
    if(top&&(paletteAlly(top)||top.id.startsWith("OS14/")&&sfnEvent(top))){
      source.paletteMioGuardUntil=[...paletteMioGuards(source),match.turn.number+1];
    }
    done();
  }),
  "palette-mio-guard":(p,source,done)=>{
    const count=paletteMioGuards(source).filter(turn=>turn===match.turn.number).length;
    for(const card of stellaStage(1-p).filter(sfnCharacter))autoRuleAddTurnStat(card,"soul",-count);
    done();
  },
  "palette-ange-shingo-entry":(p,source,done)=>{autoRuleAddTurnStat(source,"power",3000);done()},
  "palette-ange-shingo-combo":(p,source,done)=>sfnLook(p,4,1,paletteAlly,()=>sfnBuffOne(p,sfnCharacter,1500,done)),
  "palette-konami-cx-pump":(p,source,done)=>{autoRuleAddTurnStat(source,"power",1500);done()},
  "palette-konami-reverse-combo":(p,source,done)=>frierenSearch(p,"同じOSのキャラをサーチ",paletteAlly,()=>{
    sfnApply(source,"paletteTwoStockEncore",1);
    done();
  }),
  "palette-sana-memory":paletteSanaMemory,
  "palette-sana-trade":paletteSanaTrade,
  "palette-sana-memory-combo":(p,source,done)=>sfnLoot(p,2,1,done,done),
  "palette-anzu-combo":(p,source,done)=>sfnLook(p,4,2,paletteAlly,()=>sfnBuffOne(p,sfnCharacter,1000,done)),
  "palette-tina-encore":paletteTinaEncore,
  "palette-tina-combo":(p,source,done)=>{
    const options=[["アタック時にストック",()=>grant("palette-tina-stock")],
      ["リバース時にキャラ回収",()=>grant("palette-tina-salvage")]];
    function grant(ability){(source.gainedAbilities??=[]).push(ability);done()}
    if(p===1&&players[p].hand.length<5)options.reverse();
    sfnChoice(p,"さいごのわがまま・得る能力",options,done);
  },
  "palette-tina-gain-stock":(p,source,done)=>stellaConfirm(p,"山札の上から1枚をストックに置く？",use=>
    use?sfnStockTop(p,1,done):done()),
  "palette-tina-gain-salvage":(p,source,done)=>stellaChoose(p,"控え室から手札に戻すキャラ",
    players[p].waiting.filter(sfnCharacter),card=>{
      if(card)stellaMove(players[p],"waiting",card,"hand");
      done();
    },{optional:true}),
  "palette-yuri-combo":(p,source,done)=>sfnPay(p,"2ストックでCXコンボを使う",2,0,()=>true,()=>
    frierenMill(p,3,false,milled=>botAbilityDamage(1-p,paletteColors(milled).size,done,source)),done)
});
