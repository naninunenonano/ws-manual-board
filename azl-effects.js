"use strict";

const azlIs=(c,n)=>c?.id?.startsWith("AZL/S139-")&&sameBotCardNumber(c.id,"AZL/S139-"+n);
const azlShip=c=>sfnCharacter(c)&&matchesPracticeTrait(c,"艦船");
const azlOthers=(p,c)=>stellaStage(p).filter(x=>x!==c&&azlShip(x));
const azlCx=(p,n)=>players[p].cx.some(c=>azlIs(c,n));
const azlAllShips=p=>stellaStage(p).every(azlShip);

function azlPower(p,c){
  if(!c.id.startsWith("AZL/S139-")||!stellaStage(p).includes(c))return 0;
  const own=match.turn.player===p;
  if(azlIs(c,"002"))return own?2000:0;
  if(azlIs(c,"003"))return (azlOthers(p,c).length>=2?4000:0)+(own&&players[p].level.length>=2?3000:0);
  if(azlIs(c,"035"))return (azlOthers(p,c).length>=2?3500:0)+(own?0:2500);
  if(azlIs(c,"065"))return own?4000:0;
  if(azlIs(c,"066"))return azlAllShips(p)?1000:0;
  if(azlIs(c,"096"))return own&&azlOthers(p,c).length>=3?2500:0;
  return 0;
}

function azlSearch(p,c,done){
  stellaPayCombo(p,"《艦船》を山札から探す",1,()=>true,()=>purpleSearch(p,azlShip,1,"hand",done),done);
}
function azlExchange(p,c,done){
  const b=players[p],shown=[];
  function reveal(){
    if(shown.length===2||shown.length===b.deck.length)return finish();
    stellaConfirm(p,"山札の上から"+(shown.length+1)+"枚目を公開する？",yes=>{
      if(!yes)return finish();
      shown.push(b.deck.at(-1-shown.length));
      stellaShow(p,"公開したカード",shown,reveal);
    });
  }
  function finish(){
    if(!shown.length)return done();
    stellaChoose(p,"手札に加える《艦船》",shown.filter(azlShip),pick=>{
      for(const x of shown)stellaMove(b,"deck",x,x===pick?"hand":"waiting");
      stellaDiscard(p,()=>resolveBoardRules(p,done));
    },{optional:true,shown});
  }
  reveal();
}
function azlClockSearch(p,c,done){
  const b=players[p];
  stellaChoose(p,"クロックに置いて山札を探す手札",b.hand,x=>{
    if(!x)return done();
    stellaMove(b,"hand",x,"clock");
    purpleSearch(p,azlShip,1,"hand",done);
  },{optional:true});
}
function azlFormidable(p,c,done,returnAll=false){
  if(!returnAll)autoRuleAddTurnStat(c,"power",1000);
  const b=players[p];
  botLookUpTo(p,3,seen=>stellaChoose(p,"手札に加える《艦船》",seen.filter(azlShip),pick=>{
    const rest=seen.filter(x=>x!==pick);
    stellaShow(p,"手札に加えるカードを公開",pick?[pick]:[],()=>{
      if(pick)stellaMove(b,"deck",pick,"hand");
      if(!rest.length)return resolveBoardRules(p,done);
      const options=[
        ["山札の上",()=>sfnChooseMany(p,"上から順番に選ぶ",rest,rest.length,order=>{
          b.deck.splice(-rest.length,rest.length,...order.reverse());done();
        },{optional:false})],
        ["控え室",()=>{for(const x of rest)stellaMove(b,"deck",x,"waiting");resolveBoardRules(p,done)}]
      ];
      if(returnAll)options[0][1]();
      else sfnChoice(p,"残りすべての行き先",options,done);
    });
  },{optional:true,shown:seen}));
}
function azlCruiser(p,c,done){
  const recover=()=>sfnPay(p,"1ストックでCXを回収する？",1,0,()=>true,()=>{
    autoRuleAddTurnStat(c,"power",1000);
    stellaSalvage(p,x=>x.cx,done);
  },done);
  const options=[["クロックを回復",()=>stellaHealOnPlay(p,c,done)],["CX回収とパワー＋1000",recover]];
  if(!players[p].clock.length)options.reverse();
  sfnChoice(p,"登場時の効果",options,done);
}
function azlStockFleet(p,c,done){
  const b=players[p];
  sfnChooseMany(p,"ストックに置く順番（下から）",b.waiting.filter(azlShip),3,picks=>{
    for(const x of picks)stellaMove(b,"waiting",x,"stock");
    done();
  });
}
function azlBackActions(p,timing){
  if((timing!=="at_encore_start"&&timing!=="at_turn_end")||match.turn.player!==p||!players[p].cx.length)return [];
  const b=players[p],end=timing==="at_turn_end";
  if(end&&b.stock.length<12)return [];
  const rear=[...b.back0,...b.back1].filter(x=>x.faceUp&&sfnCharacter(x));
  return stellaStage(p).filter(x=>azlIs(x,"034")&&sfnFront(p,x)).flatMap(source=>rear.map(c=>({
    label:stellaName(c)+"・樫野から付与（"+labels[stellaStageSlot(b,source)]+"）"+(end?"3点を2回":"1点"),
    location:botActionLocation(p,c),
    run:done=>{
      if(!end)return sfnPay(p,"2ストックで1ダメージ？",2,0,()=>true,()=>sfnDamage(p,[1],done,c),done);
      if(b.stock.length<12)return done();
      autoRulePay(p,11);
      sfnDamage(p,[3,3],done,c);
    }
  })));
}
function azlBismarck(p,c,done){
  function next(left){
    if(!left)return done();
    stellaConfirm(p,"山札の上を控え室へ（"+(3-left)+"回目）",use=>{
      if(!use)return next(left-1);
      frierenMill(p,1,false,([x])=>{
        if(x&&azlShip(x))stellaMove(players[p],"waiting",x,"hand");
        next(left-1);
      });
    });
  }
  next(2);
}
function azlLevelActions(p){
  const b=players[p];
  if(b.level.filter(x=>azlIs(x,"066")).length!==1)return [];
  const c=b.level.find(x=>azlIs(x,"066"));
  return [{location:botActionLocation(p,c),label:stellaName(c)+"・赤ならリバース防止",
    run:done=>frierenMill(p,1,false,([top])=>{
      if(!top||botDefinition(top)?.color!=="赤")return done();
      stellaChoose(p,"リバースしない《艦船》",stellaStage(p).filter(azlShip),x=>{
        if(x)sfnApply(x,"noReverse");
        done();
      });
    })}];
}
function azlAnchorage(p,c,done){
  const draw=()=>stellaConfirm(p,"1枚引いて手札を1枚捨てる？",yes=>yes?stellaDraw(p,1,()=>stellaDiscard(p,()=>done())):done());
  const power=()=>{autoRuleAddTurnStat(c,"power",3000);done()};
  if(azlOthers(p,c).length<2)return power();
  sfnChoice(p,"登場時の効果",[["パワー＋3000",power],["手札交換",draw]],done);
}
function azlRetreat(p,c,done){
  const b=players[p],slots=["back0","back1"];
  stellaChoose(p,"レストして後列へ動かす《艦船》",azlOthers(p,c),x=>{
    if(!x)return done();
    x.orientation=90;
    cpkMoveToSlot(p,x,slots,done);
  });
}
function azlDamage(p,c,result,done){
  if(result.cancelled&&sfnActive(c,"azrShot")&&!sfnActive(c,"azrShotUsed")){
    sfnApply(c,"azrShotUsed");
    const n=azlNumber(c)==="119-044"?1:2;
    return stellaConfirm(p,"キャンセル時に"+n+"ダメージ？",yes=>yes?sfnDamage(p,[n],done,c):done());
  }
  if(!sfnActive(c,"azlBaltimore")||result.cancelled||!result.cards.length)return done();
  stellaChoose(p,"次の相手ターンまで手札に戻る能力を付与",stellaStage(p).filter(azlShip),x=>{
    if(x)sfnApply(x,"azlReturn",1);
    done();
  });
}
function azlFrontActions(p,c){
  if(!sfnActive(c,"azlReturn"))return [];
  return [{label:stellaName(c)+"・手札に戻る",location:botActionLocation(p,c),run:done=>
    stellaConfirm(p,"手札に戻す？",yes=>{
      const slot=stellaStageSlot(players[p],c);
      if(yes&&slot)stellaMove(players[p],slot,c,"hand");
      done();
    })}];
}

const azlConditions={
  "azl-003":p=>azlCx(p,"030"),
  "azl-004":azlAllShips,
  "azl-034":p=>azlCx(p,"061"),
  "azl-064-entry":(p,c)=>azlOthers(p,c).length>0,
  "azl-064":p=>players[p].stock.length<=3,
  "azl-065":p=>azlCx(p,"091"),
  "azl-065-stock":(p,c)=>sfnFront(p,c)&&azlOthers(p,c).length>0,
  "azl-066":p=>azlCx(p,"093")&&players[p].level.reduce((n,x)=>n+stellaLevel(x),0)>=6,
  "azl-095":(p,c)=>{
    if(!sfnFront(p,c))return false;
    const target=players[1-p][autoRuleOpposite(stellaStageSlot(players[p],c))].at(-1);
    return !target||target.orientation===180;
  },
  "azl-096":p=>azlCx(p,"123"),
  "azl-097-stock":(p,c)=>azlOthers(p,c).length>=4,
  "azl-097":(p,c)=>c.stellaEntryTurn===match.turn.number
};
const azlActions={
  "azl-001-sort":(p,c,done)=>{
    const b=players[p],top=b.deck.slice(-2).reverse();
    sfnChooseMany(p,"山札に残す順番（上から）",top,top.length,order=>{
      for(const x of top)if(!order.includes(x))stellaMove(b,"deck",x,"waiting");
      if(order.length)b.deck.splice(-order.length,order.length,...order.reverse());
      resolveBoardRules(p,done);
    });
  },
  "azl-001-entry":azlSearch,"azl-001-leave":azlSearch,
  "azl-002-entry":azlExchange,"azl-002-leave":azlClockSearch,
  "azl-003":(p,c,done)=>azlFormidable(p,c,done),"azl-004-entry":azlCruiser,
  "azl-004":(p,c,done)=>stellaPayCombo(p,"山上公開ダメージ",2,()=>true,()=>
    stellaRevealTop(p,x=>x?sfnDamage(p,[1+(x.cx?0:stellaLevel(x))],done,c):done()),done),
  "azl-034":azlStockFleet,
  "azl-035":(p,c,done)=>stellaPayCombo(p,"クロック上をストックへ",0,()=>true,()=>{
    const b=players[p];
    if(b.clock.length)botMove(b,"clock",b.clock.length-1,"stock");
    done();
  },done),
  "azl-064-entry":(p,c,done)=>{autoRuleAddTurnStat(c,"power",2000);done()},
  "azl-064":(p,c,done)=>{
    const b=players[p],slot=stellaStageSlot(b,c);
    if(slot)stellaMove(b,slot,c,"stock");
    done();
  },
  "azl-065":azlBismarck,
  "azl-065-stock":(p,c,done)=>stellaConfirm(p,"山札の上をストックに置く？",yes=>yes?sfnStockTop(p,1,done):done()),
  "azl-066":(p,c,done)=>sfnPay(p,"1ストックで3ダメージ？",1,0,()=>true,()=>sfnDamage(p,[3],done,c),done),
  "azl-095-entry":azlAnchorage,"azl-095":azlRetreat,
  "azl-096":(p,c,done)=>stellaLookAndTake(p,5,azlShip,false,()=>{sfnApply(c,"azlBaltimore");done()}),
  "azl-097-entry":(p,c,done)=>{autoRuleAddTurnStat(c,"power",6000);done()},
  "azl-097-stock":(p,c,done)=>purpleWaitingTo(p,azlShip,"stock",done),
  "azl-097":(p,c,done)=>stellaPayCombo(p,"1ダメージ・通ればもう1回",1,()=>true,()=>
    botAbilityDamage(1-p,1,r=>!r.cancelled&&r.cards.length?sfnDamage(p,[1],done,c):done(),c),done)
};

// 旧弾の再録CXも通常版の番号で判定する。
const azlNumber=c=>c?.id?.startsWith("AZL/")?botDefinition(c)?.cardNumber.slice(5):undefined;
const azlHasCx=(p,n)=>players[p].cx.some(x=>azlNumber(x)===n);
const azlExp=p=>players[p].level.reduce((sum,x)=>sum+stellaLevel(x),0);
const azlYellowBlue=x=>["黄","青"].includes(botDefinition(x)?.color);
const azlSingle=p=>players[p].hand.length>=4&&stellaStage(p).length===1;
const azlCannotReverse=(p,c)=>azlNumber(c)==="119-035"&&azlSingle(p);
const azlBlocksEvent=(p,c)=>azlNumber(c)==="119-039"&&azlExp(p)>=7;
const azlHandEncore=(p,c)=>azrEncore(p,c)?players[p].hand.filter(sfnCharacter):azlNumber(c)==="102-074"&&azlExp(p)>=3?players[p].hand.filter(azlShip):[];
const azlInLevel=x=>x?.azlLevelUntil>=(match?.turn?.number??Infinity)?x.azlLevelCount:0;

function azlFleetPower(p,c){
  if(!c.id.startsWith("AZL/"))return 0;
  const stage=stellaStage(p);
  if(!stage.includes(c))return 0;
  const own=match.turn.player===p,exp=azlExp(p);
  let power=0;
  if(own&&azlNumber(players[p].front1[0])==="102-037"&&stage.length===5&&stage.every(azlShip)&&matchesPracticeTrait(c,"重桜"))power+=2000;
  if(exp>=6&&matchesPracticeTrait(c,"ユニオン"))power+=1000*stage.filter(x=>azlNumber(x)==="102-102").length;
  switch(azlNumber(c)){
    case "102-002":if(players[p].stock.length<=2)power+=1500;break;
    case "102-003":if(own&&azlOthers(p,c).length)power+=3000;break;
    case "102-036":if(sfnActive(c,"azlShimakaze"))power+=1000;break;
    case "102-074":if(exp>=3)power+=2500;break;
    case "102-075":if(exp>=6)power+=1500;break;
    case "119-001":if(own&&stage.every(azlYellowBlue))power+=1500;break;
    case "119-002":if(own&&exp>=2)power+=6000;break;
    case "119-003":if(own&&exp>=6)power+=3500;break;
    case "119-035":if(own)power+=3000;break;
    case "119-037":if(stage.every(azlShip))power+=2000;break;
    case "119-039":if(exp>=7)power+=3000;break;
    case "119-068":if(own&&exp>=1)power+=3000;break;
  }
  return power;
}

function azlClockBottom(p,c,done){
  const b=players[p];
  if(!b.stock.length)return done();
  stellaChoose(p,"1ストックと控え室の艦船をクロック下へ",b.waiting.filter(azlShip),x=>{
    if(!x)return done();
    autoRulePay(p,1);
    stellaMove(b,"waiting",x,"clock","bottom");
    purpleSearch(p,y=>sfnCharacter(y)&&stellaLevel(y)<=1,1,"hand",done);
  },{optional:true});
}
function azlRevealToHand(p,eligible,left,done){
  if(!left)return done();
  stellaRevealTop(p,x=>{
    if(x&&eligible(x))stellaMove(players[p],"deck",x,"hand");
    resolveBoardRules(p,()=>azlRevealToHand(p,eligible,left-1,done));
  });
}
function azlSelfReturn(p,c,done){
  stellaRevealTop(p,x=>{
    const slot=stellaStageSlot(players[p],c);
    if(!slot||!x||!(azlNumber(c)==="102-099"?stellaLevel(x)>=1:azlShip(x)))return done();
    stellaConfirm(p,"自身を手札へ戻す？",yes=>{
      if(yes)stellaMove(players[p],slot,c,"hand");
      done();
    });
  });
}
function azlCarrierDamage(p,c,done){
  function next(left){
    if(!left||!isMatchActive()||players.some(b=>b.level.length>=4))return done();
    frierenMill(p,1,false,([x])=>{
      if(!x)return done();
      if(botTriggerIcons(p,x).includes("ソウル"))sfnDamage(p,[1],()=>next(left-1),c);
      else next(left-1);
    });
  }
  next(players[p].front1.includes(c)?3:2);
}
function azlEnterpriseTriggers(p,c,x){
  if(!sfnActive(c,"azlEnterprise")||!azlShip(x)||!azlYellowBlue(x)||!c.azlEnterpriseLeft)return [];
  c.azlEnterpriseLeft--;
  return [{location:botActionLocation(p,c),label:"エンタープライズ・3ダメージ",run:done=>
    stellaConfirm(p,"黄か青の艦船をトリガー・3ダメージ？",yes=>yes?sfnDamage(p,[3],done,c):done())}];
}
function azlShinanoReady(p){
  return brainstormStanding(p).length>=2&&players[p].hand.some(x=>azlNumber(x)==="119-038");
}
function azlShinanoStock(p,done){
  const b=players[p];
  stellaChoose(p,"手札から捨てる航空母艦 信濃",b.hand.filter(x=>azlNumber(x)==="119-038"),copy=>{
    if(!copy)return done(false);
    sfnChooseMany(p,"レストするキャラを2枚選ぶ",brainstormStanding(p),2,rest=>{
      if(rest.length!==2)return done(false);
      stellaMove(b,"hand",copy,"waiting");
      for(const x of rest)x.orientation=90;
      stellaChoiceCount(p,"ストックに置く枚数",2,n=>sfnStockTop(p,n,done));
    });
  },{optional:true});
}

const azlHasOther=(p,c)=>azlOthers(p,c).length>0;
const azlEntered=(p,c)=>c.stellaEntryTurn===match.turn.number;
const azlPump=amount=>(p,c,done)=>{autoRuleAddTurnStat(c,"power",amount);done()};
const azlOldEffects={
  "102-001-at_encore_start":[(p,c)=>match.turn.player===p&&c.orientation===0&&azlOthers(p,c).length>=4,
    (p,c,done)=>stellaPayCombo(p,"自身レスト・1点と回復",3,()=>true,()=>{
      c.orientation=90;
      sfnDamage(p,[1],()=>stellaHealOnPlay(p,c,done),c);
    },done)],
  "102-002-from_hand_to_stage":[null,azlSearch],
  "102-003-on_attack":[p=>azlHasCx(p,"102-031"),(p,c,done)=>azlRevealToHand(p,azlShip,1,done)],
  "102-003-palette_front_defence":[null,(p,c,done)=>stellaPayCombo(p,"自身と他の艦船を手札へ",1,()=>true,()=>{
    stellaChoose(p,"一緒に手札に戻す艦船",azlOthers(p,c),x=>{
      for(const y of [x,c].filter(Boolean)){
        const slot=stellaStageSlot(players[p],y);
        if(slot)stellaMove(players[p],slot,y,"hand");
      }
      done();
    });
  },done)],
  "102-004-own_cx_placed":[(p,c,{placedCx})=>azlNumber(placedCx)==="102-032"&&sfnFront(p,c)&&azlExp(p)>=6,
    (p,c,done)=>frierenMill(p,1,false,([x])=>x?sfnDamage(p,[1+stellaLevel(x)],done,c):done())],
  "102-036-on_attack":[azlHasOther,azlPump(3000)],
  "102-036-on_attack_end":[(p,c)=>azlHasCx(p,"102-070")&&azlExp(p)>=2&&azlHasOther(p,c)&&azlConditions["azl-095"](p,c),
    (p,c,done)=>purpleSearch(p,azlShip,1,"hand",()=>{sfnApply(c,"azlShimakaze",1);done()})],
  "102-038-at_encore_start":[(p,c)=>match.turn.player===p&&azlEntered(p,c),stellaHealOnPlay],
  "102-038-on_attack":[p=>azlHasCx(p,"102-069")&&azlExp(p)>=6,
    (p,c,done)=>sfnPay(p,"手札2枚で9枚落とす",0,2,()=>true,()=>
      frierenMill(p,9,false,xs=>sfnDamage(p,xs.filter(x=>x.cx).map(()=>1),done,c)),done)],
  "102-073-on_attack":[azlAllShips,(p,c,done)=>sfnChooseMany(p,"パワー＋1000を2枚まで",stellaStage(p),2,xs=>{
    for(const x of xs)autoRuleAddTurnStat(x,"power",1000);
    done();
  })],
  "102-073-palette_other_front":[(p,c,{defender})=>azlShip(defender),
    (p,c,done,{defending,defender})=>{
      const slot=stellaStageSlot(players[p],c);
      if(!slot||defending()!==defender)return done();
      sfnPay(p,"1ストックとザラを控え室に置き、攻撃された艦船を手札へ",1,0,()=>true,()=>{
        stellaMove(players[p],slot,c,"waiting");
        stellaMove(players[p],stellaStageSlot(players[p],defender),defender,"hand");
        done();
      },done);
    }],
  "102-094-on_cx_play":[null,(p,c,done)=>oshiStandby(p,done,c)],
  "102-074-azl_standby":[(p,c,{cx})=>match.turn.phase==="climax"&&match.turn.player===p&&azlExp(p)>=3&&azlNumber(cx)==="102-094"&&players[p].cx.includes(cx),
    (p,c,done,{cx})=>stellaConfirm(p,"対応CXを控え室に置いてスタンドする？",yes=>{
      if(!yes||!stellaMove(players[p],"cx",cx,"waiting"))return done();
      c.orientation=0;
      sfnChooseMany(p,"次の相手ターン終了まで移動禁止",stellaStage(1-p).filter(stellaCanTarget),2,xs=>{
        for(const x of xs)x.oshiLockedUntil=match.turn.number+1;
        done();
      });
    })],
  "102-075-at_opponent_attack_start":[p=>azlExp(p)>=6,(p,c,done)=>stellaPayCombo(p,"相手のソウル－2",2,()=>true,()=>
    stellaChoose(p,"ソウル－2の対象",stellaStage(1-p).filter(stellaCanTarget),x=>{
      if(x)autoRuleAddTurnStat(x,"soul",-2);done();
    }),done)],
  "102-076-on_attack":[p=>azlHasCx(p,"102-095")&&azlExp(p)>=8,(p,c,done)=>{
    const b=players[1-p],options=[
      ["相手の控え室から山札に3枚まで戻し＋3000",()=>sfnChooseMany(p,"相手の山札に戻すカード",b.waiting,3,xs=>{
        for(const x of xs)stellaMove(b,"waiting",x,"deck");
        shuffle(b.deck);autoRuleAddTurnStat(c,"power",3000);done();
      })],
      ["2ストックで4ダメージ",()=>sfnPay(p,"2ストック払う？",2,0,()=>true,()=>sfnDamage(p,[4],done,c),done)]
    ];
    if(players[p].stock.length>=2)options.reverse();
    sfnChoice(p,"連動効果を選ぶ",options,done);
  }],
  "102-099-on_attack":[(p,c)=>azlOthers(p,c).length>=2,azlPump(4000)],
  "102-099-on_self_reverse":[null,azlSelfReturn],
  "102-100-from_hand_to_stage":[null,azlClockBottom],
  "102-100-azl_climax_start":[null,(p,c,done)=>stellaRevealTop(p,x=>{
    if(x&&stellaLevel(x)>=2)for(const ally of stellaStage(p).filter(azlShip))autoRuleAddTurnStat(ally,"power",500);
    done();
  })],
  "102-101-from_hand_to_stage":[azlHasOther,azlPump(2000)],
  "102-101-on_attack":[(p,c)=>azlHasCx(p,"102-137")&&azlOthers(p,c).length>=2,
    (p,c,done)=>frierenMill(p,2,false,xs=>{
      const max=xs.reduce((n,x)=>n+stellaLevel(x),0);
      if(max>=2)autoRuleAddTurnStat(c,"soul",1);
      purpleWaitingTo(p,x=>azlShip(x)&&stellaLevel(x)<=max,"hand",done,{optional:true});
    })],
  "102-102-on_attack":[p=>azlHasCx(p,"102-138")&&azlExp(p)>=6,
    (p,c,done)=>sfnPay(p,"1ストックでニュージャージーの枚数分ダメージ",1,0,()=>true,()=>
      sfnDamage(p,[stellaStage(p).filter(x=>stellaName(x)==="ニュージャージー").length],done,c),done)]
};

const azlVolumeTwo={
  "119-001-from_hand_to_stage":[null,azlClockBottom],
  "119-002-from_hand_to_stage":[null,(p,c,done)=>{
    const b=players[p];
    if(!b.waiting.length||!b.level.length)return done();
    const byLevel=(a,b)=>stellaLevel(a)-stellaLevel(b);
    const levels=isBotControlled(p)?[...b.level].sort(byLevel):b.level;
    const waiting=isBotControlled(p)?b.waiting.filter(x=>byLevel(x,levels[0])>0).sort((a,b)=>byLevel(b,a)):b.waiting;
    if(!waiting.length)return done();
    stellaChoose(p,"交換するレベル置場のカード",levels,x=>{
      if(!x)return done();
      stellaChoose(p,"レベル置場に置くカード",waiting,y=>{
        if(y){
          const index=b.level.indexOf(x);
          stellaMove(b,"level",x,"waiting");
          stellaMove(b,"waiting",y,"level");
          b.level.splice(index,0,b.level.pop());
        }
        done();
      },{optional:true});
    },{optional:true});
  }],
  "119-002-on_attack":[null,navelDouble],
  "119-003-from_hand_to_stage":[null,azlActions["azl-035"]],
  "119-003-on_battle_opponent_reverse":[p=>match.turn.player===p&&azlExp(p)>=6,(p,c,done,{opposingUid})=>{
    const target=stellaStage(1-p).find(x=>x.uid===opposingUid),b=players[1-p];
    if(!target)return done();
    stellaConfirm(p,"バトル相手を山札の上に置く？",yes=>{
      if(yes)stellaMove(b,stellaStageSlot(b,target),target,"deck");
      done();
    });
  }],
  "119-004-from_hand_to_stage":[null,(p,c,done)=>sfnLook(p,3,1,()=>true,done,{reveal:false})],
  "119-004-on_attack":[(p,c)=>azlHasCx(p,"119-032")&&azlHasOther(p,c),azlCarrierDamage],
  "119-035-from_hand_to_stage":[null,(p,c,done)=>stellaPayCombo(p,"艦船を捨てて1枚引く",0,azlShip,()=>stellaDraw(p,1,done),done)],
  "119-036-from_hand_to_stage":[null,azlPump(1500)],
  "119-036-on_attack":[azlEntered,(p,c,done)=>sfnPay(p,"手札2枚で山上4枚まで確認",0,2,()=>true,
    ()=>sfnLook(p,4,2,azlShip,done),done)],
  "119-037-on_battle_opponent_reverse":[p=>azlHasCx(p,"119-063"),
    (p,c,done)=>azlRevealToHand(p,x=>azlShip(x)||sfnEvent(x),2,done)],
  "119-038-from_hand_to_stage":[p=>players[p].deck.length<=6,(p,c,done)=>{
    const b=players[p];
    stellaConfirm(p,"控え室をすべて山札に戻す？",yes=>{
      if(yes){
        for(const x of [...b.waiting])stellaMove(b,"waiting",x,"deck");
        shuffle(b.deck);
      }
      done();
    });
  }],
  "119-039-on_attack_end":[(p,c)=>azlHasCx(p,"119-064")&&!sfnActive(c,"azlRestand"),(p,c,done)=>{
    sfnApply(c,"azlRestand");
    stellaPayCombo(p,"綾波をスタンド",1,()=>true,()=>{c.orientation=0;done()},done);
  }],
  "119-067-lily_main_start":[null,(p,c,done)=>{
    const targets=players[p].level.filter(x=>(sfnCharacter(x)||sfnEvent(x))&&stellaLevel(x)<=2);
    sfnChooseMany(p,"次の相手ターン終了までレベル＋1",targets,3,xs=>{
      for(const x of xs){
        x.azlLevelCount=azlInLevel(x)+1;
        x.azlLevelUntil=match.turn.number+1;
      }
      done();
    });
  }],
  "119-068-on_attack":[(p,c)=>azlHasCx(p,"119-094")&&azlHasOther(p,c),
    (p,c,done)=>azlFormidable(p,c,done,true)],
  "119-097-from_hand_to_stage":[null,(p,c,done)=>stellaPayCombo(p,"山上のレベル以下を回収",0,()=>true,()=>
    stellaRevealTop(p,top=>{
      if(!top)return done();
      const max=stellaLevel(top);
      stellaSalvage(p,x=>sfnCharacter(x)&&stellaLevel(x)<=max,()=>{
        if(max<2)return done();
        stellaConfirm(p,"1枚引いて手札を1枚捨てる？",yes=>yes?stellaDraw(p,1,()=>stellaDiscard(p,()=>done())):done());
      });
    }),done)],
  "119-098-own_cx_placed":[(p,c,{placedCx})=>azlNumber(placedCx)==="119-127"&&azlExp(p)>=5,
    (p,c,done)=>purpleWaitingTo(p,sfnCharacter,"hand",()=>{
      autoRuleAddTurnStat(c,"power",1000);
      sfnApply(c,"azlMemoryReturn",1);
      done();
    },{optional:true})],
  "119-098-on_self_reverse":[(p,c)=>sfnActive(c,"azlMemoryReturn"),azlSelfReturn],
  "119-099-on_attack":[p=>azlHasCx(p,"119-128")&&azlExp(p)>=6,
    (p,c,done,{setTriggerChecks})=>stellaPayCombo(p,"トリガー2回と追加ダメージ",2,()=>true,()=>{
      setTriggerChecks?.(2);
      sfnApply(c,"azlEnterprise");
      c.azlEnterpriseLeft=2;
      done();
    },done)]
};
for(const n of ["102-004","102-037","102-075","102-076","102-102","119-099"]){
  azlActions["azl-"+n+"-from_hand_to_stage"]=stellaHealOnPlay;
}
for(const [key,[condition,action]] of Object.entries({...azlOldEffects,...azlVolumeTwo})){
  if(condition)azlConditions["azl-"+key]=condition;
  azlActions["azl-"+key]=action;
}
