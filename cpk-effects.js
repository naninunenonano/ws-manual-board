"use strict";

const cpkIs=(card,number)=>card?.id.startsWith("CPK/")&&sameBotCardNumber(card.id,"CPK/WE53-"+number);
const cpkAlly=card=>sfnCharacter(card)&&["現実","VR"].some(trait=>matchesPracticeTrait(card,trait));
const cpkOthers=(p,source)=>stellaStage(p).filter(card=>card!==source&&cpkAlly(card));
const cpkCx=(p,number)=>players[p].cx.some(card=>cpkIs(card,number));
const cpkFrontNamed=(p,number)=>stellaStage(p).some(card=>cpkIs(card,number)&&sfnFront(p,card));
const cpkMikadoExperience=p=>players[p].level.some(card=>cpkIs(card,"65"));

function cpkLevelBonus(card){
  if(!cpkIs(card,"37"))return 0;
  return players.some(board=>board.level.includes(card)&&board.level.some(entry=>cpkIs(entry,"08"))&&
    board.memory.some(entry=>entry.faceUp&&cpkIs(entry,"08")))?8000:0;
}
const cpkExperience=p=>players[p].level.reduce((total,card)=>total+stellaLevel(card),0);

function cpkPower(p,card){
  const stage=stellaStage(p);
  if(!stage.includes(card))return 0;
  const own=match.turn.player===p;
  const supports=own?stage.filter(source=>source!==card&&cpkIs(source,"54")).length:0;
  let power=supports&&cpkAlly(card)?1000*supports:0;
  if(cpkIs(card,"61")&&cpkFrontNamed(p,"23"))power+=4000;
  if(cpkIs(card,"64")&&stage.every(cpkAlly))power+=2000;
  if(cpkIs(card,"11"))power+=1500*stage.filter(other=>other!==card&&cpkIs(other,"11")).length;
  if(cpkIs(card,"46")&&players[p].hand.length>=5)power+=1500;
  if(cpkHandEncore(p,card))power+=cpkIs(card,"13")?5500:3500;
  if(!own)return power;
  if(cpkIs(card,"53")&&cpkOthers(p,card).length)power+=3000;
  const singers=stage.filter(other=>other!==card&&cpkIs(other,"24")).length;
  if(singers&&cpkAlly(card))power+=2000*singers;
  if(cpkIs(card,"56"))power+=5000;
  if(cpkIs(card,"01"))power+=3000;
  if(cpkIs(card,"16")&&cpkOthers(p,card).length>=2)power+=4000;
  if(cpkIs(card,"23")&&cpkFrontNamed(p,"61"))power+=6000;
  if(cpkIs(card,"25"))power+=5000;
  if(cpkIs(card,"50")&&cpkOthers(p,card).length)power+=4000;
  if(cpkIs(card,"52")&&cpkOthers(p,card).length>=2)power+=2000;
  if(cpkIs(card,"62"))power+=1500*cpkOthers(p,card).length;
  return power;
}

function cpkTakeWaiting(p,title,eligible,done,{optional=false}={}){
  const board=players[p];
  stellaChoose(p,title,autoRuleBotOrderOpening(p,board.waiting.filter(eligible)),card=>{
    if(card)stellaMove(board,"waiting",card,"hand");
    done();
  },{optional});
}

function cpkHealBottom(p,to,done){
  const board=players[p];
  if(!board.clock.length){done();return}
  stellaConfirm(p,"クロックの一番下を"+labels[to]+"に置く？",use=>{
    if(use)botMove(board,"clock",0,to);
    done();
  });
}

function cpkDrawClimax(p,source,done){
  sfnNumber(p,"引く枚数を選ぶ",1,n=>stellaDraw(p,n,()=>{
    sfnChooseMany(p,"ソウル＋1を与える《現実》か《VR》",stellaStage(p).filter(cpkAlly),2,picks=>{
      for(const card of picks)autoRuleAddTurnStat(card,"soul",1);
      done();
    });
  }),done);
}

function cpkSwapClimax(p,source,done){
  const paired=cpkIs(source,"09")?["68","32"]:["70","30"];
  const eligible=card=>paired.some(number=>cpkIs(card,number));
  sfnPay(p,"コストで控え室に置く対応CX",0,1,eligible,()=>
    cpkTakeWaiting(p,"控え室から手札に戻す対応CX",eligible,done),done);
}

function cpkKaguyaAttackEnd(p,source,done){
  const board=players[p],cx=board.cx.find(card=>cpkIs(card,"31"));
  if(!cx){done();return}
  stellaConfirm(p,"CXを控え室に置いて連動を使う？",use=>{
    if(!use){done();return}
    stellaMove(board,"cx",cx,"waiting");
    sfnChooseMany(p,"控え室の《現実》か《VR》を3枚まで選ぶ",
      autoRuleBotOrderOpening(p,board.waiting.filter(cpkAlly)),3,picks=>{
        sfnChooseMany(p,"選んだカードのうち手札に戻す2枚",picks,Math.min(picks.length,2),hand=>{
          for(const card of hand)stellaMove(board,"waiting",card,"hand");
          for(const card of picks)if(!hand.includes(card))stellaMove(board,"waiting",card,"stock","bottom");
          done();
        },{optional:false});
      });
  });
}

function cpkYachiyoDeploy(p,source,done){
  sfnPay(p,"1ストックで山札の同名カードを舞台に置く",1,0,()=>true,()=>{
    const board=players[p];
    stellaChoose(p,"山札から舞台に置く《溢れ出た想い ヤチヨ》",board.deck.filter(card=>cpkIs(card,"27")),card=>{
      if(!card){shuffle(board.deck);done();return}
      stellaPlace(p,"deck",card,done,{placed:()=>shuffle(board.deck)});
    },{optional:true});
  },done);
}

function cpkTopChoice(p,includeWaiting,done){
  const board=players[p],top=board.deck.at(-1);
  if(!top||isBotControlled(p)){done();return}
  const body=showResolution(soloChoiceTitle(p,"山札の一番上を確認"),[top],effectChoiceImageUrl);
  for(const [label,dest,position] of [["山札の上に置く",null],["山札の下に置く","deck","bottom"],
    ...(includeWaiting?[["控え室に置く","waiting","top"]]:[])]){
    deckButton(body,label,()=>{
      closeResolution();
      if(dest)stellaMove(board,"deck",top,dest,position);
      resolveBoardRules(p,done);
    });
  }
}

function cpkFrontDeploy(p,source,done){
  const board=players[p];
  cpkHealBottom(p,"stock",()=>stellaChoose(p,"前列に置く《このお話の続き かぐや》",
    board.waiting.filter(card=>cpkIs(card,"28")),entrant=>{
      if(!entrant){done();return}
      const slots=botSlots.filter(slot=>slot.startsWith("front")&&!board[slot].length);
      sfnChoice(p,"かぐやを置く前列の枠",slots.map(slot=>[labels[slot],()=>{
        stellaMove(board,"waiting",entrant,slot);
        botStageEntry(p,entrant,"waiting",done);
      }]),done);
    }));
}

function cpkNoiEncore(p,source,done){
  const board=players[p];
  const cx=board.cx.find(card=>cpkIs(card,"69"));
  if(!cx){done();return}
  sfnPay(p,"コストで控え室に置く青のカード2枚",0,2,card=>botDefinition(card)?.color==="青",()=>{
    sfnChooseMany(p,"山札から手札に加える《現実》か《VR》",autoRuleBotOrderOpening(p,board.deck.filter(cpkAlly)),3,cards=>{
      stellaShow(p,"選んだカードを公開",cards,()=>{
        for(const card of cards)stellaMove(board,"deck",card,"hand");
        shuffle(board.deck);
        resolveBoardRules(p,done);
      });
    });
  },done,{extra:()=>stellaMove(board,"cx",cx,"waiting")});
}

function cpkEncoreBurn(p,source,done){
  sfnPay(p,"2ストックと手札1枚でマーカーの枚数分のダメージ",2,1,()=>true,()=>{
    const markers=stellaStage(p).filter(card=>sfnFront(p,card)).reduce((count,card)=>count+(card.markers?.length??0),0);
    botAbilityDamage(1-p,markers,done,source);
  },done);
}

function cpkFarewellAct(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||source.orientation!==0||!board.stock.length||sfnActive(source,"cpkLock")){done();return}
  autoRulePay(p,1);
  stellaMove(board,slot,source,"memory");
  cpkTakeWaiting(p,"控え室から回収する彩葉かヤチヨ",card=>cpkIs(card,"64")||cpkIs(card,"16"),done);
}

function cpkYachiyoCancel(target,source,result,done){
  const p=1-target;
  if(!result.cancelled||!cpkIs(source,"16")||!stellaStage(p).includes(source)||
      !sfnActive(source,"cpkYachiyoCancel")||sfnActive(source,"cpkYachiyoCancelUsed")){done();return}
  sfnApply(source,"cpkYachiyoCancelUsed");
  const board=players[p];
  stellaChoose(p,"控え室からストックに置く《現実》か《VR》",board.waiting.filter(cpkAlly),card=>{
    if(card)stellaMove(board,"waiting",card,"stock");
    done();
  },{optional:true});
}

function cpkPlaceMarker(p,slot,source,host){
  const board=players[p];
  board[slot].splice(board[slot].indexOf(source),1);
  for(const marker of source.markers??[]){
    marker.card.faceUp=true;
    board[botMarkerExitZone(marker)].push(marker.card);
  }
  delete source.markers;
  source.orientation=0;
  autoRuleStageChange(source,slot,"marker",p);
  (host.markers??=[]).push({card:source,faceUp:true});
  recordBotMovement(p,source,slot,"marker");
}

function cpkExchangeMarker(p,host,marker,done){
  const board=players[p],slot=stellaStageSlot(board,host);
  if(!slot||!host.markers?.some(item=>item.card===marker)){done();return}
  host.markers=host.markers.filter(item=>item.card!==marker);
  cpkPlaceMarker(p,slot,host,marker);
  marker.faceUp=true;
  marker.orientation=0;
  board[slot].push(marker);
  recordBotMovement(p,marker,"marker",slot);
  done();
}

function cpkChange(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  if(!slot||source.orientation!==0){done();return}
  const number=cpkIs(source,"26")?"25":cpkIs(source,"22")?"20":cpkIs(source,"57")?"56":"50";
  const markerCards=(source.markers??[]).filter(item=>item.faceUp).map(item=>item.card);
  stellaChoose(p,"チェンジで同じ枠に置くキャラ",[...markerCards,...board.waiting].filter(card=>cpkIs(card,number)),card=>{
    if(!card){done();return}
    source.orientation=90;
    const finish=()=>{
      sfnApply(card,"cpkChangeEnd");
      card.cpkChangeMarkerUid=source.uid;
      resolveBoardRules(p,done);
    };
    if(markerCards.includes(card)){
      cpkExchangeMarker(p,source,card,()=>cpkIs(card,"25")?cpkHealBottom(p,"waiting",finish):finish());
      return;
    }
    stellaMove(board,"waiting",card,slot);
    cpkPlaceMarker(p,slot,source,card);
    if(cpkIs(card,"25"))cpkHealBottom(p,"waiting",finish);else finish();
  },{optional:true});
}

const cpkEvents=Object.freeze({
  "cpk-29-event":(p,done)=>{
    const board=players[p];
    if(board.level.length===2){
      if(board.clock.length)botMove(board,"clock",0,"waiting");
      done("memory");
      return;
    }
    if(board.level.length<3){done();return}
    sfnPay(p,"1ストックと対応する手札1枚で相手のキャラをレスト",
      1,1,card=>cpkIs(card,"28")||cpkIs(card,"64"),()=>stellaChoose(p,"レストする相手のキャラ",
        stellaStage(1-p).filter(stellaCanTarget),card=>{
          if(card)card.orientation=90;
          done();
        }),done);
  },
  "cpk-67-event":(p,done)=>{
    const board=players[p];
    cpkTakeWaiting(p,"控え室から戻す《現実》か《VR》",cpkAlly,()=>{
      if(!board.level.length){done();return}
      stellaConfirm(p,"このイベントをレベル置場に置く？",use=>{
        if(!use){done();return}
        const levels=[...board.level];
        done("level",undefined,resume=>stellaChoose(p,"控え室に置くレベル置場のカード",levels,card=>{
          if(card)stellaMove(board,"level",card,"waiting");
          resume();
        }));
      });
    });
  }
});

function cpkExperienceReversals(p,source){
  const board=players[p],events=board.level.filter(card=>cpkIs(card,"67"));
  if(p!==match.turn.player||events.length!==1||sfnActive(events[0],"cpkTsukuyomiUsed")||
      !matchesPracticeTrait(source,"VR")||!source.markers?.length)return [];
  const [event]=events;
  sfnApply(event,"cpkTsukuyomiUsed");
  return [{owner:p,location:labels.level,label:"仮想空間「ツクヨミ」・山札の上を公開",run:done=>
    stellaRevealTop(p,top=>{
      if(!top||(!cpkIs(top,"67")&&(top.cx||stellaLevel(top)<2))){done();return}
      sfnChoice(p,"公開したカードの行き先",[
        ["手札に加える",()=>{stellaMove(board,"deck",top,"hand");resolveBoardRules(p,done)}],
        ["ストックに置く",()=>{stellaMove(board,"deck",top,"stock");resolveBoardRules(p,done)}]
      ],done);
    })
  }];
}

const cpkConditions=Object.freeze({
  "cpk-19-experience":p=>cpkExperience(p)>=8000,
  "cpk-20-top":p=>players[p].cx.some(card=>card.cx),
  "cpk-57-bottom":(p,source,{opposingUid})=>stellaStage(1-p).some(card=>card.uid===opposingUid&&stellaLevel(card)>players[1-p].level.length),
  "cpk-58-cx":(p,source,{placedCx})=>placedCx&&botTriggerIcons(p,placedCx).includes("ドロー"),
  "cpk-58-burn":p=>match.turn.player===p,
  "cpk-63-alarm":(p,source)=>players[p].clock.at(-1)===source,
  "cpk-02-cx":(p,source)=>!sfnActive(source,"cpkLock"),
  "cpk-03-attack":p=>stellaStage(p).some(cpkInviteIroha),
  "cpk-40-attack":p=>stellaStage(p).some(card=>cpkIs(card,"03")),
  "cpk-34-attack":(p,source)=>!stellaStage(p).some(card=>card!==source&&!sfnFront(p,card)),
  "cpk-45-loot":(p,source)=>cpkOthers(p,source).length>=2,
  "cpk-46-reverse":p=>players[p].hand.length>=5,
  "cpk-47-cx":(p,source,{placedCx})=>placedCx&&botTriggerIcons(p,placedCx).includes("ドロー"),
  "cpk-12-rescue":(p,source,{defender})=>defender&&defender!==source&&cpkAlly(defender)&&players[p].stock.length>0,
  "cpk-17-mill":p=>stellaStage(p).some(cpkAlly),
  "cpk-18-recover":p=>match.turn.player===p,
  "cpk-48-bottom":(p,source,{opposingUid})=>stellaStage(1-p).some(card=>card.uid===opposingUid&&botEffectCard(card).cost<=0),
  "cpk-53-look":p=>players[p].cx.some(card=>botTriggerIcons(p,card).includes("ドロー")),
  "cpk-14-reverse":(p,source,{opposingUid})=>stellaStage(1-p).some(card=>card.uid===opposingUid&&stellaLevel(card)<=1&&card.orientation!==180),
  "cpk-16-combo":p=>cpkCx(p,"30"),
  "cpk-23-combo":p=>cpkCx(p,"31")&&cpkFrontNamed(p,"61"),
  "cpk-25-combo":p=>cpkCx(p,"32"),
  "cpk-change-end":(p,source)=>sfnActive(source,"cpkChangeEnd"),
  "cpk-52-attack":(p,source)=>{
    const slot=stellaStageSlot(players[p],source);
    if(!slot?.startsWith("front")||cpkOthers(p,source).length<2)return false;
    const opposing=players[1-p][autoRuleOpposite(slot)].at(-1);
    return opposing&&stellaLevel(opposing)===2;
  },
  "cpk-25-encore":(p,source)=>{
    const slot=stellaStageSlot(players[p],source);
    if(!slot||p!==match.turn.player||!sfnActive(source,"cpkEncoreBurn"))return false;
    const opponent=slot.startsWith("front")?players[1-p][autoRuleOpposite(slot)].at(-1):null;
    return !opponent||opponent.orientation===180;
  },
  "cpk-27-deploy":p=>p===match.turn.player&&match.turn.phase==="main",
  "cpk-27-deploy-from-deck":p=>p===match.turn.player&&match.turn.phase==="main",
  "cpk-27-combo":p=>cpkCx(p,"33"),
  "cpk-28-combo":p=>cpkCx(p,"70")&&cpkFrontNamed(p,"64"),
  "cpk-28-restand":(p,source)=>!sfnActive(source,"cpkRestandUsed"),
  "cpk-50-grant":(p,source,{placedCx})=>cpkIs(placedCx,"68"),
  "cpk-50-mill":(p,source)=>sfnActive(source,"cpkIrohaCombo"),
  "cpk-50-top":(p,source)=>sfnActive(source,"cpkIrohaCombo"),
  "cpk-54-combo":(p,source)=>p===match.turn.player&&cpkCx(p,"69")&&cpkMikadoExperience(p)&&stellaStage(p).some(card=>card!==source),
  "cpk-62-combo":p=>cpkCx(p,"69")&&cpkMikadoExperience(p),
  "cpk-62-bottom":(p,source)=>sfnActive(source,"cpkRaiBottom"),
  "cpk-64-combo":(p,source,{placedCx})=>cpkIs(placedCx,"70")&&cpkExperience(p)>=8000&&sfnFront(p,source)&&
    stellaStage(p).filter(card=>sfnFront(p,card)).length<=2,
  "cpk-65-combo":p=>cpkCx(p,"69")&&cpkMikadoExperience(p),
  "cpk-65-leave":(p,source)=>sfnActive(source,"cpkMikadoLeave"),
  "cpk-08-reverse":p=>stellaStage(p).every(cpkAlly)
});

const cpkActions=Object.freeze({
  "cpk-01-retreat":(p,source,done)=>stellaChoose(p,"レストして後列に移すキャラ",cpkOthers(p,source),card=>{
    if(!card)return done();
    card.orientation=90;
    cpkMoveToSlot(p,card,["back0","back1"],done);
  }),
  "cpk-01-replace":cpkReplace,
  "cpk-02-clock":(p,source,done)=>paletteClockSwap(p,done),
  "cpk-02-cx":(p,source,done)=>stellaConfirm(p,"ヤチヨを手札に戻して山札の上を確認する？",use=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!use||!slot||!stellaMove(board,slot,source,"hand"))return done();
    sfnSortTop(p,p,2,()=>sfnBuffOne(p,sfnCharacter,1000,done),{mill:false});
  }),
  "cpk-invite":cpkInvite,
  "cpk-03-attack":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",4000);
    autoRuleAddTurnStat(source,"soul",1);
    done();
  },
  "cpk-04-entry":(p,source,done)=>stellaRevealTop(p,top=>{
    if(!top||!(cpkAlly(top)||sfnEvent(top)))return done();
    const targets=stellaStage(1-p).filter(card=>sfnFront(1-p,card)&&stellaCanTarget(card)&&stellaLevel(card)<=0);
    stellaChoose(p,"控え室に置く相手の前列のキャラ",targets,card=>{
      const board=players[1-p];
      if(card)stellaMove(board,stellaStageSlot(board,card),card,"waiting");
      done();
    },{optional:true});
  }),
  "cpk-04-exit":(p,source,done)=>sfnPay(p,"1ストックと山札上1枚をクロックに置いて回収",1,0,()=>true,()=>
    mjsTopToClock(p,found=>found?stellaSalvage(p,cpkAlly,done):done()),done),
  "cpk-05-search":(p,source,done)=>sfnPay(p,"手札の《現実》か《VR》を控え室へ",0,1,cpkAlly,()=>
    frierenSearch(p,"仮想空間「ツクヨミ」を探す",card=>cpkIs(card,"67"),done),done),
  "cpk-05-power":(p,source,done)=>sfnBuffOne(p,cpkAlly,1500,done),
  "cpk-06-look":(p,source,done)=>{
    const board=players[p];
    if(!board.hand.some(cpkAlly))return done();
    stellaChoose(p,"コストで控え室に置く他のキャラ",stellaStage(p).filter(card=>card!==source),card=>{
      if(!card)return done();
      sfnPay(p,"手札の《現実》か《VR》を控え室へ",0,1,cpkAlly,()=>{
        stellaMove(board,stellaStageSlot(board,card),card,"waiting");
        sfnLook(p,3,1,()=>true,done,{reveal:false});
      },done);
    },{optional:true});
  },
  "cpk-06-replace":cpkReplace,
  "cpk-10-search":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot)return done();
    sfnPay(p,"手札1枚を控え室に置き、自身を山札の下へ",0,1,()=>true,()=>{
      stellaMove(board,slot,source,"deck","bottom");
      frierenSearch(p,"手札に加える《現実》か《VR》",cpkAlly,done);
    },done);
  },
  "cpk-34-look":(p,source,done)=>sfnSortTop(p,p,2,done),
  "cpk-34-attack":(p,source,done)=>stellaConfirm(p,"山札の上を控え室に置く？",use=>{
    if(!use)return done();
    frierenMill(p,1,false,([card])=>{
      if(!card||!sfnCharacter(card)||stellaLevel(card)>0||!players[p].waiting.includes(card))return done();
      cpkMoveToSlot(p,card,["back0","back1"],done,{from:"waiting"});
    });
  }),
  "cpk-35-reveal":(p,source,done)=>sfnPay(p,"手札1枚を控え室に置いて山札上を公開",0,1,()=>true,()=>
    stellaRevealTop(p,top=>{
      if(!top)return done();
      const level=top.cx?0:stellaLevel(top);
      stellaSalvage(p,card=>sfnCharacter(card)&&stellaLevel(card)<=level,()=>{
        if(level<3)return done();
        stellaChoose(p,"相手アンコール時に手札に戻せるキャラ",stellaStage(p),card=>{
          if(card)sfnApply(card,"cpkReturn",1);
          done();
        });
      });
    }),done),
  "cpk-36-cx":cpkDiscardRecover,
  "cpk-36-bond":cpkDiscardRecover,
  "cpk-level-swap":cpkLevelSwap,
  "cpk-clock-look":cpkPayClock,
  "cpk-39-search":cpkPayClock,
  "cpk-39-attack":(p,source,done)=>cpkTopChoice(p,false,()=>{
    autoRuleAddTurnStat(source,"power",2000);done();
  }),
  "cpk-40-attack":(p,source,done,context)=>{
    autoRuleAddTurnStat(source,"power",4000);
    navelDouble(p,source,done,context);
  },
  "cpk-41-power":(p,source,done)=>sfnBuffOne(p,cpkAlly,500,done),
  "cpk-42-recover":cpkDiscardRecover,
  "cpk-43-reveal":(p,source,done)=>stellaRevealTop(p,top=>
    top&&cpkAlly(top)?sfnBuffOne(p,sfnCharacter,2000,done):done()),
  "cpk-43-entry":cpkDiscardRecover,
  "cpk-43-exit":cpkDiscardRecover,
  "cpk-44-lock":(p,source,done)=>stellaChoose(p,"移動・手札戻し・思い出送りを封じるキャラ",
    stellaStage(1-p).filter(stellaCanTarget),card=>{
      if(card)sfnApply(card,"cpkLock");
      done();
    }),
  "cpk-44-swap":cpkExchangeCx,
  "cpk-45-loot":(p,source,done)=>stellaConfirm(p,"1枚引いて手札を1枚控え室に置く？",use=>
    use?stellaDraw(p,1,()=>stellaDiscard(p,done)):done()),
  "cpk-45-mill":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!board.stock.length)return done();
    autoRulePay(p,1);
    stellaMove(board,slot,source,"waiting");
    frierenMill(p,2,false,cards=>{
      const level=cards.reduce((sum,card)=>sum+(card.cx?0:stellaLevel(card)),0);
      stellaSalvage(p,card=>cpkAlly(card)&&stellaLevel(card)<=level,done);
    });
  },
  "cpk-46-reverse":(p,source,done)=>stellaSalvage(p,cpkAlly,()=>stellaDiscard(p,done)),
  "cpk-46-move":(p,source,done)=>cpkMoveToSlot(p,source,
    botSlots.filter(slot=>slot.startsWith("front")&&players[1-p][autoRuleOpposite(slot)].length),done,{optional:true}),
  "cpk-47-cx":(p,source,done)=>{
    const blue=stellaStage(p).filter(card=>sfnCharacter(card)&&botDefinition(card).color==="青");
    stellaChoose(p,"パワー＋1000とトリガー2回を与える青のキャラ",blue,card=>{
      if(card){
        autoRuleAddTurnStat(card,"power",1000);
        (card.gainedAbilities??=[]).push("cpk-double");
      }
      done();
    });
  },
  "cpk-p01-search":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で山札からサーチ",1,1,()=>true,()=>
    frierenSearch(p,"手札に加える《現実》か《VR》",cpkAlly,done),done),

  "cpk-69-play":cpkDrawClimax,
  "cpk-07-power":(p,source,done)=>{
    const board=players[p];
    const count=[...board.cx,...board.waiting].filter(card=>card.cx&&(cpkIs(card,"68")||botTriggerIcons(p,card).includes("カムバック"))).length;
    sfnBuffOne(p,()=>true,500*count,done);
  },
  "cpk-07-look":(p,source,done)=>sfnPay(p,"コストで控え室に置く手札",0,1,()=>true,()=>
    sfnLook(p,4,1,card=>cpkAlly(card)||cpkIs(card,"67"),done),done),
  "cpk-09-swap":cpkSwapClimax,
  "cpk-12-reveal":(p,source,done)=>stellaRevealTop(p,top=>{
    if(!top||!(cpkAlly(top)||sfnEvent(top)))return done();
    const front=stellaStage(1-p).filter(card=>sfnFront(1-p,card)&&stellaCanTarget(card));
    stellaChoose(p,"パワーを－4500する相手の前列のキャラ",front,card=>{
      if(card){
        autoRuleAddTurnStat(card,"power",-4500);
        sfnApply(card,"cpkPancake");
        cpkCheckPancake(1-p);
      }
      done();
    });
  }),
  "cpk-12-rescue":(p,source,done,{defender,defending})=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||defending()!==defender||sfnActive(defender,"cpkLock"))return done();
    sfnPay(p,"1ストックと自身を控え室に置き、アタックされたキャラを手札に戻す？",1,0,()=>true,()=>{
      stellaMove(board,slot,source,"waiting");
      stellaMove(board,stellaStageSlot(board,defender),defender,"hand");
      done();
    },done);
  },
  "cpk-13-attack":(p,source,done)=>{
    const count=stellaStage(p).reduce((n,card)=>n+(sfnFront(p,card)?card.markers?.length??0:0),0);
    if(!count)return done();
    stellaAllyPower(p,done,3000*count,card=>card!==source);
  },
  "cpk-15-power":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",1000*stellaStage(1-p).length);
    done();
  },
  "cpk-15-entry":cpkDiscardRecover,
  "cpk-15-exit":cpkDiscardRecover,
  "cpk-17-mill":stellaMillChoice,
  "cpk-18-recover":(p,source,done)=>cpkCanRecover(p)?
    cpkTakeWaiting(p,"手札に戻す《現実》か《VR》",cpkAlly,done,{optional:true}):done(),
  "cpk-18-replace":cpkReplace,
  "cpk-48-bottom":(p,source,done,{opposingUid})=>{
    const board=players[1-p],target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target||botEffectCard(target).cost>0)return done();
    stellaConfirm(p,"バトル相手を山札の下に置く？",use=>{
      if(use)stellaMove(board,stellaStageSlot(board,target),target,"deck","bottom");
      done();
    });
  },
  "cpk-48-move":cpkMoveOpponent,
  "cpk-49-power":(p,source,done)=>stellaAllyPower(p,done,3000,cpkAlly),
  "cpk-49-grant":(p,source,done)=>{
    for(const card of stellaStage(p))(card.gainedAbilities??=[]).push("cpk-49-trigger");
    done();
  },
  "cpk-51-recover":(p,source,done)=>{
    const board=players[p],hand=board.hand.slice();
    const count=board.waiting.filter(card=>cpkIs(card,"65")).length;
    if(isBotControlled(p))hand.sort((a,b)=>Number(cpkIs(a,"65"))-Number(cpkIs(b,"65")));
    sfnChooseMany(p,"帝を回収する枚数だけ手札を控え室へ",hand,isBotControlled(p)?Math.min(3,count):3,picks=>{
      for(const card of picks)stellaMove(board,"hand",card,"waiting");
      const take=n=>n?cpkTakeWaiting(p,"“ブラックオニキス”帝を回収",card=>cpkIs(card,"65"),()=>take(n-1)):done();
      take(picks.length);
    });
  },
  "cpk-51-protect":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot)return done();
    stellaMove(board,slot,source,"waiting");
    stellaChoose(p,"パワー＋3500と選択耐性を与える帝",stellaStage(p).filter(card=>cpkIs(card,"65")),target=>{
      if(target){
        autoRuleAddTurnStat(target,"power",3500);
        sfnApply(target,"cpkProtect");
      }
      done();
    });
  },
  "cpk-53-look":(p,source,done)=>{
    const costs=stellaStage(p).filter(card=>card!==source&&card.orientation===0);
    stellaChoose(p,"5枚まで見るためレストするキャラ",costs,card=>{
      if(!card)return done();
      card.orientation=90;
      sfnLook(p,5,1,cpkAlly,done);
    },{optional:true});
  },
  "cpk-55-cx":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",4000);
    autoRuleAddTurnStat(source,"soul",1);
    done();
  },
  "cpk-14-swap":cpkSwapClimax,
  "cpk-14-reverse":(p,source,done,{opposingUid})=>{
    const rival=players[1-p],target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    const slot=target&&stellaStageSlot(rival,target),sourceSlot=stellaStageSlot(players[p],source);
    if(!slot||target.orientation===180||autoRuleCannotReverse(1-p,target)){done();return}
    stellaConfirm(p,"バトル相手をリバースする？",use=>{
      if(!use){done();return}
      target.orientation=180;
      autoRuleResolveReversals([{owner:p,source,target,slot,sourceSlot}],done);
    });
  },
  "cpk-16-combo":(p,source,done)=>sfnLook(p,4,1,card=>cpkAlly(card)||sfnEvent(card),()=>{
    sfnApply(source,"cpkYachiyoCancel");done();
  }),
  "cpk-19-experience":(p,source,done)=>{
    const board=players[p];
    stellaChoose(p,"レベルを－1する自分のキャラ",stellaStage(p),target=>{
      if(target)oshiChangeLevel(target,-1);
      stellaChoose(p,"ストックの下に置く新たな人生 ヤチヨ",board.waiting.filter(card=>cpkIs(card,"19")),card=>{
        if(card)stellaMove(board,"waiting",card,"stock","bottom");
        done();
      },{optional:true});
    });
  },
  "cpk-20-attack":(p,source,done)=>{
    autoRuleAddTurnStat(source,"power",2000*stellaStage(1-p).length);
    done();
  },
  "cpk-20-top":(p,source,done,context)=>cpkBattleToDeck(p,context.opposingUid,"top",done),
  "cpk-21-lock":(p,source,done)=>stellaChoose(p,"バトル中にイベントと助太刀を禁止する相手キャラ",
    stellaStage(1-p).filter(stellaCanTarget),target=>{
      if(target)sfnApply(target,"cpkCounterLock");
      done();
    }),
  "cpk-21-swap":cpkClockExchange,
  "cpk-22-reset":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で相手のストックを入れ替える",1,1,()=>true,
    ()=>paletteSakunoStockReset(p,done),done),
  "cpk-24-entry":(p,source,done)=>cpkHealBottom(p,"waiting",()=>
    stellaLookAndTake(p,3,card=>card.cx||sfnEvent(card),false,taken=>taken?stellaDiscard(p,done):done())),
  "cpk-56-burn":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で相手の山札の下から4枚を控え室へ",1,1,()=>true,()=>
    frierenMill(1-p,4,true,cards=>botAbilityDamage(1-p,cards.filter(card=>card.cx).length,done,source)),done),
  "cpk-57-bottom":(p,source,done,context)=>cpkBattleToDeck(p,context.opposingUid,"bottom",done),
  "cpk-58-cx":(p,source,done)=>sfnChooseMany(p,"パワー＋3000するキャラを2枚まで選ぶ",stellaStage(p),2,targets=>{
    for(const card of targets)autoRuleAddTurnStat(card,"power",3000);
    done();
  }),
  "cpk-58-burn":(p,source,done)=>{
    if(!stellaStage(p).every(card=>botDefinition(card).color==="青"))return done();
    sfnPay(p,"2ストックと手札3枚で3ダメージと相手後列の起動禁止",2,3,()=>true,()=>
      botAbilityDamage(1-p,3,()=>{
        for(const card of stellaStage(1-p))if(!sfnFront(1-p,card))sfnApply(card,"cpkActLock",1);
        done();
      },source),done);
  },
  "cpk-59-bottom":cpkBackupBottom,
  "cpk-60-recover":(p,source,done)=>stellaChoose(p,"控え室に置く他の《現実》か《VR》",cpkOthers(p,source),card=>{
    if(!card)return done();
    const board=players[p];
    stellaMove(board,stellaStageSlot(board,card),card,"waiting");
    stellaSalvage(p,cpkAlly,done);
  },{optional:true}),
  "cpk-60-bounce":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source),rival=players[1-p];
    if(!slot)return done();
    stellaMove(board,slot,source,"waiting");
    stellaChoose(p,"手札に戻す相手のキャラ",stellaStage(1-p).filter(stellaCanTarget),card=>{
      if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"hand");
      done();
    });
  },
  "cpk-63-refresh":(p,source,done)=>{
    if(players[p].deck.length>6)return done();
    stellaConfirm(p,"控え室をすべて山札に戻してシャッフルする？",use=>{
      if(use)cpkRestoreWaiting(p);
      done();
    });
  },
  "cpk-63-alarm":(p,source,done)=>cpkTopChoice(p,true,done),
  "cpk-66-stock":(p,source,done)=>oshiTopStock(p,card=>sfnCharacter(card)&&stellaLevel(card)<=0,done),
  "cpk-66-choice":cpkIrohaChoice,
  "cpk-23-combo":cpkKaguyaAttackEnd,
  "cpk-25-heal":(p,source,done)=>cpkHealBottom(p,"waiting",done),
  "cpk-change":cpkChange,
  "cpk-change-end":(p,source,done)=>{
    const original=(source.markers??[]).find(item=>item.card.uid===source.cpkChangeMarkerUid)?.card;
    delete source.cpkChangeMarkerUid;
    if(original)cpkExchangeMarker(p,source,original,done);else done();
  },
  "cpk-26-loot":(p,source,done)=>sfnLoot(p,2,1,done,done),
  "cpk-52-attack":(p,source,done)=>{autoRuleAddTurnStat(source,"power",6000);done()},
  "cpk-25-combo":(p,source,done)=>botAbilityDamage(1-p,1,()=>{sfnApply(source,"cpkEncoreBurn");done()},source),
  "cpk-25-encore":cpkEncoreBurn,
  "cpk-27-deploy":cpkYachiyoDeploy,
  "cpk-27-deploy-from-deck":cpkYachiyoDeploy,
  "cpk-27-combo":(p,source,done)=>sfnPay(p,"1ストックと手札1枚で相手の山札を確認",1,1,()=>true,()=>
    sfnSortTop(p,1-p,3,()=>{autoRuleAddTurnStat(source,"power",1000);done()}),done),
  "cpk-28-combo":(p,source,done)=>stellaRevealTop(p,top=>{
    const buff=()=>{autoRuleAddTurnStat(source,"power",1000);done()};
    if(top)botAbilityDamage(1-p,(top.cx?0:stellaLevel(top))+1,buff,source);
    else buff();
  }),
  "cpk-28-restand":(p,source,done)=>{
    sfnApply(source,"cpkRestandUsed");
    sfnPay(p,"4ストックと対応する手札1枚でスタンド",4,1,card=>cpkIs(card,"28")||cpkIs(card,"64"),()=>{
      if(stellaStage(p).includes(source))source.orientation=0;
      done();
    },done);
  },
  "cpk-50-grant":(p,source,done)=>{sfnApply(source,"cpkIrohaCombo");done()},
  "cpk-50-mill":(p,source,done)=>sfnNumber(p,"山札から控え室に置く枚数",3,n=>
    frierenMill(p,n,false,milled=>{
      const level=milled.filter(card=>sfnCharacter(card)||cpkIs(card,"67")).length;
      cpkTakeWaiting(p,"控え室から戻すレベル"+level+"以下のキャラ",card=>sfnCharacter(card)&&stellaLevel(card)<=level,done,{optional:true});
    }),done),
  "cpk-50-top":(p,source,done)=>cpkTopChoice(p,true,done),
  "cpk-54-combo":cpkNoiEncore,
  "cpk-62-combo":(p,source,done)=>cpkTopChoice(p,false,()=>
    cpkTakeWaiting(p,"控え室から戻すキャラ",sfnCharacter,()=>{sfnApply(source,"cpkRaiBottom");done()},{optional:true})),
  "cpk-62-bottom":(p,source,done,{opposingUid})=>{
    const board=players[1-p],target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target){done();return}
    stellaConfirm(p,"リバースしたキャラを山札の下に置く？",use=>{
      const slot=stellaStageSlot(board,target);
      if(use&&slot)stellaMove(board,slot,target,"deck","bottom");
      done();
    });
  },
  "cpk-64-combo":cpkFrontDeploy,
  "cpk-65-heal":(p,source,done)=>cpkHealBottom(p,"waiting",()=>{autoRuleAddTurnStat(source,"power",1500);done()}),
  "cpk-65-combo":(p,source,done)=>sfnChoice(p,"“ブラックオニキス”帝・CXコンボ",[
    ["相手の控え室から4枚まで山札に戻す",()=>sfnReturnRival(p,4,done)],
    ["4ダメージを与え、ターン終了時に控え室へ",()=>botAbilityDamage(1-p,4,()=>{sfnApply(source,"cpkMikadoLeave");done()},source)]
  ],done),
  "cpk-65-leave":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(slot)stellaMove(board,slot,source,"waiting");
    done();
  },
  "cpk-08-reverse":(p,source,done)=>stellaRevealTop(p,top=>{
    if(!top||top.cx||stellaLevel(top)<1){done();return}
    stellaConfirm(p,"《お別れの時 かぐや》を手札に戻す？",use=>{
      const board=players[p],slot=stellaStageSlot(board,source);
      if(use&&slot)stellaMove(board,slot,source,"hand");
      done();
    });
  }),
  "cpk-08-memory":cpkFarewellAct,
  "cpk-37-look":(p,source,done)=>stellaLookAndTake(p,4,card=>cpkIs(card,"64")||cpkIs(card,"16"),false,taken=>
    taken?stellaDiscard(p,done):done()),
  "cpk-37-power":(p,source,done)=>{autoRuleAddTurnStat(source,"power",3000);done()},
  "cpk-61-entry":(p,source,done)=>sfnPay(p,"コストで控え室に置く《現実》か《VR》",0,1,cpkAlly,()=>
    stellaChoose(p,"舞台に置く《初めての世界 かぐや》",players[p].waiting.filter(card=>cpkIs(card,"23")),card=>
      card?stellaPlace(p,"waiting",card,done):done()),done),
  "cpk-61-swap":(p,source,done)=>stellaChoose(p,"スタンドして入れ替える《初めての世界 かぐや》",
    stellaStage(p).filter(card=>cpkIs(card,"23")&&oshiCanMove(card)),card=>{
      const board=players[p],a=stellaStageSlot(board,source),b=stellaStageSlot(board,card);
      if(a&&b&&oshiCanMove(source)){
        board[a][board[a].length-1]=card;
        board[b][board[b].length-1]=source;
        card.orientation=0;
        source.orientation=0;
      }
      done();
    },{optional:true})
});

function cpkFirstTurn(){
  if(!isAutoRules()||match.turn.number>2)return;
  const p=match.turn.player,board=players[p];
  if(match.turn.number!==(p===match.firstPlayer?1:2))return;
  const actions=board.waiting.filter(card=>cpkIs(card,"10")).map(card=>({
    label:stellaName(card)+"・手札に戻す",location:labels.waiting,
    run:done=>stellaConfirm(p,"第1ターン・かぐやを手札に戻す？",use=>{
      if(use)stellaMove(board,"waiting",card,"hand");
      done();
    })
  }));
  if(actions.length)runRuleOperation(done=>botResolveTriggered(p,actions,done));
}

function cpkReturnActions(p){
  if(match.turn.player===p)return [];
  return stellaStage(p).filter(card=>sfnActive(card,"cpkReturn")).map(card=>({
    label:stellaName(card)+"・手札に戻す",location:botActionLocation(p,card),
    run:done=>stellaConfirm(p,stellaName(card)+"を手札に戻す？",use=>{
      const board=players[p],slot=stellaStageSlot(board,card);
      if(use&&slot)stellaMove(board,slot,card,"hand");
      done();
    })
  }));
}

function cpkMoveToSlot(p,source,slots,done,{optional=false,from}={}){
  const board=players[p],origin=from??stellaStageSlot(board,source);
  if(!origin||(isStageZone(origin)&&!oshiCanMove(source))){done();return}
  const choices=slots.filter(slot=>!board[slot].length).map(slot=>[labels[slot],()=>{
    const moved=stellaMove(board,origin,source,slot);
    if(moved&&!isStageZone(origin))botStageEntry(p,moved,origin,done);
    else done();
  }]);
  sfnChoice(p,"移動先を選ぶ",choices,done,{optional});
}

function cpkReplace(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source),hand=cpkIs(source,"01"),farewell=cpkIs(source,"18");
  if(!slot||!board.stock.length||(hand&&source.orientation!==0))return done();
  autoRulePay(p,1);
  stellaMove(board,slot,source,"waiting");
  if(!hand&&board.level.length<(farewell?2:1))return done();
  const from=hand||farewell?"hand":"waiting";
  const candidates=board[from].filter(card=>hand?cpkAlly(card)&&autoRuleHandLevel(p,card,botDefinition(card))<=board.level.length:cpkIs(card,farewell?"24":"18"));
  stellaChoose(p,"同じ枠に置くキャラ",candidates,card=>{
    if(!card)return done();
    stellaMove(board,from,card,slot);
    botStageEntry(p,card,from,done);
  },{optional:hand||farewell});
}

function cpkActivationReady(p,card,id){
  const board=players[p];
  switch(id){
    case "cpk-08-memory":return !sfnActive(card,"cpkLock")&&card.orientation===0&&board.stock.length>0;
    case "cpk-01-replace":return card.orientation===0&&board.stock.length>0;
    case "cpk-21-swap":
    case "cpk-18-replace":
    case "cpk-06-replace":
    case "cpk-45-mill":return board.stock.length>0;
    case "cpk-48-move":
    case "cpk-10-search":return board.hand.length>0;
    case "cpk-clock-look":return board.waiting.some(cpkAlly);
    default:return true;
  }
}

const cpkInviteIroha=card=>cpkIs(card,"40")||cpkIs(card,"P02S");
function cpkInvite(p,source,done){
  const board=players[p],eligible=cpkIs(source,"03")?cpkInviteIroha:card=>cpkIs(card,"03");
  const cards=board.deck.filter(eligible);
  if(isBotControlled(p)&&!cards.length)return done();
  sfnPay(p,"手札1枚で山札から相方を舞台へ",0,1,()=>true,()=>{
    stellaChoose(p,"舞台に置く《遊びの誘い》",cards,card=>{
      if(!card){shuffle(board.deck);done();return}
      stellaPlace(p,"deck",card,done,{placed:()=>shuffle(board.deck)});
    },{optional:true});
  },done);
}

function cpkPayClock(p,source,done){
  const board=players[p],search=cpkIs(source,"39"),slot=stellaStageSlot(board,source);
  if(!slot||(search&&!board.stock.length))return done();
  stellaChoose(p,"クロックの下に置く《現実》か《VR》",board.waiting.filter(cpkAlly),card=>{
    if(!card)return done();
    if(search)autoRulePay(p,1);
    stellaMove(board,"waiting",card,"clock","bottom");
    if(!search)stellaMove(board,slot,source,"waiting");
    resolveBoardRules(p,()=>{
      if(board.level.length>=4)return done();
      if(search)frierenSearch(p,"山札のレベル1以下のキャラ",entry=>sfnCharacter(entry)&&stellaLevel(entry)<=1,done);
      else sfnLook(p,3,1,entry=>cpkAlly(entry)||sfnEvent(entry),done);
    });
  },{optional:true});
}

function cpkLevelSwap(p,source,done){
  const board=players[p];
  if(!board.waiting.length||!board.level.length)return done();
  const priority=card=>cpkIs(card,"37")||cpkIs(card,"08")||cpkIs(card,"65");
  const before=isBotControlled(p)?board.level.filter(card=>!priority(card)):board.level;
  const after=isBotControlled(p)?board.waiting.filter(priority):board.waiting;
  stellaChoose(p,"入れ替えるレベル置場のカード",before,level=>{
    if(!level)return done();
    stellaChoose(p,"レベル置場に置く控え室のカード",after,waiting=>{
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

function cpkExchangeCx(p,source,done){
  const board=players[p];
  if(isBotControlled(p)&&!board.hand.some(card=>card.cx))return done();
  sfnPay(p,"1ストックで山札と手札のCXを入れ替える",1,0,()=>true,()=>{
    stellaChoose(p,"山札から公開するCX",board.deck.filter(card=>card.cx),deckCard=>{
      stellaChoose(p,"手札から公開するCX",board.hand.filter(card=>card.cx),handCard=>{
        stellaShow(p,"選んだCXを公開",[deckCard,handCard].filter(Boolean),()=>{
          if(deckCard&&handCard){
            stellaMove(board,"hand",handCard,"deck");
            stellaMove(board,"deck",deckCard,"hand");
          }
          shuffle(board.deck);
          done();
        });
      },{optional:true});
    },{optional:true});
  },done);
}

function cpkDiscardRecover(p,source,done,{effectId}){
  const options={
    "cpk-36-cx":[0,card=>card.cx,cpkAlly,"CXを1枚控え室へ"],
    "cpk-36-bond":[0,()=>true,card=>cpkIs(card,"25")||cpkIs(card,"26"),"絆・手札を1枚控え室へ"],
    "cpk-42-recover":[0,()=>true,card=>["50","41","52"].some(n=>cpkIs(card,n)),"彩葉を回収するため手札を1枚控え室へ"]
  };
  if(effectId==="cpk-15-entry"||effectId==="cpk-15-exit"){
    options[effectId]=[0,card=>!card.cx&&stellaLevel(card)>=3,cpkAlly,"レベル3以上の手札を控え室へ"];
  }
  const [stock,cost,eligible,title]=options[effectId]??[1,()=>true,sfnCharacter,"1ストックと手札1枚でキャラを回収"];
  sfnPay(p,title,stock,1,cost,()=>stellaSalvage(p,eligible,done),done);
}

function cpkHandEncore(p,card){
  return (cpkIs(card,"13")||cpkIs(card,"55"))&&cpkOthers(p,card).length>=2;
}

function cpkCanRecover(p){
  return match.turn.player===p&&players[p].hand.length<=5&&
    stellaStage(1-p).every(card=>!sfnFront(1-p,card)||card.orientation===180);
}

function cpkMoveOpponent(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source),rival=players[1-p];
  if(!slot)return done();
  sfnPay(p,"手札を1枚控え室に置き、彩葉を山札の下へ",0,1,()=>true,()=>{
    stellaMove(board,slot,source,"deck","bottom");
    const movable=card=>stellaCanTarget(card)&&oshiCanMove(card);
    stellaChoose(p,"動かす相手のキャラ",stellaStage(1-p).filter(movable),first=>{
      if(!first)return done();
      const from=stellaStageSlot(rival,first);
      const choices=botSlots.filter(to=>to!==from&&(!rival[to].length||movable(rival[to].at(-1)))).map(to=>{
        const second=rival[to].at(-1);
        return [labels[to]+(second?"・"+stellaName(second)+"と入れ替え":"に移動"),()=>{
          first.orientation=0;
          if(second){
            second.orientation=0;
            stellaMove(rival,to,second,from);
          }
          stellaMove(rival,from,first,to);
          done();
        }];
      });
      sfnChoice(p,"移動先か入れ替えるキャラ",choices,done);
    });
  },done);
}

function cpkTriggerActions(p,source){
  return (source?.gainedAbilities??[]).filter(id=>id==="cpk-49-trigger").map(()=>({
    location:botActionLocation(p,source),label:"このお話の続き 真実・ストック補充と＋2000",
    run:next=>sfnPay(p,"1ストックで山札上をストックに置き、パワー＋2000？",1,0,()=>true,()=>
      sfnStockTop(p,1,()=>stellaAllyPower(p,next,2000,sfnCharacter)),next)
  }));
}

// 応援などが後から失われた場合も、そのターン中は現在のパワーで判定する。
function cpkCheckPancake(p){
  const board=players[p];
  let fallen;
  do{
    fallen=stellaStage(p).filter(card=>sfnActive(card,"cpkPancake")&&(botStats(p,card).power??Infinity)<=0);
    for(const card of fallen)stellaMove(board,stellaStageSlot(board,card),card,"waiting");
  }while(fallen.length);
}

function cpkCanActivate(card){
  return !sfnActive(card,"cpkActLock");
}

function cpkBattleToDeck(p,uid,position,done){
  const rival=players[1-p],card=stellaStage(1-p).find(entry=>entry.uid===uid);
  if(!card)return done();
  stellaConfirm(p,"バトル相手を山札の"+(position==="top"?"上":"下")+"に置く？",use=>{
    if(use)stellaMove(rival,stellaStageSlot(rival,card),card,"deck",position);
    done();
  });
}

function cpkClockExchange(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source),rival=players[1-p];
  if(!slot||!board.stock.length)return done();
  autoRulePay(p,1);
  stellaMove(board,slot,source,"waiting");
  const targets=stellaStage(1-p).filter(card=>stellaCanTarget(card)&&stellaLevel(card)>=1);
  stellaChoose(p,"クロックと入れ替える相手のキャラ",targets,target=>{
    if(!target)return done();
    const max=stellaLevel(target)-1,from=stellaStageSlot(rival,target);
    stellaChoose(1-p,"舞台に出すレベル"+max+"以下のキャラ",rival.clock.filter(card=>sfnCharacter(card)&&stellaLevel(card)<=max),chosen=>{
      if(!chosen)return done();
      const index=rival.clock.indexOf(chosen);
      stellaMove(rival,"clock",chosen,from);
      stellaMove(rival,from,target,"clock");
      rival.clock.splice(index,0,rival.clock.pop());
      chosen.orientation=0;
      botStageEntry(1-p,chosen,"clock",done);
    });
  },{optional:true});
}

function cpkBackupBottom(p,source,done){
  const board=players[p],rival=players[1-p];
  const targets=stellaStage(1-p).filter(card=>stellaCanTarget(card)&&stellaLevel(card)>rival.level.length);
  if(!board.stock.length||!board.hand.length||(isBotControlled(p)&&!targets.length))return done();
  stellaChoose(p,"追加コストで控え室に置く自分のキャラ",stellaStage(p),cost=>{
    if(!cost)return done();
    sfnPay(p,"追加1ストックと手札1枚を控え室へ",1,1,()=>true,()=>{
      stellaMove(board,stellaStageSlot(board,cost),cost,"waiting");
      stellaChoose(p,"山札の下に置く相手のキャラ",targets,target=>{
        if(target)stellaMove(rival,stellaStageSlot(rival,target),target,"deck","bottom");
        done();
      });
    },done);
  },{optional:true});
}

function cpkRestoreWaiting(p,keep){
  const board=players[p];
  for(const card of [...board.waiting])if(card!==keep)stellaMove(board,"waiting",card,"deck");
  shuffle(board.deck);
}

function cpkIrohaChoice(p,source,done){
  const board=players[p],rival=players[1-p],heals=board.clock.filter(cpkAlly);
  const choices=[
    ["クロックの《現実》か《VR》を山札の下へ",()=>stellaChoose(p,"山札の下に置くキャラ",heals,card=>{
      if(card)stellaMove(board,"clock",card,"deck","bottom");
      done();
    },{optional:true})],
    ["相手の控え室をCX1枚以外すべて山札へ",()=>stellaChoose(1-p,"控え室に残すCX",rival.waiting.filter(card=>card.cx),keep=>{
      cpkRestoreWaiting(1-p,keep);
      done();
    })]
  ];
  if(isBotControlled(p)&&!heals.length)choices.reverse();
  sfnChoice(p,"固めた決意 彩葉・効果を選ぶ",choices,done);
}
