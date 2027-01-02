"use strict";

// The sample deck exercises the rules without assigning abilities to real cards.
const autoRuleScenario="rules";
const autoRuleTitle="共通ルール・仮カード";
const practiceScenario="practice-cards";
const practiceTitle="仮カード5種・効果確認";
const levelOneScenario="practice-level-one";
const levelOneTitle="仮カード・Lv1効果確認";
const levelTwoScenario="practice-level-two";
const levelTwoTitle="仮カード・Lv2応援確認";
const levelThreeScenario="practice-level-three";
const levelThreeTitle="仮カード・Lv3ゲート連動確認";
const entryScenario="practice-entry";
const entryTitle="仮カード・Lv0登場時効果確認";
const stockScenario="practice-stock";
const stockTitle="仮カード・早出しとストック入れ替え";
const bondScenario="practice-bond";
const bondTitle="仮カード・絆とLv3への攻撃";
const waitingScenario="practice-waiting";
const waitingTitle="仮カード・控え室誘発と特徴参照";
const backupScenario="practice-backup";
const backupTitle="仮カード・早出しと助太刀";
const practiceTrait="巡遊者";
const ruleStep=(handler,params)=>({handler,params});
const ownZone=zone=>({side:"self",zone});
const rulePower=(amount)=>ruleStep("modifyPower",{selection:"@source",amount});
const ruleSoul=(amount)=>ruleStep("modifySoul",{selection:"@source",amount});
const ruleEffect=(id,category,timing,steps,extra={})=>({
  id,category,timing,type:"auto",optional:false,conditions:[],costs:[],steps,...extra
});
const ruleSampleCards={
  "002":{name:"2コストの仮キャラ",stats:{level:1,cost:2,power:4000,soul:1},effects:[
    ruleEffect("sample-play","登場時・パワー＋500","from_hand_to_stage",[rulePower(500)]),
    ruleEffect("sample-act","起動・ストック1枚でパワー＋500","main",[rulePower(500)],{
      type:"activated",optional:true,limit:{perTurn:1},costs:[ruleStep("payStock",{side:"self",count:1})]
    }),
    ruleEffect("sample-combo","CXコンボ・ソウル＋1","on_attack",[ruleSoul(1)],{
      conditions:[ruleStep("cxName",{side:"self",name:"仮CX",cardNumbers:["BOT/W000-012"]})]
    })
  ]},
  "003":{name:"レベル1の仮キャラ",stats:{level:1,cost:0,power:4500,soul:1}},
  "004":{name:"仮カウンター",type:"event",counter:{power:2000},stats:{level:1,cost:1,power:null,soul:null}},
  "005":{name:"ソウルトリガーの仮キャラ",triggers:["ソウル"]},
  "012":{name:"仮CX",stats:{level:null,cost:0,power:null,soul:null},effects:[
    ruleEffect("sample-cx-play","CX配置時・1枚ドロー","on_cx_play",[ruleStep("draw",{side:"self",count:1})]),
    ruleEffect("sample-cx-buff","パワー＋1000・ソウル＋1","while_in_cx",[
      ruleStep("continuousCxBuff",{side:"self",power:1000,soul:1})
    ],{type:"continuous"})
  ]},
  "013":{name:"ソウル2つの仮CX",triggers:["ソウル","ソウル"],stats:{level:null,cost:0,power:null,soul:null}}
};

function salvageTrigger(name,cardType){
  const waiting={side:"self",zone:"waiting"}, hand={side:"self",zone:"hand"};
  return ruleEffect("salvage-"+cardType,name,"on_trigger",[
    ruleStep("selectCards",{from:waiting,as:"salvage",count:1,min:0,cardType}),
    ruleStep("move",{from:waiting,to:hand,selection:"salvage"})
  ],{type:"trigger"});
}
function discardBond(cardNumbers){
  const waiting=ownZone("waiting"),hand=ownZone("hand");
  return ruleEffect("discard-bond","絆・手札1枚を捨てて控え室から回収","from_hand_to_stage",[
    ruleStep("selectCards",{from:waiting,as:"bond",count:1,cardNumbers}),
    ruleStep("move",{from:waiting,to:hand,selection:"bond"})
  ],{optional:true,conditions:[ruleStep("zoneCount",{from:hand,min:1})],costs:discardHandSteps()});
}
const practiceClimax={
  type:"climax",stats:{level:null,cost:0,power:null,soul:null},
  effects:[ruleEffect("cx-1001","パワー＋1000・ソウル＋1","while_in_cx",[
    ruleStep("continuousCxBuff",{side:"self",power:1000,soul:1})
  ],{type:"continuous"})]
};
const bondTargetNumbers=["BOT/W000-114"];
function discardHandSteps(trait){
  const hand=ownZone("hand");
  return [
    ruleStep("selectCards",{from:hand,as:"discard",count:1,...(trait?{cardType:"character",traits:{names:[trait],mode:"any"}}:{})}),
    ruleStep("move",{from:hand,to:ownZone("waiting"),selection:"discard"})
  ];
}
const practiceCards={
  "101":{abilityText:["効果なし。"],
    name:"仮キャラ 3000",color:"red",stats:{level:0,cost:0,power:3000,soul:1}},
  "102":{abilityText:["応援：このカードの前のキャラはパワー＋500。"],
    name:"仮キャラ 応援",color:"blue",stats:{level:0,cost:0,power:1000,soul:1},assist:{power:500}},
  "103":{abilityText:["集中：1ストックとこのカードのレストで、山札の上から5枚を控え室へ。出たCXの数まで引く。"],
    name:"仮キャラ 集中",color:"blue",stats:{level:0,cost:0,power:1500,soul:1},effects:[
    ruleEffect("draw-brainstorm","集中（1ストック・自身レスト）","main",[],{
      type:"activated",brainstorm:{stock:1,reveal:5}
    })
  ]},
  "104":{...practiceClimax,abilityText:["CX置場：自分のキャラ全員にパワー＋1000、ソウル＋1。", "トリガー：控え室からキャラを1枚まで手札へ。"],
    name:"仮CX カムバック",color:"red",triggers:["カムバック"],effects:[
    ...practiceClimax.effects,salvageTrigger("カムバック","character")
  ]},
  "105":{...practiceClimax,abilityText:["CX置場：自分のキャラ全員にパワー＋1000、ソウル＋1。", "トリガー：控え室からCXを1枚まで手札へ。"],
    name:"仮CX ゲート",color:"blue",triggers:["ゲート"],effects:[
    ...practiceClimax.effects,salvageTrigger("ゲート","climax")
  ]},
  "106":{abilityText:["アタック時：赤CX「カムバック」があれば山札の上を4枚まで見る。《巡遊者》のキャラを1枚まで手札に加え、残りを控え室へ。"],
    name:"仮キャラ カムバック連動",color:"red",triggers:[],stats:{level:1,cost:0,power:5000,soul:1},
    lookOnAttack:{cxId:"BOT/W000-104",max:4,trait:practiceTrait}},
  "107":{abilityText:["他の《巡遊者》が2体以上ならパワー＋1000。", "アタック時：1ストックを払うとトリガーチェックが2回になる。"],
    name:"仮キャラ ダブルトリガー",color:"blue",triggers:[],stats:{level:1,cost:0,power:4000,soul:1},
    otherTraitBuff:{trait:practiceTrait,count:2,power:1000},extraTriggerCost:1},
  "108":{abilityText:["レベル応援：このカードの前のキャラに、そのキャラのレベル×500のパワーを加える。"],
    name:"仮キャラ レベル応援",color:"red",stats:{level:2,cost:1,power:5000,soul:1},
    triggers:["ソウル"],assist:{powerPerLevel:500}},
  "109":{abilityText:["登場時：クロックの一番上を控え室へ。", "アタック時：青CX「ゲート」があれば相手の山札下4枚を控え室へ。そこに含まれるCXの数だけダメージ。"],
    name:"仮キャラ ゲート連動",color:"blue",stats:{level:3,cost:2,power:10000,soul:2},
    triggers:["ソウル"],effects:[
      ruleEffect("heal-on-play","登場時・クロック回復","from_hand_to_stage",[
        ruleStep("move",{from:{side:"self",zone:"clock"},to:{side:"self",zone:"waiting"},count:1,end:"top"})
      ],{conditions:[ruleStep("zoneCount",{from:{side:"self",zone:"clock"},min:1})]})
    ],millOnAttack:{cxId:"BOT/W000-105",count:4}},
  "110":{abilityText:["登場時：山札の上2枚を好きな順番に並べる。", "登場時：1ストックと手札のCX1枚を払うと、控え室のCX1枚を手札へ。"],
    name:"仮キャラ 山札調整・CX回収",color:"blue",stats:{level:0,cost:0,power:500,soul:1},
    triggers:["ソウル"],effects:[
      ruleEffect("reorder-on-play","登場時・山札の上2枚","from_hand_to_stage",[],{reorderTop:true}),
      ruleEffect("cx-recover-on-play","登場時・CX回収","from_hand_to_stage",[
        ruleStep("selectCards",{from:ownZone("waiting"),as:"recoverCX",count:1,cardType:"climax"}),
        ruleStep("move",{from:ownZone("waiting"),to:ownZone("hand"),selection:"recoverCX"})
      ],{optional:true,conditions:[ruleStep("zoneCount",{from:ownZone("stock"),min:1})],costs:[
        ruleStep("payStock",{side:"self",count:1}),
        ruleStep("selectCards",{from:ownZone("hand"),as:"discardCX",count:1,cardType:"climax"}),
        ruleStep("move",{from:ownZone("hand"),to:ownZone("waiting"),selection:"discardCX"})
      ]})
    ]},
  "111":{abilityText:["登場時：1ストックを払い、山札の上1枚をクロックへ置くと、山札からLv1以下を1枚まで手札に加えられる。", "アタック時：自分の舞台の《巡遊者》のキャラ1体にパワー＋1000。"],
    name:"仮キャラ クロックサーチ",color:"red",stats:{level:0,cost:0,power:1500,soul:1},
    triggers:[],effects:[
      ruleEffect("clock-search-on-play","登場時・Lv1以下をサーチ","from_hand_to_stage",[
        ruleStep("searchDeck",{side:"self",as:"search",max:1,maxLevel:1}),
        ruleStep("revealSelection",{selection:"search"}),
        ruleStep("move",{from:ownZone("deck"),to:ownZone("hand"),selection:"search"}),
        ruleStep("shuffleDeck",{side:"self"})
      ],{clockSearchCost:1}),
      ruleEffect("trait-pump-on-attack","アタック時・《"+practiceTrait+"》にパワー＋1000","on_attack",[
        ruleStep("selectCards",{from:ownZone("stage"),as:"boost",count:1,cardType:"character",traits:{names:[practiceTrait],mode:"any"}}),
        ruleStep("modifyPower",{selection:"boost",amount:1000})
      ])
    ]},
  "112":{abilityText:["控え室のCXが2枚以下なら手札でLv2。他の《巡遊者》1体につきパワー＋500。", "登場時：手札を1枚捨てると、クロックの一番上をストックへ。"],
    name:"仮キャラ 早出し・クロックストック",color:"red",
    stats:{level:3,cost:2,power:8500,soul:2},triggers:["ソウル"],
    handLevelReduction:{maxWaitingCX:2,amount:1},otherTraitBuff:{trait:practiceTrait,powerPerCard:500},
    effects:[ruleEffect("clock-to-stock-on-play","登場時・クロックをストックへ","from_hand_to_stage",[
      ruleStep("move",{from:ownZone("clock"),to:ownZone("stock"),count:1,end:"top"})
    ],{optional:true,conditions:[
      ruleStep("zoneCount",{from:ownZone("clock"),min:1}),
      ruleStep("zoneCount",{from:ownZone("hand"),min:1})
    ],costs:[
      ruleStep("selectCards",{from:ownZone("hand"),as:"discard",count:1}),
      ruleStep("move",{from:ownZone("hand"),to:ownZone("waiting"),selection:"discard"})
    ]})]},
  "113":{abilityText:["相手のストックをすべて控え室へ。相手の山札の上から同じ枚数を相手のストックに置く。"],
    name:"仮イベント 光景",type:"event",color:"blue",
    stats:{level:2,cost:1,power:null,soul:null},triggers:[],eventEffect:"光景"},
  "114":{abilityText:["効果なし。"],
    name:"仮キャラ 赤Lv1 5500",color:"red",stats:{level:1,cost:0,power:5500,soul:1},triggers:[]},
  "115":{abilityText:["赤Lv1・5500（114）にパワー＋1000。", "登場時：手札を1枚捨てると、控え室の114を1枚手札へ。"],
    name:"仮キャラ 絆・指定キャラ強化",color:"red",stats:{level:0,cost:0,power:500,soul:1},triggers:[],
    namedStageBuff:{cardNumbers:bondTargetNumbers,power:1000},effects:[discardBond(bondTargetNumbers)]},
  "116":{abilityText:["アタック時：正面のキャラがLv3なら、そのターン中パワー＋6000。"],
    name:"仮キャラ Lv3への攻撃",color:"blue",stats:{level:2,cost:1,power:7500,soul:1},triggers:["ソウル"],
    effects:[ruleEffect("attack-opposing-level","アタック時・正面Lv3ならパワー＋6000","on_attack",[rulePower(6000)],{
      conditions:[ruleStep("opposingLevel",{level:3})]
    })]},
  "117":{abilityText:["サイドアタック不可。", "控え室に置かれた時：手札を1枚捨てると、山札の上を4枚まで見てLv1以上を1枚まで手札へ。残りは控え室へ。"],
    name:"仮キャラ サイド不可・控え室誘発",color:"blue",stats:{level:0,cost:0,power:2500,soul:1},triggers:[],
    cannotSideAttack:true,effects:[ruleEffect("waiting-look","控え室に置かれた時・Lv1以上を探す","on_enter_waiting",
      discardHandSteps(),{optional:true,conditions:[ruleStep("zoneCount",{from:ownZone("hand"),min:1})],
        lookTop:{max:4,targetLabel:"Lv1以上のカード",minLevel:1}})]},
  "118":{abilityText:["登場時：山札の上1枚を公開。《巡遊者》なら手札に加えて手札1枚を捨てる。", "登場時：手札から《巡遊者》を1枚捨てると1枚引く。"],
    name:"仮キャラ 特徴公開・手札交換",color:"red",stats:{level:0,cost:0,power:1000,soul:1},triggers:[],effects:[
    ruleEffect("trait-console-loot","登場時・《"+practiceTrait+"》公開と手札交換","from_hand_to_stage",[],{traitLoot:practiceTrait}),
    ruleEffect("trait-discard-draw","登場時・《"+practiceTrait+"》を捨ててドロー","from_hand_to_stage",
      discardHandSteps(practiceTrait),{optional:true,drawAfterCost:1,
        conditions:[ruleStep("zoneCount",{from:ownZone("hand"),min:1,traits:{names:[practiceTrait],mode:"any"}})]})
  ]},
  "119":{abilityText:["舞台に《巡遊者》が4体以上いれば手札でLv2。", "登場時：相手ターン終了までパワー＋4500。このカードとのバトル中は助太刀不可。", "バトル相手をリバースさせた時：1ストックを払うと、相手キャラをクロックへ。"],
    name:"仮キャラ 早出し・助太刀封じ",color:"red",stats:{level:3,cost:2,power:9000,soul:2},triggers:["ソウル"],
    handLevelReduction:{stageTrait:practiceTrait,count:4,amount:1},
    entryBattleBuff:{power:4500,blocksBackup:true,untilOpponentEnd:true},reverseMove:{zone:"clock",stock:1}},
  "120":{abilityText:["助太刀：1ストックと手札のこのカードを控え室に置き、フロントされた自分のキャラにパワー＋3000。", "そのキャラがバトル相手をリバースさせた時、リバースした相手を思い出へ。"],
    name:"仮キャラ 助太刀3000・思い出送り",color:"blue",stats:{level:2,cost:1,power:2500,soul:1},triggers:["ソウル"],
    backup:{power:3000,reverseMove:{zone:"memory"}}}
};

const redBlueScenario="red-blue-deck";
const redBlueDeck={
  title:"赤青デッキ",
  cards:Object.entries({
    "101":2,"102":2,"103":2,"104":4,"105":4,"106":4,"107":2,"108":2,"109":4,"110":2,
    "111":2,"112":2,"113":2,"114":4,"115":2,"116":2,"117":2,"118":2,"119":2,"120":2
  }).map(([number,num])=>({id:"BOT/W000-"+number,num,cx:practiceCards[number].type==="climax"}))
};

const practiceTitles={
  [backupScenario]:backupTitle,
  [practiceScenario]:practiceTitle,[levelOneScenario]:levelOneTitle,[levelTwoScenario]:levelTwoTitle,
  [levelThreeScenario]:levelThreeTitle,[entryScenario]:entryTitle,[stockScenario]:stockTitle,[bondScenario]:bondTitle,[waitingScenario]:waitingTitle
};
function isAutoRules(scenario=match?.bot?.scenario){
  return scenario===autoRuleScenario||isDeckMirror(scenario)||Object.hasOwn(practiceTitles,scenario);
}
function practiceDeck(deck,scenario){
  if(scenario===backupScenario)return practiceDeckWithSpecimens(deck,backupTitle,[["119",1],["120",1],["114",1]],["007","008","009"]);
  if([bondScenario,waitingScenario].includes(scenario)){
    const specimens=scenario===bondScenario?[["114",2],["115",1],["116",2]]:[["117",2],["118",1],["114",1],["113",1]];
    return practiceDeckWithSpecimens(deck,practiceTitles[scenario],specimens,["005","007","008","009","010"]);
  }
  // Single specimens for the effect test. The player deck remains independent.
  const replaced=new Set(["007","008","009","012","013"]);
  if(scenario!==practiceScenario){replaced.add("010");replaced.add("011")}
  if([levelTwoScenario,levelThreeScenario,entryScenario,stockScenario].includes(scenario))replaced.add("006");
  if([levelThreeScenario,entryScenario,stockScenario].includes(scenario))replaced.add("002");
  if(scenario===entryScenario||scenario===stockScenario){replaced.add("003");replaced.add("004")}
  if(scenario===stockScenario){replaced.add("001");replaced.add("005")}
  const entries=Object.entries(practiceCards).slice(0,replaced.size);
  return {title:practiceTitles[scenario],cards:[
    ...deck.cards.map(card=>({...card,num:card.num-Number(replaced.has(card.id.slice(-3)))})),
    ...entries.map(([number,card])=>({id:"BOT/W000-"+number,num:1,cx:card.type==="climax"}))
  ]};
}
function practiceDeckWithSpecimens(deck,title,specimens,replaced){
  const added=specimens.map(([number,num])=>({id:"BOT/W000-"+number,num,cx:false}));
  return {title,cards:[...deck.cards.map(card=>({...card,num:card.num-Number(replaced.includes(card.id.slice(-3)))})),...added]};
}
function preparePracticeCards(board){
  function put(number,to){
    const index=board.deck.findIndex(card=>card.id.endsWith("-"+number));
    botMove(board,"deck",index,to);
  }
  put("101","front0");put("102","back0");put("103","back1");put("009","front1");
  put("008","waiting");put("012","waiting");
  // Top five have two CXs. After drawing two, the next two checks are Comeback and Gate.
  for(const number of ["105","104","008","009","007","012","007","013","007"])put(number,"deck");
}
function autoRuleDefinition(card){
  return {name:"仮キャラ",color:"green",type:card.cx?"climax":"character",
    stats:{level:0,cost:0,power:2500,soul:1},traits:[],keywords:[],triggers:[],allTags:true,
    ...(practiceCards[card.id.slice(-3)]??ruleSampleCards[card.id.slice(-3)])};
}
function prepareAutoRuleBoards(boards,scenario){
  function put(p,number,to,count=1){
    const board=boards[p];
    for(let i=0;i<count;i++)botMove(board,"deck",board.deck.findIndex(c=>c.id.endsWith("-"+number)),to);
  }
  for(const p of [0,1]){
    if(p!==0||scenario!==levelOneScenario)put(p,"001","level");
    put(p,"006","stock",3);
    put(p,"004","hand");put(p,"003","hand");put(p,"005","deck");
  }
  if(scenario===practiceScenario)preparePracticeCards(boards[0]);
  else if(scenario===levelOneScenario){
    put(0,"101","level");put(0,"102","clock");put(0,"103","back0");put(0,"009","back1");
    for(const n of ["104","106","107"])put(0,n,"hand");
    for(const n of ["105","005","008","007","012","007"])put(0,n,"deck");
  }else if(scenario===levelTwoScenario){
    put(0,"101","level");put(0,"108","hand");
    put(0,"001","front0");put(0,"106","front1");
  }else if(scenario===levelThreeScenario){
    put(0,"101","level");put(0,"102","level");put(0,"103","clock",1);
    put(0,"007","clock",1);
    put(0,"105","hand");put(0,"109","hand");
  }else if(scenario===entryScenario){
    for(const n of ["105","110","111"])put(0,n,"hand");
    put(0,"104","waiting");put(0,"101","front1");put(0,"007","deck");
  }else if(scenario===stockScenario){
    put(0,"101","level");put(0,"102","clock");put(0,"007","clock");
    put(0,"103","back0");put(0,"106","front1");
    put(0,"112","hand");put(0,"113","hand");
    put(0,"104","waiting");put(0,"105","waiting");
  }else if(scenario===bondScenario){
    put(0,"114","level");put(0,"116","clock");put(0,"114","waiting");
    put(0,"115","hand");put(0,"116","hand");
    put(1,"109","front2");
  }else if(scenario===waitingScenario){
    put(0,"117","front1");put(0,"117","hand");put(0,"118","hand");
    for(const n of ["003","113","114","001"])put(0,n,"deck");
  }else if(scenario===backupScenario){
    put(0,"114","level");put(1,"007","level");
    for(const slot of ["front1","front2","back0","back1"])put(0,"007",slot);
    put(0,"119","hand");put(0,"120","hand");put(1,"120","hand");put(1,"002","front2");
  }else{
    put(0,"002","hand",2);put(0,"012","hand");put(0,"001","front0");
    // CX placement draws the top card; the next card is a soul trigger.
    put(0,"001","deck");
  }
  put(1,"003","front1");put(1,"001","front0");
  for(const p of [0,1]){
    const board=boards[p];
    const head=board.deck.splice(-(p===1?1:scenario===practiceScenario?9:scenario===levelOneScenario?6:scenario===waitingScenario?4:2));
    const rest=board.deck.filter(c=>c.cx);
    board.deck=board.deck.filter(c=>!c.cx);
    rest.forEach((card,i)=>board.deck.splice(3+i*5,0,card));
    board.deck.push(...head);
  }
  if(scenario===levelThreeScenario){
    const deck=boards[1].deck;
    // The combo finds two CXs, and its separate damage has two characters on top.
    put(1,"007","deck",4);
    const bottom=[true,false,true,false].map(cx=>deck.splice(deck.findIndex(card=>card.cx===cx),1)[0]);
    deck.unshift(...bottom);
  }
}

let waitingBoard, knownWaiting=[], waitingAbilities=[];
function autoRuleCollectWaiting(){
  if(!isAutoRules()||!isMatchActive())return;
  for(const p of [0,1])cpkCheckPancake(p);
  const current=players.map(board=>new Set(board.waiting.map(card=>card.uid)));
  if(waitingBoard!==players){
    waitingBoard=players;
    waitingAbilities=[];
  }else{
    const turn=match.turn?.player??0;
    for(const p of [turn,1-turn])for(const card of players[p].waiting){
      if(!knownWaiting[p].has(card.uid)&&botDefinition(card)?.effects?.some(effect=>effect.timing==="on_enter_waiting")){
        waitingAbilities.push({p,card,timing:"on_enter_waiting"});
      }
    }
  }
  knownWaiting=current;
}
function autoRuleResolveWaiting(done){
  autoRuleCollectWaiting();
  if(!waitingAbilities.length||!isMatchActive()){done();return}
  const batch=waitingAbilities.splice(0);
  const turn=match.turn.player;
  const actions=p=>batch.filter(entry=>entry.p===p).map(({card,timing,run,location=botActionLocation(p,card)})=>({
    location,
    label:stellaName(card)+(run?"・誘発効果":"・控え室に置かれた時"),
    run:run??(next=>resolveBoardRules(p,()=>botDispatch(card,timing,next,p,{sourceLocation:location})))
  }));
  botResolveTriggered(turn,actions(turn),()=>botResolveTriggered(1-turn,actions(1-turn),
    ()=>autoRuleResolveWaiting(done)));
}
function autoRuleStartWaiting(){
  if(!isAutoRules()||!isMatchActive())return false;
  autoRuleCollectWaiting();
  if(ruleBusy||!waitingAbilities.length||document.getElementById("dialog").open)return false;
  runRuleOperation(autoRuleResolveWaiting);
  return true;
}

function autoRuleLog(text,record=true){
  if(record)recordBotBattleAction(text);
  const lines=match.bot.log??=[];
  lines.push(text);
  if(lines.length>8)lines.shift();
  botMessage(lines.join(" ／ "));
}
function autoRuleStat(card,stat){
  const key=stat==="power"?"botPower":"botSoul";
  return card[key]??botDefinition(card)?.stats?.[stat]??null;
}
function autoRuleAddTurnStat(card,stat,amount){
  if(!amount)return;
  const [value,bonus]=stat==="power"?["botPower","turnPowerBonus"]:["botSoul","turnSoulBonus"];
  card[value]=autoRuleStat(card,stat)+amount;
  card[bonus]=(card[bonus]??0)+amount;
}
function autoRuleBuff(p,card){
  const live=players[p];
  const front=[live.front0,live.front1,live.front2].findIndex(zone=>zone.some(c=>c.uid===card.uid));
  const totals={power:autoRuleEntryBattleBuff(card)?.power??0,soul:0};
  if(botDefinition(card)?.effects?.some(effect=>effect.type==="continuous"&&effect.timing==="on_stage")){
    totals.power+=WSEffects.continuousStatBonus(botEffectBoard(p),botEffectCard(card),"on_stage","power",findBotCard);
  }
  const level=front<0?0:Math.max(0,stellaLevel(card));
  for(const [i,slot] of ["back0","back1"].entries()){
    if(front!==i&&front!==i+1)continue;
    const source=live[slot].at(-1);
    const assist=source?.faceUp?botDefinition(source)?.assist:null;
    if(assist&&(!assist.cpkOnly||cpkAlly(card))&&level>=(assist.minLevel??0)&&(!assist.trait||matchesPracticeTrait(card,assist.trait))&&
      (!assist.sameOs||card.id.split("/")[0]===source.id.split("/")[0]))totals.power+=(assist.power??0)+(assist.powerPerLevel??0)*level;
  }
  const traitBuff=botDefinition(card)?.otherTraitBuff;
  if(traitBuff&&botSlots.some(slot=>live[slot].some(c=>c.uid===card.uid))){
    const other=botSlots.flatMap(slot=>live[slot]).filter(c=>
      c.uid!==card.uid&&c.faceUp&&matchesPracticeTrait(c,traitBuff.trait));
    totals.power+=other.length*(traitBuff.powerPerCard??0);
    if(other.length>=(traitBuff.count??0))totals.power+=traitBuff.power??0;
  }
  if(botSlots.some(slot=>live[slot].at(-1)?.uid===card.uid)){
    for(const slot of botSlots){
      const source=live[slot].at(-1);
      const buff=source?.faceUp?botDefinition(source)?.namedStageBuff:null;
      if(buff?.cardNumbers.some(number=>sameBotCardNumber(number,card.id)))totals.power+=buff.power;
    }
  }
  if(!live.cx.length)return totals;
  const board=botEffectBoard(p);
  for(const cx of players[p].cx){
    for(const effect of botDefinition(cx)?.effects??[]){
      if(effect.type!=="continuous"||effect.timing!=="while_in_cx")continue;
      const result=WSEffects.run(effect,board,{sourceUid:cx.uid},findBotCard);
      if(result.status!=="success")continue;
      for(const step of result.log){
        if(step.handler==="continuousCxBuff"&&step.cards?.includes(card.uid)){
          totals.power+=step.powerBonus;totals.soul+=step.soulBonus;
        }
      }
    }
  }
  return totals;
}

function autoRuleHandLevel(p,card,definition){
  const board=players[p];
  const bonus=definition.effects?.some(effect=>effect.type==="continuous"&&effect.timing==="in_hand")
    ? WSEffects.continuousStatBonus(botEffectBoard(p),botEffectCard(card),"in_hand","level",findBotCard):0;
  const early=(frierenIs(card,"S128-002")||definition.frierenEarlyFour)&&stellaStage(p).filter(frierenAlly).length>=4||
    definition.frierenEarlyClock&&board.clock.some(entry=>sameBotCardNumber(entry.id,card.id))||
    personaIs(card,"060")&&stellaStage(p).filter(personaAlly).length>=4?-1:0;
  const rareEarly=oshiIs(card,"S107-043")&&new Set(board.memory.filter(entry=>entry.faceUp).map(stellaName)).size>=3||
    oshiIs(card,"S133-036")&&board.memory.length>=4;
  const level=bonus||early||rareEarly ? definition.stats.level+bonus+early-Number(rareEarly) : definition.stats.level;
  if(rrgIs(card,46)&&stellaMemoryTotal(p)>=3)return level-1;
  if((rrgIs(card,13)||rrgIs(card,58)||rrgIs(card,59))&&stellaStage(p).filter(rrgAlly).length>=4)return level-1;
  if(["102-037","119-073","119-104","139-041","139-101"].includes(azlNumber(card))&&stellaStage(p).filter(azlShip).length>=4)return level-1;
  if(["102-110","119-003"].includes(azlNumber(card))&&board.waiting.filter(c=>c.cx).length<=2)return level-1;
  if(azlIs(card,"035")&&players[1-p].waiting.filter(x=>x.cx).length<=2)return Math.max(0,level-1);
  if(cpkIs(card,"24")&&stellaStage(p).filter(cpkAlly).length>=4)return Math.max(0,level-1);
  if(cpkIs(card,"64")&&cpkExperience(p)>=8000)return Math.max(0,level-1);
  if(paletteIs(card,"044")&&board.level.some(entry=>paletteIs(entry,"044")))return Math.max(0,level-1);
  if(paletteIs(card,"015")&&board.clock.some(entry=>paletteIs(entry,"004")))return Math.max(0,level-1);
  if(paletteIs(card,"081")&&paletteStageColors(p).size>=4)return Math.max(0,level-1);
  const reduction=definition.handLevelReduction;
  if(definition.cardNumber==="OS10/R10-P10"&&board.clock.some(c=>navelIs(c,"078")))return level-1;
  if(definition.prdHandExperience&&!definition.prdHandExperience.every(number=>
    board.level.some(entry=>prdIs(entry,number))))return level;
  if(!reduction)return definition.cardNumber==="OS10/R10-071"&&players[1-p].waiting.filter(c=>c.cx).length>=5?level-1:level;
  if(reduction.opposingMinLevel&&!stellaStage(1-p).some(entry=>stellaLevel(entry)>=reduction.opposingMinLevel))return level;
  if(reduction.waitingEventCount&&board.waiting.filter(sfnEvent).length<reduction.waitingEventCount)return level;
  if(reduction.waitingTrigger&&board.waiting.filter(entry=>entry.cx&&
    botDefinition(entry)?.triggers?.includes(reduction.waitingTrigger)).length<reduction.count)return level;
  if(reduction.maxWaitingCX!==undefined){
    const count=board.waiting.filter(card=>card.cx===true).length;
    if(count>reduction.maxWaitingCX&&count<(reduction.orMinWaitingCX??Infinity))return level;
  }
  if(reduction.stageTrait&&botSlots.flatMap(slot=>board[slot]).filter(card=>
    card.faceUp&&matchesPracticeTrait(card,reduction.stageTrait)).length<reduction.count)return level;
  return Math.max(0,level-reduction.amount);
}
function autoRuleLegalPlay(p,card,phase,type,{planning=false,ignoreColor=false,ignoreStock=false}={}){
  const def=botDefinition(card),board=players[p];
  if(rrgIs(card,20)&&!stellaStage(p).some(a=>sfnNamed(a,"陽菜")))return "舞台に陽菜が必要です";
  if(rrgIs(card,90)&&stellaStage(p).filter(rrgResonator).length<2)return "共鳴者が2体必要です";
  if(rrgIs(card,95)&&phase!=="attack")return "カウンターで使用してください";
  if(def?.eventEffect==="purple-nest-event"&&!stellaStage(p).some(c=>purpleIs(c,"028")))return "楽しい日々 ひなが舞台に必要です";
  if(!def||def.type!==type)return "このカードは現在の操作ではプレイできません";
  if(type==="event"&&azrBlocked(p))return "イベントと助太刀は使用できません";
  if(type==="event"&&paletteCannotUseCounters(p))return "かまってほしい ティナがいる間はイベントをプレイできません";
  if(!planning&&(match.turn.phase!==phase||(phase!=="attack"&&match.turn.player!==p)))return "現在のフェイズではプレイできません";
  const level=autoRuleHandLevel(p,card,def),cost=autoRulePlayCost(p,def);
  if(!ignoreStock&&(!Number.isInteger(cost)||board.stock.length<cost))return "ストックが不足しています（必要 "+cost+"枚）";
  if(level!=null&&board.level.length<level)return "プレイヤーのレベルが不足しています（必要 Lv"+level+"）";
  if(!ignoreColor&&!def.canPlayWithoutColor&&def.color&&(type==="climax"||level>0)&&
    !sakuraColorExempt(p,def)&&!paletteColorExempt(p,card)&&!(type==="event"&&stellaStage(p).some(source=>frierenIs(source,"S136-001")))&&![...board.level,...board.clock].some(c=>botDefinition(c)?.color===def.color))
    return "レベル置場かクロックに同じ色が必要です";
  if(navelIs(card,"036")&&stellaStage(p).some(ally=>sfnNamed(ally,"サーシャ")))return "サーシャが舞台にいる間はプレイできません";
  if(Object.hasOwn(paletteEvents,def.eventEffect)&&!stellaStage(p).some(paletteAlly))return "舞台に同OSのキャラが必要です";
  if(["navel-contest","navel-dj"].includes(def.eventEffect)&&!stellaStage(p).some(navelAlly))return "舞台に同OSのキャラが必要です";
  if(navelIs(card,"013")&&stellaStage(p).some(c=>sfnNamed(c,"杉村北斗")))return "杉村北斗がいる間はプレイできません";
  if(type==="event"&&stellaStage(p).some(c=>navelIs(c,"062")))return "柳ヶ瀬湊がいる間はイベントをプレイできません";
  if(navelIs(card,"015")&&!stellaStage(p).some(c=>navelIs(c,"012")))return "七つの大罪全制覇 ブリュエットが舞台に必要です";
  if(def.mjsEvent&&stellaStage(p).filter(mjsMagic).length<2)return "舞台に《魔法》のキャラが2枚以上必要です";
  if(def.sakuraEvent)return sakuraEventError(p,def);
  if(def.prdEvent==="rosetta"&&!stellaStage(p).some(prdLand))return "舞台に《ランドソル》のキャラが必要です";
  if(def.oshiEvent)return oshiEventError(p,def);
  if(def.frierenEvent){
    if(phase==="main"&&def.counter)return "カウンターステップで使用します";
    return frierenExpansionEventError(p,def);
  }
  return "";
}
function autoRulePlayCost(p,definition){
  if(definition?.cardNumber==="AZL/S139-073"&&azlExp(p)>=3)return definition.stats.cost-1;
  if(definition?.type==="event"&&definition.color==="青"&&definition.cardNumber.startsWith("RRG/"))return fullEventCost(p,definition);
  if(definition.type==="climax")return 0;
  if(definition.cardNumber==="RRG/S01-027"&&!match.bot.uses[rrgDiscountKey(p)])
    return Math.max(0,definition.stats.cost-players[p].memory.filter(a=>a.faceUp&&rrgIs(a,33)).length);
  const discount=definition.cardNumber==="OS10/R10-071"?"063":definition.cardNumber==="OS10/R10-072"?"067":null;
  if(discount)return Math.max(0,definition.stats.cost-stellaStage(p).filter(c=>navelIs(c,discount)).length);
  if(frierenIs({id:definition.cardNumber},"S128-003")&&!match.bot.uses["frieren-himmel-played:"+p])
    return Math.max(0,definition.stats.cost-frierenStatues(p));
  return definition.stats.cost;
}
function autoRulePay(p,cost){
  const board=players[p];
  for(let i=0;i<cost;i++)botMove(board,"stock",board.stock.length-1,"waiting");
}
function autoRulePlace(p,uid,zone,confirmedOccupant){
  if(ruleBusy||p!==side)return false;
  const board=players[p],index=board.hand.findIndex(card=>card.uid===uid),card=board.hand[index];
  if(!card)return false;
  const climax=zone==="cx";
  if(!climax&&!isStageZone(zone))return false;
  const error=autoRuleLegalPlay(p,card,climax?"climax":"main",climax?"climax":"character");
  if(error||climax&&board.cx.length){message(error||"すでにCXをプレイしています");return false}
  if(!climax){
    const occupant=board[zone].at(-1);
    if(confirmedOccupant!==undefined&&occupant?.uid!==confirmedOccupant)return false;
    if(occupant&&confirmedOccupant===undefined){
      const body=showResolution("舞台のキャラを入れ替えますか？",[occupant,card]);
      body.append(document.createTextNode(botCardInfo(occupant).name+"を控え室に置き、"+botCardInfo(card).name+"を登場させます。"));
      deckButton(body,"キャンセル",()=>{closeResolution();clearCardSelection()});
      deckButton(body,"入れ替える",()=>{closeResolution();autoRulePlace(p,uid,zone,occupant.uid)});
      return true;
    }
  }
  selected=null;
  runRuleOperation(done=>autoRuleResolvePlay(p,index,zone,done));
  return true;
}
function autoRuleResolvePlay(p,index,zone,done){
  const board=players[p],card=board.hand[index],cost=autoRulePlayCost(p,botDefinition(card));
  if(rrgIs(card,27))match.bot.uses[rrgDiscountKey(p)]=true;
  if(frierenIs(card,"S128-003"))match.bot.uses["frieren-himmel-played:"+p]=true;
  autoRulePay(p,cost);
  if(board[zone].length)botMove(board,zone,0,"waiting");
  botMove(board,"hand",index,zone);
  autoRuleLog(botCardInfo(card).name+"をプレイ"+(cost?"（ストック−"+cost+"）":""));
  const finish=()=>resolveBoardRules(p,done);
  if(zone==="cx")botResolveTriggered(p,[...botTriggeredActions(p,card,"on_cx_play"),
    ...botTriggeredActions(p,card,"from_hand_to_cx"),...frierenEisenActions(p,card),
    ...board.waiting.filter(entry=>entry.faceUp).flatMap(entry=>botTriggeredActions(p,entry,"waiting_cx_placed")),
    ...board.memory.filter(entry=>entry.faceUp).flatMap(entry=>botTriggeredActions(p,entry,"oshi_memory_cx")),
    ...stellaStage(p).flatMap(source=>botTriggeredActions(p,source,"own_cx_placed",{placedCx:card}))],()=>
    autoRuleDispatchBoard(1-p,"opponent_cx_placed",finish));
  else botStageEntry(p,card,"hand",finish);
}
const autoRuleEventEffects=Object.freeze({"navel-contest":(p,done,card)=>navelContest(p,done,card),"navel-dj":(p,done)=>navelDj(p,done),"purple-arrival":(p,done,card)=>purpleArrival(p,done,card),"purple-nest-event":(p,done)=>purpleNestEvent(p,done),"purple-hapimare":(p,done)=>purpleHapimare(p,done),"purple-kotodama":(p,done)=>purpleKotodama(p,done),"navel-ama":(p,done)=>navelAma(p,done),"光景":resolveKoukei,"ヴェルジュ":(p,done)=>stellaVerge(p,done),"銅像の錆":(p,done)=>frierenRustMagic(p,done),"未来予知":(p,done)=>frierenProphecy(p,done),"個人間オーディション":(p,done)=>oshiAudition(p,done),"反逆の炎":(p,done)=>personaEvent(p,done)});
function autoRuleEventEffect(definition){
  if(definition?.eventEffect==="azr-bulin")return azrBulin;
  if(definition?.eventEffect?.startsWith("full-"))return fullEvent;
  if(definition?.eventEffect==="red-71")return redEvent;
  if(definition?.eventEffect==="green-39")return rrgEvent;
  if(Object.hasOwn(cpkEvents,definition?.eventEffect))return cpkEvents[definition.eventEffect];
  if(Object.hasOwn(paletteEvents,definition?.eventEffect))return paletteEvents[definition.eventEffect];
  if(definition?.eventEffect==="org-luminalia")return autoRuleLuminalia;
  if(definition?.mjsEvent)return mjsEvent;
  if(definition?.sakuraEvent)return sakuraEvent;
  if(definition?.prdEvent)return prdEvent;
  if(definition?.gbfEvent)return gbfEvent;
  if(definition?.thpEvent==="shrine")return thpShrine;
  if(definition?.sbyEvent==="song")return sbySong;
  if(definition?.oshiEvent)return oshiEvents[definition.oshiEvent];
  if(definition?.frierenEvent)return frierenExpansionEvent;
  const name=definition?.effects?.some(effect=>effect.id==="verge-event")?"ヴェルジュ":definition?.eventEffect;
  return definition?.type==="event"&&Object.hasOwn(autoRuleEventEffects,name)?autoRuleEventEffects[name]:null;
}
function autoRulePlayEvent(p,uid){
  if(ruleBusy||p!==side)return false;
  const board=players[p],index=board.hand.findIndex(card=>card.uid===uid),card=board.hand[index];
  const definition=botDefinition(card);
  const effect=autoRuleEventEffect(definition);
  if(!effect)return false;
  const error=autoRuleLegalPlay(p,card,"main","event");
  if(error){message(error);return false}

  selected=null;
  runRuleOperation(done=>autoRuleResolveEvent(p,index,definition,effect,done));
  return true;
}
function autoRuleResolveEvent(p,index,definition,effect,done,{free=false,attacker,target}={}){
  const board=players[p];
  if(!free&&definition.color==="青"&&definition.cardNumber.startsWith("RRG/")&&definition.type==="event"){
    return fullPayEvent(p,definition,()=>autoRuleResolveEvent(p,index,definition,effect,done,{free:true,attacker,target}));
  }
  const cost=free?0:definition.stats.cost;
  autoRulePay(p,cost);
  const [card]=board.hand.splice(index,1);
  recordBotBattleAction("イベントを使用・ストック−"+cost,p,[card]);
  effect(p,(destination="waiting",host,afterPlacement)=>{
    card.faceUp=destination!=="deck"&&!destination.startsWith("stock");
    if(destination==="marker"&&host)(host.markers??=[]).push({card,faceUp:true});
    else if(destination==="stock-bottom")board.stock.unshift(card);
    else if(destination==="deck-bottom"){card.faceUp=false;board.deck.unshift(card)}
    else{
      board[destination].push(card);
      if(destination==="memory")autoRuleStageChange(card,"resolution","memory",p);
    }
    const finish=()=>autoRuleDispatchBoard(p,"on_own_event",done);
    if(afterPlacement)afterPlacement(finish);else finish();
  },card,{attacker,target});
}
function autoRuleLuminaliaCount(p){
  return players[p].memory.filter(card=>card.faceUp&&card.id==="ORG/S01-004").length;
}
function autoRuleLuminalia(p,done){
  const board=players[p],candidates=stellaStage(p).filter(sfnCharacter);
  if(isBotControlled(p))candidates.sort((a,b)=>Number(sfnFront(p,a))-Number(sfnFront(p,b))||
    Number(b.orientation===180)-Number(a.orientation===180));
  stellaChoose(p,"ルミナリア・コストで控え室に置くキャラ",candidates,paid=>{
    if(!paid){done();return}
    stellaMove(board,stellaStageSlot(board,paid),paid,"waiting");
    stellaLookAndTake(p,3,()=>true,false,()=>{
      if(players.some(player=>player.level.length>=4)){done();return}
      const originals=board.waiting.filter(card=>matchesPracticeTrait(card,"オリジナル"));
      stellaChoose(p,"ルミナリア・ストックに置くキャラ",originals,target=>{
        if(target)stellaMove(board,"waiting",target,"stock");
        done("memory");
      },{optional:true});
    },undefined,{reveal:false});
  },{optional:true});
}
function resolveKoukei(p,done){
  const target=1-p,rival=players[target];
  const count=rival.stock.length;
  for(let i=0;i<count;i++)botMove(rival,"stock",0,"waiting");
  let replaced=0;
  function finish(){
    autoRuleLog("光景・相手のストック"+count+"枚を控え室へ、相手の山札から"+replaced+"枚をストックへ");
    done();
  }
  function next(){
    if(replaced===count||rival.level.length>=4){finish();return}
    botRevealTop(target,top=>{top.faceUp=false;rival.stock.push(top)},found=>{
      if(!found){finish();return}
      replaced++;
      next();
    });
  }
  next();
}
function autoRulePlayFromHand(p,index){
  if(ruleBusy||match.turn.player!==p)return;
  const board=players[p],card=board.hand[index],definition=botDefinition(card);
  const type=definition?.type,phase=match.turn.phase;
  if(phase==="climax"&&type==="climax"&&!board.cx.length){
    if(!autoRuleLegalPlay(p,card,"climax","climax"))autoRulePlace(p,card.uid,"cx");
    return;
  }
  if(phase!=="main")return;
  if(type==="character"){
    if(azlNumber(card)==="139-005"&&board.hand.length>=2){
      const actions=[["手札から起動・艦船を回収",()=>runBotActivatedAbility(d=>azlActions["azr-139-005-hand_main"](p,card,d))]];
      if(!autoRuleLegalPlay(p,card,"main","character"))actions.unshift(["舞台に置く",()=>beginHandPlacement(p,index)]);
      sfnChoice(p,"ボア・ベロー",actions,()=>{},{optional:true});
    }else if(!autoRuleLegalPlay(p,card,"main","character"))beginHandPlacement(p,index);
  }else if(autoRuleEventEffect(definition)&&!autoRuleLegalPlay(p,card,"main","event")){
    autoRulePlayEvent(p,card.uid);
  }
}

function autoRuleBoardActions(p,timing){
  const actions=stellaStage(p).flatMap(card=>botTriggeredActions(p,card,timing));
  actions.push(...fullPhase(p,timing));
  actions.push(...azlBackActions(p,timing));
  if(timing==="at_turn_end"&&p===match.turn.player)actions.push(...azrReturns(p));
  if(timing==="at_draw_start")actions.push(...purpleDrawStart(p),...paletteTinaDrawActions(p));
  if(timing==="at_encore_start")actions.push(...cpkReturnActions(p),...navelEncStart(p),...sakuraEncoreActions(p),...paletteYuriEncoreActions(p));
  if(timing==="at_encore_start"&&p===match.turn.player)actions.push(
    ...rrgReplays(p),...players[p].waiting.flatMap(card=>botTriggeredActions(p,card,"waiting_own_encore_start")));
  if(timing==="at_opponent_draw_start"){
    const center=players[p].front1.at(-1);
    const sources=stellaStage(p).filter(card=>card!==center&&oshiIs(card,"S121-031"));
    if(center&&sources.length)actions.push({
      location:sources.map(card=>botActionLocation(p,card)).join("・"),
      label:"謹賀新年 有馬かな・中央のキャラを戻す",
      run:done=>stellaRevealTop(p,top=>{
        if(!top||oshiLevel(top)<2){done();return}
        stellaConfirm(p,"中央のキャラを手札に戻す？",use=>{
          if(use&&players[p].front1.includes(center))stellaMove(players[p],"front1",center,"hand");
          done();
        });
      })
    });
  }
  return actions;
}
function autoRuleDispatchBoard(p,timing,done){
  botResolveTriggered(p,autoRuleBoardActions(p,timing),done);
}
function autoRuleAttackStart(done){
  const turn=match.turn.player;
  const actions=players[turn].memory.filter(card=>card.faceUp&&mjsIs(card,"T08"))
    .flatMap(card=>botTriggeredActions(turn,card,"mjs_memory_attack_start"));
  autoRuleDispatchBoard(turn,"at_attack_start",()=>botResolveTriggered(turn,actions,()=>
    autoRuleDispatchBoard(1-turn,"at_opponent_attack_start",()=>autoRuleResolveWaiting(done))));
}
function autoRulePrepareFrontRetreat(p,source,done,isAlly){
  if(!stellaStage(p).includes(source)||!stellaStage(p).every(isAlly)){done();return}
  const name=stellaName(source);
  stellaConfirm(p,name+"・山札の上から1枚を控え室に置く？",use=>{
    if(!use){done();return}
    frierenMill(p,1,false,([card])=>{
      if(card){
        if(sfnCharacter(card)&&botEffectCard(card).level<=2)(source.gainedAbilities??=[]).push("front-retreat");
        autoRuleLog(name+"・"+stellaName(card)+"を控え室へ");
      }
      done();
    });
  });
}
function autoRuleSelfFrontRetreat(p,source,done){
  const board=players[p],slot=stellaStageSlot(board,source);
  // Keep the effect on a saved board from before the common ability was added.
  if(!slot||!source.gainedAbilities?.some(ability=>ability==="front-retreat"||ability==="laar-retreat")){done();return}
  stellaConfirm(p,stellaName(source)+"を手札に戻す？",use=>{
    if(use)stellaMove(board,slot,source,"hand");
    done();
  });
}
function autoRuleDraw(p){
  match.turn.drawPending=true;
  runRuleOperation(done=>autoRuleDispatchBoard(1-p,"at_opponent_draw_start",()=>autoRuleDispatchBoard(p,"at_draw_start",()=>{
    botRevealTop(p,card=>{card.faceUp=true;players[p].hand.push(card)},found=>{
      match.turn.drawPending=false;
      if(found)autoRuleLog(botPlayerLabel(p)+"が1枚ドロー");
      done();
    });
  })));
}
function autoRuleEndPhase(p){
  const actions=[...autoRuleBoardActions(p,"at_end_start"),...stellaEndActions(p),...purpleItsukiEnd(p)];
  runRuleOperation(done=>botResolveTriggered(p,actions,()=>autoRuleResolveWaiting(()=>
    autoRuleDispatchBoard(p,"at_turn_end",()=>autoRuleDispatchBoard(1-p,"at_turn_end",()=>
      resolveBoardRules(p,done))))));
}
function autoRuleEnterEncore(turn){
  runRuleOperation(finish=>autoRuleDispatchBoard(turn,"at_encore_start",()=>
    autoRuleDispatchBoard(1-turn,"at_encore_start",()=>{
      autoRuleAdvanceEncore();
      finish();
    })));
}
function autoRuleAdvanceEncore(){
  const turn=match.turn.player;
  const actor=[turn,1-turn].find(p=>encoreCandidates(p).length);
  match.encore={actor:actor??turn,step:actor===undefined?"complete":"choose"};
}
function autoRuleBeforeTurnEnd(){
  if(players[match.turn.player].hand.length>7)endHandConfirmation();
  else finishEndTurn();
}
function autoRuleOpposite(zone){return "front"+(2-Number(zone.slice(-1)))}
function autoRuleReadyAttacker(card,p=match.turn.player){
  if(!card?.faceUp||card.orientation!==0)return false;
  const def=botDefinition(card);
  return def?.type==="character"&&!def.cannotAttack&&!sfnActive(card,"purpleCannotAttack")&&
    !(paletteIs(card,"016")&&stellaStage(1-p).some(enemy=>matchesPracticeTrait(enemy,"動物")));
}
function autoRuleAttackLimit(p){return match.turn.number===1&&p===match.firstPlayer?1:3}
function autoRuleAttackAllowed(p,zone,card){
  return zone.startsWith("front")&&autoRuleReadyAttacker(card,p)&&!(autoRuleAttackLimit(p)===1&&match.bot.attacked);
}
function autoRuleAttackTypes(card,target,forcedFront=false){
  if(!target)return ["direct"];
  const noSide=stellaStage(match.turn.player).some(source=>navelIs(source,"014"));
  return forcedFront||noSide||mjsIs(target,"T17")||botDefinition(card)?.cannotSideAttack?["front"]:["front","side"];
}
function autoRuleAskAttack(p,zone,index){
  const card=players[p][zone][index];
  if(!autoRuleAttackAllowed(p,zone,card))return;
  const rival=players[1-p][frierenExpansionStandout(p,zone)].at(-1);
  const body=showResolution("アタックを宣言",[card]);
  setRuleModal(false);
  for(const type of autoRuleAttackTypes(card,rival,frierenExpansionGreatPerformance(p))){
    deckButton(body,({front:"フロントアタック",side:"サイドアタック",direct:"ダイレクトアタック"})[type],()=>{
      closeResolution();autoRuleAttack(p,zone,card.uid,type);
    });
  }
  for(const rear of paletteRearAttackSlots(p,zone,card)){
    const defender=players[1-p][rear].at(-1);
    deckButton(body,"相手の"+labels[rear]+" "+stellaName(defender)+"にフロント",()=>{
      closeResolution();autoRuleAttack(p,zone,card.uid,"front",rear);
    });
  }
}

function autoRuleStageChange(card,from,to,owner){
  if(from==="waiting"&&to!=="waiting"&&match?.bot?.stellaWaitingPlays){
    match.bot.stellaWaitingPlays=match.bot.stellaWaitingPlays.filter(entry=>entry.uid!==card.uid);
  }
  if(from==="memory"&&to!=="memory"){delete card.rrgReturn;delete card.rrgSwapPartner}
  if(isStageZone(from)&&!isStageZone(to)){
    if(isAutoRules()&&owner>=0&&to==="waiting"&&sfnActive(card,"lilyShenlinGift")){
      for(let i=0;i<(card.lilyShenlinGifts??0);i++)waitingAbilities.push({p:owner,card,location:labels[from],run:done=>lilyWaitingGift(owner,card,done)});
    }
    if(isAutoRules()&&owner>=0&&to==="waiting"&&azlShip(card)){
      for(const x of stellaStage(owner))if(azlNumber(x)==="139-037"&&!sfnFront(owner,x)){
        waitingAbilities.push({p:owner,card:x,run:d=>botDispatch(x,"azr_save",d,owner,{departed:card})});
      }
    }
    delete card.lilyShenlinGifts;
    if(isAutoRules()&&owner>=0)frierenExpansionLeave(owner,card,from,to);
    if(isAutoRules()&&owner>=0&&to==="waiting"&&sfnActive(card,"mjs-hiro-stock"))
      waitingAbilities.push({p:owner,card,location:labels[from],run:done=>mjsActions["mjs-hiro-stock"](owner,card,done)});
    delete card.frierenUntil;
    delete card.azrBonuses;
    delete card.cpkChangeMarkerUid;
    delete card.stellaEntryTurn;
    delete card.rrgSwap;delete card.rrgGifts;delete card.rrgGiftTurn;
    delete card.paletteMioGuardUntil;
    delete card.paletteAnzuReturn;
    delete card.stellaTemporaryTurn;
    delete card.stellaCounterLock;
    delete card.personaNoEncoreTurn;
    clearBotTurnModifiers(card);
    delete card.gainedAbilities;
    delete card.oshiLockedUntil;
  }
  if(!isAutoRules())return;
  if(owner>=0&&to==="memory"&&from!==to){
    for(const ally of stellaStage(owner).filter(c=>purpleIs(c,"063"))){
      waitingAbilities.push({p:owner,card:ally,timing:"own_memory_placed"});
    }
  }
  if(isStageZone(from)===isStageZone(to))return;
  delete card.prdPowerBonuses;
  delete card.gbfPowerBonuses;
  delete card.prdGrants;
  if(card.frierenUntil){
    delete card.frierenUntil.prdRetreat;
    for(const key of ["thpRetreat","thpReimu","thpRemilia","thpYoumu","gbfBea"])delete card.frierenUntil[key];
    delete card.frierenUntil.sakuraLevel;
    delete card.frierenUntil.sakuraMonster;
  }
  delete card.botEntryBattleBuff;
  delete card.botBackupReverse;
  const definition=botDefinition(card);
  if(isStageZone(from)&&to==="waiting"&&owner>=0&&paletteAlly(card)){
    waitingAbilities.push(...paletteMioRestoreActions(owner,card,from));
  }
  if(isStageZone(from)&&to==="waiting"&&owner>=0&&navelIs(card,"004")){
    for(const asa of stellaStage(owner).filter(c=>navelIs(c,"037")))waitingAbilities.push({
      p:owner,card:asa,run:done=>botDispatch(asa,"own_rin_left",done,owner,{departed:card})
    });
  }
  if(isStageZone(from)&&to==="waiting"&&definition?.effects?.some(effect=>effect.timing==="from_stage_to_waiting")){
    waitingAbilities.push({p:owner,card,location:labels[from],timing:"from_stage_to_waiting"});
  }
  const buff=isStageZone(to)&&definition?.entryBattleBuff;
  if(buff){
    const turn=match.turn;
    const extra=Number(buff.untilOpponentEnd===true&&turn.player===owner);
    card.botEntryBattleBuff={...buff,until:turn.number+extra};
  }
}
function autoRuleEntryBattleBuff(card){
  return card?.botEntryBattleBuff?.until>=match.turn.number?card.botEntryBattleBuff:null;
}
function autoRuleCounter(p,attacker,target,done){
  const board=players[p];
  if(rrgIs(attacker,3)&&fullCount(1-p,8)>=2){done();return}
  if(sfnActive(target,"cpkCounterLock")||paletteCannotUseCounters(p)){done();return}
  if(sfnActive(attacker,"mjs-alisa-lock")||navelProtectedMeryl(1-p,attacker)||sfnActive(attacker,"purpleArrivalCounter")||attacker?.stellaCounterLock===match.turn.number||sfnActive(attacker,"repay")||sfnActive(attacker,"oshiCounterLock")||sfnActive(attacker,"sbyCounter")||sfnActive(target,"sbyCounter")||sfnActive(target,"lilyCounterLock")||
     oshiIs(attacker,"S121-009")&&oshiExperience(1-p)>=6){done();return}
  const candidates=board.hand.filter(card=>{
    const def=botDefinition(card);
    if(def?.backup){
      if(stellaStage(p).some(c=>navelIs(c,"062")))return false;
      const blocked=autoRuleEntryBattleBuff(attacker)?.blocksBackup||autoRuleEntryBattleBuff(target)?.blocksBackup||
        sbyOwnTurnBonus(1-p,attacker)||lilyBackupBlocked(1-p,attacker);
      return !blocked&&board.level.length>=def.stats.level&&board.stock.length>=(def.backup.cost??def.stats.cost);
    }
    return !azlBlocksEvent(1-p,attacker)&&!sfnActive(attacker,"oshiEventsLocked")&&def?.counter&&!autoRuleLegalPlay(p,card,"attack",def.type);
  });
  if(!target||!candidates.length||azrBlocked(p)){done();return}
  function play(card){
    const {backup,counter,stats}=botDefinition(card);
    if(botDefinition(card).type==="event"&&autoRuleEventEffect(botDefinition(card))){
      autoRuleResolveEvent(p,board.hand.indexOf(card),botDefinition(card),autoRuleEventEffect(botDefinition(card)),done,{attacker,target});
      return;
    }
    autoRulePay(p,backup?.cost??stats.cost);
    botMove(board,"hand",board.hand.indexOf(card),backup?.destination??"waiting");
    const bonus=(backup??counter).power;
    autoRuleAddTurnStat(target,"power",bonus);
    if(backup?.reverseMove)target.botBackupReverse={...backup.reverseMove,turn:match.turn.number};
    autoRuleLog(botCardInfo(card).name+"を使用（パワー＋"+bonus+"）");
    if(backup)botDispatch(card,"on_backup_used",()=>gbfActives(p,()=>autoRuleResolveWaiting(done)),p,{attacker,defender:target});
    else done();
  }
  if(isBotControlled(p)){play(candidates[0]);return}
  const body=showResolution(soloChoiceTitle(p,"カウンター"),[target]);
  for(const card of candidates)effectCardButton(body,card,botCardInfo(card).name+"を使う",()=>{closeResolution();play(card)});
  deckButton(body,"使わない",()=>{closeResolution();done()});
}
function hasPracticeTrait(card,trait){
  return WSEffects.matchTags(botEffectCard(card),"traits",{names:[trait],mode:"any"})===true;
}
function matchesPracticeTrait(card,trait){
  return botDefinition(card)?.type==="character"&&hasPracticeTrait(card,trait);
}

function autoRuleReorderTop(p,done,chooseCount=false){
  const deck=players[p].deck;
  if(!deck.length){done();return}
  if(isBotControlled(p)){done();return}
  function look(top){
    if(!top.length){done();return}
    const body=showResolution("山札の上"+top.length+"枚（1番が一番上）",top,effectChoiceImageUrl);
    function finish(swap){
      closeResolution();
      if(swap){
        const last=deck.length-1;
        [deck[last],deck[last-1]]=[deck[last-1],deck[last]];
      }
      autoRuleLog("山札上"+top.length+"枚を確認"+(swap?"して入れ替え":""));
      done();
    }
    deckButton(body,"この順番にする",()=>finish(false));
    if(top.length===2)deckButton(body,"上下を入れ替える",()=>finish(true));
  }
  if(chooseCount)botLookUpTo(p,2,look);
  else look(deck.slice(-2).reverse());
}
function autoRuleClockSearch(p,card,effect,done){
  const board=players[p],stock=effect.clockSearchCost;
  if(board.stock.length<stock||(!board.deck.length&&!board.waiting.length)){done();return}
  function pay(){
    autoRulePay(p,stock);
    botRevealTop(p,top=>{top.faceUp=true;board.clock.push(top)},found=>{
      if(!found||board.level.length>=4){done();return}
      autoRuleLog(stock+"ストック支払い・山札の上1枚をクロックへ");
      botGuide(card,effect,done,p,false,{clockSearchPaid:true});
    });
  }
  if(isBotControlled(p)){pay();return}
  const body=showResolution(effect.category,[]);
  deckButton(body,stock+"ストック払う",()=>{closeResolution();pay()});
  deckButton(body,"払わない",()=>{closeResolution();done()});
}
function autoRuleLookOnAttack(p,{cxId,max,trait},done){
  if(!players[p].cx.some(cx=>sameBotCardNumber(cx.id,cxId))){done();return}
  autoRuleLookTop(p,max,"CXコンボ","《"+trait+"》のキャラ",card=>matchesPracticeTrait(card,trait),done);
}
function autoRuleLookTop(p,max,label,targetLabel,matches,done){
  const board=players[p];
  botLookUpTo(p,max,viewed=>{
    const n=viewed.length;
    if(!n){done();return}
    function finish(chosen){
      board.deck.splice(-n);
      for(const card of viewed){
        card.faceUp=true;
        board[card===chosen?"hand":"waiting"].push(card);
      }
      autoRuleLog(label+"で"+n+"枚確認"+(chosen?"・"+botCardInfo(chosen).name+"を手札へ":"・手札に加えない"));
      resolveBoardRules(p,done);
    }
    if(isBotControlled(p)){finish(viewed.find(matches));return}
    const result=showResolution(label+"・"+targetLabel+"を1枚まで選ぶ",[]);
    for(const [index,card] of viewed.entries()){
      const eligible=matches(card);
      const button=effectCardButton(result,card,(index+1)+"．"+(botCardInfo(card)?.name??card.id)+(eligible?"を手札へ":"（対象外）"),()=>{closeResolution();finish(card)});
      button.disabled=!eligible;
    }
    deckButton(result,"加えない",()=>{closeResolution();finish(null)});
  });
}
function autoRuleTraitLoot(p,source,effect,done){
  const board=players[p];
  resolveBoardRules(p,()=>{
    const revealed=board.deck.at(-1);
    if(!revealed){done();return}
    const matched=hasPracticeTrait(revealed,effect.traitLoot);
    function apply(){
      if(!matched){done();return}
      botMove(board,"deck",board.deck.length-1,"hand");
      resolveBoardRules(p,()=>botGuide(source,{...effect,steps:discardHandSteps()},done,p,false));
    }
    if(isBotControlled(p)){apply();return}
    const body=showResolution(effect.category,[revealed]);
    deckButton(body,matched?"手札に加えて1枚捨てる":"山札の上に戻す",()=>{closeResolution();apply()});
  });
}
function autoRuleDrawAfterCost(p,count,done){stellaDraw(p,count,done)}

function autoRuleMillOnAttack(p,{cxId,count},done,source){
  if(!players[p].cx.some(cx=>sameBotCardNumber(cx.id,cxId))){done();return}
  const target=1-p,board=players[target];
  let moved=0,climaxes=0;
  function next(){
    if(moved===count||!board.deck.length||board.level.length>=4){
      autoRuleLog("ゲートCXコンボ・山札の下から"+moved+"枚／CX "+climaxes+"枚");
      if(!climaxes||board.level.length>=4){done();return}
      botAbilityDamage(target,climaxes,done,source);
      return;
    }
    const card=botMove(board,"deck",0,"waiting");
    moved++;
    if(card.cx===true)climaxes++;
    resolveBoardRules(target,next);
  }
  resolveBoardRules(target,next);
}

function autoRuleTriggerCount(p,cost,done){
  if(!cost||players[p].stock.length<cost){done(1);return}
  function pay(){
    autoRulePay(p,cost);
    autoRuleLog(cost+"ストック支払い・トリガーチェック2回");
    done(2);
  }
  if(isBotControlled(p)){pay();return}
  const body=showResolution(cost+"ストックでトリガーチェックを2回にする？",[]);
  deckButton(body,cost+"ストック払う",()=>{closeResolution();pay()});
  deckButton(body,"払わない",()=>{closeResolution();done(1)});
}
function autoRuleCannotReverse(p,card){
  return sfnActive(card,"noReverse")||azlCannotReverse(p,card);
}
function autoRuleResolveReversals(reversals,done){
  const pending=reversals.flatMap(({owner,source,target,slot,sourceSlot})=>{
    const backup=source.botBackupReverse;
    const effects=isAutoRules()?[botDefinition(source)?.reverseMove,backup?.turn===match.turn.number?backup:null]:[];
    const granted=(target.gainedAbilities??[]).filter(id=>id==="STS/W140-023:clock-swap");
    const methode=frierenIs(source,"S136-036")&&botEffectCard(target).level>=2&&players[owner].cx.length;
    const mage=frierenIs(target,"S108-T11")&&botEffectCard(source).level!=null&&botEffectCard(source).level<=0;
    return [
      ...(sfnActive(source,"purpleMaiaClock")?[{owner,source,target,slot,zone:"clock",optional:true}]:[]),
      ...(stellaStage(1-owner).some(card=>purpleIs(card,"017"))?[{
        owner:1-owner,label:"お望みの夢 弥生・リバースしたキャラを山札の下へ",
        run:next=>{
          const board=players[1-owner];
          const current=stellaStageSlot(board,target);
          if(current)stellaMove(board,current,target,"deck","bottom");
          next();
        }
      }]:[]),
      ...effects.filter(Boolean).map(effect=>({owner,source,target,slot,...effect})),
      ...granted.map(()=>({owner:1-owner,target:source,slot:sourceSlot,clockSwap:true})),
      ...purpleNestReversals(owner,source),...navelReverseGifts(owner,source,target),
      ...oshiReverseActions(owner,source,target).map(action=>({owner,...action})),
      ...oshiTournamentReversals(owner,source,target),
      ...botTriggeredActions(owner,source,"on_lily_opponent_reverse",{opposingUid:target.uid}).map(action=>({owner,...action})),
      ...(sfnActive(source,"lilyRenkaStock")?(source.gainedAbilities??[]).filter(id=>id==="lily-renka-reverse").map(()=>({
        owner,label:stellaName(source)+"・ストックを増やす",
        run:next=>stellaConfirm(owner,"山札の上をストックに置く？",use=>use?sfnStockTop(owner,1,next):next())
      })):[]),
      ...stellaReverseActions(owner,source,target).map(action=>({owner,...action})),
      ...frierenExpansionReverse(owner,source,target),
      ...gbfAngelReverse(1-owner,target),
      ...cpkExperienceReversals(owner,source),
      ...redReversals(owner,source,target),
      ...azrReverse(owner,source,target),
      ...(/^(CCS|PRD|THP|GBF|MJS|OS14|CPK|RRG|AZL)\//.test(source.id)?botTriggeredActions(owner,source,"on_battle_opponent_reverse",
        {opposingUid:target.uid}).map(action=>({owner,...action})):[]),
      ...prdReverseGifts(owner,source),
      ...(source.gainedAbilities??[]).filter(id=>id==="palette-airi-retreat").map(()=>({owner,
        label:stellaName(source)+"・仲間を後列へ",run:next=>paletteGrantedRetreat(owner,source,next)})),
      ...paletteSakunoReverseActions(1-owner,target).map(action=>({owner:1-owner,...action})),
      ...botTriggeredActions(1-owner,target,"on_self_reverse",{opposingUid:source.uid}).map(action=>({owner:1-owner,...action})),
      ...(sfnActive(target,"sbyStockReverse")&&stellaLevel(source)>players[owner].level.length?[{
        owner:1-owner,label:"早出ししたバトル相手をストックへ",run:next=>{
          const board=players[owner],zone=stellaStageSlot(board,source);
          if(!zone){next();return}
          stellaConfirm(1-owner,"バトル相手をストックに置く？",use=>{
            if(use&&stellaMove(board,zone,source,"stock"))botMove(board,"stock",0,"waiting");
            next();
          });
        }
      }]:[]),
      ...stellaReverseMoves(owner,source,target,slot,sourceSlot),
      ...personaReverseActions(owner,source,target,slot,sourceSlot),
      ...(methode?[{owner,source,methode:true}]:[]),
      ...(oshiIs(source,"S121-030")&&oshiOther(owner,source).length>=2?[{owner,source,oshiReturn:true}]:[]),
      ...(mage?[{owner:1-owner,target:source,slot:sourceSlot,zone:"deck",position:"bottom",optional:true,anyOrientation:true}]:[]),
      ...(stellaIs(target,"025")||rrgIs(target,29)?[{owner:1-owner,target:source,slot:sourceSlot,clockSwap:true,maxLevel:0}]:[]),
      ...(source.gainedAbilities??[]).flatMap(id=>id==="frieren-reverse-memory"?[{owner,target,slot,zone:"memory",optional:true}]:
        id==="frieren-reverse-retreat"?[{owner,source,frierenRetreat:true}]:[]),
      ...(stellaIs(source,"T03")?[{owner,source,retreat:true}]:[])
    ];
  });
  function resolve(effect,next){
    const {owner,target,slot,zone,stock=0}=effect;
    const rival=players[1-owner];
    if(effect.run){effect.run(next);return}
    if(effect.oshiReturn){oshiAquaRubyReturn(owner,effect.source,next);return}
    if(effect.methode){frierenMethodeReverse(owner,next,effect.source);return}
    if(effect.frierenRetreat){frierenRetreat(owner,effect.source,next);return}
    if(effect.retreat){stellaT03Retreat(owner,effect.source,next);return}
    if(effect.clockTopSwap){
      const index=rival[slot].findIndex(card=>card.uid===target.uid);
      if(index<0||!rival.clock.length){next();return}
      stellaConfirm(owner,"相手のクロックの一番上を控え室に置き、バトル相手をクロックに置く？",use=>{
        if(!use){next();return}
        botMove(rival,"clock",rival.clock.length-1,"waiting");
        botMove(rival,slot,index,"clock");
        resolveBoardRules(1-owner,next);
      });
      return;
    }
    if(effect.clockSwap){
      const index=rival[slot].findIndex(card=>card.uid===target.uid);
      const level=index<0?null:botEffectCard(rival[slot][index]).level;
      if(level==null||(effect.maxLevel===undefined?level<=rival.level.length:level>effect.maxLevel)||!rival.clock.length){next();return}
      function swapClock(){
        botMove(rival,"clock",rival.clock.length-1,"waiting");
        botMove(rival,slot,index,"clock");
        autoRuleLog(botCardInfo(target).name+"を相手のクロックへ");
        resolveBoardRules(1-owner,next);
      }
      if(isBotControlled(owner)){swapClock();return}
      const body=showResolution("相手のクロックの一番上を控え室に置き、バトル相手をクロックに置く？",[rival.clock.at(-1),target]);
      deckButton(body,"クロックを入れ替える",()=>{closeResolution();swapClock()});
      deckButton(body,"使わない",()=>{closeResolution();next()});
      return;
    }
    const targetIndex=rival[slot].findIndex(card=>card.uid===target.uid&&(card.orientation===180||effect.anyOrientation));
    if(targetIndex<0||players[owner].stock.length<stock){next();return}
    function moveReversed(){
      autoRulePay(owner,stock);
      botMove(rival,slot,targetIndex,zone,effect.position??"top");
      autoRuleLog(botCardInfo(target).name+"を"+labels[zone]+"へ"+(stock?"（"+stock+"ストック支払い）":""));
      resolveBoardRules(owner,()=>resolveBoardRules(1-owner,()=>{
        if(effect.damage&&rival.level.length<4)botAbilityDamage(1-owner,effect.damage,next,effect.source);
        else next();
      }));
    }
    if((!stock&&!effect.optional)||isBotControlled(owner)){moveReversed();return}
    const destination=effect.position==="bottom"?"山札の下":labels[zone];
    const body=showResolution(effect.anyOrientation?"バトル相手を"+destination+"に置く？":"リバースしたキャラを"+destination+"へ置く？",[target]);
    deckButton(body,stock?stock+"ストック払う":destination+"に置く",()=>{closeResolution();moveReversed()});
    deckButton(body,stock?"払わない":"置かない",()=>{closeResolution();next()});
  }
  const turn=match.turn.player;
  const actions=p=>pending.filter(effect=>effect.owner===p).map(effect=>({
    location:effect.location??botActionLocation(p,effect.source),
    label:effect.label??(effect.oshiReturn?stellaName(effect.source)+"・手札に戻す":effect.methode?"猛攻 メトーデ・相手の山札下5枚":effect.frierenRetreat?"仲間を後列へ移動":effect.retreat?stellaName(effect.source)+"・後列へ移動":
      stellaName(effect.target)+"を"+(effect.position==="bottom"?"山札の下":labels[effect.clockSwap||effect.clockTopSwap?"clock":effect.zone])+"へ"),
    run:next=>resolve(effect,next)
  }));
  botResolveTriggered(turn,actions(turn),()=>botResolveTriggered(1-turn,actions(1-turn),done));
}
function autoRuleOpposingDamageBlocked(target,source){
  if(!source)return false;
  if(sfnActive(source,"noDamage"))return true;
  const slot=botSlots.slice(0,3).find(zone=>players[1-target][zone].at(-1)?.uid===source.uid);
  if(!slot)return false;
  const defender=players[target][autoRuleOpposite(slot)].at(-1);
  return autoRuleEntryBattleBuff(defender)?.blocksOpposingDamage===true;
}
let autoRuleFrontBattle;
let autoRuleDirectAttack;
const celiaShot="org-celia-cancel-shot";
function autoRuleCeliaGentleHasAlly(p,source){
  return stellaStage(p).some(card=>card.uid!==source.uid&&sfnCharacter(card));
}
const autoRuleCeliaInviting=card=>card?.id==="ORG/S01-006";
const autoRuleCeliaOriginal=card=>sameBotCardNumber(card.id,"ORG/S01-002");

function autoRuleCeliaInvitingPower(p,card){
  if(!card.faceUp||!stellaStageSlot(players[p],card))return 0;
  const sources=stellaStage(p).filter(source=>source.uid!==card.uid&&autoRuleCeliaInviting(source));
  if(!sources.length||!matchesPracticeTrait(card,"オリジナル"))return 0;
  return sources.length*Math.max(0,stellaLevel(card))*500;
}

function autoRuleCeliaInvitingMarker(p,source,done){
  const board=players[p];
  if(!board.stock.length||!stellaStageSlot(board,source)){done();return}
  stellaChoose(p,"1ストックを払い、表向きのマーカーにする原初セリアを選ぶ",
    board.waiting.filter(autoRuleCeliaOriginal),card=>{
      if(card){
        autoRulePay(p,1);
        board.waiting.splice(board.waiting.indexOf(card),1);
        card.faceUp=true;
        card.orientation=0;
        (source.markers??=[]).push({card,faceUp:true});
        recordBotMovement(p,card,"waiting","marker");
      }
      done();
    },{optional:true});
}

function autoRuleCeliaInvitingTargets(p,source){
  const markers=(source.markers??[]).filter(marker=>marker.faceUp&&autoRuleCeliaOriginal(marker.card));
  return [...markers.map(marker=>({card:marker.card,marker})),
    ...players[p].hand.filter(autoRuleCeliaOriginal).map(card=>({card}))];
}

function autoRuleCeliaInvitingReady(p,source){
  return match.turn.player===p&&match.turn.phase==="climax"&&source.faceUp&&source.orientation===0&&
    stellaStageSlot(players[p],source)&&autoRuleCeliaInvitingTargets(p,source).length>0;
}

function autoRuleCeliaInvitingCombo(p,source,done){
  const board=players[p],sourceSlot=stellaStageSlot(board,source);
  const targets=autoRuleCeliaInvitingTargets(p,source);
  if(!sourceSlot||!targets.length){done();return}
  function chooseSlot({card,marker}){
    function place(slot){
      if(marker)source.markers.splice(source.markers.indexOf(marker),1);
      const occupant=board[slot].at(-1);
      if(occupant)stellaMove(board,slot,occupant,"waiting");
      if(marker){
        card.faceUp=true;
        card.orientation=0;
        autoRuleStageChange(card,"marker",slot,p);
        board[slot].push(card);
        recordBotMovement(p,card,"marker",slot);
      }else stellaMove(board,"hand",card,slot);
      if(sourceSlot!==slot)stellaMove(board,sourceSlot,source,"waiting");
      botStageEntry(p,card,marker?"marker":"hand",done);
    }
    if(isBotControlled(p)){
      place(botSlots.slice(0,3).find(slot=>!board[slot].length||slot===sourceSlot)??sourceSlot);
      return;
    }
    const body=showResolution("原初セリアを置く枠を選ぶ",[card]);
    for(const slot of botSlots)deckButton(body,labels[slot]+(board[slot].length?"・入れ替え":""),()=>{
      closeResolution();place(slot);
    });
  }
  if(isBotControlled(p)){chooseSlot(targets[0]);return}
  const body=showResolution("初めての魔法・舞台に置く原初セリアを選ぶ",[]);
  for(const target of targets){
    const {card}=target;
    effectCardButton(body,card,botActionLocation(p,card)+" · "+stellaName(card),()=>{
      closeResolution();chooseSlot(target);
    });
  }
  deckButton(body,"使わない",()=>{closeResolution();done()});
}

function autoRuleCeliaComboReady(p,source,climax){
  return sfnFront(p,source)&&players[p].memory.length>=3&&climax?.id.startsWith("ORG/")&&
    botDefinition(climax)?.type==="climax"&&botDefinition(climax).name==="初めての魔法";
}
function autoRuleCeliaCombo(p,source,done){
  const targets=[source];
  function choose(){
    if(targets.length===3){apply();return}
    const candidates=stellaStage(p).filter(card=>!targets.includes(card)&&sfnCharacter(card));
    stellaChoose(p,"初めての魔法・能力を与える味方を選ぶ",candidates,card=>{
      if(!card){apply();return}
      targets.push(card);
      choose();
    });
  }
  function apply(){
    for(const card of targets){
      autoRuleAddTurnStat(card,"power",1500);
      (card.gainedAbilities??=[]).push(celiaShot);
    }
    done();
  }
  choose();
}
function autoRuleCeliaDamageBonus(source){
  if(!sameBotCardNumber(source?.id,"ORG/S01-002"))return 0;
  return Number(players.some((_,p)=>{
    const stage=stellaStage(p);
    return stage.some(card=>card.uid===source.uid)&&
      stage.filter(card=>botDefinition(card)?.name==="セリア・アステリア").length===1;
  }));
}
function autoRuleCeliaCancelActions(owner,source){
  const abilities=source.gainedAbilities??[];
  const shots=abilities.filter(id=>id===celiaShot);
  if(!shots.length)return [];
  source.gainedAbilities=abilities.filter(id=>id!==celiaShot);
  return shots.map(()=>({label:stellaName(source)+"・初めての魔法の追撃",run:next=>{
    if(!isMatchActive()||players.some(board=>board.level.length>=4)){next();return}
    frierenMill(owner,1,false,([milled])=>{
      stellaShow(owner,"初めての魔法・山札の上を控え室へ",milled?[milled]:[],()=>{
        if(!milled||!isMatchActive()||players.some(board=>board.level.length>=4)){next();return}
        const amount=botEffectCard(milled,owner).level??0;
        botAbilityDamage(1-owner,amount,next,source);
      });
    });
  }}));
}
function autoRuleResolveShots(source,result,done){
  const owner=source?players.findIndex((_,p)=>stellaStage(p).some(card=>card.uid===source.uid)):-1;
  const attacker=owner<0?null:stellaStage(owner).find(card=>card.uid===source.uid);
  if(result.cancelled&&fullCancel(owner,attacker,()=>autoRuleResolveShots(source,result,done)))return;
  if(result.cancelled&&rrgIs(attacker,45)&&attacker.markers?.length&&sfnActive(attacker,"greenCancel")&&!sfnActive(attacker,"greenSpent")){
    rrgCanceled(owner,attacker,()=>autoRuleResolveShots(source,result,done));return;
  }
  if(result.cancelled&&rrgIs(attacker,13)&&attacker.stellaEntryTurn===match.turn.number&&!sfnActive(attacker,"rrgBurn")){
    sfnApply(attacker,"rrgBurn");
    rrgBurn(owner,attacker,()=>autoRuleResolveShots(source,result,done));return;
  }
  const count=attacker?.pendingShotTriggers??0;
  if(!count||!result.cards.length){done();return}
  delete attacker.pendingShotTriggers;
  function next(left){
    if(!left||players.some(board=>board.level.length>=4)||!isMatchActive()){done();return}
    autoRuleLog("ショット・1ダメージ");
    botAbilityDamage(1-owner,1,()=>next(left-1),source,{fromTrigger:true});
  }
  next(result.cancelled?count:0);
}
function autoRuleCollectDirectDamage(target,source,result){
  const attack=autoRuleDirectAttack;
  if(!attack||attack.uid!==source?.uid||target===attack.owner||result.cancelled||!result.cards.length||!isMatchActive())return;
  const p=attack.owner;
  const active=stellaStage(p).find(card=>card.uid===attack.uid);
  if(!active)return;
  if(active.gainedAbilities?.includes("persona-wonder-direct"))attack.pending.push(
    ...botTriggeredActions(p,active,"on_persona_direct_damage"));
  attack.pending.push(...autoRuleBoardActions(p,"on_persona_ally_direct_damage"));
}
function autoRuleAttack(p,zone,uid,type,rearSlot){
  const board=players[p],rival=players[1-p],attacker=board[zone].at(-1);
  if(rearSlot&&(type!=="front"||!paletteRearAttackSlots(p,zone,attacker).includes(rearSlot)))return;
  const opposite=rearSlot??frierenExpansionStandout(p,zone),target=rival[opposite].at(-1);
  if(ruleBusy||attacker?.uid!==uid||!autoRuleAttackAllowed(p,zone,attacker)||
    !autoRuleAttackTypes(attacker,target,frierenExpansionGreatPerformance(p)).includes(type))return;
  const adjustment=type==="direct"?1:type==="side"&&!sfnActive(attacker,"sbySide")?-Math.max(0,stellaLevel(target)):0;
  let targetUid=target?.uid;
  selected=null;attacker.orientation=90;match.bot.attacked=true;
  const prior=match.bot.attackDeclarations;
  const attackNumber=prior?.turn===match.turn.number?prior.count+1:1;
  match.bot.attackDeclarations={turn:match.turn.number,count:attackNumber};
  autoRuleAddTurnStat(attacker,"soul",adjustment);
  runRuleOperation(finish=>{
    if(type==="front")autoRuleFrontBattle={[p]:{slot:zone,uid},[1-p]:{slot:opposite,uid:targetUid}};
    const direct=type==="direct"?{owner:p,uid,pending:[]}:null;
    autoRuleDirectAttack=direct;
    const takeDamageActions=()=>direct?.pending.splice(0)??[];
    function done(){autoRuleFrontBattle=undefined;autoRuleDirectAttack=undefined;finish()}
    const action=({front:"フロント",side:"サイド",direct:"ダイレクト"})[type]+"アタック";
    recordBotBattleAction(labels[zone]+"から"+action,p,target?[attacker,target]:[attacker]);
    autoRuleLog(action,false);
    const current=()=>board[zone].find(c=>c.uid===uid);
    const defender=()=>rival[opposite].find(c=>c.uid===targetUid);
    function checkpoint(next){
      autoRuleResolveWaiting(()=>{
        if(rival.level.length>=4||board.level.length>=4||!isMatchActive())done();
        else if(direct?.pending.length)botResolveTriggered(p,[],()=>checkpoint(next),takeDamageActions);
        else next();
      });
    }
    let uncancelled=false;
    function endAttack(){
      const active=stellaStage(p).find(card=>card.uid===uid);
      const actions=active?[...botTriggeredActions(p,active,"on_attack_end",{opposingUid:targetUid}),
        ...purpleFlashAttackEnd(p,active),...purpleArrivalAttackEnd(p,active)]:[];
      botResolveTriggered(p,actions,()=>checkpoint(()=>{
        const defending=defender();
        if(type==="front"&&defending)botDispatch(defending,"defender_attack_end",()=>checkpoint(done),1-p,{uncancelled});
        else done();
      }));
    }
    function battle(){
      if(type==="front")autoRuleResolveReversals(botBattle(p,zone,uid,targetUid,opposite)??[],()=>checkpoint(endAttack));
      else endAttack();
    }
    let splitDamage=false;
    function damage(){
      const active=current();
      if(!active){done();return}
      if(autoRuleOpposingDamageBlocked(1-p,active)){
        autoRuleLog("正面のキャラの効果でアタックダメージを与えられない");
        battle();return;
      }
      const amount=Math.max(0,botStats(p,active).soul??0);
      autoRuleLog("ソウル "+amount);
      if(!splitDamage){
        botDamage(1-p,amount,result=>{
          uncancelled||=!result.cancelled&&result.cards.length>0;
          autoRuleCollectDirectDamage(1-p,active,result);
          oshiRrDamageCancel(1-p,active,result,()=>cpkYachiyoCancel(1-p,active,result,()=>autoRuleResolveShots(active,result,()=>azlDamage(p,active,result,()=>checkpoint(battle)))));
        });
        return;
      }
      autoRuleLog("通常ダメージを1ダメージ×"+amount+"に分ける");
      function repeat(left){
        if(!left){battle();return}
        botDamage(1-p,1,result=>{
          uncancelled||=!result.cancelled&&result.cards.length>0;
          autoRuleCollectDirectDamage(1-p,active,result);
          oshiRrDamageCancel(1-p,active,result,()=>cpkYachiyoCancel(1-p,active,result,()=>autoRuleResolveShots(active,result,()=>azlDamage(p,active,result,()=>checkpoint(()=>repeat(left-1))))));
        });
      }
      repeat(amount);
    }
    function counter(){
      if(type==="front")autoRuleCounter(1-p,current(),defender(),()=>checkpoint(damage));
      else damage();
    }
    let completedChecks=0;
    function trigger(remaining){
      if(!remaining){
        if(completedChecks===2&&(oshiIs(attacker,"S107-035")||personaIs(attacker,"063")||sfnActive(attacker,"fernStarkDouble")||sfnActive(attacker,"sbyDouble")||thpIs(attacker,"089"))&&board.stock.length)botMove(board,"stock",board.stock.length-1,"waiting");
        if(completedChecks===2)for(const id of attacker.gainedAbilities??[]){
          if(id==="azrDouble"&&board.stock.length)botMove(board,"stock",board.stock.length-1,"waiting");
        }
        checkpoint(counter);return
      }
      let revealed;
      botRevealTop(p,card=>{revealed=card},found=>{
        if(!found){checkpoint(counter);return}
        completedChecks++;
        const icons=botTriggerIcons(p,revealed);
        const souls=icons.filter(icon=>icon==="ソウル").length;
        function resolve(){
          recordBotBattleAction("トリガーチェック"+(souls?"・ソウル＋"+souls:""),p,[revealed]);
          autoRuleLog("トリガー "+stellaName(revealed)+(souls?"（ソウル＋"+souls+"）":""),false);
          botResolveAttackTrigger(p,revealed,current,()=>checkpoint(()=>trigger(remaining-1)),icons);
        }
        if(!isDeckMirror(match.bot.scenario)){resolve();return}
        const body=showResolution((isSoloPractice()?botPlayerLabel(p):p===side?"自分":"Bot")+"のトリガーチェック",[revealed]);
        const note=document.createElement("p");
        note.className="trigger-icons";
        note.textContent="トリガーアイコン："+(icons.join("・")||"なし");
        body.append(note);
        deckButton(body,"確認して進む",()=>{closeResolution();resolve()});
      });
    }
    let triggerChecks;
    const context={opposingUid:targetUid,attackType:type,attackNumber,setTriggerChecks:n=>{triggerChecks=n},hasDoubleTrigger:()=>triggerChecks===2,
      splitAttackDamage:()=>{splitDamage=true}};
    const attackActions=botTriggeredActions(p,attacker,"on_attack",context);
    attackActions.push(...azrAttackActions(p,attacker,context));
    for(let i=0;i<(attacker.purpleAkaneOrders??0);i++)attackActions.push({location:botActionLocation(p,attacker),label:"共鳴・山札の上を並べ替える",run:next=>autoRuleReorderTop(p,next,true)});
    if(rrgAlly(attacker))for(const ally of stellaStage(p))if(ally!==attacker&&rrgIs(ally,32))attackActions.push(...botTriggeredActions(p,ally,"own_other_attack"));
    if(purpleAlly(attacker))attackActions.push(...purpleOthers(p,attacker).flatMap(card=>botTriggeredActions(p,card,"own_other_attack")));
    attackActions.push(...navelAttackGifts(p,attacker),...prdAttackGifts(p,attacker,context));
    for(let i=0;i<(attacker.navelDoubleGrants??0);i++)attackActions.push({
      location:botActionLocation(p,attacker),label:"大蔵りそな・トリガーチェック2回",run:next=>navelDouble(p,attacker,next,context)
    });
    if(navelAlly(attacker)){
      for(const ally of navelOthers(p,attacker)){
        attackActions.push(...botTriggeredActions(p,ally,"on_navel_ally_attack",context));
      }
    }
    if(sfnActive(attacker,"fernStarkDouble")||sfnActive(attacker,"sbyDouble"))attackActions.push({
      location:botActionLocation(p,attacker),label:sfnActive(attacker,"sbyDouble")?"卯月・トリガーチェック2回":"フェルン＆シュタルク・トリガーチェック2回",
      run:next=>{context.setTriggerChecks(2);next()}
    });
    attackActions.push(...purpleKotodamaAttack(p,attacker,context),...botAttackTriggeredActions(p,attacker,context),...frierenHeiterAttackActions(p,attacker,context));
    function afterAttackAbilities(){
      if(rival.level.length>=4||board.level.length>=4){done();return}
      const definition=botDefinition(attacker);
      const startChecks=n=>checkpoint(()=>trigger(n));
      const check=()=>checkpoint(()=>{
        if(triggerChecks)trigger(triggerChecks);
        else autoRuleTriggerCount(p,definition?.extraTriggerCost,startChecks);
      });
      const afterLook=()=>{
        if(!definition?.millOnAttack){check();return}
        autoRuleMillOnAttack(p,definition.millOnAttack,()=>{
          if(rival.level.length>=4)done();else check();
        },attacker);
      };
      if(definition?.lookOnAttack)autoRuleLookOnAttack(p,definition.lookOnAttack,afterLook);
      else afterLook();
    }
    botResolveTriggered(p,attackActions,()=>{
      const cover=()=>{
        if(!defender()){afterAttackAbilities();return}
        oshiMeltCover(1-p,defender(),()=>oshiAquaCover(1-p,defender(),()=>{
        if(defender())autoRuleSelfFrontRetreat(1-p,defender(),()=>defender()?prdFrontRetreat(1-p,defender(),()=>thpRetreat(1-p,defender(),afterAttackAbilities)):afterAttackAbilities());
        else afterAttackAbilities();
        }));
      };
      if(type==="front"&&defender()){
        const arrived=(next,card)=>{
          targetUid=card.uid;
          autoRuleFrontBattle[1-p].uid=card.uid;
          next();
        };
        const targetAtDeclaration=defender();
        const frontActions=[...azlFrontActions(1-p,targetAtDeclaration),...navelFrontDefence(1-p,targetAtDeclaration,arrived),
          ...botTriggeredActions(1-p,targetAtDeclaration,"palette_front_defence",{arrived}),
          ...stellaStage(1-p).filter(card=>card!==targetAtDeclaration).flatMap(card=>
            botTriggeredActions(1-p,card,"palette_other_front",{defender:targetAtDeclaration,defending:defender}))];
        botResolveTriggered(1-p,frontActions,()=>
          defender()?oshiActorAkaneCover(1-p,defender(),()=>defender()?frierenExpansionFront(1-p,attacker,defender(),cover):cover()):cover());
      }
      else afterAttackAbilities();
    },takeDamageActions);
  });
}
function autoRuleBotAttackPlan(p,slot,powerBonus=0){
  const attacker=players[p][slot].at(-1);
  if(!autoRuleAttackAllowed(p,slot,attacker))return null;
  const target=players[1-p][frierenExpansionStandout(p,slot)].at(-1);
  const stats=botStats(p,attacker);
  const lawine=frierenIs(attacker,"S136-033")&&frierenHasPartner(p,attacker);
  const kanne=frierenIs(attacker,"S136-034")&&frierenHasPartner(p,attacker);
  const soul=(stats.soul??0)+Number(kanne);
  const power=stats.power+powerBonus+(lawine?frierenLawineAttackPower:kanne?frierenKanneAttackPower:0);
  const rearSlot=paletteRearAttackSlots(p,slot,attacker).find(rear=>power>botStats(1-p,players[1-p][rear].at(-1)).power);
  if(rearSlot&&(!target||power<=botStats(1-p,target).power)){
    return {slot,attacker,target:players[1-p][rearSlot].at(-1),rearSlot,type:"front",wins:1,survives:1,damage:Math.max(0,soul)};
  }
  if(!target)return {slot,attacker,type:"direct",wins:0,survives:1,damage:Math.max(0,soul+1)};

  const defence=botStats(1-p,target).power;
  const wins=stats.power!=null&&defence!=null&&power>defence;
  if(wins||!autoRuleAttackTypes(attacker,target,frierenExpansionGreatPerformance(p)).includes("side")){
    return {slot,attacker,target,type:"front",wins:Number(wins),survives:Number(wins),damage:Math.max(0,soul)};
  }
  return {slot,attacker,target,type:"side",wins:0,survives:1,
    damage:Math.max(0,soul-Math.max(0,botEffectCard(target).level??0))};
}

function autoRuleBotAttackScore({wins,type,survives,damage}){
  // Each higher priority outweighs the next across all three front slots.
  return wins*10000+Number(type==="direct")*1000+survives*100+Math.min(damage,20);
}

function autoRuleBestBotFront(p,buffedCard){
  const board=players[p],slots=botSlots.slice(0,3);
  const positions=slots.map(slot=>board[slot]);
  const orders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  let best={positions,score:-1,plans:[]};
  function arrange(order){slots.forEach((slot,i)=>{board[slot]=positions[order[i]]})}
  try{
    for(const order of orders){
      arrange(order);
      const plans=slots.map(slot=>autoRuleBotAttackPlan(p,slot,
        buffedCard&&board[slot].at(-1)===buffedCard?1500:0)).filter(Boolean);
      const scores=plans.map(plan=>autoRuleBotAttackScore(plan)+personaDirectPriority(p,plan,true));
      const score=match.turn.number===1&&p===match.firstPlayer?
        Math.max(0,...scores):scores.reduce((total,value)=>total+value,0);
      if(score>best.score)best={positions:order.map(i=>positions[i]),score,plans};
    }
  }finally{
    arrange(orders[0]);
  }
  return best;
}

function autoRuleArrangeBotFront(p){
  if(players.some(board=>board.level.length>=4))return;
  const board=players[p],slots=botSlots.slice(0,3);
  const {positions}=autoRuleBestBotFront(p);
  if(slots.every((slot,i)=>board[slot]===positions[i]))return;
  slots.forEach((slot,i)=>{board[slot]=positions[i]});
  autoRuleLog("Botは前列を入れ替えて有利な対面を作った");
}

function autoRuleBotMatchesCombo(cardNumber,comboNumber){
  if(sameBotCardNumber(cardNumber,comboNumber))return true;
  const combo=findBotCard(comboNumber);
  return Boolean(combo?.type==="climax"&&combo.copyLimitGroup&&
    findBotCard(cardNumber)?.copyLimitGroup===combo.copyLimitGroup);
}
function autoRuleBotComboCx(card){
  const def=botDefinition(card);
  return def?.preferredCx??def?.lookOnAttack?.cxId??def?.millOnAttack?.cxId??
    def?.effects?.filter(effect=>effect.timing==="on_attack").flatMap(effect=>effect.conditions??[])
      .find(condition=>condition.handler==="cxName")?.params?.cardNumbers?.[0];
}
function autoRuleBotHasCombo(card,hand){
  const cx=autoRuleBotComboCx(card);
  return Boolean(cx&&hand.some(entry=>autoRuleBotMatchesCombo(entry.id,cx)));
}
function autoRuleBotOpeningPlan(deck,visible){
  const options=deck?.cards??[];
  let best=null,bestScore=-1;
  for(const card of options){
    const def=botDefinition(card);
    if(def?.type!=="character"||def.stats.level!==1)continue;
    const cx=autoRuleBotComboCx(card);
    const matches=entry=>autoRuleBotMatchesCombo(entry.id,cx);
    const cxDef=botDefinition(visible.find(matches)??options.find(matches));
    const cxCopies=options.reduce((n,entry)=>n+(matches(entry)?entry.num:0),0);
    if(!cxCopies)continue;
    const character=def.cardNumber??card.id;
    const characterCopies=options.reduce((n,entry)=>n+(sameBotCardNumber(entry.id,character)?entry.num:0),0);
    const prepared=visible.some(entry=>sameBotCardNumber(entry.id,character))+
      visible.some(matches);
    const score=prepared*50+Math.min(characterCopies,cxCopies)*5+characterCopies+cxCopies;
    if(score>bestScore){
      best={character,cx,colors:[...new Set([def.color,cxDef?.color].filter(Boolean))]};
      bestScore=score;
    }
  }
  return best;
}
function autoRuleBotEarlyPlan(p){
  if(players[p].level.length>1)return null;
  return autoRuleBotOpeningPlan(match.decks[p],stellaStage(p).concat(players[p].hand));
}
function autoRuleBotOrderOpening(p,cards){
  if(!isBotControlled(p)||!isDeckMirror(match.bot.scenario))return cards;
  const plan=autoRuleBotEarlyPlan(p);
  const visible=players[p].hand.concat(stellaStage(p));
  const needed=plan?[plan.character,plan.cx].filter(number=>!visible.some(card=>autoRuleBotMatchesCombo(card.id,number))):[];
  const frierenCards=cards.every(card=>card.id.startsWith("SFN/"));
  const priority=card=>Number(needed.some(number=>autoRuleBotMatchesCombo(card.id,number)))*10+
    (frierenCards?autoRuleBotRecoveryPriority(p,card):0)+
    (card.id.startsWith("PRS/")?personaRecoveryPriority(p,card):0);
  return [...cards].sort((a,b)=>priority(b)-priority(a));
}
function autoRuleBotMulligan(p){
  const hand=players[p].hand;
  const plan=autoRuleBotOpeningPlan(match.decks[p],hand);
  const keep=new Set();
  for(const number of [plan?.character,plan?.cx]){
    const index=hand.findIndex(card=>autoRuleBotMatchesCombo(card.id,number));
    if(index>=0)keep.add(index);
  }
  if(hand.some(card=>personaIs(card,"096"))||personaCopies(hand,"073")>=2){
    hand.map((card,index)=>({card,index})).filter(({card})=>personaIs(card,"073")).slice(0,2)
      .forEach(({index})=>keep.add(index));
  }
  const attackers=hand.filter(autoRuleReadyAttacker).filter(card=>botDefinition(card).stats.level===0).length;
  return hand.flatMap((card,index)=>{
    const def=botDefinition(card);
    const early=def?.type==="character"&&def.stats.level===0&&(!def.cannotAttack||attackers>=2);
    return early||keep.has(index)?[]:[index];
  });
}
function autoRuleBotKeepsCombo(p,card){
  const hand=players[p].hand,plan=autoRuleBotEarlyPlan(p);
  return card.id.startsWith("PRS/")&&personaBotKeep(p,card)||
    sameBotCardNumber(card.id,plan?.character)||autoRuleBotMatchesCombo(card.id,plan?.cx)||
    autoRuleBotHasCombo(card,hand)||
    stellaStage(p).concat(hand).some(source=>autoRuleBotMatchesCombo(card.id,autoRuleBotComboCx(source)));
}
function autoRuleBotRecoveryPriority(p,card){
  const board=players[p],def=botDefinition(card);
  if(def?.type!=="character")return 0;
  const playable=!def.cannotAttack&&!autoRuleLegalPlay(p,card,"main","character",{planning:true});
  const plan=autoRuleBotEarlyPlan(p);
  const missingCombo=plan&&sameBotCardNumber(card.id,plan.character)&&
    !board.hand.some(entry=>sameBotCardNumber(entry.id,plan.character));
  let score=Number(autoRuleBotHasCombo(card,board.hand))*8+Number(missingCombo)*3+Number(playable)*4+
    Number(def.stats.level<=board.level.length+1)+Number(def.stats.cost===0);
  if(card.id.startsWith("SFN/")){
    const hasPlayableAttacker=board.hand.some(entry=>!botDefinition(entry)?.cannotAttack&&
      !autoRuleLegalPlay(p,entry,"main","character",{planning:true}));
    if(playable&&!hasPlayableAttacker)score+=20;
    if(frierenIs(card,"S108-T04")&&autoRuleBotHasCombo(card,board.hand))score+=20;
    if(frierenIs(card,"S128-003")){
      if(board.level.length<2)score-=20;
      else if(hasPlayableAttacker||playable)score+=8;
    }
  }
  return score;
}
function autoRuleBotLevelIndex(p,clock){
  const board=players[p];
  const colors=new Set(board.level.map(card=>botDefinition(card)?.color));
  const pairs=stellaStage(p).concat(board.hand).filter(card=>
    botDefinition(card)?.stats.level===1&&autoRuleBotHasCombo(card,board.hand));
  const demands=new Map();
  const plan=board.level.length===0?autoRuleBotEarlyPlan(p):null;
  if(plan)for(const color of plan.colors)demands.set(color,1);
  if(match.decks?.[p]?.cards.some(card=>frierenIs(card,"S128-003")||frierenIs(card,"S108-T04"))||
      board.level.length>=1&&board.hand.some(personaArsene)){
    demands.set("黄",Math.max(demands.get("黄")??0,1));
  }
  for(const card of pairs){
    const color=botDefinition(card).color;
    demands.set(color,(demands.get(color)??0)+1);
  }
  const sakuraPlan=match.decks?.[p]?.cards.some(card=>sakuraIs(card,"W113-003"));
  const prdPlan=match.decks?.[p]?.cards.some(card=>prdIs(card,"W100-002"));
  const experienceNames=sakuraPlan?new Set(board.level.filter(sakuraExperienceCard).map(stellaName)):null;
  return clock.reduce((best,card,index)=>{
    const score=entry=>{
      const color=botDefinition(entry)?.color;
      const experience=experienceNames&&sakuraExperienceCard(entry)&&!experienceNames.has(stellaName(entry));
      const colorScore=colors.has(color)?0:(demands.get(color)??0)*10+
        Number(board.hand.some(hand=>botDefinition(hand)?.stats.level===1&&botDefinition(hand)?.color===color));
      const prdColor=prdPlan&&color&&!colors.has(color)?5:0;
      return colorScore+prdColor+(experience?(board.level.length?15:5):0);
    };
    return score(card)>score(clock[best])?index:best;
  },0);
}
function autoRuleFrierenOpeningAttacker(p,card,slot){
  const n=botDefinition(card)?.cardNumber;
  if(!n?.startsWith("SFN/")||botDefinition(card).stats.level!==0)return 0;
  const board=players[p];
  const target=players[1-p][autoRuleOpposite(slot)].at(-1);
  const power=target?botStats(1-p,target).power:0;
  switch(n){
    case "SFN/S136-076": {
      const supported=stellaStage(p).every(frierenAlly);
      return supported?(power>3500?3:9):2;
    }
    case "SFN/S136-078": return target&&power<=2500?8:5;
    case "SFN/S108-T13": return board.hand.some(entry=>entry!==card&&!autoRuleBotKeepsCombo(p,entry))&&board.clock.length<5?7:4;
    case "SFN/S136-006": return frierenEisenCount(p)?4:6;
    case "SFN/S136-002": return board.stock.length>0&&board.clock.length<5?6:3;
    case "SFN/S136-065": return board.hand.length>1&&board.waiting.some(frierenAlly)?5:2;
    default:return 0;
  }
}
function autoRuleBotCanDevelop(p,hand=players[p].hand){
  const board=players[p];
  const playable=card=>!botDefinition(card)?.cannotAttack&&
    !autoRuleLegalPlay(p,card,"main","character",{planning:true});
  if(hand.some(card=>!botDefinition(card)?.effects?.some(effect=>effect.brainstorm)&&playable(card)))return true;
  return board.stock.length>0&&hand.some(card=>frierenIs(card,"S128-017")&&
    !autoRuleLegalPlay(p,card,"main","event",{planning:true}))&&board.waiting.some(card=>
    frierenIs(card,"S108-T04")&&playable(card)&&autoRulePlayCost(p,botDefinition(card))+1<=board.stock.length);
}

function autoRuleBotHasResourceCombo(p,climax){
  const board=players[p];
  if(board.cx.length)return false;
  const stage=stellaStage(p);
  const canSalvage=filter=>board.waiting.some(card=>botDefinition(card)?.type==="character"&&filter(card));
  return stage.some(source=>{
    const number=autoRuleBotComboCx(source);
    if(!number||!(climax?[climax]:board.hand).some(card=>autoRuleBotMatchesCombo(card.id,number)&&
      !autoRuleLegalPlay(p,card,"climax","climax",{planning:true})))return false;
    if(stellaIs(source,"005"))return true;
    const slot=stellaStageSlot(board,source);
    if(!autoRuleAttackAllowed(p,slot,source))return false;
    if(sameBotCardNumber(source.id,"ORG/S01-003"))return board.deck.length>0&&autoRuleCeliaGentleHasAlly(p,source);
    if(frierenIs(source,"S108-T04"))return board.deck.length>0&&frierenOther(p,source).length>0;
    if(oshiIs(source,"S133-037"))return oshiOther(p,source).length>=2&&canSalvage(oshiAlly);
    if(oshiIs(source,"S133-043"))return board.deck.length>0&&oshiOther(p,source).length>0&&canSalvage(oshiAlly);
    if(stellaIs(source,"002"))return canSalvage(stellaAlly);
    if(sbyIs(source,"W136-002"))return board.deck.length>0&&sbyAllies(p).length>=4;
    if(lilyIs(source,"S127-002"))return canSalvage(lilyAlly);
    if(lilyIs(source,"S127-007"))return lilyOthers(p,source).length>=2&&canSalvage(lilyAlly);
    if(lilyIs(source,"S90-050"))return lilyOthers(p,source).length>0&&canSalvage(lilyAlly);
    if(mjsIs(source,"T15"))return mjsOthers(p,source).length>=2&&sfnFront(p,source);
    if(thpIs(source,"P32"))return board.deck.length>0&&thpOthers(p,source).length>0;
    if(!board.deck.length)return false;
    if(stellaIs(source,"036")||stellaIs(source,"059"))return true;
    if(stellaIs(source,"095"))return Boolean(autoRuleBotAttackPlan(p,slot)?.wins);
    if(stage.filter(card=>card!==source&&stellaAlly(card)).length<2)return false;
    return stellaIs(source,"T06")||stellaIs(source,"069")&&canSalvage(stellaAlly)||
      stellaIs(source,"084")&&stellaHasMarker(source);
  });
}

function autoRuleBotMain(p,done){
  const board=players[p];
  const slots=[...botSlots];
  const attackLimit=autoRuleAttackLimit(p);
  const openingGoingSecond=p!==match.firstPlayer&&match.turn.number===2;
  const readyFront=()=>botSlots.slice(0,3).filter(slot=>autoRuleAttackAllowed(p,slot,board[slot].at(-1))).length;
  const frierenBrainstorm=card=>frierenIs(card,"S136-001");
  const readyFrierenBrainstorm=()=>stellaStage(p).some(card=>frierenBrainstorm(card)&&card.orientation===0);
  const heiter=card=>frierenIs(card,"S136-005");
  const frontSlots=botSlots.slice(0,3);
  const readyHeroes=()=>frontSlots.filter(slot=>{
    const card=board[slot].at(-1);
    return frierenIs(card,"S108-T04")&&autoRuleAttackAllowed(p,slot,card);
  }).length;
  const hasAdventure=()=>board.hand.some(card=>frierenIs(card,"S108-T09")&&
    !autoRuleLegalPlay(p,card,"climax","climax",{planning:true}));
  const playableHero=card=>frierenIs(card,"S108-T04")&&
    !autoRuleLegalPlay(p,card,"main","character");
  const canDeploy=card=>!botDefinition(card)?.cannotAttack&&
    !autoRuleLegalPlay(p,card,"main","character",{planning:true});
  const reserveBrainstorm=()=>{
    if(openingGoingSecond&&!board.stock.length&&
       board.hand.filter(canDeploy).length<=attackLimit-readyFront())return null;
    if((board.hand.length>2+attackLimit-readyFront()&&autoRuleBotCanDevelop(p))||
       stellaStage(p).some(frierenBrainstorm)||!["back0","back1"].some(slot=>!board[slot].length))return null;
    return board.hand.find(card=>frierenBrainstorm(card)&&!autoRuleLegalPlay(p,card,"main","character"));
  };
  function playNext(){
    if(players.some(b=>b.level.length>=4)){done();return}
    const slot=slots.shift();
    if(slot){
      const back=slot.startsWith("back"),occupant=board[slot].at(-1);
      const playable=board.hand.map((card,index)=>({card,index,definition:botDefinition(card)}))
        .filter(({card})=>!autoRuleLegalPlay(p,card,"main","character")&&
          personaBotMayDeploy(p,card));
      const reserved=reserveBrainstorm();
      const isSupport=({definition:def})=>!!(def?.assist||def?.namedStageBuff||def?.cannotAttack||["SFN/S136-005","OSK/S133-079","PRS/S138-087","SBY/W136-005","ALL/S127-005"].includes(def?.cardNumber)||def?.effects?.some(effect=>effect.brainstorm));
      const combo=entry=>(entry.definition.stats.level===1||
        personaIs(entry.card,"061")&&board.stock.length>=2&&personaFront.some(front=>board[front].some(card=>personaIs(card,"061")))||
        personaIs(entry.card,"061")&&board.stock.length>=4&&board.hand.filter(card=>personaIs(card,"061")).length>=2||
        frierenIs(entry.card,"S128-003")&&frierenOther(p,entry.card).length>=2||
        /^ALL\/S127-(?:007|052|055)$/.test(entry.definition.cardNumber))&&
        autoRuleBotHasCombo(entry.card,board.hand);
      let candidate;
      if(back&&!occupant){
        candidate=playable.find(entry=>entry.card===reserved)??playable.find(isSupport)??(!readyFront()?playable.find(entry=>!entry.definition.cannotAttack):undefined);
      }else if(!back&&readyFront()<attackLimit){
        const attackers=playable.filter(entry=>entry.card!==reserved&&!entry.definition.cannotAttack);
        if(!attackers.length&&!readyFront()&&reserved&&!board.stock.length){
          attackers.push(playable.find(entry=>entry.card===reserved));
        }
        const score=entry=>{
          const cost=board.level.length<=1?autoRulePlayCost(p,entry.definition):0;
          const enablesLevelOne=board.clock.length===6&&frierenBotCanPayVow(p)&&
            frierenIs(entry.card,"S136-002");
          const openingSpell=openingGoingSecond&&readyFront()===2&&frierenIs(entry.card,"S136-078");
          return Number(enablesLevelOne)*200+Number(combo(entry))*100+Number(openingSpell)*20+
            Number(!isSupport(entry))*4+entry.definition.stats.level-cost*10+
            autoRuleFrierenOpeningAttacker(p,entry.card,slot);
        };
        if(!autoRuleReadyAttacker(occupant))candidate=attackers.sort((a,b)=>score(b)-score(a))[0];
      }
      if(!back&&autoRuleReadyAttacker(occupant)&&!autoRuleBotHasCombo(occupant,board.hand)){
        const openAttacks=attackLimit-readyFront();
        const spareCombos=playable.filter(entry=>!entry.definition.cannotAttack&&combo(entry));
        if(spareCombos.length>openAttacks)candidate=spareCombos[0];
      }
      const index=candidate?.index??-1;
      if(index<0)playNext();
      else autoRuleResolvePlay(p,index,slot,playNext);
      return;
    }
    const statue=stellaStage(p).find(card=>cpkCanActivate(card)&&frierenIs(card,"S128-017")&&card.orientation===0);
    const heroCount=readyHeroes()+board.hand.filter(playableHero).length;
    const completesTriple=board.level.length===1&&heroCount===2&&hasAdventure();
    const canSpareStock=board.stock.length>Number(readyFrierenBrainstorm())&&
      !(board.level.length===1&&heroCount>=3);
    if(statue&&board.stock.length&&(completesTriple||canSpareStock)&&
      board.waiting.some(card=>frierenIs(card,"S108-T04"))){
      frierenStatue(p,statue,tryBrainstorm);return;
    }
    tryBrainstorm();
  }
  let brainstorms=0,pursueCompression=false,searchedAdventure=false;
  function canCompressWithTwoBrainstorms(source,brainstorm,candidates){
    if(!frierenBrainstorm(source)||board.deck.length!==brainstorm.reveal*2+1||
      board.stock.length<brainstorm.stock*2||
      !candidates.some(card=>card!==source&&card?.orientation===0&&frierenBrainstorm(card)))return false;
    const countCx=cards=>cards.reduce((sum,card)=>sum+Number(card.cx===true)+
      countCx((card.markers??[]).map(marker=>marker.card)),0);
    const outside=zones.filter(zone=>zone!=="deck").flatMap(zone=>board[zone]);
    const originalCx=match.decks[p].cards.reduce((sum,card)=>sum+(card.cx?card.num:0),0);
    const remainingCx=originalCx-countCx(outside);
    return remainingCx<=board.deck.length&&remainingCx*2>board.deck.length;
  }
  function tryBrainstorm(){
    if(players.some(b=>b.level.length>=4)){done();return}
    if(board.level.length===1){
      const heroCount=readyHeroes()+board.hand.filter(playableHero).length;
      if(heroCount>=3&&hasAdventure()){
        autoRuleLog("Botは集中を温存し、勇者ヒンメル3面の連動で山札を進める");
        ensureAttacker();
        return;
      }
      const eventIndex=board.hand.findIndex(card=>frierenIs(card,"S128-021")&&
        !autoRuleLegalPlay(p,card,"main","event"));
      const searchTarget=hasAdventure()?(heroCount<3?"S108-T04":null):eventIndex<0?"S128-017":null;
      if(heroCount>0&&searchTarget&&board.deck.length){
        const searcher=stellaStage(p).find(card=>cpkCanActivate(card)&&heiter(card));
        if(searcher){
          const costs=frierenHeiterCosts(p,searcher);
          const fodder=board.hand.findIndex(card=>(frierenIs(card,"S136-006")||frierenIs(card,"S136-065"))&&
            !autoRuleLegalPlay(p,card,"main","character"));
          const empty=["back0","back1",...frontSlots].find(slot=>!board[slot].length);
          if(fodder>=0&&empty&&!costs.some(card=>frierenIs(card,"S136-006"))){
            autoRuleResolvePlay(p,fodder,empty,()=>frierenHeiterSearch(p,searcher,tryBrainstorm,searchTarget));
            return;
          }
          if(costs.some(card=>card.orientation===180||botDefinition(card)?.stats.level===0)){
            frierenHeiterSearch(p,searcher,tryBrainstorm,searchTarget);
            return;
          }
        }
      }
      if(heroCount>=2&&!hasAdventure()&&!searchedAdventure&&eventIndex>=0){
        searchedAdventure=true;
        const definition=botDefinition(board.hand[eventIndex]);
        autoRuleResolveEvent(p,eventIndex,definition,autoRuleEventEffect(definition),tryBrainstorm);
        return;
      }
    }
    const front=readyFront();
    const rear=botSlots.slice(3).map(slot=>board[slot].at(-1));
    const available=front+rear.filter(autoRuleReadyAttacker).length;
    const handAttacker=board.hand.some(card=>!botDefinition(card)?.cannotAttack&&
      !autoRuleLegalPlay(p,card,"main","character"));
    const needsAttacker=available<attackLimit&&!handAttacker;
    const hasFollowUp=autoRuleBotHasResourceCombo(p)||personaBotHasFollowUp(p);
    const candidates=[...rear,...botSlots.slice(0,3).map(slot=>board[slot].at(-1))];
    if(brainstorms<2){
      for(const source of candidates){
        if(!source?.faceUp||!cpkCanActivate(source))continue;
        const personaBrainstorm=personaIs(source,"062");
        const brainstorm=[...(botDefinition(source)?.effects??[]),...navelGrantedMainAbilities(p,source)].find(effect=>effect.brainstorm&&effect.brainstorm.stock<=board.stock.length)?.brainstorm;
        if(!brainstorm||(!brainstorm.noRest&&(brainstorm.restCount?brainstormStanding(p).length<brainstorm.restCount:source.orientation!==0)))continue;
        const startsCompression=brainstorms===0&&canCompressWithTwoBrainstorms(source,brainstorm,candidates);
        const compressionFollowup=pursueCompression&&frierenBrainstorm(source);
        if(hasFollowUp&&!startsCompression&&!compressionFollowup)continue;
        if(personaBrainstorm&&board.stock.length-brainstorm.stock<personaWonderStockReserve(p))continue;
        if(brainstorms>0&&!compressionFollowup&&frierenBrainstorm(source)){
          const payment=board.stock.slice(-brainstorm.stock);
          const nearRefresh=board.deck.length<=brainstorm.reveal;
          const returningCx=board.waiting.filter(card=>card.cx).length;
          const spentCx=payment.filter(card=>card.cx).length;
          const dilutesRefresh=spentCx*board.waiting.length<returningCx*payment.length;
          if(nearRefresh&&dilutesRefresh&&!needsAttacker&&board.hand.length)continue;
        }
        if(startsCompression){
          pursueCompression=true;
          autoRuleLog("BotはCXの多い残り山札を集中2回で残り1枚にする");
        }
        brainstorms++;
        resolveBrainstorm(p,source,brainstorm,tryBrainstorm);
        return;
      }
    }
    const statue=stellaStage(p).find(card=>cpkCanActivate(card)&&frierenIs(card,"S128-017")&&card.orientation===0);
    if(statue&&board.stock.length&&board.waiting.some(card=>frierenIs(card,"S108-T04"))){
      frierenStatue(p,statue,sideEffects);return;
    }
    sideEffects();
  }
  function sideEffects(){
    const support=stellaStage(p).filter(card=>cpkCanActivate(card)&&!sfnFront(p,card));
    const ubel=support.find(card=>frierenIs(card,"S136-032"));
    if(ubel&&board.clock.length<6&&stellaStage(1-p).some(card=>stellaCanTarget(card)&&stellaLevel(card)>=2)){
      frierenExpansionActions["sfn-ubel-memory"](p,ubel,playEvent);return;
    }
    const searcher=support.find(card=>frierenIs(card,"S108-049"));
    if(searcher&&board.stock.length&&board.hand.length<=3){
      frierenExpansionActions["sfn-fern-stark-look"](p,searcher,playEvent);return;
    }
    const himmel=support.find(card=>frierenIs(card,"S108-004"));
    const standing=stellaStage(p).filter(card=>card.orientation===0);
    if(himmel&&board.stock.length&&board.hand.length<=3&&standing.length>=2&&readyFront()>=attackLimit){
      const rear=standing.filter(card=>!sfnFront(p,card));
      if(rear.length>=2){frierenExpansionActions["sfn-party-himmel-recover"](p,himmel,playEvent);return}
    }
    const fern=support.find(card=>frierenIs(card,"S108-075")&&card.orientation===0);
    if(fern&&frierenOther(p,fern).length>=3&&board.hand.some(card=>card.cx&&!autoRuleBotKeepsCombo(p,card))){
      frierenExpansionActions["sfn-fern-frieren-loot"](p,fern,playEvent);return;
    }
    if(personaNeedsGoBeyond(p)&&board.hand.some(card=>card.cx)&&board.stock.length>personaWonderStockReserve(p)){
      const morgana=board.hand.findIndex(card=>personaIs(card,"072")&&!autoRuleLegalPlay(p,card,"main","character"));
      const slot=["back0","back1",...frontSlots].find(slot=>!board[slot].length);
      if(morgana>=0&&slot){autoRuleResolvePlay(p,morgana,slot,sideEffects);return}
    }
    const dateAqua=support.find(card=>oshiIs(card,"S107-081")&&oshiDateAquaReady(p,card));
    if(dateAqua&&frontSlots.some(slot=>!board[slot].length)&&board.hand.some(oshiProfilingAkane)&&
        oshiDateAkaneMarkers(p).length>=2){
      oshiDateAquaDeploy(p,dateAqua,playEvent);return;
    }
    const gotanda=stellaStage(p).find(card=>cpkCanActivate(card)&&oshiIs(card,"S133-079")&&
      stellaStageSlot(board,card).startsWith("back")&&oshiTournamentAbilityReady(p,card,"oshi-gotanda-mill"));
    const enemy=players[1-p];
    if(gotanda&&enemy.level.length>=2&&enemy.deck.length<=12){
      oshiTournamentActions["oshi-gotanda-mill"](p,gotanda,playEvent);return;
    }
    const ruby=stellaStage(p).find(card=>cpkCanActivate(card)&&oshiIs(card,"S121-045")&&
      stellaStageSlot(board,card).startsWith("back")&&oshiTournamentAbilityReady(p,card,"oshi-ruby-report"));
    if(ruby&&board.memory.length<=2&&board.waiting.some(card=>oshiIs(card,"S107-034"))){
      oshiTournamentActions["oshi-ruby-report"](p,ruby,playEvent);return;
    }
    const tsukuyomi=stellaStage(p).find(card=>cpkCanActivate(card)&&oshiIs(card,"S133-046")&&
      stellaStageSlot(board,card).startsWith("back")&&oshiTsukuyomiReady(p,card));
    if(tsukuyomi&&board.clock.length>=4){oshiTsukuyomiClock(p,tsukuyomi,playEvent);return}
    const rearHeiter=stellaStage(p).find(card=>cpkCanActivate(card)&&heiter(card)&&stellaStageSlot(board,card).startsWith("back"));
    if(rearHeiter&&board.hand.length<=3&&frierenHeiterCosts(p,rearHeiter).some(card=>card.orientation===180)){
      frierenHeiterSearch(p,rearHeiter,playEvent);return;
    }
    const teresa=stellaStage(p).find(card=>cpkCanActivate(card)&&stellaIs(card,"077")&&card.orientation===0);
    if(teresa&&board.hand.length&&board.waiting.some(card=>botDefinition(card)?.type==="character"&&
      botDefinition(card).stats.level>=1)){stellaTeresa(p,teresa,playEvent);return}
    const wind=["back0","back1"].map(slot=>board[slot].at(-1)).find(card=>cpkCanActivate(card)&&personaIs(card,"087")&&card.orientation===0);
    if(wind&&frontSlots.some(slot=>autoRuleReadyAttacker(board[slot].at(-1))&&personaAlly(board[slot].at(-1))&&
        personaLevel(board[slot].at(-1))>=1)){personaWind(p,wind,playEvent);return}
    const siete=stellaStage(p).find(card=>cpkCanActivate(card)&&gbfIs(card,"027")&&!match.bot.uses[card.uid+":gbf-siete-draw"]);
    if(siete&&board.deck.length>1&&board.clock.length<6&&
       (board.hand.length<=4||board.hand.length>=2&&board.hand.some(card=>gbfIs(card,"051"))&&gbfOthers(p,siete).length>=3)){
      gbfStartAct(p,siete,playEvent);return;
    }
    if(!navelBotMainAction(p,playEvent)&&!stellaBotMainAction(p,playEvent))playEvent();
  }
  function ensureAttacker(){
    if(players.some(b=>b.level.length>=4)){done();return}
    if(board.level.length===1&&hasAdventure()){
      const hero=board.hand.findIndex(playableHero);
      const otherSlots=frontSlots.filter(slot=>!frierenIs(board[slot].at(-1),"S108-T04")||
        !autoRuleReadyAttacker(board[slot].at(-1)));
      const slot=otherSlots.find(slot=>!autoRuleReadyAttacker(board[slot].at(-1)))??otherSlots[0];
      if(hero>=0&&slot){autoRuleResolvePlay(p,hero,slot,ensureAttacker);return}
    }
    if(readyFront()>=attackLimit){done();return}
    const target=frontSlots.find(slot=>!autoRuleReadyAttacker(board[slot].at(-1)));
    if(!target){done();return}
    const rearSlots=["back0","back1"].filter(slot=>
      autoRuleReadyAttacker(board[slot].at(-1))&&oshiCanMove(board[slot].at(-1)));
    const support=card=>frierenBrainstorm(card)||heiter(card);
    const rear=rearSlots.find(slot=>!support(board[slot].at(-1)));
    function promote(slot){
      [board[target],board[slot]]=[board[slot],board[target]];
      recordBotBattleAction(labels[slot]+" → "+labels[target]+"（攻撃に回す）",p,[board[target].at(-1)]);
      ensureAttacker();
    }
    const movable=oshiCanMove(board[target].at(-1));
    if(rear&&movable){promote(rear);return}
    const playable=board.hand.map((card,index)=>({card,index})).filter(({card})=>
      !botDefinition(card)?.cannotAttack&&!autoRuleLegalPlay(p,card,"main","character")&&
      personaBotMayDeploy(p,card));
    const next=playable.find(({card})=>autoRuleBotHasCombo(card,board.hand))??playable[0];
    if(next){autoRuleResolvePlay(p,next.index,target,ensureAttacker);return}
    const emergency=rearSlots.find(slot=>!frierenBrainstorm(board[slot].at(-1)))??rearSlots[0];
    if(emergency&&movable&&!readyFront()){promote(emergency);return}
    done();
  }
  function playEvent(){
    if(players.some(b=>b.level.length>=4)){done();return}
    const frontCount=botSlots.slice(0,3).filter(slot=>board[slot].length).length;
    const hasRear=["back0","back1"].some(slot=>board[slot].length);
    const index=board.hand.findIndex(card=>{
      if(!autoRuleEventEffect(botDefinition(card))||autoRuleLegalPlay(p,card,"main","event"))return false;
      if(paletteIs(card,"097"))return board.hand.length<=6&&board.deck.length>0;
      if(paletteIs(card,"069"))return board.hand.length<=5&&board.deck.length>0;
      if(botDefinition(card)?.eventEffect==="org-luminalia")return hasRear&&frontCount>0&&board.deck.length>0;
      if(botDefinition(card)?.mjsEvent)return board.memory.length<=2&&board.waiting.some(entry=>entry.cx);
      if(botDefinition(card)?.sakuraEvent)return board.hand.length<=6;
      if(botDefinition(card)?.prdEvent||botDefinition(card)?.thpEvent||botDefinition(card)?.gbfEvent==="story")return board.hand.length<=5;
      if(oshiAuditionCard(card))return stellaStage(p).every(oshiAlly)&&board.hand.length<6;
      if(botDefinition(card)?.oshiEvent)return board.hand.length<6&&
        !["mother-child","now","past"].includes(botDefinition(card).oshiEvent);
      if(sbyIs(card,"W136-021")){
        const target=board.level.length>=3?"W136-023":"W136-022";
        return !board.hand.some(entry=>sbyIs(entry,target))&&board.deck.some(entry=>sbyIs(entry,target));
      }
      if(personaIs(card,"092"))return personaBotPlaysFlame(p);
      if(frierenIs(card,"S136-048"))return true;
      if(botDefinition(card)?.frierenEvent)return frierenExpansionBotEvent(p,card);
      if(frierenIs(card,"S128-021"))return board.waiting.some(entry=>frierenIs(entry,"S128-017"))||!board.hand.some(entry=>entry.cx);
      return stellaIs(card,"030")?(hasRear||frontCount>1):players[1-p].stock.length>=2;
    });
    if(index<0){ensureAttacker();return}
    const definition=botDefinition(board.hand[index]);
    autoRuleResolveEvent(p,index,definition,autoRuleEventEffect(definition),ensureAttacker);
  }
  playNext();
}
function autoRuleEncoreLocked(p,card){
  return isAutoRules()&&(Boolean(match.bot.uses["lily-encore-lock:"+p])||personaEncoreLocked(card));
}
function autoRuleStockEncoreCost(p,card){
  return sfnActive(card,"paletteTwoStockEncore")||stellaStage(1-p).some(source=>paletteIs(source,"053")||cpkIs(source,"11")||cpkIs(source,"P01"))?2:purpleStockEncoreCost(p);
}
function autoRuleBotEncore(p,candidates){
  const board=players[p],alreadyKept=stellaStage(p).some(card=>match.encorePrivate[p].done.includes(card.uid));
  if(alreadyKept)return null;
  const eligible=candidates.filter(({card})=>!autoRuleEncoreLocked(p,card)&&board.stock.length>=autoRuleStockEncoreCost(p,card));
  const front=eligible.filter(({zone,card})=>zone.startsWith("front")&&!botDefinition(card)?.cannotAttack);
  const choice=cards=>[...cards].sort((a,b)=>botStats(p,b.card).power-botStats(p,a.card).power)[0];
  if(board.stock.length>=3&&board.deck.length>0&&board.deck.length<=3){
    const attackTurn=match.turn.number-Number(match.turn.player!==p);
    const actions=match.bot.battleLog?.filter(entry=>entry.turn===attackTurn&&entry.p===p&&entry.phase==="attack")??[];
    const attacks=actions.filter(entry=>/^前列[①②③]から.*アタック$/.test(entry.text)).length;
    const cxTriggers=actions.filter(entry=>entry.text.startsWith("トリガーチェック")&&
      entry.cards.some(id=>botDefinition({id})?.type==="climax")).length;
    const paidCx=board.stock.slice(-3).filter(card=>card.cx).length;
    const returning=board.waiting.concat(match.turn.player===p?board.cx:[]);
    if(attacks>=3&&cxTriggers>=2&&paidCx>0&&
      (!returning.length||paidCx*returning.length>3*returning.filter(card=>card.cx).length)){
      const target=choice(front.length?front:eligible);
      if(target)return {target,cost:3,reason:"リフレッシュ前にストックのCXを控え室へ戻す"};
    }
  }
  const hasFront=botSlots.slice(0,3).some(slot=>board[slot].some(card=>
    card.faceUp&&card.orientation!==180&&!botDefinition(card)?.cannotAttack));
  if(hasFront||autoRuleBotCanDevelop(p))return null;
  const target=choice(front.filter(({card})=>board.stock.length-autoRuleStockEncoreCost(p,card)>=personaWonderStockReserve(p)&&
    !autoRuleHandEncoreCards(p,card).some(cost=>!autoRuleBotKeepsCombo(p,cost))));
  return target?{target,cost:autoRuleStockEncoreCost(p,target.card),reason:"次のターンの攻撃役を残す"}:null;
}

function autoRuleBotStep(){
  const p=1,board=players[p],turn=match.turn;
  switch(turn.phase){
    case "stand": setTurnPhase("draw");break;
    case "draw": setTurnPhase("clock");break;
    case "clock":{
      if(paletteCannotClock(p)){setTurnPhase("main");break}
      let index=board.hand.findIndex(card=>!card.cx);
      const personaLevelUp=isDeckMirror(match.bot.scenario)?personaBotLevelClock(p):-1;
      const yellowForArsene=personaArseneClockIndex(p);
      if(personaLevelUp>=0)index=personaLevelUp;
      else if(yellowForArsene>=0)index=yellowForArsene;
      else if(isStellaDeck(match.bot.scenario)||isDeckMirror(match.bot.scenario)&&board.level.length<=1){
        const playable=card=>!autoRuleLegalPlay(p,card,"main","character",{planning:true});
        const available=board.hand.filter(playable).length;
        const hasGreen=[...board.level,...board.clock].some(card=>botDefinition(card)?.color==="緑");
        const hasGreenPayoff=board.hand.some(card=>{const def=botDefinition(card);return card.id.startsWith("SFN/")&&def?.color==="緑"&&def.stats.level>=2;});
        const greenForClock=!hasGreen&&hasGreenPayoff&&board.level.length>0?
          board.hand.findIndex(card=>card.id.startsWith("SFN/")&&botDefinition(card)?.color==="緑"&&botDefinition(card).stats.level===0):-1;
        const inPlay=stellaStage(p).concat(board.hand);
        const combos=inPlay.filter(card=>botDefinition(card)?.stats.level===1&&autoRuleBotHasCombo(card,board.hand));
        const plan=autoRuleBotEarlyPlan(p);
        const colors=new Set([...board.level,...board.clock].map(card=>botDefinition(card)?.color));
        const needsColors=[...combos.map(card=>botDefinition(card).color),...(plan?.colors??[])].filter(color=>!colors.has(color));
        const keep=card=>card.id.startsWith("PRS/")&&personaBotKeep(p,card)||sameBotCardNumber(card.id,plan?.character)||autoRuleBotMatchesCombo(card.id,plan?.cx)||
          combos.includes(card)||combos.some(source=>autoRuleBotMatchesCombo(card.id,autoRuleBotComboCx(source)));
        const comboColor=board.level.length||board.clock.length>=3?
          board.hand.findIndex(card=>!keep(card)&&needsColors.includes(botDefinition(card)?.color)&&
            (board.level.length>0||!playable(card)||available>autoRuleAttackLimit(p))):-1;
        const spare=comboColor>=0?comboColor:greenForClock>=0?greenForClock:board.hand.findIndex(card=>!keep(card)&&!card.cx&&!playable(card));
        const readyOnStage=botSlots.filter(slot=>autoRuleReadyAttacker(board[slot].at(-1))).length;
        const costs=board.hand.filter(card=>playable(card)&&!botDefinition(card)?.cannotAttack)
          .map(card=>autoRulePlayCost(p,botDefinition(card))).sort((a,b)=>a-b);
        const missing=Math.max(0,autoRuleAttackLimit(p)-readyOnStage);
        const canFillFront=costs.length>=missing&&costs.slice(0,missing).reduce((sum,cost)=>sum+cost,0)<=board.stock.length;
        const hasOpeningPair=plan&&[plan.character,plan.cx].every(number=>inPlay.some(card=>autoRuleBotMatchesCombo(card.id,number)));
        const canDrawForCombo=plan&&!hasOpeningPair&&spare>=0;
        const breaksLevelZeroStop=board.clock.length===5&&frierenBotCanPayVow(p)&&
          board.deck.length>=3&&board.hand.some(card=>frierenIs(card,"S136-002"));
        const clockForLevelOne=breaksLevelZeroStop?
          board.hand.findIndex(card=>!keep(card)&&!frierenIs(card,"S136-002")):-1;
        if(clockForLevelOne<0&&comboColor<0&&greenForClock<0&&canFillFront&&!canDrawForCombo){
          autoRuleLog("Botは必要な攻撃回数を確保できるためクロックをスキップ");
          setTurnPhase("main");break;
        }
        const extraCx=board.hand.filter(card=>card.cx).length>1?board.hand.findIndex(card=>card.cx&&
          (!keep(card)||board.hand.some(entry=>entry!==card&&sameBotCardNumber(card.id,entry.id)))):-1;
        index=clockForLevelOne>=0?clockForLevelOne:spare>=0?spare:extraCx>=0?extraCx:available>1?
          board.hand.findIndex(card=>!keep(card)&&!card.cx):-1;
      }
      if(index<0&&isDeckMirror(match.bot.scenario)&&board.level.length<3&&board.hand.length){
        const canAttackFromStage=botSlots.some((slot,i)=>{
          const card=board[slot].at(-1);
          return autoRuleReadyAttacker(card)&&(i<3||oshiCanMove(card));
        });
        const canPlayAttacker=board.hand.some(card=>!botDefinition(card)?.cannotAttack&&
          !autoRuleLegalPlay(p,card,"main","character",{planning:true}));
        if(!canAttackFromStage&&!canPlayAttacker){
          index=0;
          autoRuleLog("Botは攻撃できるキャラがいないためクロックで手札を補充");
        }
      }
      if(!isDeckMirror(match.bot.scenario)||index<0||(!isStellaDeck(match.bot.scenario)&&board.hand.length>=7)||board.level.length>=3){
        setTurnPhase("main");break;
      }
      runRuleOperation(done=>{
        if(personaLevelUp>=0)recordBotBattleAction("Lv"+(board.level.length+1)+"のペルソナ連動を狙ってクロック",p);
        botMove(board,"hand",index,"clock");
        recordBotBattleAction("クロックで2枚ドロー",p);
        autoRuleDrawAfterCost(p,2,()=>{setTurnPhase("main");done()});
      });
      break;
    }
    case "main":{
      if(stellaWaitingPlays(p).length){
        runRuleOperation(done=>stellaPlayWaiting(p,done));break;
      }
      if(isDeckMirror(match.bot.scenario)){
        runRuleOperation(done=>autoRuleBotMain(p,()=>{
          autoRuleArrangeBotFront(p);
          const ready=botSlots.slice(0,3).filter(slot=>autoRuleAttackAllowed(p,slot,board[slot].at(-1))).length;
          recordBotBattleAction("メイン終了・攻撃可能 "+ready+"枚／手札 "+board.hand.length+"枚／ストック "+board.stock.length+"枚",p);
          setTurnPhase("climax");done();
        }));
        break;
      }
      for(const slot of botSlots.slice(0,3)){
        const i=board.hand.findIndex(c=>!autoRuleLegalPlay(p,c,"main","character"));
        if(i<0)break;
        if(board[slot].length)continue;
        autoRulePay(p,botDefinition(board.hand[i]).stats.cost);
        const entrant=botMove(board,"hand",i,slot);
        botResolveRecall(p,entrant,()=>{});
      }
      setTurnPhase("climax");break;
    }
    case "climax":{
      const attackers=botSlots.slice(0,3).map(slot=>board[slot].at(-1)).filter(autoRuleReadyAttacker);
      const combos=attackers.filter(source=>!autoRuleCeliaInviting(source))
        .filter(source=>!personaIs(source,"061")&&!personaIs(source,"073")||
          personaHasDouble(p,source,personaIs(source,"061")?"061":"073"))
        .filter(source=>!sameBotCardNumber(source.id,"ORG/S01-002")||board.memory.length>=3)
        .filter(source=>!sameBotCardNumber(source.id,"ORG/S01-003")||autoRuleCeliaGentleHasAlly(p,source))
        .map(source=>({cx:autoRuleBotComboCx(source),level:botDefinition(source).stats.level}));
      for(const source of stellaStage(p).filter(autoRuleCeliaInviting)){
        if(autoRuleCeliaInvitingReady(p,source))combos.push({cx:"ORG/S01-010",level:2});
      }
      const choices=board.hand.map((card,index)=>({card,index})).filter(({card})=>!autoRuleLegalPlay(p,card,"climax","climax"));
      const score=card=>{
        const combo=combos.reduce((sum,{cx,level})=>sum+(autoRuleBotMatchesCombo(card.id,cx)?(level===1?4:1):0),0);
        const standby=botTriggerIcons(p,card).includes("スタンバイ")&&
          botSlots.some(slot=>!board[slot].length)&&board.waiting.some(entry=>
            botDefinition(entry)?.type==="character"&&oshiLevel(entry)<=board.level.length+1);
        return combo+Number(standby)+Number(autoRuleBotHasResourceCombo(p,card))*5+frierenExpansionClimaxScore(p,card)+
          navelBotClimaxScore(p,card)+
          (personaIs(card,"094")&&combo>0?20:0);
      };
      choices.sort((a,b)=>score(b.card)-score(a.card));
      const plan=autoRuleBotEarlyPlan(p);
      const choice=choices.find(({card})=>score(card)>0||isStellaDeck(match.bot.scenario)&&attackers.length&&
        !(card.id.startsWith("PRS/")&&personaBotKeep(p,card))&&
        (!autoRuleBotMatchesCombo(card.id,plan?.cx)||board.hand.filter(entry=>autoRuleBotMatchesCombo(entry.id,plan.cx)).length>1));
      const index=choice?.index??-1;
      if(!isDeckMirror(match.bot.scenario)||index<0||board.cx.length){setTurnPhase("attack");break}
      runRuleOperation(done=>autoRuleResolvePlay(p,index,"cx",()=>{
        match.turn.phase="attack";
        autoRuleAttackStart(done);
      }));
      break;
    }
    case "attack":{
      const plans=botSlots.slice(0,3).map(slot=>autoRuleBotAttackPlan(p,slot)).filter(Boolean);
      const canRetreat=autoRuleAttackLimit(p)>1&&["back0","back1"].some(slot=>!board[slot].length);
      const alreadyAttacked=stellaStage(p).some(card=>card.orientation===90&&
        stellaStageSlot(board,card).startsWith("front")&&oshiCanMove(card));
      const keepForRetreat=canRetreat&&!alreadyAttacked&&plans.some(plan=>plan.survives&&
        !plan.attacker.gainedAbilities?.includes("frieren-reverse-retreat"));
      const score=plan=>autoRuleBotAttackScore(plan)+personaDirectPriority(p,plan)+lilyBotAttackPriority(p,plan.attacker,plans)-
        (keepForRetreat&&plan.wins&&
        plan.attacker.gainedAbilities?.includes("frieren-reverse-retreat")?11000:0);
      const [plan]=plans.sort((a,b)=>score(b)-score(a));
      if(!plan){recordBotBattleAction("アタック終了",p);encoreAction("enter");break}
      if(plan.wins)autoRuleLog("Botは"+stellaName(plan.target)+"を倒せるフロントを優先");
      if(plan.type==="direct")autoRuleLog("Botは空いている枠からダイレクトを優先");
      if(plan.type==="side")autoRuleLog("Botはサイドで"+stellaName(plan.attacker)+"を残す");
      autoRuleAttack(p,plan.slot,plan.attacker.uid,plan.type,plan.rearSlot);
      break;
    }
    case "encore":{
      if(match.encore.step==="complete"){encoreAction("end");break}
      const candidates=encoreCandidates(p);
      const stockEncore=autoRuleBotEncore(p,candidates);
      const candidate=stockEncore?.target??candidates[0];
      if(!candidate){encoreAction("done");break}
      runRuleOperation(done=>{
        const {zone,card,index}=candidate;
        const handCost=autoRuleEncoreLocked(p,card)?null:autoRuleHandEncoreCards(p,card).find(cost=>!autoRuleBotKeepsCombo(p,cost));
        if(stockEncore){
          const {cost}=stockEncore;
          const paid=board.stock.slice(-cost);
          autoRulePay(p,cost);
          botMove(board,zone,index,"waiting");
          autoRuleCollectWaiting();
          stellaMove(board,"waiting",card,zone).orientation=90;
          recordBotBattleAction(cost+"ストックアンコール・"+stockEncore.reason,p,[card,...paid.filter(entry=>entry.cx)]);
        }else if(handCost)oshiHandEncore(p,zone,card,handCost);
        else botMove(board,zone,index,"waiting");
        match.encorePrivate[p].done.push(card.uid);
        autoRuleAdvanceEncore();
        done();
      });
      break;
    }
    case "end":
      while(board.hand.length>7){
        const index=board.hand.findIndex(card=>!autoRuleBotKeepsCombo(p,card));
        botMove(board,"hand",Math.max(index,0),"waiting");
      }
      finishEndTurn();
      break;
  }
}

function activateBrainstorm(p,source,brainstorm){
  if(!cpkCanActivate(source))return;
  const {stock,restCount,noRest}=brainstorm;
  const board=players[p];
  if(ruleBusy||p!==match.turn.player||match.turn.phase!=="main"||
    !botSlots.some(slot=>board[slot].some(card=>card.uid===source.uid)))return;
  const canRest=noRest||(restCount?brainstormStanding(p).length>=restCount:source.orientation===0);
  if(!source.faceUp||!canRest||board.stock.length<stock){
    const reason=canRest?"ストックが不足しています":restCount?
      "コストでレストするキャラが不足しています":"自身がスタンドしていません";
    autoRuleLog("集中を使えません："+reason);
    updateBoard();
    return;
  }
  selected=null;
  runRuleOperation(done=>resolveBrainstorm(p,source,brainstorm,done));
}
const brainstormStanding=p=>stellaStage(p).filter(card=>sfnCharacter(card)&&card.orientation===0);

function resolveBrainstorm(p,source,brainstorm,done){
  if(brainstorm.paletteColorCount)brainstorm={...brainstorm,reveal:paletteStageColors(p).size+1};
  const {restCount}=brainstorm;
  if(!restCount){finishBrainstorm(p,source,brainstorm,brainstorm.noRest?[]:[source],done);return}
  const candidates=brainstormStanding(p);
  if(candidates.length<restCount){done();return}
  sfnChooseMany(p,"集中のコストでレストするキャラ",candidates,restCount,picks=>{
    if(picks.length!==restCount){done();return}
    finishBrainstorm(p,source,brainstorm,picks,done);
  });
}

function finishBrainstorm(p,source,{stock,reveal,salvage,traits,lookEach,requiredTrigger,extraRecovery,sameOs,lookDiscardEach,onceIfHit,searchEach,searchTrait,sortThenSalvage},resting,done){
  const board=players[p];
  autoRulePay(p,stock);
  for(const card of resting)card.orientation=90;
  const revealed=[],drawn=[];
  const finishActivation=done;
  recordBotBattleAction("集中を使用・ストック−"+stock,p,[source]);
  function finishDraw(n){
    if(!n){
      recordBotBattleAction("集中で"+drawn.length+"枚ドロー",p,!isBotControlled(p)?drawn:[]);
      if(!isBotControlled(p)&&isDeckMirror(match.bot.scenario))showBotRevealResult(botPlayerLabel(p)+"の集中・引いたカード",drawn,done);
      else done();
      return;
    }
    botRevealTop(p,card=>{card.faceUp=true;board.hand.push(card);drawn.push(card)},found=>{
      finishDraw(found?n-1:0);
    },{draw:true});
  }
  function look(remaining){
    if(!remaining||players.some(player=>player.level.length>=4)){done();return}
    autoRuleLookTop(p,lookEach,"集中","カード",()=>true,()=>look(remaining-1));
  }
  function confirm(){
    const hit=revealed.some(card=>card.cx===true);
    done=()=>gbfActives(p,finishActivation,{brainstormHit:hit});
    const max=revealed.filter(card=>card.cx===true&&(!requiredTrigger||botTriggerIcons(p,card).includes(requiredTrigger))).length;
    for(const card of revealed){card.faceUp=true;board.waiting.push(card)}
    recordBotBattleAction("集中・"+revealed.length+"枚公開・CX "+max+"枚",p,revealed);
    autoRuleLog(botPlayerLabel(p)+"・集中で"+revealed.length+"枚、CXが"+max+"枚（"+revealed.map(stellaName).join("、")+"）",false);
    resolveBoardRules(p,()=>{
      const title=botPlayerLabel(p)+"の集中・CX "+max+"枚";
      const afterReveal=next=>isDeckMirror(match.bot.scenario)?showBotRevealResult(title,revealed,next):next();
      if(!max&&cpkIs(source,"41")){
        afterReveal(()=>stellaRevealTop(p,top=>{
          if(top&&(top.cx||stellaLevel(top)<=0)&&stellaStage(p).includes(source))source.orientation=0;
          done();
        }));
        return;
      }
      if(!max){afterReveal(done);return}
      if(personaIs(source,"062")){afterReveal(()=>personaNaviHits(p,max,done));return}
      if(lookDiscardEach){
        function repeat(left){
          if(!left||players.some(player=>player.level.length>=4)){done();return}
          purpleLookPrivate(p,lookDiscardEach,()=>stellaDiscard(p,()=>repeat(left-1)));
        }
        afterReveal(()=>repeat(max));
        return;
      }
      if(sortThenSalvage){
        function repeat(n){
          if(!n||players.some(player=>player.level.length>=4)){done();return}
          sfnSortTop(p,p,sortThenSalvage,()=>stellaChoose(p,"集中で控え室から回収するキャラ",
            board.waiting.filter(card=>sfnCharacter(card)&&traits.some(trait=>matchesPracticeTrait(card,trait))),card=>{
              if(card)stellaMove(board,"waiting",card,"hand");
              repeat(n-1);
            },{optional:true}),{mill:false});
        }
        afterReveal(()=>repeat(max));return;
      }
      if(searchEach){
        function repeat(n){
          const eligible=card=>sfnCharacter(card)&&(!searchTrait||matchesPracticeTrait(card,searchTrait));
          if(n)frierenSearch(p,"山札から加えるキャラ",eligible,()=>repeat(n-1));else done();
        }
        afterReveal(()=>repeat(max));return;
      }
      if(lookEach){afterReveal(()=>look(onceIfHit?1:max));return}
      if(isBotControlled(p)){afterReveal(()=>salvage?resolveBrainstormSalvage(p,max,revealed,done,traits,extraRecovery,sameOs):finishDraw(max));return}
      if(salvage){resolveBrainstormSalvage(p,max,revealed,done,traits,extraRecovery,sameOs);return}
      const body=showResolution("集中・引く枚数を選ぶ（最大"+max+"枚）",revealed,effectChoiceImageUrl);
      for(let n=0;n<=max;n++)deckButton(body,n===0?"引かない":n+"枚引く",()=>{
        closeResolution();
        autoRuleLog(n===0?"集中では引かない":"集中で"+n+"枚ドロー");
        finishDraw(n);
      });
    });
  }
  function flip(){
    if(revealed.length===reveal){confirm();return}
    botRevealTop(p,card=>revealed.push(card),found=>{if(found)flip();else confirm()});
  }
  flip();
}


function resolveBrainstormSalvage(p,max,revealed,done,traits,extraRecovery,sameOs){
  const board=players[p];
  const candidates=board.waiting.filter(card=>sameBotCardNumber(card.id,extraRecovery)||
    (sfnCharacter(card)&&(!sameOs||card.id.startsWith(sameOs+"/"))&&(!traits||traits.some(trait=>matchesPracticeTrait(card,trait)))));
  const limit=Math.min(max,candidates.length);
  if(!limit){
    if(!isBotControlled(p)&&isDeckMirror(match.bot.scenario))showBotRevealResult("集中・回収できるキャラがありません",revealed,done);
    else done();
    return;
  }
  const picks=new Set();
  function finish(){
    const recovered=[];
    for(const uid of picks){
      const index=board.waiting.findIndex(card=>card.uid===uid);
      if(index>=0)recovered.push(botMove(board,"waiting",index,"hand"));
    }
    const entry=recordBotBattleAction("集中で"+recovered.length+"枚を手札に回収",p,recovered);
    if(recovered.length)match.bot.latestRecovery=entry;
    autoRuleLog("集中でキャラ"+recovered.length+"枚を手札へ",false);
    if(isDeckMirror(match.bot.scenario))showBotRevealResult(botPlayerLabel(p)+"の集中・手札に回収",recovered,done);
    else done();
  }
  if(isBotControlled(p)){
    const needsPlay=!autoRuleBotCanDevelop(p);
    const scores=new Map(candidates.map(card=>[card,[
      Number(needsPlay&&autoRuleBotCanDevelop(p,[...board.hand,card])),
      autoRuleBotRecoveryPriority(p,card)
    ]]));
    candidates.sort((a,b)=>scores.get(b)[0]-scores.get(a)[0]||scores.get(b)[1]-scores.get(a)[1]);
    for(const card of candidates.slice(0,limit))picks.add(card.uid);
    finish();return;
  }
  const body=showResolution("集中・控え室からキャラを"+limit+"枚まで手札へ",[]);
  const details=document.createElement("details"),summary=document.createElement("summary");
  details.open=true;
  summary.textContent="公開カード "+revealed.length+"枚（CX "+max+"枚）";
  details.append(summary);
  appendResolutionCards(details,revealed,effectChoiceImageUrl,{zoom:true});
  body.append(details);
  for(const card of candidates){
    const button=effectCardButton(body,card,botCardInfo(card)?.name??card.id,()=>{
      if(picks.has(card.uid))picks.delete(card.uid);
      else if(picks.size<limit)picks.add(card.uid);
      button.setAttribute("aria-pressed",String(picks.has(card.uid)));
      button.style.outline=picks.has(card.uid)?"2px solid #f4cf73":"";
    });
    button.setAttribute("aria-pressed","false");
  }
  deckButton(body,"回収を確定",()=>{closeResolution();finish()});
}
