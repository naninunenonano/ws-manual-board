"use strict";

const thpIs=(card,no)=>card?.id.startsWith("THP/")&&sameBotCardNumber(card.id,"THP/S130-"+no);
const thpAlly=card=>sfnCharacter(card)&&botDefinition(card).traits?.includes("幻想郷");
const thpOthers=(p,source)=>stellaStage(p).filter(card=>card!==source&&thpAlly(card));
const thpCx=(p,no)=>players[p].cx.find(card=>thpIs(card,no));
const thpAll=p=>stellaStage(p).every(thpAlly);
const thpChichibuCx=p=>players[p].cx.some(card=>botDefinition(card)?.copyLimitGroup==="thp-chichibu");

function thpPower(p,card){
  if(!card?.id.startsWith("THP/")||!card.faceUp||!stellaStageSlot(players[p],card))return 0;
  const own=match.turn.player===p;
  let bonus=thpAlly(card)?500*thpOthers(p,card).filter(c=>thpIs(c,"T14")||own&&thpIs(c,"T12")).length:0;
  if(thpIs(card,"T03")&&players[p].stock.length<=3)bonus+=2000;
  if(thpIs(card,"T07")&&own)bonus+=3000;
  if(thpIs(card,"P32")&&own&&thpOthers(p,card).length)bonus+=3000;
  if(thpAll(p)){
    if(thpIs(card,"T06")||thpIs(card,"061"))bonus+=own?4000:0;
    if(thpIs(card,"007"))bonus+=own?2000:0;
  }
  return bonus;
}
function thpMarisaSearch(p,source,done){
  const board=players[p];
  if(!board.deck.length&&!board.waiting.length){done();return}
  sfnPay(p,"1ストックと山札上1枚をクロックに置いてサーチ？",1,0,()=>true,()=>{
    let clocked;
    botRevealTop(p,card=>{
      clocked=card;card.faceUp=true;board.clock.push(card);
      recordBotMovement(p,card,"deck","clock");
    },found=>{
      if(!found||board.level.length>=4){done();return}
      frierenSearch(p,"レベル1以下のキャラを選ぶ",c=>sfnCharacter(c)&&stellaLevel(c)<=1,()=>{
        if(!clocked.cx){done();return}
        stellaConfirm(p,"山札の上をストックに置く？",use=>use?sfnStockTop(p,1,done):done());
      });
    });
  },done);
}
function thpNumber(p,apply){
  if(isBotControlled(p)){apply(Math.max(1,Math.min(3,7-players[1-p].clock.length)));return}
  const body=showResolution("2回与えるダメージの数を宣言",[]);
  const input=document.createElement("input");
  input.type="number";input.min="0";input.step="1";input.value="2";
  input.setAttribute("aria-label","宣言するダメージの数");
  body.append(input);
  deckButton(body,"宣言する",()=>{
    const n=Number(input.value);
    if(input.value===""||!Number.isSafeInteger(n)||n<0){input.focus();return}
    closeResolution();apply(n);
  });
}
function thpBlazing(p,source,done){
  const board=players[p],others=thpOthers(p,source);
  if(!thpCx(p,"025")||others.length<2||board.stock.length<2||board.hand.length<2){done();return}
  stellaChoose(p,"コストで控え室に置く《幻想郷》",others,target=>{
    if(!target){done();return}
    sfnPay(p,"コストで控え室に置く手札2枚",2,2,()=>true,()=>{
      const slot=stellaStageSlot(board,target);
      stellaMove(board,slot,target,"waiting");
      thpNumber(p,n=>sfnDamage(p,[n,n],done,source));
    },done);
  },{optional:true});
}
function thpSift(p,max,filter,done){
  const before=players[p].hand.length;
  sfnLook(p,max,1,filter,()=>players[p].hand.length>before?
    stellaDiscard(p,()=>done()):done());
}
function thpQueueReimuMarkers(p){
  for(const card of stellaStage(p).filter(card=>thpIs(card,"074"))){
    waitingAbilities.push({p,card,run:done=>botDispatch(card,"thp_granted_damage",done,p)});
  }
}
function thpPlaceReimuMarker(p,card,done){
  const board=players[p];
  stellaChoose(p,"裏向きのマーカーにするカード",board.waiting,target=>{
    if(target){
      board.waiting.splice(board.waiting.indexOf(target),1);
      target.faceUp=false;
      (card.markers??=[]).push({card:target,faceUp:false});
    }
    done();
  });
}
function thpReimuBurn(p,source,done){
  const board=players[p];
  if(!sfnActive(source,"thpReimu")||board.stock.length<4||board.hand.length<5){done();return}
  stellaChoose(p,"コストにする《楽園の素敵な巫女 霊夢》",board.hand.filter(c=>thpIs(c,"063")),copy=>{
    if(!copy){done();return}
    sfnPay(p,"追加で控え室に置く手札4枚",4,4,c=>c!==copy,()=>{
      stellaMove(board,"hand",copy,"waiting");
      const amounts=[1,1,2,2,3,3,4];
      function hit(i){
        if(i===amounts.length||players[1-p].level.length>=4){done();return}
        botAbilityDamage(1-p,amounts[i],result=>{
          if(result.cards.length&&!result.cancelled&&stellaStage(p).includes(source))thpQueueReimuMarkers(p);
          hit(i+1);
        },source);
      }
      hit(0);
    },done);
  },{optional:true});
}
function thpMarkerBurst(p,source,done){
  const markers=source.markers??[];
  delete source.markers;
  for(const marker of markers){
    marker.card.faceUp=true;
    players[p].waiting.push(marker.card);
  }
  if(markers.length>=7)sfnDamage(p,Array(12).fill(1),done,source);else done();
}
function thpDrawWithSacrifice(p,source,done){
  const board=players[p];
  if(source.orientation!==0||!stellaStage(p).includes(source)){done();return}
  sfnChooseMany(p,"控え室に置く他の《幻想郷》2枚",thpOthers(p,source),2,targets=>{
    if(targets.length!==2){done();return}
    source.orientation=90;
    for(const target of targets)stellaMove(board,stellaStageSlot(board,target),target,"waiting");
    sfnNumber(p,"引く枚数",2,count=>stellaDraw(p,count,()=>autoRuleResolveWaiting(done)),done);
  });
}
function thpMarisaTd(p,source,done){
  if(!thpCx(p,"T11")||!stellaStage(p).some(c=>c!==source)){done();return}
  const board=players[p];
  sfnNumber(p,"公開する枚数",Math.min(3,board.deck.length),count=>{
    const cards=count?board.deck.slice(-count).reverse():[];
    stellaShow(p,"公開した山札",cards,()=>{
      stellaChoose(p,"手札に加えるカード",cards.filter(c=>thpAlly(c)||sfnEvent(c)),pick=>{
        if(pick)stellaMove(board,"deck",pick,"hand");
        const rest=cards.filter(c=>c!==pick);
        sfnChooseMany(p,"山札の上に戻す順番（上から）",rest,rest.length,ordered=>{
          for(const card of ordered)board.deck.splice(board.deck.indexOf(card),1);
          board.deck.push(...ordered.reverse());
          resolveBoardRules(p,()=>{
            if(!cards.some(c=>c.cx)){done();return}
            stellaConfirm(p,"1枚引いて手札を1枚捨てる？",use=>use?stellaDraw(p,1,()=>stellaDiscard(p,()=>done())):done());
          });
        },{optional:false});
      },{optional:true});
    });
  },done);
}
function thpRetreat(p,target,done){
  if(!target||!sfnActive(target,"thpRetreat")){done();return}
  const board=players[p],slot=stellaStageSlot(board,target);
  if(!slot){done();return}
  stellaConfirm(p,"フロントアタックされたキャラを手札に戻す？",use=>{
    if(use)stellaMove(board,slot,target,"hand");
    done();
  });
}
function thpTriggerActions(p,trigger){
  if(!botTriggerIcons(p,trigger).includes("ソウル"))return [];
  return stellaStage(p).filter(c=>thpIs(c,"T09")).map(c=>({
    location:botActionLocation(p,c),label:stellaName(c)+"・パワー＋2000",run:done=>sfnBuffOne(p,thpAlly,2000,done)
  }));
}
function thpShrine(p,done){
  frierenSearch(p,"山札からCXを選ぶ",card=>card.cx,done);
}
const thpActions=Object.freeze({
  "thp-marisa-buff":(p,source,done)=>stellaRevealTop(p,card=>{
    if(thpAlly(card))autoRuleAddTurnStat(source,"power",2000);
    done();
  }),
  "thp-marisa-search":thpMarisaSearch,
  "thp-blazing":thpBlazing,
  "thp-marisa-loot":(p,source,done)=>{
    const repeat=n=>n?sfnPay(p,"《幻想郷》の手札を捨てて1枚引く",0,1,thpAlly,
      ()=>stellaDraw(p,1,()=>repeat(n-1)),()=>repeat(n-1)):done();
    repeat(2);
  },
  "thp-alice-choice":(p,source,done)=>{
    const board=players[p],slot=stellaStageSlot(board,source);
    if(!slot||!board.cx.some(cx=>botTriggerIcons(p,cx).includes("チョイス"))){done();return}
    stellaConfirm(p,"アリスを手札に戻して山札を調整？",use=>{
      if(!use){done();return}
      stellaMove(board,slot,source,"hand");
      sfnSortTop(p,p,2,()=>sfnBuffOne(p,sfnCharacter,1000,done));
    });
  },
  "thp-mokou-heal":(p,source,done)=>{
    if(!thpOthers(p,source).length){done();return}
    autoRuleAddTurnStat(source,"power",2000);stellaHealOnPlay(p,source,done);
  },
  "thp-mokou-retreat":(p,source,done)=>{
    if(thpOthers(p,source).length<2){done();return}
    stellaRevealTop(p,top=>{
      const board=players[p],slot=stellaStageSlot(board,source);
      if(!slot||!thpAlly(top)){done();return}
      stellaConfirm(p,"妹紅を手札に戻す？",use=>{if(use)stellaMove(board,slot,source,"hand");done()});
    });
  },
  "thp-stardust":(p,source,done)=>match.turn.player===p&&thpCx(p,"026")&&sfnFront(p,source)&&
    players[p].hand.length<=6&&thpOthers(p,source).length?frierenMill(p,2,false,cards=>{
      const limit=cards.reduce((sum,c)=>sum+stellaLevel(c),0);
      stellaChoose(p,"控え室から回収する《幻想郷》",players[p].waiting.filter(c=>thpAlly(c)&&stellaLevel(c)<=limit),card=>{
        if(card)stellaMove(players[p],"waiting",card,"hand");
        done();
      },{optional:true});
    }):done(),
  "thp-sakuya-buff":(p,source,done)=>sfnBuffOne(p,sfnCharacter,1000,done),
  "thp-sakuya-sift":(p,source,done)=>thpSift(p,3,c=>c.cx,done),
  "thp-koishi-buff":(p,source,done)=>sfnBuffOne(p,thpAlly,1500,done),
  "thp-koishi-swap-cx":(p,source,done)=>sfnPay(p,"控え室に置く手札のCX",1,1,c=>c.cx,()=>stellaSalvage(p,c=>c.cx,done),done),
  "thp-kokoro-search":(p,source,done)=>sfnPay(p,"サーチのため控え室に置く手札",1,1,()=>true,()=>
    frierenSearch(p,"《幻想郷》を選ぶ",thpAlly,done),done),
  "thp-sanae-run":(p,source,done)=>prdMoveToEmpty(p,source,botSlots.slice(0,3),done),
  "thp-remilia-sort":(p,source,done)=>sfnSortTop(p,p,2,done,{mill:false}),
  "thp-remilia-reverse":(p,source,done,{opposingUid}={})=>{
    const target=stellaStage(1-p).find(c=>c.uid===opposingUid);
    if(!target||target.orientation===180||stellaLevel(target)>0||autoRuleCannotReverse(1-p,target)){done();return}
    stellaConfirm(p,"レベル0以下の相手をリバース？",use=>{
      if(!use){done();return}
      target.orientation=180;
      botResolveTriggered(1-p,paletteSakunoReverseActions(1-p,target),done);
    });
  },
  "thp-td-marisa":thpMarisaTd,
  "thp-entry-1500":(p,source,done)=>{autoRuleAddTurnStat(source,"power",1500);done()},
  "thp-td-sakuya":(p,source,done)=>{
    const board=players[p];
    sfnNumber(p,"公開する枚数",Math.min(3,board.deck.length),count=>{
      if(!count){done();return}
      const cards=board.deck.slice(-count).reverse();
      stellaShow(p,"公開した山札",cards,()=>stellaChoose(p,"手札に加える《幻想郷》",cards.filter(thpAlly),pick=>{
        for(const card of cards)stellaMove(board,"deck",card,card===pick?"hand":"waiting");
        stellaDiscard(p,()=>resolveBoardRules(p,done));
      },{optional:true}));
    },done);
  },
  "thp-td-reisen":(p,source,done)=>{
    const rival=players[1-p];
    const front=stellaStage(1-p).filter(c=>sfnFront(1-p,c));
    stellaChoose(p,"控え室に置く相手のキャラ",front.length<=1?front.filter(c=>stellaCanTarget(c)&&botDefinition(c)?.stats.cost===0):[],card=>{
      if(card)stellaMove(rival,stellaStageSlot(rival,card),card,"waiting");
      done();
    },{optional:true});
  },
  "thp-youmu-grant":(p,source,done)=>{
    if(thpCx(p,"110")&&thpOthers(p,source).length>=2)sfnApply(source,"thpYoumu");
    done();
  },
  "thp-youmu-paid-double":(p,source,done,context)=>sfnActive(source,"thpYoumu")?prdDuplex(p,source,done,context):done(),
  "thp-youmu-end":(p,source,done)=>sfnActive(source,"thpYoumu")?stellaRevealTop(p,top=>
    top?stellaSalvage(p,c=>sfnCharacter(c)&&stellaLevel(c)<=stellaLevel(top),done):done()):done(),
  "thp-satori-reverse":(p,source,done,{opposingUid}={})=>{
    const rival=players[1-p],target=stellaStage(1-p).find(card=>card.uid===opposingUid);
    if(!target){done();return}
    stellaConfirm(p,"リバースさせたキャラを相手のストックに置く？",use=>{
      if(use&&stellaMove(rival,stellaStageSlot(rival,target),target,"stock"))botMove(rival,"stock",0,"waiting");
      done();
    });
  },
  "thp-heal":stellaHealOnPlay,
  "thp-chichibu-reimu":(p,source,done)=>{
    if(!thpChichibuCx(p)||thpOthers(p,source).length<2){done();return}
    sfnPay(p,"1ストックと手札1枚で3ダメージ",1,1,()=>true,()=>
      botAbilityDamage(1-p,3,done,source),done);
  },
  "thp-chichibu-marisa":(p,source,done)=>thpChichibuCx(p)&&thpOthers(p,source).length?
    sfnLook(p,4,1,thpAlly,done):done(),
  "thp-sakuya-burn":(p,source,done)=>{
    if(source.orientation!==0||!stellaStage(p).includes(source)){done();return}
    sfnPay(p,"控え室に置く手札2枚",2,2,()=>true,()=>{
      source.orientation=90;botAbilityDamage(1-p,2,done,source);
    },done);
  },
  "thp-youmu-double":(p,source,done,context)=>{
    context.setTriggerChecks?.(2);done();
  },
  "thp-youmu-recover":(p,source,done)=>sfnPay(p,"控え室に置く手札",0,1,()=>true,()=>
    stellaRevealTop(p,top=>top?stellaSalvage(p,c=>sfnCharacter(c)&&stellaLevel(c)<=stellaLevel(top),done):done()),done),
  "thp-koakuma-top":(p,source,done)=>stellaRevealTop(p,top=>{
    if(!thpAlly(top)&&!sfnEvent(top)){done();return}
    stellaMove(players[p],"deck",top,"hand");
    stellaDiscard(p,()=>resolveBoardRules(p,done));
  }),
  "thp-koakuma-draw":(p,source,done)=>sfnPay(p,"《幻想郷》の手札を捨てて1枚引く",0,1,thpAlly,()=>stellaDraw(p,1,done),done),
  "thp-reimu-end":(p,source,done)=>{
    if(!thpCx(p,"083")){done();return}
    stellaRevealTop(p,top=>{
      if(!top){done();return}
      if(thpIs(top,"064")||stellaLevel(top)>=1)sfnApply(source,"thpRetreat",1);
      sfnTakeWaiting(p,c=>thpAlly(c)&&stellaLevel(c)<=stellaLevel(top),done);
    });
  },
  "thp-reimu-grant":(p,source,done)=>{
    if(thpCx(p,"085")&&stellaStage(p).some(c=>thpIs(c,"064"))&&
      !stellaStage(p).some(c=>c!==source&&sfnFront(p,c)))sfnApply(source,"thpReimu");
    done();
  },
  "thp-reimu-burn":thpReimuBurn,
  "thp-marker-counter":thpPlaceReimuMarker,
  "thp-marker-burst":(p,source,done)=>match.turn.player===p?thpMarkerBurst(p,source,done):done(),
  "thp-marker-draw":thpDrawWithSacrifice,
  "thp-reimu-rest-look":(p,source,done)=>{
    const key=source.uid+":thp-reimu-rest-look";
    if(match.bot.uses[key]){done();return}
    sfnPay(p,"手札の《楽園の素敵な巫女 霊夢》を控え室へ",0,1,c=>thpIs(c,"063"),()=>{
      match.bot.uses[key]=1;
      sfnLook(p,4,1,thpAlly,()=>sfnBuffOne(p,sfnCharacter,1000,done));
    },done);
  },
  "thp-remilia-cx":(p,source,done)=>{
    if(!thpCx(p,"084")||thpOthers(p,source).length<2){done();return}
    sfnApply(source,"thpRemilia");
    sfnSortTop(p,1-p,2,done);
  },
  "thp-remilia-burn":(p,source,done)=>{
    const board=players[p],cx=board.cx.at(-1);
    if(!cx||!sfnActive(source,"thpRemilia")){done();return}
    sfnPay(p,"ストック3枚・手札1枚・CXを払って1ダメージを2回",3,1,()=>true,()=>{
      stellaMove(board,"cx",cx,"waiting");sfnDamage(p,[1,1],done,source);
    },done);
  }
});
