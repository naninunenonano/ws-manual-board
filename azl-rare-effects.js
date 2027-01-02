"use strict";

// 末尾の番号で同じタイミングの独立した能力を区別する。
const azrReady=Object.create(null);
function azr(number,timing,label,action,condition){
  const id="azr-"+number+"-"+timing;
  if(action)azlActions[id]=action;
  if(condition)(timing==="main"?azrReady:azlConditions)[id]=condition;
}
const azrAny=()=>true;
const azrShips=p=>stellaStage(p).filter(azlShip);
const azrEnemies=p=>stellaStage(1-p).filter(stellaCanTarget);
const azrHas=n=>p=>azlHasCx(p,n);
const azrExp=n=>p=>azlExp(p)>=n;
const azrBar=(p,c,{placedCx})=>!!placedCx&&botTriggerIcons(p,placedCx).includes("トレジャー");
const azrBoost=(x,n)=>{if(x)autoRuleAddTurnStat(x,"power",n)};
const azrChoose=(p,list,n,d)=>stellaChoose(p,"パワー＋"+n,list,x=>{azrBoost(x,n);d()});
const azrStock=(p,n,d)=>stellaChoiceCount(p,"山札の上からストックへ",n,k=>sfnStockTop(p,k,d));
const azrLook=n=>(p,c,d)=>sfnLook(p,n,1,azrAny,d,{reveal:false});
const azrBurn=(stock,count,n)=>(p,c,d)=>sfnPay(p,n+"ダメージ",stock,count,azrAny,()=>sfnDamage(p,[n],d,c),d);
function azrMove(p,x,to){
  const b=players[p],slot=x&&stellaStageSlot(b,x);
  return slot&&stellaMove(b,slot,x,to);
}
function azrLong(x,power,level=0){
  (x.azrBonuses??=[]).push({until:match.turn.number+1,power,level});
}
const azrBonus=(x,key)=>(x?.azrBonuses??[]).reduce((v,b)=>v+(b.until>=match.turn.number?b[key]:0),0);
const azrLevel=x=>azrBonus(x,"level");
function azrEncore(p,c){
  switch(azlNumber(c)){
    case "119-009":return sfnActive(c,"azrEncore");
    case "102-046":return azlExp(p)>=8;
    case "102-107":return azlAllShips(p);
    case "102-109":return azlExp(p)>=5;
  }
  return false;
}
function azrPower(p,c){
  if(!c.id.startsWith("AZL/")&&!c.azrBonuses&&!paletteRearSlots.some(s=>azlNumber(players[p][s].at(-1))==="139-042"))return 0;
  const stage=stellaStage(p);
  if(!stage.includes(c))return 0;
  let n=azrBonus(c,"power");
  const own=match.turn.player===p;
  if(azlShip(c)){
    for(const a of stage){
      if(azlNumber(a)==="102-080"&&sfnFront(p,a))n+=1500;
      if(a===c)continue;
      if(azlNumber(a)==="102-040")n+=500;
      if(own&&azlNumber(a)==="139-038")n+=1000;
      if(azlNumber(a)==="139-006"&&players[p].front1.includes(c))n+=1000;
      if(azlNumber(a)==="139-070"&&azlNumber(c)==="139-066")n+=1000;
    }
  }
  for(const a of paletteFrontSupport(p,c)){
    if(azlNumber(a)==="139-099"&&azlShip(c))n+=500*stellaLevel(c);
    if(azlNumber(a)==="139-042"&&stellaLevel(c)>=3)n+=2000;
  }
  switch(azlNumber(c)){
    case "139-009":if(own&&azlHasOther(p,c))n+=3000;break;
    case "139-010":if(own)n+=9000;break;
    case "139-039":if(own)n+=2000;break;
    case "139-040":if(own&&azlOthers(p,c).length>=2)n+=2000;break;
    case "139-041":if(azlExp(p)>=3)n+=5000;break;
    case "139-043":if(own)n+=4000;break;
    case "139-071":if(azlOthers(p,c).length>=2)n+=3000;break;
    case "139-073":if(azlExp(p)>=3)n+=3000;break;
    case "119-009":if(match.turn.player===p&&azlHasOther(p,c))n+=3000;break;
    case "119-010":if(match.turn.player!==p&&azlHasOther(p,c))n+=10500;break;
    case "119-040":if(azlAllShips(p))n+=3000;break;
    case "119-043":if(match.turn.player===p&&azlHasOther(p,c))n+=6000;break;
    case "119-069":if(players[p].clock.length>=3)n+=3000;break;
    case "119-073":if(azlExp(p)>=4)n+=1000;break;
    case "119-102":if(players[p].hand.length>=5)n+=1000;break;
    case "119-103":if(match.turn.player===p&&azlAllShips(p))n+=2000;break;
    case "102-007":if(players[p].stock.length<=2)n+=1500;break;
    case "102-009":case "102-045":if(azlExp(p)>=8)n+=1500;break;
    case "102-044":if(azlExp(p)>=5)n+=2500;break;
    case "102-046":if(azlExp(p)>=8)n+=500;break;
    case "102-078":if(azlExp(p)>=2)n+=2000;break;
    case "102-079":if(azlAllShips(p))n+=2000;break;
    case "102-107":if(azlAllShips(p))n+=1500;break;
    case "102-109":if(azlExp(p)>=5)n+=500;break;
  }
  return n;
}
function azrClockSwap(p,target,d){
  const b=players[1-p];
  if(!b.clock.length)return d();
  stellaConfirm(p,"相手のクロックの上を控え室に置いて入れ替える？",yes=>{
    if(!yes)return d();
    botMove(b,"clock",b.clock.length-1,"waiting");
    const finish=x=>{azrMove(1-p,x,"clock");resolveBoardRules(1-p,d)};
    if(target)return finish(target);
    stellaChoose(p,"クロックに置く早出しキャラ",azrEnemies(p).filter(x=>stellaLevel(x)>b.level.length),finish);
  });
}
function azrReverse(owner,source,target){
  const actions=[],add=(label,run)=>actions.push({owner,label,run});
  if(match.turn.player===owner)for(const a of stellaStage(owner)){
    if(a!==source&&azlNumber(a)==="102-041")add(stellaName(a)+"＋2000",d=>{azrBoost(a,2000);d()});
  }
  for(const id of source.gainedAbilities??[]){
    if(id==="azrClock")add("クロック入替",d=>azrClockSwap(owner,target,d));
    if(id==="azrTop")add("山札の上へ",d=>stellaConfirm(owner,"バトル相手を山札の上に置く？",yes=>{
      if(yes)azrMove(1-owner,target,"deck");
      d();
    }));
  }
  if(azlNumber(source)==="139-066")for(const x of stellaStage(owner)){
    actions.push(...botTriggeredActions(owner,x,"azr_eugen").map(a=>({owner,...a})));
  }
  return actions;
}
function azrTriggers(p,source,trigger){
  return stellaStage(p).flatMap(x=>botTriggeredActions(p,x,"azr_trigger",{trigger,source}));
}
function azrBulin(p,d){
  sfnChoice(p,"汎用型ブリ",[
    ["艦船のレベルとパワーを上げる",()=>stellaChoose(p,"次の相手ターン終了まで強化",azrShips(p),x=>{
      if(x)azrLong(x,1000*stellaLevel(x),1);
      d();
    })],
    ["山札上を公開・艦船なら手札へ",()=>azlRevealToHand(p,azlShip,1,d)]
  ],d);
}
function azrSheffield(p,c,d){
  stellaPayCombo(p,"① 艦船を捨てて3枚まで確認",1,azlShip,()=>azrLook(3)(p,c,d),d);
}
azr("102-005","from_hand_to_stage","① 艦船を捨てて3枚まで確認",azrSheffield);
azr("102-005","from_stage_to_waiting","① 艦船を捨てて3枚まで確認",azrSheffield);
azr("102-005","from_hand_to_stage2","艦船を捨てて1枚引く",(p,c,d)=>stellaPayCombo(p,"艦船を捨てて1枚引く",0,azlShip,()=>stellaDraw(p,1,d),d));
azr("102-006","from_hand_to_stage","他の艦船がいれば次の相手ターンまで＋2000",(p,c,d)=>{azrLong(c,2000);d()},azlHasOther);
azr("102-006","from_hand_to_stage2","① 手札1枚で相手を手札へ",(p,c,d)=>stellaPayCombo(p,"① 相手を手札へ",1,azrAny,()=>
  stellaChoose(p,"手札に戻すキャラ",azrEnemies(p),x=>{azrMove(1-p,x,"hand");d()}),d));
azr("102-007","on_stage","ストック2枚以下で＋1500");
azr("102-007","from_hand_to_stage","次の相手ターンまで移動禁止",(p,c,d)=>stellaChoose(p,"移動禁止",azrEnemies(p),x=>{
  if(x)x.oshiLockedUntil=match.turn.number+1;
  d();
}));
azr("102-008","from_hand_to_stage","艦船の数×500",(p,c,d)=>azlPump(azrShips(p).length*500)(p,c,d));
azr("102-008","on_battle_opponent_reverse","CXコンボ・ストックと山上公開",(p,c,d)=>azrStock(p,1,()=>azlRevealToHand(p,azlShip,1,d)),(p,c)=>azlHasCx(p,"102-033")&&azlHasOther(p,c));
azr("102-009","on_stage","経験8で＋1500");
azr("102-009","on_battle_opponent_reverse","経験8・② 手札2枚で4ダメージ",azrBurn(2,2,4),azrExp(8));
azr("102-009","from_hand_to_stage","クロック回復",stellaHealOnPlay);
azr("102-010","from_hand_to_stage","クロック回復",stellaHealOnPlay);
azr("102-010","at_attack_start","② 手札2枚と自身レストで2点×2、回復",(p,c,d)=>{
  if(c.orientation!==0||!sfnFront(p,c))return d();
  sfnPay(p,"② 手札2枚と自身レストで2点×2",2,2,azrAny,()=>{
    c.orientation=90;sfnDamage(p,[2,2],()=>stellaHealOnPlay(p,c,d),c);
  },d);
},sfnFront);
azr("102-011","from_hand_to_stage","3枚まで確認",azrLook(3));
azr("102-011","on_attack","CXコンボ・キャンセル時2ダメージ",(p,c,d)=>{sfnApply(c,"azrShot");d()},azrHas("102-034"));
azr("102-030","event","艦船のレベルとパワー強化か山上公開");
azr("102-039","own_cx_placed","CXコンボ・自身を戻し控え室の艦船をストックへ",(p,c,d)=>stellaConfirm(p,"自身を手札に戻す？",yes=>
  yes&&azrMove(p,c,"hand")?purpleWaitingTo(p,azlShip,"stock",d):d()),azrHas("102-071"));
azr("102-039","main","集中・① レスト、CXごとに3枚まで確認");
azr("102-040","on_stage","他の艦船に＋500");
azr("102-040","own_cx_placed","宝配置時に相手前列2枚まで－1000",(p,c,d)=>sfnChooseMany(p,"相手前列－1000",azrEnemies(p).filter(x=>sfnFront(1-p,x)),2,xs=>{
  for(const x of xs)azrBoost(x,-1000);
  d();
}),azrBar);
azr("102-041","on_stage","自ターンに他のキャラが相手をリバースすると＋2000");
azr("102-041","from_stage_to_waiting","① 控えの艦船をクロック下へ、山札から登場",(p,c,d)=>{
  const b=players[p];
  if(!b.stock.length)return d();
  stellaChoose(p,"① 控えの艦船をクロック下へ",b.waiting.filter(azlShip),x=>{
    if(!x)return d();
    autoRulePay(p,1);stellaMove(b,"waiting",x,"clock","bottom");
    const finish=()=>{shuffle(b.deck);resolveBoardRules(p,d)};
    stellaChoose(p,"コスト0の艦船をレストで登場",b.deck.filter(y=>azlShip(y)&&!botEffectCard(y).cost&&stellaLevel(y)<=b.level.length),y=>{
      if(!y)return finish();
      frierenChooseSlot(p,y,"登場枠",slot=>{
        if(b[slot].length)botMove(b,slot,0,"waiting");
        stellaMove(b,"deck",y,slot);y.orientation=90;shuffle(b.deck);
        botStageEntry(p,y,"deck",()=>resolveBoardRules(p,d));
      },finish);
    },{optional:true});
  },{optional:true});
});
azr("102-042","backup","助太刀1000");
azr("102-042","on_backup_used","手札2枚で早出しをクロックへ",(p,c,d)=>sfnPay(p,"早出しをクロックへ",0,2,azrAny,()=>azrClockSwap(p,null,d),d));
azr("102-043","own_cx_placed","宝配置時＋1000とクロック入替付与",(p,c,d)=>stellaChoose(p,"能力を与えるキャラ",stellaStage(p),x=>{
  if(x){azrBoost(x,1000);(x.gainedAbilities??=[]).push("azrClock")}
  d();
}),azrBar);
azr("102-043","on_attack","他の艦船の数×500",(p,c,d)=>azrChoose(p,stellaStage(p),500*azlOthers(p,c).length,d));
azr("102-044","on_stage","経験5で＋2500");
azr("102-044","azr_trigger","経験5・宝トリガーで手札1枚を捨てストック2枚まで",(p,c,d)=>stellaPayCombo(p,"ストック2枚まで",0,azrAny,()=>azrStock(p,2,d),d),
  (p,c,{trigger})=>azlExp(p)>=5&&botTriggerIcons(p,trigger).includes("トレジャー"));
azr("102-044","on_attack","山上1枚を確認して残すか控え室へ",(p,c,d)=>sfnSortTopToWaiting(p,d));
azr("102-045","on_stage","経験8で＋1500");
azr("102-045","on_attack","経験8・③ 手札1枚で2ダメージ",azrBurn(3,1,2),azrExp(8));
azr("102-045","from_hand_to_stage","手札1枚でクロックをストックへ",azlActions["azl-035"]);
azr("102-046","on_stage","経験8で＋500と手札アンコール");
azr("102-046","on_attack","ダイレクト時① 手札1枚で1ダメージ",azrBurn(1,1,1),(p,c,ctx)=>ctx.attackType==="direct");
azr("102-046","from_hand_to_stage","経験8・相手2枚まで手札へ",(p,c,d)=>sfnChooseMany(p,"手札に戻す相手",azrEnemies(p),2,xs=>{
  for(const x of xs)azrMove(1-p,x,"hand");
  d();
}),azrExp(8));
function azrMillCx(p,apply,d){
  frierenMill(p,2,false,xs=>xs.some(x=>x.cx)?apply():d());
}
function azrResonate(n,long=false){
  return (p,c,d)=>stellaChoose(p,"ニュージャージーを公開",players[p].hand.filter(x=>azlNumber(x)==="102-102"),x=>{
    if(!x)return d();
    stellaShow(p,"共鳴",[x],()=>{if(long)azrLong(c,n);else azrBoost(c,n);d()});
  },{optional:true});
}
function azrDiscard(p,n,d){
  if(!n||!players[p].hand.length)return d();
  stellaDiscard(p,()=>azrDiscard(p,n-1,d));
}
function azrRevealTwo(p,d){
  const b=players[p],xs=b.deck.slice(-2).reverse();
  stellaShow(p,"山上2枚を公開",xs,()=>stellaChoose(1-p,"相手の手札に加えるカード",xs.filter(x=>sfnCharacter(x)||sfnEvent(x)),pick=>{
    for(const x of xs)stellaMove(b,"deck",x,x===pick?"hand":"waiting");
    resolveBoardRules(p,d);
  },{shown:xs}));
}
azr("102-077","from_hand_to_stage","2枚落下・CXがあれば＋1500",(p,c,d)=>azrMillCx(p,()=>azrChoose(p,stellaStage(p),1500,d),d));
azr("102-077","main","手札1枚と自身を控え室へ、艦船回収",(p,c,d)=>stellaDiscard(p,x=>{
  if(!x||!azrMove(p,c,"waiting"))return d();
  stellaSalvage(p,azlShip,d);
}),p=>players[p].hand.length>0);
azr("102-078","on_stage","経験2で＋2000");
azr("102-078","on_battle_opponent_reverse","登場ターンに① 山上2枚から相手が選ぶ",(p,c,d)=>sfnPay(p,"① 山上2枚を公開",1,0,azrAny,()=>azrRevealTwo(p,d),d),azlEntered);
azr("102-079","on_stage","全員艦船なら＋2000");
azr("102-079","own_cx_placed","CXコンボ・控え室からコスト0以下の艦船を登場",(p,c,d)=>
  stellaChoose(p,"舞台に置く艦船",players[p].waiting.filter(x=>azlShip(x)&&botEffectCard(x).cost<=0),x=>x?sfnDeployWaiting(p,x,d):d(),{optional:true}),
  (p,c)=>azlHasCx(p,"102-096")&&sfnFront(p,c)&&azlHasOther(p,c));
azr("102-080","on_stage","前列なら艦船全体＋1500");
azr("102-080","azl_standby","CXコンボ・① CXを控え室へ、スタンドと全体強化",(p,c,d,{cx})=>{
  if(!players[p].cx.includes(cx))return d();
  sfnPay(p,"① CXを控え室へ置きスタンド",1,0,azrAny,()=>{
    stellaMove(players[p],"cx",cx,"waiting");c.orientation=0;
    for(const a of stellaStage(p)){azrBoost(a,500);(a.gainedAbilities??=[]).push("azrTop")}
    d();
  },d);
},(p,c,{cx})=>match.turn.player===p&&match.turn.phase==="climax"&&azlNumber(cx)==="102-097");
azr("102-096","on_cx_play","スタンバイ",(p,c,d)=>oshiStandby(p,d,c));
azr("102-097","on_cx_play","スタンバイ",(p,c,d)=>oshiStandby(p,d,c));
azr("102-103","from_hand_to_stage","山上が艦船ならサイド時ソウル減少なし",(p,c,d)=>stellaRevealTop(p,x=>{
  if(x&&azlShip(x))sfnApply(c,"sbySide");
  d();
}));
azr("102-103","palette_front_defence","山上がCXなら前列を手札へ",(p,c,d)=>stellaRevealTop(p,x=>{
  if(x?.cx)for(const a of stellaStage(p).filter(y=>sfnFront(p,y)))azrMove(p,a,"hand");
  d();
}));
const azrMillBoost=(p,c,d)=>azrMillCx(p,()=>azlPump(3000)(p,c,d),d);
azr("102-104","from_hand_to_stage","2枚落下・CXなら＋3000",azrMillBoost);
azr("102-104","on_attack","2枚落下・CXなら＋3000",azrMillBoost);
azr("102-105","from_hand_to_stage","山上が艦船なら＋2000",(p,c,d)=>stellaRevealTop(p,x=>{if(x&&azlShip(x))azrBoost(c,2000);d()}));
azr("102-105","from_hand_to_stage2","① 手札1枚で艦船回収、他の艦船＋1000",(p,c,d)=>stellaPayCombo(p,"① 艦船回収",1,azrAny,()=>
  stellaSalvage(p,azlShip,()=>azrChoose(p,azlOthers(p,c),1000,d)),d));
azr("102-106","on_battle_opponent_reverse","CXがあればストック1枚まで",(p,c,d)=>azrStock(p,1,d),p=>players[p].cx.length>0);
azr("102-106","azl_climax_start","共鳴＋2000",azrResonate(2000));
azr("102-107","on_stage","全員艦船なら＋1500と手札アンコール");
azr("102-107","on_battle_opponent_reverse","門があれば3枚まで確認し手札交換",(p,c,d)=>sfnLook(p,3,1,azrAny,()=>stellaDiscard(p,d),{reveal:false}),
  p=>players[p].cx.some(x=>botTriggerIcons(p,x).includes("ゲート")));
azr("102-108","azl_climax_start","共鳴＋6000",azrResonate(6000));
azr("102-108","on_attack_end","CXコンボ・② 山上が艦船ならスタンド",(p,c,d)=>{
  sfnApply(c,"azrRestand");
  sfnPay(p,"② 山上を公開してスタンド",2,0,azrAny,()=>stellaRevealTop(p,x=>{if(x&&azlShip(x))c.orientation=0;d()}),d);
},(p,c)=>azlHasCx(p,"102-139")&&!sfnActive(c,"azrRestand"));
azr("102-109","on_stage","経験5で＋500と手札アンコール");
azr("102-109","on_attack","正面レベル3以上なら＋6000",azlPump(6000),(p,c)=>azrFacing(p,c,3));
function azrFacing(p,c,n){
  const slot=stellaStageSlot(players[p],c),x=slot?.startsWith("front")&&players[1-p][autoRuleOpposite(slot)].at(-1);
  return !!x&&stellaLevel(x)>=n;
}
azr("102-110","in_hand","控え室CX2枚以下で早出し");
azr("102-110","from_hand_to_stage","2枚まで引き2枚捨ててストック1枚まで",(p,c,d)=>stellaChoiceCount(p,"引く枚数",2,n=>
  stellaDraw(p,n,()=>azrDiscard(p,2,()=>azrStock(p,1,d)))));
azr("102-110","azl_climax_start","共鳴・次の相手ターンまで＋2000",azrResonate(2000,true));
azr("102-111","on_attack","経験6で＋3000",azlPump(3000),azrExp(6));
azr("102-111","on_attack_end","登場ターンに他の艦船4枚で再スタンド",(p,c,d)=>{
  sfnApply(c,"azrRestand");
  if(players[p].stock.length<2||!players[p].hand.length)return d();
  stellaChoose(p,"② 手札1枚と他のキャラを控え室へ",stellaStage(p).filter(x=>x!==c),x=>{
    if(!x)return d();
    stellaPayCombo(p,"② 再スタンド",2,azrAny,()=>{azrMove(p,x,"waiting");c.orientation=0;d()},d);
  },{optional:true});
},(p,c)=>azlEntered(p,c)&&azlOthers(p,c).length>=4&&!sfnActive(c,"azrRestand"));

// Vol.2
const azrBlocked=p=>stellaStage(p).some(x=>azlNumber(x)==="119-007");
const azrColor=(x,color)=>botDefinition(x)?.color===color;
function azrSoul(p,c){
  if(!sfnFront(p,c))return 0;
  return azlNumber(players[1-p][autoRuleOpposite(stellaStageSlot(players[p],c))].at(-1))==="119-075"?-1:0;
}
function azrReturns(p){
  const b=players[p];
  return b.memory.filter(x=>x.azrReturnTurn===match.turn.number).map(x=>({label:"思い出から手札に戻す",run:d=>{
    delete x.azrReturnTurn;stellaMove(b,"memory",x,"hand");d();
  }}));
}
function azrRecover(p,test,n,d){
  sfnChooseMany(p,"控え室から手札へ",players[p].waiting.filter(test),n,xs=>{
    for(const x of xs)stellaMove(players[p],"waiting",x,"hand");
    d();
  });
}
function azrLoot(p,d){
  stellaConfirm(p,"1枚引いて1枚捨てる？",yes=>yes?stellaDraw(p,1,()=>stellaDiscard(p,d)):d());
}
const azrSalvage=(p,c,d)=>stellaPayCombo(p,"① キャラ回収",1,azrAny,()=>stellaSalvage(p,sfnCharacter,d),d);
azr("119-005","from_hand_to_stage","① 手札1枚でキャラ回収",azrSalvage);
azr("119-005","from_stage_to_waiting","① 手札1枚でキャラ回収",azrSalvage);
azr("119-005","on_attack","相手前列－1000",(p,c,d)=>stellaChoose(p,"相手前列－1000",azrEnemies(p).filter(x=>sfnFront(1-p,x)),x=>{azrBoost(x,-1000);d()}));
azr("119-006","from_hand_to_stage","3枚まで公開して黄キャラと手札交換",(p,c,d)=>{
  const b=players[p],shown=[];
  function next(){
    if(shown.length===3||shown.length===b.deck.length)return finish();
    stellaConfirm(p,(shown.length+1)+"枚目を公開？",yes=>{
      if(!yes)return finish();
      shown.push(b.deck.at(-1-shown.length));stellaShow(p,"公開",shown,next);
    });
  }
  function finish(){
    if(!shown.length)return d();
    stellaChoose(p,"手札に加える黄のキャラ",shown.filter(x=>sfnCharacter(x)&&azrColor(x,"黄")),pick=>{
      for(const x of shown)stellaMove(b,"deck",x,x===pick?"hand":"waiting");
      stellaDiscard(p,()=>resolveBoardRules(p,d));
    },{optional:true,shown});
  }
  next();
});
azr("119-007","on_stage","イベントと助太刀を使用できない");
azr("119-007","at_opponent_attack_start","空いた前列中央に移動",(p,c,d)=>cpkMoveToSlot(p,c,["front1"],d,{optional:true}));
azr("119-008","from_hand_to_stage","経験2・次の相手ターンまで＋4500",(p,c,d)=>{azrLong(c,4500);d()},azrExp(2));
azr("119-008","azr_trigger","自身がソウルをトリガーしたら1枚にソウル＋1",(p,c,d)=>stellaChoose(p,"ソウル＋1",stellaStage(p),x=>{
  if(x)autoRuleAddTurnStat(x,"soul",1);d();
}),(p,c,{source,trigger})=>source===c&&botTriggerIcons(p,trigger).includes("ソウル"));
azr("119-009","on_stage","自ターン他の艦船がいれば＋3000");
azr("119-009","on_battle_opponent_reverse","CXコンボ・艦船回収と手札アンコール",(p,c,d)=>{
  sfnApply(c,"azrEncore",1);stellaSalvage(p,azlShip,d);
},azrHas("119-033"));
azr("119-010","on_stage","相手ターン他の艦船がいれば＋10500");
azr("119-010","from_hand_to_stage","登場ターン＋10500",azlPump(10500));
azr("119-011","on_attack","正面レベル3以上で＋6000、ソウル＋2",(p,c,d)=>{
  azrBoost(c,6000);autoRuleAddTurnStat(c,"soul",2);d();
},(p,c)=>azrFacing(p,c,3));
azr("119-012","from_hand_to_stage","相手の手札1枚を次の相手ターン終了まで思い出へ",(p,c,d)=>{
  const b=players[1-p];
  if(b.hand.length<4)return d();
  const x=b.hand[Math.floor(Math.random()*b.hand.length)];
  stellaShow(p,"相手の手札を公開",[x],()=>{
    stellaMove(b,"hand",x,"memory");x.azrReturnTurn=match.turn.number+1;d();
  });
});
azr("119-012","from_hand_to_stage2","クロック回復",stellaHealOnPlay);
azr("119-040","on_stage","全員艦船なら＋3000");
azr("119-040","on_attack","他の艦船2枚以上で手札交換",(p,c,d)=>azrLoot(p,d),(p,c)=>azlOthers(p,c).length>=2);
const azrAllyBoost=(p,c,d)=>azrChoose(p,stellaStage(p),1000,d);
azr("119-041","from_hand_to_stage","全員艦船なら1枚＋1000",azrAllyBoost,azlAllShips);
azr("119-041","on_attack","全員艦船なら1枚＋1000",azrAllyBoost,azlAllShips);
azr("119-041","from_hand_to_stage2","① 手札1枚で艦船回収と強化",azlActions["azr-102-105-from_hand_to_stage2"]);
azr("119-042","backup","助太刀2000");
azr("119-042","on_backup_used","どちらかの山札を3枚落とす",(p,c,d)=>sfnChoice(p,"山札上3枚を控え室へ",[
  ["相手",()=>frierenMill(1-p,3,false,()=>d())],["自分",()=>frierenMill(p,3,false,()=>d())]
],d),p=>azrShips(p).length>0);
azr("119-043","on_stage","自ターン他の艦船がいれば＋6000");
azr("119-043","on_attack","CXコンボ・経験5で1点と4枚落下か2枚回収",(p,c,d)=>sfnChoice(p,"CXコンボ",[
  ["1点と相手の山札4枚落下",()=>sfnDamage(p,[1],()=>frierenMill(1-p,4,false,()=>d()),c)],
  ["レベル1以上のキャラ2枚まで回収",()=>azrRecover(p,x=>sfnCharacter(x)&&stellaLevel(x)>=1,2,d)]
],d),(p,c)=>azlHasCx(p,"119-065")&&azlExp(p)>=5&&azlOthers(p,c).length>=4);
azr("119-044","from_hand_to_stage","クロック回復",stellaHealOnPlay);
azr("119-044","on_attack","CXコンボ・山上3枚操作、＋1000、キャンセル時1点",(p,c,d)=>sfnSortTop(p,p,3,()=>{
  azrBoost(c,1000);sfnApply(c,"azrShot");d();
}),azrHas("119-066"));
azr("119-045","from_hand_to_stage","手札1枚でクロックをストックへ",azlActions["azl-035"]);
azr("119-045","palette_other_front","自身を控え室へ、バトル中の艦船＋4500",(p,c,d,{defending,defender})=>
  stellaConfirm(p,"自身を控え室へ置いて＋4500？",yes=>{
    if(yes&&azrMove(p,c,"waiting")&&defending()===defender)azrBoost(defender,4500);
    d();
  }),(p,c,{defender})=>azlShip(defender));
azr("119-069","on_stage","クロック3枚以上で＋3000");
azr("119-069","from_hand_to_stage","手札をクロックへ、他の艦船の数まで確認",(p,c,d)=>stellaChoose(p,"クロックに置く手札",players[p].hand,x=>{
  if(!x)return d();
  stellaMove(players[p],"hand",x,"clock");
  azrLook(azlOthers(p,c).length)(p,c,d);
},{optional:true}));
function azrDropCx(n,apply){
  return (p,c,d)=>{
    const b=players[p],cx=b.cx.find(x=>azlNumber(x)===n);
    if(!cx)return d();
    stellaConfirm(p,"CXを控え室に置く？",yes=>yes&&stellaMove(b,"cx",cx,"waiting")?apply(p,c,d):d());
  };
}
azr("119-070","at_encore_start","CXコンボ・CXを控え室に置いて艦船回収",azrDropCx("119-095",(p,c,d)=>stellaSalvage(p,azlShip,d)),
  p=>match.turn.player===p&&azlHasCx(p,"119-095"));
azr("119-095","on_cx_play","スタンバイ",(p,c,d)=>oshiStandby(p,d,c));
azr("119-070","from_stage_to_waiting","手札1枚で4枚まで確認しレベル1以上を手札へ",(p,c,d)=>stellaPayCombo(p,"4枚まで確認",0,azrAny,()=>sfnLook(p,4,1,x=>stellaLevel(x)>=1,d),d));
azr("119-071","own_cx_placed","① 4枚まで確認し艦船を手札へ",(p,c,d)=>sfnPay(p,"① 4枚まで確認",1,0,azrAny,()=>sfnLook(p,4,1,azlShip,d),d));
azr("119-071","at_opponent_attack_start","山上を落として艦船なら前列移動",(p,c,d)=>stellaConfirm(p,"山札上1枚を控え室へ？",yes=>{
  if(!yes)return d();
  frierenMill(p,1,false,([x])=>x&&azlShip(x)?cpkMoveToSlot(p,c,paletteFrontSlots,d,{optional:true}):d());
}));
azr("119-072","from_hand_to_stage","他の艦船がいれば＋4000",azlPump(4000),azlHasOther);
azr("119-072","from_hand_to_stage2","レベル置場と控え室を交換",azlActions["azl-119-002-from_hand_to_stage"]);
azr("119-073","in_hand","艦船4枚以上で早出し");
azr("119-073","on_stage","経験4で＋1000");
azr("119-073","from_hand_to_stage","手札1枚でクロックをストックへ",azlActions["azl-035"]);
azr("119-074","from_hand_to_stage","相手が控え室のCX1枚を残して山札へ戻す",(p,c,d)=>stellaConfirm(p,"相手の控え室を山札に戻す？",yes=>{
  if(!yes)return d();
  const b=players[1-p];
  stellaChoose(1-p,"控え室に残すCX",b.waiting.filter(x=>x.cx),keep=>{
    for(const x of [...b.waiting])if(x!==keep)stellaMove(b,"waiting",x,"deck");
    shuffle(b.deck);d();
  });
}));
azr("119-074","own_cx_placed","レベル3以上で山上公開・レベル1以下をストックへ",(p,c,d)=>stellaRevealTop(p,x=>{
  if(x&&stellaLevel(x)<=1)stellaMove(players[p],"deck",x,"stock");
  resolveBoardRules(p,d);
}),p=>players[p].level.length>=3);
azr("119-075","on_stage","正面のソウル－1");
azr("119-075","on_attack","CXコンボ・② 手札4枚で＋4000、相手の山上3枚を公開",(p,c,d)=>sfnPay(p,"② 手札4枚で山上3枚公開",2,4,azrAny,()=>{
  azrBoost(c,4000);
  const b=players[1-p],xs=b.deck.slice(-3).reverse();
  stellaShow(1-p,"山上3枚を公開",xs,()=>{
    if(xs.filter(x=>x.cx).length>=2){
      for(const x of xs)stellaMove(b,"deck",x,"waiting");
      return resolveBoardRules(1-p,d);
    }
    sfnChooseMany(1-p,"クロックに置く順番",xs,xs.length,order=>{
      for(const x of order)stellaMove(b,"deck",x,"clock");
      resolveBoardRules(1-p,d);
    },{optional:false});
  });
},d),p=>azlHasCx(p,"119-096")&&stellaStage(p).every(x=>["緑","赤"].includes(botDefinition(x).color)));
azr("119-100","from_hand_to_stage","相手前列1枚以下ならコスト0以下を山札下へ",(p,c,d)=>
  stellaChoose(p,"山札下に置くキャラ",azrEnemies(p).filter(x=>sfnFront(1-p,x)&&botEffectCard(x).cost<=0),x=>{
    if(x)stellaMove(players[1-p],stellaStageSlot(players[1-p],x),x,"deck","bottom");
    d();
  },{optional:true}),p=>stellaStage(1-p).filter(x=>sfnFront(1-p,x)).length<=1);
azr("119-100","from_hand_to_stage2","① 山札と手札のCXを交換",(p,c,d)=>sfnPay(p,"① CX交換",1,0,azrAny,()=>{
  const b=players[p],finish=()=>{shuffle(b.deck);d()};
  stellaChoose(p,"山札から公開するCX",b.deck.filter(x=>x.cx),x=>{
    if(!x)return finish();
    stellaShow(p,"山札のCX",[x],()=>stellaChoose(p,"手札から公開するCX",b.hand.filter(y=>y.cx),y=>{
      if(!y)return finish();
      stellaShow(p,"手札のCX",[y],()=>{stellaMove(b,"hand",y,"deck");stellaMove(b,"deck",x,"hand");finish()});
    },{optional:true}));
  },{optional:true});
},d));
azr("119-101","own_cx_placed","山上を確認して上・下・控え室へ",(p,c,d)=>{
  const b=players[p],x=b.deck.at(-1);
  if(!x)return d();
  sfnChoice(p,stellaName(x)+" を置く場所",[
    ["山札の上",d],["山札の下",()=>{stellaMove(b,"deck",x,"deck","bottom");d()}],
    ["控え室",()=>{stellaMove(b,"deck",x,"waiting");resolveBoardRules(p,d)}]
  ],d);
});
azr("119-101","azr_trigger","CXトリガー時にCXを捨てて青キャラ回収",(p,c,d)=>stellaPayCombo(p,"CXを捨てて青キャラ回収",0,x=>x.cx,
  ()=>stellaSalvage(p,x=>sfnCharacter(x)&&azrColor(x,"青"),d),d),(p,c,{trigger})=>trigger.cx);
const azrExperience=new Set([
  "102-004","102-009","102-018","102-019","102-023","102-036","102-038","102-044","102-045","102-046","102-051","102-052",
  "102-074","102-075","102-076","102-078","102-084","102-086","102-089","102-102","102-109","102-111","102-P01","102-T08","102-T29","102-T70","102-T74",
  "119-002","119-003","119-008","119-018","119-027","119-039","119-043","119-051","119-057","119-062","119-068","119-073","119-082",
  "119-098","119-099","119-102","119-104","119-105","119-109","119-111","119-112","119-114","119-115","119-125",
  "139-041","139-043","139-066","139-067","139-070","139-073"
]);
azr("119-102","on_stage","手札5枚以上で＋1000");
azr("119-102","from_stage_to_waiting","3枚まで確認し経験キャラを手札に加えたら1枚捨てる",(p,c,d)=>
  stellaLookAndTake(p,3,x=>sfnCharacter(x)&&(azrExperience.has(azlNumber(x))||botDefinition(x)?.keywords?.includes("経験")),false,added=>added?stellaDiscard(p,d):d()));
azr("119-103","on_stage","自ターン全員艦船なら＋2000");
azr("119-103","on_battle_opponent_reverse","登場ターンに① 手札1枚と他の艦船レストで艦船2枚まで回収",(p,c,d)=>{
  if(!players[p].stock.length||!players[p].hand.length)return d();
  stellaChoose(p,"レストする他の艦船",azlOthers(p,c).filter(x=>x.orientation===0),x=>{
    if(!x)return d();
    stellaPayCombo(p,"① 手札1枚を捨てる",1,azrAny,()=>{x.orientation=90;azrRecover(p,azlShip,2,d)},d);
  },{optional:true});
},azlEntered);
azr("119-104","in_hand","艦船4枚以上で早出し");
azr("119-104","from_hand_to_stage","クロックの艦船を山札下へ、経験6で＋4500",(p,c,d)=>stellaChoose(p,"山札下に置く艦船",players[p].clock.filter(azlShip),x=>{
  if(x)stellaMove(players[p],"clock",x,"deck","bottom");
  if(azlExp(p)>=6)azrBoost(c,4500);
  d();
},{optional:true}));
azr("119-104","on_self_reverse","自身を手札へ",(p,c,d)=>stellaConfirm(p,"自身を手札に戻す？",yes=>{if(yes)azrMove(p,c,"hand");d()}));
azr("119-105","from_hand_to_stage","山札から艦船1枚まで", (p,c,d)=>purpleSearch(p,azlShip,1,"hand",d));
azr("119-105","on_attack","CXコンボ・経験8で① 艦船を捨て2点と相手弱体化",(p,c,d)=>stellaPayCombo(p,"① 艦船を捨てて2点",1,azlShip,()=>
  sfnDamage(p,[2],()=>stellaChoose(p,"パワーを下げる相手",azrEnemies(p),x=>{azrBoost(x,-1000*azlOthers(p,c).length);d()}),c),d),
  p=>azlHasCx(p,"119-129")&&azlExp(p)>=8);

// Vol.3
const azrGreat=(p,c)=>azlNumber(c)==="139-066"&&stellaStage(p).some(x=>azlNumber(x)==="139-070");
const azrTriggerIcon=icon=>(p,c,{trigger})=>trigger.cx&&botTriggerIcons(p,trigger).includes(icon);
function azrRecoveryActions(p,recovered){
  if(!recovered||azlExp(p)<3)return [];
  return stellaStage(p).filter(x=>azlNumber(x)==="139-067"&&azlHasOther(p,x))
    .flatMap(x=>botTriggeredActions(p,x,"azr_recovered",{recovered}));
}
function azrAttackActions(p,c,ctx){
  const actions=[];
  if(players[p].front1.includes(c)&&azlShip(c))for(const a of stellaStage(p)){
    if(a!==c&&azlNumber(a)==="139-006")actions.push({label:"定安・山上1枚を確認して上か控え室へ",run:d=>sfnSortTopToWaiting(p,d)});
  }
  for(const id of c.gainedAbilities??[])if(id==="azrDouble")actions.push({label:"彰武・トリガーチェック2回",run:d=>{ctx.setTriggerChecks(2);d()}});
  return actions;
}
const azrDiscardLook=(p,c,d)=>stellaPayCombo(p,"手札1枚で4枚まで確認",0,azrAny,()=>sfnLook(p,4,1,azlShip,d),d);
function azrSacrifice(p,c,d,apply){
  stellaConfirm(p,"自身を控え室に置く？",yes=>yes&&azrMove(p,c,"waiting")?apply():d());
}
azr("139-005","on_attack","艦船1枚を＋1500",(p,c,d)=>azrChoose(p,azrShips(p),1500,d));
azr("139-005","hand_main","手札の自身と他の手札1枚を捨て、艦船回収",(p,c,d)=>{
  const b=players[p];
  if(!b.hand.includes(c))return d();
  stellaChoose(p,"ボア・ベローと一緒に捨てる手札",b.hand.filter(x=>x!==c),x=>{
    if(!x)return d();
    stellaMove(b,"hand",x,"waiting");stellaMove(b,"hand",c,"waiting");
    stellaSalvage(p,azlShip,d);
  },{optional:true});
});
azr("139-006","on_stage","他の前列中央の艦船に＋1000とアタック時山上確認");
azr("139-006","main","① 自身を控え室へ、4枚まで確認し艦船を手札へ",(p,c,d)=>{
  if(!players[p].stock.length||!azrMove(p,c,"waiting"))return d();
  autoRulePay(p,1);sfnLook(p,4,1,azlShip,d);
},p=>players[p].stock.length>=1);
azr("139-007","on_own_event","ターン1回・イベント使用時に手札交換",(p,c,d)=>{
  sfnApply(c,"azrLoot");azrLoot(p,d);
},(p,c)=>!sfnActive(c,"azrLoot"));
azr("139-007","main","集中・① レスト、CXごとにキャラ回収");
azr("139-008","own_cx_placed","登場ターンのチョイス配置で手札1枚を捨てチョイス回収",(p,c,d)=>
  stellaPayCombo(p,"チョイス回収",0,azrAny,()=>stellaSalvage(p,x=>x.cx&&botTriggerIcons(p,x).includes("チョイス"),d),d),
  (p,c,{placedCx})=>azlEntered(p,c)&&!!placedCx&&botTriggerIcons(p,placedCx).includes("チョイス"));
azr("139-008","from_stage_to_waiting","手札1枚で4枚まで確認し艦船を手札へ",azrDiscardLook);
azr("139-009","on_stage","自ターン他の艦船がいれば＋3000");
azr("139-009","azl_climax_start","前列なら2枚までトリガー2回とストック1枚破棄を付与",(p,c,d)=>
  sfnChooseMany(p,"トリガー2回を付与",stellaStage(p),2,xs=>{
    for(const x of xs)(x.gainedAbilities??=[]).push("azrDouble");
    d();
  }),sfnFront);
azr("139-010","on_stage","自ターン＋9000");
azr("139-010","on_attack","3回目のアタックで手札1枚を捨て1点",azrBurn(0,1,1),(p,c,ctx)=>ctx.attackNumber===3);
azr("139-011","from_hand_to_stage","山札の上2枚まで確認",azrLook(2));
azr("139-011","on_attack","CXコンボ・① 手札1枚で1点、相手の山上2枚操作",(p,c,d)=>stellaPayCombo(p,"① 手札1枚で1点",1,azrAny,()=>
  sfnDamage(p,[1],()=>sfnSortTop(p,1-p,2,d),c),d),(p,c)=>azlHasCx(p,"139-031")&&azlHasOther(p,c));
azr("139-012","from_hand_to_stage","2枚まで確認し艦船を手札へ、または相手ストック交換",(p,c,d)=>sfnChoice(p,"ライオン",[
  ["山札上2枚まで確認",()=>sfnLook(p,2,1,azlShip,d)],["相手ストック交換",()=>paletteSakunoStockReset(p,d)]
],d));
azr("139-036","from_hand_to_stage","山上がレベル2以上ならストックへ",(p,c,d)=>stellaRevealTop(p,x=>{
  if(x&&stellaLevel(x)>=2)stellaMove(players[p],"deck",x,"stock");
  resolveBoardRules(p,d);
}));
azr("139-036","from_hand_to_stage2","① 手札のCXと控え室のCXを交換",(p,c,d)=>stellaPayCombo(p,"① CXを交換",1,x=>x.cx,()=>stellaSalvage(p,x=>x.cx,d),d));
azr("139-037","palette_other_front","自身を控え室に置きバトル中の艦船＋1000",(p,c,d,{defender,defending})=>
  azrSacrifice(p,c,d,()=>{if(defending()===defender)azrBoost(defender,1000);d()}),(p,c,{defender})=>azlShip(defender));
azr("139-037","azr_save","後列の自身を控え室に置き退場した艦船をレストで再登場",(p,c,d,{departed})=>{
  const b=players[p];
  if(!b.waiting.includes(departed)||!stellaStage(p).includes(c))return d();
  azrSacrifice(p,c,d,()=>sfnChoice(p,"レストで置く枠",botSlots.filter(s=>!b[s].length).map(s=>[labels[s],()=>{
    stellaMove(b,"waiting",departed,s);departed.orientation=90;
    botStageEntry(p,departed,"waiting",d);
  }]),d));
});
azr("139-038","on_stage","自ターン他の艦船すべて＋1000");
azr("139-038","azr_trigger","リカバリートリガー時① 1枚引く",(p,c,d)=>sfnPay(p,"① 1枚引く",1,0,azrAny,()=>stellaDraw(p,1,d),d),azrTriggerIcon("リカバリー"));
azr("139-039","on_stage","自ターン＋2000");
azr("139-039","on_attack","① 手札1枚で山上3枚から艦船回収とストック、＋1000",(p,c,d)=>stellaPayCombo(p,"① 3枚まで確認",1,azrAny,()=>
  botLookUpTo(p,3,shown=>{
    const b=players[p];
    stellaChoose(p,"手札に加える艦船",shown.filter(azlShip),hand=>{
      stellaShow(p,"手札に加える艦船を公開",hand?[hand]:[],()=>{
        if(hand)stellaMove(b,"deck",hand,"hand");
        const rest=shown.filter(x=>x!==hand);
        stellaChoose(p,"ストックに置くカード",rest,stock=>{
          for(const x of rest)stellaMove(b,"deck",x,x===stock?"stock":"waiting");
          azrBoost(c,1000);resolveBoardRules(p,d);
        },{optional:true});
      });
    },{shown,optional:true});
  }),d),(p,c)=>stellaStage(p).length>=3);
azr("139-040","on_stage","自ターン他の艦船2枚以上で＋2000");
azr("139-040","on_attack","他の艦船を控え室に置いて山上公開",(p,c,d)=>stellaChoose(p,"控え室に置く艦船",azlOthers(p,c),x=>{
  if(x&&azrMove(p,x,"waiting"))azlRevealToHand(p,azlShip,1,d);else d();
},{optional:true}));
azr("139-041","in_hand","艦船4枚以上で早出し");
azr("139-041","on_stage","経験3で＋5000");
azr("139-041","at_encore_start","CXコンボ・CXを控え室へ、山上3枚から艦船3枚まで手札へ",azrDropCx("139-062",(p,c,d)=>sfnLook(p,3,3,azlShip,d)),
  (p,c)=>match.turn.player===p&&azlHasCx(p,"139-062")&&sfnFront(p,c));
azr("139-042","on_stage","応援・前のレベル3以上に＋2000");
azr("139-042","from_hand_to_stage","手札1枚を捨てて艦船回収",(p,c,d)=>stellaPayCombo(p,"艦船回収",0,azrAny,()=>stellaSalvage(p,azlShip,d),d));
azr("139-043","on_stage","自ターン＋4000");
azr("139-043","on_attack","CXコンボ・経験6で3点と回復か2点と1点",(p,c,d)=>{
  const options=[["① 手札1枚で3点と回復",()=>stellaPayCombo(p,"① 手札1枚で3点",1,azrAny,()=>sfnDamage(p,[3],()=>stellaHealOnPlay(p,c,d),c),d)]];
  if(players[p].clock.length<=3)options.push(["① 2点、続けて1点",()=>sfnPay(p,"① 2点、続けて1点",1,0,azrAny,()=>sfnDamage(p,[2,1],d,c),d)]);
  if(!players[p].hand.length)options.reverse();
  sfnChoice(p,"大山・CXコンボ",options,d);
},p=>azlHasCx(p,"139-063")&&azlExp(p)>=6);
azr("139-067","azr_recovered","経験3・扉で戻したキャラと同名を追加回収",(p,c,d,{recovered})=>
  purpleWaitingTo(p,x=>sfnCharacter(x)&&stellaName(x)===stellaName(recovered),"hand",d,{optional:true}));
azr("139-067","main","集中・① レスト、扉ごとに3枚まで確認");
azr("139-068","on_self_reverse","レベル0以下のバトル相手をリバース",(p,c,d,{opposingUid})=>purpleReverseOpponent(p,c,opposingUid,0,d));
azr("139-068","from_stage_to_waiting","手札1枚で4枚まで確認しレベル1以上を手札へ",azlActions["azr-119-070-from_stage_to_waiting"]);
azr("139-069","from_hand_to_stage","他の艦船1枚＋2000",(p,c,d)=>azrChoose(p,azlOthers(p,c),2000,d));
azr("139-069","from_hand_to_stage2","① 手札1枚で艦船回収と強化",azlActions["azr-102-105-from_hand_to_stage2"]);
azr("139-070","on_stage","重巡洋艦 プリンツ・オイゲンに＋1000と大活躍");
azr("139-070","azr_eugen","経験4・オイゲンが相手をリバース時に控え室に扉があれば任意で1点",(p,c,d)=>{
  sfnApply(c,"azrEugen");stellaConfirm(p,"相手に1ダメージ？",yes=>yes?sfnDamage(p,[1],d,c):d());
},(p,c)=>!sfnActive(c,"azrEugen")&&azlExp(p)>=4&&players[p].waiting.some(x=>x.cx&&botTriggerIcons(p,x).includes("カムバック")));
azr("139-071","on_stage","他の艦船2枚以上で＋3000");
azr("139-071","on_attack","① トリガーチェック2回",navelDouble);
azr("139-072","azr_trigger","扉トリガー時① 艦船回収",(p,c,d)=>sfnPay(p,"① 艦船回収",1,0,azrAny,()=>stellaSalvage(p,azlShip,d),d),azrTriggerIcon("カムバック"));
azr("139-072","palette_other_front","手札1枚と自身を控え室に置いて他の艦船のリバースを防止",(p,c,d,{defending,defender})=>
  stellaPayCombo(p,"手札1枚と自身を控え室へ置いてリバース防止",0,azrAny,()=>{
    if(azrMove(p,c,"waiting")&&defending()===defender)sfnApply(defender,"noReverse");
    d();
  },d),(p,c,{defender})=>azlShip(defender)&&azlOthers(p,c).length>=2);
azr("139-073","in_hand","経験3でコスト－1");
azr("139-073","on_stage","経験3で＋3000");
azr("139-073","on_attack","CXコンボ・① 艦船回収、経験3で控え室の艦船を1枚までストックへ",(p,c,d)=>sfnPay(p,"① 艦船回収",1,0,azrAny,()=>
  stellaSalvage(p,azlShip,()=>azlExp(p)>=3?purpleWaitingTo(p,azlShip,"stock",d,{optional:true}):d()),d),azrHas("139-092"));
azr("139-092","on_cx_play","スタンバイ",(p,c,d)=>oshiStandby(p,d,c));
azr("139-098","from_hand_to_stage","レベル置場と控え室を交換",azlActions["azl-119-002-from_hand_to_stage"]);
azr("139-098","main","手札1枚と自身を控え室へ、艦船回収",azlActions["azr-102-077-main"],p=>players[p].hand.length>0);
azr("139-099","on_stage","応援・前の艦船のレベル×500");
azr("139-099","azr_trigger","CXトリガー時手札のCXを捨てて回復",(p,c,d)=>stellaPayCombo(p,"CXを捨てて回復",0,x=>x.cx,()=>{
  const b=players[p];if(b.clock.length)botMove(b,"clock",b.clock.length-1,"waiting");d();
},d),(p,c,{trigger})=>trigger.cx);
azr("139-100","from_hand_to_stage","自身＋1500",azlPump(1500));
azr("139-100","from_hand_to_stage2","手札1枚でレベル2以上のキャラ回収",(p,c,d)=>stellaPayCombo(p,"レベル2以上のキャラ回収",0,azrAny,()=>
  stellaSalvage(p,x=>sfnCharacter(x)&&stellaLevel(x)>=2,d),d));
azr("139-101","in_hand","艦船4枚以上で早出し");
azr("139-101","from_hand_to_stage","クロック回復と＋1500",(p,c,d)=>{azrBoost(c,1500);stellaHealOnPlay(p,c,d)});
azr("139-101","on_attack","CXコンボ・山上が艦船なら3点",(p,c,d)=>stellaRevealTop(p,x=>x&&azlShip(x)?sfnDamage(p,[3],d,c):d()),azrHas("139-124"));
