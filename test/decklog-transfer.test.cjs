const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const html = read("index.html");
const boardScript = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const importScript = read("decklog-import.js");
const matchScript = read("match-state.js");

// Card numbers and counts from the WS official tournament recipe (5856).
const decks = [
  {
    code:"1TK8A8", title:"勇者一行",
    rows:[
      ["SFN/S128-003",4], ["SFN/S128-009",1], ["SFN/S136-012",1], ["SFN/S128-017",4],
      ["SFN/S108-T04",4], ["SFN/S136-001",3], ["SFN/S136-005",3], ["SFN/S136-002",2],
      ["SFN/S136-006",4], ["SFN/S136-065",1], ["SFN/S136-076",3], ["SFN/S108-T13",4],
      ["SFN/S136-078",4], ["SFN/S128-021",4], ["SFN/S108-T09",4], ["SFN/S128-022",4]
    ]
  },
  {
    code:"U14QG", title:"Hey！カロリークイーン",
    rows:[
      ["IMC/WE51-40",1], ["IMC/WE51-42",4], ["IMC/WE51-43",1], ["IMC/WE51-39",4],
      ["IMC/WE51-38",1], ["IMC/WE51-37",1], ["IMC/WE51-61",1], ["IMC/W115-059",4],
      ["IMC/WE51-34",3], ["IMC/WE51-03",4], ["IMC/W115-067",1], ["IMC/WE51-17",2],
      ["IMC/W115-T09",1], ["IMC/W115-017",1], ["IMC/WE51-E11S",1], ["IMC/WE51-48",2],
      ["IMC/W115-T31",2], ["IMC/WE51-51",4], ["IMC/WE51-44",4], ["IMC/W43-076",4],
      ["IMC/WE51-45",4]
    ]
  },
]
  .map(({code,title,rows}) => ({code,title,list:rows.map(([card_number,num],index)=>({card_number,num,cx:index>=rows.length-2}))}));
const [frieren, idol] = decks;
const legalFrieren={...frieren,list:frieren.list.map(card=>card.card_number==="SFN/S136-006"?{...card,num:1}:card)
  .concat({card_number:"SFN/S136-004",num:3,cx:false})};
const legalIdol={...idol,list:idol.list.filter(card=>!["IMC/W115-059","IMC/W115-T31"].includes(card.card_number))
  .map(card=>["IMC/WE51-40","IMC/WE51-43"].includes(card.card_number)?{...card,num:4}:card)};

const fragment = deck => "#decklog=" + encodeURIComponent(JSON.stringify(deck));
const key = p => "ws-manual-deck-v1-p" + p;

function launch(hash = "", storage = new Map(), replaceState = null, randomValue = 100, failingKey = null, botFixture = false) {
  const handlers = new Map();
  const settle = () => new Promise(resolve=>setImmediate(resolve));
  let randomCalls = 0;
  let allowConfirmation = true;
  let blockedWrite=failingKey;
  const element = () => ({
    value:"", isConnected:true, textContent:"", children:[], style:{setProperty(){}}, dataset:{}, classList:{add(){},remove(){}},
    append(...children){ this.children.push(...children); }, prepend(...children){ this.children.unshift(...children); },
    replaceChildren(...children){ this.children = children; },
    attributes:{}, setAttribute(name,value){this.attributes[name]=String(value)},
    getAttribute(name){return this.attributes[name]??null}, insertBefore(){}, after(){}, addEventListener(){}, scrollIntoView(){}, querySelector(){ return null; },
    showModal(){ this.open = true; }, close(){ this.open = false; }
  });
  const elements = new Map(Array.from(html.matchAll(/ id="([^"]+)"/g), ([,id]) => [id,element()]));
  elements.get("applyDeck").disabled = true;
  const location = {hash,pathname:"/ws-manual-board/",search:""};
  const context = vm.createContext({
    document:{getElementById:id=>elements.get(id),createElement:element,createTextNode:text=>({textContent:text})},
    structuredClone,
    location, setTimeout, clearTimeout, prompt:(_,title)=>title,
    window:{
      history:{replaceState:replaceState ?? (()=>{location.hash = "";})},
      addEventListener:(type,callback)=>handlers.set(type,callback),
      scrollTo(){}
    },
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{if(k===blockedWrite)throw Error("quota");storage.set(k,v)},removeItem:k=>storage.delete(k)},
    crypto:{getRandomValues(buffer){ randomCalls++; buffer[0] = randomValue; return buffer; }},
    confirm:()=>allowConfirmation, console:{warn(){}}
  });
  vm.runInContext(read("card-images.js"),context);
  vm.runInContext(boardScript,context);
  vm.runInContext(matchScript,context);
  vm.runInContext(read("card-catalog.js"),context);
  vm.runInContext(read("deck-restrictions.js"),context);
  if(botFixture){
    vm.runInContext(read("effects/engine.js"),context);
    vm.runInContext(read("card-data/load.js"),context);
    context.fetch=async url=>({ok:true,text:async()=>read(url)});
  }
  vm.runInContext(read("auto-rules.js"),context);
  vm.runInContext(read("stella-effects.js"),context);
  vm.runInContext(read("persona-effects.js"),context);
  vm.runInContext(read("frieren-effects.js"),context);
  vm.runInContext(read("frieren-expansion.js"),context);
  vm.runInContext(read("oshi-effects.js"),context);
  vm.runInContext(read("sby-effects.js"),context);
  vm.runInContext(read("lily-effects.js"),context);
  vm.runInContext(read("navel-effects.js"),context);
  vm.runInContext(read("palette-effects.js"),context);
  vm.runInContext(read("purple-effects.js"),context);
  vm.runInContext(read("sakura-effects.js"),context);
  vm.runInContext(read("prd-effects.js"),context);
  vm.runInContext(read("thp-effects.js"),context);
  vm.runInContext(read("mjs-effects.js"),context);
  vm.runInContext(read("cpk-effects.js"),context);
  vm.runInContext(read("rrg-effects.js"),context);
  vm.runInContext(read("azl-effects.js"),context);
  vm.runInContext(read("azl-rare-effects.js"),context);
  vm.runInContext(read("gbf-effects.js"),context);
  vm.runInContext(read("bot-match.js"),context);
  vm.runInContext(read("bot-deck-editor.js"),context);
  vm.runInContext(importScript,context);
  return {
    get:id=>elements.get(id), location, storage, settle,
    navigate(nextHash){ location.hash = nextHash; handlers.get("hashchange")?.(); },
    apply(p){ elements.get("side").onchange({target:{value:p}}); elements.get("applyDeck").onclick(); },
    click:id=>elements.get(id).onclick(),
    counts:p=>{
      const id=storage.get("ws-manual-deck-selected-v1-p"+p);
      const item=JSON.parse(storage.get(libraryKey)).find(entry=>entry.id===id);
      return expected(item.deck);
    },
    select(p,id){
      elements.get("side").onchange({target:{value:p}});
      elements.get("savedDeckSelect").value=id;
      elements.get("savedDeckSelect").onchange();
    },
    blockWrite:key=>{blockedWrite=key;},
    run:code=>vm.runInContext(code,context),
    confirm:value=>{allowConfirmation=value;},
    randomCalls:()=>randomCalls
  };
}

function startBattle(page) {
  page.click("startBattle");
  page.click("confirmMulligan");
  page.click("confirmMulligan");
}

function checkPreview(page,deck) {
  const [title,rows] = page.get("deckPreview").children;
  assert.equal(title?.textContent, deck.title+" / "+deck.list.length+"種類 / 50枚");
  assert.deepEqual(rows.children.map(row=>row.textContent), deck.list.map(row=>row.card_number+" × "+row.num));
  assert.equal(page.get("applyDeck").disabled,false);
  assert.equal(page.get("deckCode").value,"");
  assert.equal(page.get("registrationPanel").hidden,false);
}
const libraryKey = "ws-manual-deck-library-v1";
const expected = deck => Object.fromEntries(deck.list.map(row=>[row.card_number,row.num]));

test("initial transfer, same-tab transfer with a saved deck, and restored decks", async () => {
  const page = launch(fragment(frieren));
  await page.settle();
  checkPreview(page,frieren);
  assert.equal(page.location.hash,"");
  page.apply(0);
  assert.equal(page.storage.has("ws-manual-deck-selected-v1-p0"),false);
  page.select(0,JSON.parse(page.storage.get(libraryKey))[0].id);
  assert.deepEqual(page.counts(0),expected(frieren));
  page.navigate(fragment(idol));
  await page.settle();
  checkPreview(page,idol);
  assert.match(page.get("savedDeckStatus").textContent,/勇者一行/);
  assert.deepEqual(page.counts(0),expected(frieren));
  page.apply(1);
  page.select(1,JSON.parse(page.storage.get(libraryKey)).at(-1).id);
  assert.deepEqual(page.counts(1),expected(idol));
  const reopened = launch("",page.storage);
  assert.deepEqual(reopened.counts(0),expected(frieren));
  assert.deepEqual(reopened.counts(1),expected(idol));
});

test("legacy saved data and numeric-string quantities are accepted", async () => {
  const storage = new Map([[key(0),JSON.stringify({title:frieren.title,cards:frieren.list.map(row=>({id:row.card_number,num:row.num}))})]]);
  const page = launch(fragment({...idol,list:idol.list.map(row=>({...row,num:String(row.num)}))}),storage);
  await page.settle();
  checkPreview(page,idol);
  page.apply(1);
  page.select(1,JSON.parse(page.storage.get(libraryKey)).at(-1).id);
  page.click("startBattle");
  assert.deepEqual(snapshot(page).decks[0].cards, frieren.list.map(row=>({id:row.card_number,num:row.num,cx:null})));
});

test("malformed or invalid transfers clear the previous preview and explain the error", () => {
  const page = launch(fragment(frieren));
  for (const [hash,error] of [
    ["#decklog=%7B",/JSONが不正/],
    ["#decklog=%XY",/URLエンコードが不正/],
    ["#decklog=",/空です/],
    [fragment({...frieren,list:frieren.list.slice(1)}),/46枚です/],
    [fragment({...frieren,list:[null]}),/カード番号または採用枚数が不正/]
  ]) {
    page.navigate(hash);
    assert.equal(page.get("applyDeck").disabled,true);
    assert.equal(page.get("deckPreview").children.length,0);
    assert.match(page.get("deckTransferStatus").textContent,error);
  }
});

test("a browser history error does not block receiving a deck", async () => {
  const page = launch(fragment(frieren),new Map(),()=>{throw Error("history unavailable");});
  await page.settle();
  checkPreview(page,frieren);
});

const matchKey = "ws-manual-match-v1";
const deckStorage = () => new Map([[key(0),JSON.stringify(frieren)],[key(1),JSON.stringify(idol)]]);
const snapshot = page => JSON.parse(page.storage.get(matchKey));

test("start deals five once, then reload restores every zone, order, flags and player without randomness", () => {
  const page = launch("",deckStorage());
  startBattle(page);
  const initial = snapshot(page);
  assert.equal(initial.openingHandDealt,true);
  assert.deepEqual(initial.players.map(p=>[p.deck.length,p.hand.length]),[[45,5],[45,5]]);
  assert.equal(page.randomCalls(),187);
  startBattle(page);
  assert.deepEqual(snapshot(page),initial);
  page.run('move(0,"hand",0,"front0"); move(0,"hand",0,"stock"); move(0,"hand",0,"cx")');
  page.run('pullDeck(side,1,"hand")');
  page.click("shuffle");
  page.run("players[side].deck.slice(-7).forEach(card=>card.cx=false)");
  for(let i=0;i<7;i++){
    page.run("runDamage(side,1)");
    action(page,"キャンセルなしとしてクロック");
  }
  page.run("checkMandatoryLevel()");
  page.get("dialogBody").children[2].onclick();
  page.get("battleSide").onchange({target:{value:"1"}});
  page.run('pullDeck(side,1,"hand")');
  page.run('players[0].front0[0].orientation=90; updateBoard()');
  const before = snapshot(page);
  assert.equal(before.players[0].level.length,1);
  assert.equal(before.players[0].waiting.length,6);
  assert.equal(before.players[0].front0[0].orientation,90);
  assert.equal(before.players[0].stock[0].faceUp,false);
  const reopened = launch("",page.storage,null,101);
  assert.equal(reopened.randomCalls(),0);
  assert.equal(reopened.get("battleScreen").hidden,false);
  assert.equal(reopened.get("battleSide").value,"1");
  assert.match(reopened.get("firstPlayerResult").textContent,/先攻：プレイヤー1/);
  assert.equal(reopened.run("JSON.stringify(players)"),JSON.stringify(before.players));
  assert.deepEqual(snapshot(reopened),before);
});

test("deck inspection is read-only and a new transfer cannot leave or replace an active match", async () => {
  const page = launch("",deckStorage());
  startBattle(page);
  page.run('pullDeck(side,1,"hand")');
  const before = snapshot(page);
  page.click("viewDecks");
  assert.equal(page.get("dialog").open,true);
  const [title,rows,otherTitle] = page.get("dialogBody").children;
  assert.match(title.textContent,/勇者一行｜合計50枚/);
  assert.equal(otherTitle,undefined);
  assert.equal(rows.children.length,16);
  assert.ok(rows.children.some(row=>row.children[0].alt==="旅立ちのきっかけ ヒンメル" && row.children[1].textContent===" ×4"));
  assert.equal(page.get("backToSetup"),undefined);
  page.click("close");
  assert.equal(page.get("dialog").open,false);
  const incoming=fragment({...idol,title:"次の対戦用"});
  page.navigate(incoming);
  assert.equal(page.location.hash,incoming);
  assert.equal(page.get("setupScreen").hidden,true);
  page.click("applyDeck");
  page.click("clearSavedDeck");
  assert.deepEqual(snapshot(page),before);
  assert.deepEqual(page.counts(0),expected(frieren));
  page.click("leaveBattle");
  page.click("nextBattle");
  await page.settle();
  assert.match(page.get("deckPreview").children[0].textContent,/次の対戦用/);
});

test("cancel preserves the game, surrender restores the winner, and next match starts fresh", () => {
  const page = launch("",deckStorage());
  startBattle(page);
  const initial = snapshot(page);
  page.get("battleSide").onchange({target:{value:"1"}});
  page.run('pullDeck(side,1,"hand")');
  const before = snapshot(page);
  page.confirm(false);
  page.click("surrender");
  page.click("leaveBattle");
  assert.deepEqual(snapshot(page),before);
  page.confirm(true);
  page.click("surrender");
  assert.deepEqual(snapshot(page).result,{reason:"surrender",winner:0});
  const reopened = launch("",page.storage,null,101);
  assert.match(reopened.get("battleResult").textContent,/勝者：プレイヤー1/);
  assert.equal(reopened.get("resultScreen").hidden,false);
  assert.equal(reopened.randomCalls(),0);
  reopened.click("nextBattle");
  assert.equal(reopened.storage.has(matchKey),false);
  assert.equal(reopened.get("setupScreen").hidden,false);
  assert.deepEqual(reopened.counts(0),expected(frieren));
  assert.deepEqual(reopened.counts(1),expected(idol));
  startBattle(reopened);
  const next = snapshot(reopened);
  assert.equal(reopened.randomCalls(),187);
  assert.notEqual(next.firstPlayer,initial.firstPlayer);
  assert.notDeepEqual(next.players[0].deck,initial.players[0].deck);
  for(const player of next.players) {
    assert.equal(player.hand.length,5);
    assert.equal(player.deck.length,45);
    for(const [zone,cards] of Object.entries(player)) {
      if(zone!=="deck"&&zone!=="hand") assert.equal(cards.length,0);
    }
  }
  reopened.click("leaveBattle");
  assert.deepEqual(snapshot(reopened).result,{reason:"left",winner:null});
  assert.match(reopened.get("battleResult").textContent,/勝敗はありません/);
});

test("corrupt snapshots recover to setup and saved deck registration remains available", () => {
  const page = launch("",deckStorage());
  startBattle(page);
  const broken = snapshot(page);
  broken.players[0].deck[0] = broken.players[0].deck[1];
  for (const raw of ["{",JSON.stringify(broken)]) {
    page.storage.set(matchKey,raw);
    const reopened = launch("",page.storage);
    assert.equal(reopened.get("setupScreen").hidden,false);
    assert.equal(reopened.storage.has(matchKey),false);
    assert.match(reopened.get("storageWarning").textContent,/復元できなかった/);
    assert.deepEqual(reopened.counts(0),expected(frieren));
    startBattle(reopened);
    assert.equal(snapshot(reopened).phase,"active");
  }
  const unregistered = launch();
  unregistered.click("startBattle");
  assert.match(unregistered.get("setupNotice").textContent,/プレイヤー1の使用デッキを選択/);
  assert.equal(unregistered.randomCalls(),0);
});

function ruleGame(deck,clock,waiting,cx=false){
  const page=launch("",deckStorage());
  startBattle(page);
  page.run(`{
    const b=players[0], cards=[...b.deck,...b.hand];
    side=0;
    b.deck=cards.splice(0,${deck});
    b.clock=cards.splice(0,${clock});
    b.waiting=cards.splice(0,${waiting});
    b.hand=cards;
    for(const card of b.deck)card.cx=false;
    if(b.deck.length)b.deck.at(-1).cx=${cx};
    saveMatchProgress();
  }`);
  return page;
}
const state=page=>JSON.parse(page.run("JSON.stringify(players[0])"));
const panel=page=>page.get("dialogBody").children;
const action=(page,label)=>{
  const button=panel(page).find(item=>item.textContent===label);
  assert.ok(button,label);
  button.onclick();
};
const chooseLevel=page=>{
  assert.match(page.get("dialogTitle").textContent,/強制レベルアップ/);
  panel(page)[1].onclick();
};

test("refresh only moves one point to clock",()=>{
  const page=ruleGame(0,0,4);
  page.run("checkMandatoryLevel()");
  assert.deepEqual([state(page).deck.length,state(page).clock.length,state(page).waiting.length],[3,1,0]);
});

test("level-up only, with eight clock cards",()=>{
  const page=ruleGame(3,8,1);
  const latest=state(page).clock.at(-1).uid;
  page.run("checkMandatoryLevel()");
  chooseLevel(page);
  assert.deepEqual(state(page).clock.map(c=>c.uid),[latest]);
  assert.equal(state(page).waiting.length,7);
  assert.equal(state(page).level.length,1);
});

for(const refreshFirst of [true,false]){
  test("simultaneous rules: "+(refreshFirst?"refresh first":"level first"),()=>{
    const page=ruleGame(1,6,3);
    const before=state(page);
    page.run('pullDeck(0,1,"clock")');
    assert.match(page.get("dialogTitle").textContent,/順番を選択/);
    assert.equal(state(page).deck.length,0);
    page.click("close");
    page.run("checkMandatoryLevel()");
    assert.equal(page.get("dialog").open,true);
    panel(page)[refreshFirst?0:1].onclick();
    assert.equal(state(page).deck.length,refreshFirst?3:0);
    assert.equal(state(page).clock.length,7);
    chooseLevel(page);
    const board=state(page);
    assert.equal(board.level.length,1);
    assert.equal(board.deck.length,refreshFirst?2:8);
    assert.equal(board.waiting.length,refreshFirst?6:0);
    if(refreshFirst)assert.ok(before.waiting.some(c=>c.uid===board.clock[0].uid));
    else assert.ok(board.deck.concat(board.clock).some(c=>c.uid===before.clock[1].uid));
  });
}

for(const cancelled of [false,true]){
  test("damage refresh keeps revealed cards outside the refresh pool; CX="+cancelled,()=>{
    const page=ruleGame(1,0,4,cancelled);
    const first=state(page).deck[0].uid;
    page.run("runDamage(0,2)");
    assert.match(panel(page)[0].textContent,/1 \/ 2/);
    if(!cancelled)action(page,"次のカードを公開");
    action(page,cancelled?"キャンセルとして控え室":"キャンセルなしとしてクロック");
    const board=state(page);
    assert.equal(board.deck.length,cancelled?3:2);
    assert.equal(board.clock.length,cancelled?1:3);
    assert.equal(board.waiting.length,cancelled?1:0);
    assert.ok((cancelled?board.waiting:board.clock).some(c=>c.uid===first));
    assert.ok(!board.deck.some(c=>c.uid===first));
  });
}

test("the point is applied before its own level-up; a one-card refresh settles",()=>{
  const single=ruleGame(0,0,1);
  single.run("checkMandatoryLevel()");
  assert.equal(state(single).deck.length,0);
  assert.equal(state(single).clock.length,1);
  assert.equal(single.run("ruleBusy"),false);
  const chained=ruleGame(0,6,1);
  chained.run("checkMandatoryLevel()");
  assert.equal(state(chained).clock.length,7);
  chooseLevel(chained);
  assert.equal(state(chained).deck.length,5);
  assert.equal(state(chained).clock.length,1);
  assert.equal(chained.run("ruleBusy"),false);
});

test("multiple level-ups precede the point without duplicate choice dialogs",()=>{
  const page=ruleGame(0,15,4);
  page.run("checkMandatoryLevel()");
  panel(page)[0].onclick();
  chooseLevel(page);
  assert.equal(state(page).clock.length,8);
  chooseLevel(page);
  assert.equal(state(page).clock.length,2);
  assert.equal(state(page).deck.length,3);
  assert.equal(state(page).level.length,2);
});

test("temporary deck checks and bottom movement use the same resolution",()=>{
  const page=ruleGame(1,6,3);
  page.run('openDeckTemporary(0,"inspect",1,true)');
  assert.equal(state(page).deck.length,0);
  assert.equal(snapshot(page).players[0].deck.length,1);
  panel(page).at(-2).value="original";
  panel(page).at(-1).onclick();
  assert.equal(state(page).deck.length,1);
  page.run('pullDeck(0,1,"clock",true,true)');
  assert.match(page.get("dialogTitle").textContent,/順番を選択/);
  panel(page)[1].onclick();
  chooseLevel(page);
  assert.equal(state(page).deck.length,8);
});

test("draw and brainstorm-style multi-card move resume after refresh",()=>{
  const draw=ruleGame(1,0,4);
  const before=state(draw);
  draw.run('pullDeck(0,2,"hand")');
  assert.equal(state(draw).hand.length,before.hand.length+2);
  assert.equal(state(draw).clock.length,1);
  const mill=ruleGame(1,0,3);
  mill.run('pullDeck(0,2,"waiting")');
  assert.equal(state(mill).deck.length,2);
  assert.equal(state(mill).clock.length,1);
  assert.equal(state(mill).waiting.length,1);
});

test("failed migration keeps legacy decks; successful retry does not duplicate them",()=>{
  const storage=deckStorage();
  const page=launch("",storage,null,100,libraryKey);
  assert.match(page.get("setupNotice").textContent,/移行を完了できません/);
  assert.ok(storage.has(key(0)) && storage.has(key(1)));
  launch("",storage);
  assert.equal(JSON.parse(storage.get(libraryKey)).length,2);
  launch("",storage);
  assert.equal(JSON.parse(storage.get(libraryKey)).length,2);
});

test("deletion clears both references to the same deck and keeps other decks",()=>{
  const page=launch("",deckStorage());
  page.select(0,"legacy-1");
  page.select(1,"legacy-1");
  page.click("clearSavedDeck");
  assert.deepEqual(JSON.parse(page.storage.get(libraryKey)).map(item=>item.id),["legacy-0"]);
  for(const p of [0,1])assert.equal(page.storage.has("ws-manual-deck-selected-v1-p"+p),false);
  page.click("startBattle");
  assert.match(page.get("setupNotice").textContent,/使用デッキを選択/);
  page.select(0,"legacy-0");
  page.select(1,"legacy-0");
  startBattle(page);
  assert.deepEqual(snapshot(page).decks.map(deck=>deck.title),[frieren.title,frieren.title]);
});

test("corrupt library is reported and not overwritten by a new registration",async()=>{
  const page=launch(fragment(frieren),new Map([[libraryKey,"{"]]));
  await page.settle();
  assert.match(page.get("savedDeckStatus").textContent,/読み込めません/);
  page.click("applyDeck");
  assert.equal(page.storage.get(libraryKey),"{");
  assert.match(page.get("setupNotice").textContent,/保存できません/);
});

test("occupied stage rejects a move; stage movement and reload retain markers",()=>{
  const page=launch("",deckStorage());
  startBattle(page);
  page.run('manualTransfer(0,"hand",0,"front0"); manualTransfer(0,"hand",0,"front1")');
  const before=state(page);
  assert.equal(page.run('manualTransfer(0,"hand",0,"front0")'),false);
  assert.deepEqual(state(page),before);
  page.run('const materials=[players[0].hand.shift()]; moveTemporary(0,materials,0,"marker","top","front0","up"); manualTransfer(0,"front0",0,"back0")');
  const marked=state(page);
  const reopened=launch("",page.storage);
  assert.deepEqual(state(reopened),marked);
  reopened.run('manualTransfer(0,"back0",0,"memory")');
  assert.equal(state(reopened).waiting.at(-1).uid,marked.back0[0].markers[0].card.uid);
  assert.equal(state(reopened).waiting.at(-1).faceUp,true);
});

test("draw confirmation survives reload and draws exactly once",()=>{
  const page=launch("",deckStorage());
  startBattle(page);
  page.click("nextPhase");
  const reopened=launch("",page.storage);
  assert.match(reopened.get("dialogTitle").textContent,/ドロー前/);
  assert.equal(reopened.get("nextPhase").disabled,true);
  panel(reopened).find(button=>button.textContent==="確認完了・通常ドロー").onclick();
  assert.equal(state(reopened).hand.length,6);
  const again=launch("",page.storage);
  assert.equal(state(again).hand.length,6);
  assert.equal(again.get("nextPhase").disabled,false);
});

test("an individual clock card keeps the remaining order across every manual destination and reload",()=>{
  for(const [zone,position] of [
    ["hand","top"],["deck","top"],["deck","bottom"],["waiting","top"],
    ["stock","top"],["stock","bottom"],["memory","top"],["front1","top"],
    ["level","top"],["cx","top"],["marker","top"]
  ]){
    const page=launch("",deckStorage());
    startBattle(page);
    page.run('manualTransfer(0,"hand",0,"front0"); takeTop(0,"deck","clock",3);');
    const before=state(page);
    const chosen=before.clock[1];
    page.run('manualDestination(0,"clock",1)');
    assert.equal(page.get("dialog").open,true);
    const [destination,where,target,face]=panel(page);
    destination.value=zone;where.value=position;target.value="front0";face.value="up";
    panel(page).at(-1).onclick();
    const after=state(page);
    assert.deepEqual(after.clock,[before.clock[0],before.clock[2]],zone);
    const moved=zone==="marker"?after.front0[0].markers[0].card
      :position==="bottom"?after[zone][0]:after[zone].at(-1);
    assert.equal(moved.uid,chosen.uid,zone);
    assert.equal(after.clock.some(card=>card.uid===chosen.uid),false,zone);
    assert.deepEqual(snapshot(page).players[0],after,zone);
    assert.deepEqual(state(launch("",page.storage)),after,zone);
  }
});

test("clock cancellation, blocked destinations and stale selection preserve the board",()=>{
  const page=launch("",deckStorage());
  startBattle(page);
  page.run('manualTransfer(0,"hand",0,"front0"); takeTop(0,"deck","clock",1);');
  const before=state(page);
  const saved=snapshot(page);
  page.run('manualDestination(0,"clock",0)');
  panel(page)[0].value="front0";
  panel(page).at(-1).onclick();
  assert.match(panel(page).at(-2).textContent,/埋まっています/);
  assert.deepEqual(state(page),before);
  panel(page)[0].value="marker";
  panel(page)[2].value="front1";
  panel(page).at(-1).onclick();
  assert.match(panel(page).at(-2).textContent,/マーカーの配置先/);
  assert.deepEqual(state(page),before);
  page.get("close").onclick();
  assert.deepEqual(snapshot(page),saved);

  page.run('manualDestination(0,"clock",0); players[0].clock[0]={...players[0].clock[0]};');
  panel(page)[0].value="hand";
  panel(page).at(-1).onclick();
  assert.match(panel(page).at(-2).textContent,/選び直して/);
  assert.deepEqual(state(page),before);
  page.get("close").onclick();
  page.run('manualDestination(0,"clock",0)');
  panel(page)[0].value="waiting";
  panel(page).at(-1).onclick();
  assert.equal(state(page).clock.length,0);
  assert.equal(state(page).waiting.at(-1).uid,before.clock[0].uid);
});

test("auto attack rests a selected character, shows exactly one trigger, and stocks that copy on confirmation",()=>{
  const page=ruleGame(4,0,2);
  page.run('move(0,"hand",0,"front0"); match.turn.phase="main"; match.turn.player=0; zoneClick(0,"front0")');
  assert.equal(page.get("autoAttack").hidden,true);
  page.run('match.turn.phase="attack"; renderTurnControls()');
  assert.equal(page.get("autoAttack").hidden,false);
  const before=state(page),trigger=before.deck.at(-1);
  page.click("autoAttack");
  assert.equal(state(page).front0[0].orientation,90);
  assert.equal(page.get("dialogTitle").textContent,"トリガーチェック・解決領域");
  assert.ok(panel(page)[1].children[0].children.some(el=>el.textContent==="1．"+trigger.id));
  assert.deepEqual(state(page).deck,before.deck.slice(0,-1));
  assert.deepEqual(state(page).stock,before.stock);
  action(page,"ストックに置く");
  assert.equal(state(page).stock.at(-1).uid,trigger.uid);
  assert.equal(state(page).stock.at(-1).faceUp,false);
  assert.equal(state(page).deck.length,before.deck.length-1);
  assert.equal(page.run("side"),1);
  assert.equal(page.get("battleSide").value,"1");
  assert.equal(page.run("match.attackExchange.stage"),"counter");
  assert.equal(page.get("nextPhase").disabled,true);
  page.click("attackExchange");
  action(page,"カウンターなし");
  assert.equal(page.run("side"),0);
  page.click("attackExchange");
  panel(page)[0].value="2";
  action(page,"ダメージ枚数を確定");
  assert.equal(page.run("match.attackExchange.count"),2);
  page.run("players[1].deck.slice(-2).forEach(card=>card.cx=false)");
  page.click("attackExchange");
  action(page,"次のカードを公開");
  action(page,"キャンセルなしとしてクロック");
  assert.equal(page.run("players[1].clock.length"),2);
  assert.equal(page.run("match.attackExchange"),null);
  assert.equal(page.run("side"),0);
});

test("last deck card remains in trigger resolution through refresh and is then stocked",()=>{
  const page=ruleGame(1,0,4);
  page.run('move(0,"hand",0,"front0"); match.turn.phase="attack"; match.turn.player=0; zoneClick(0,"front0")');
  const uid=state(page).deck[0].uid;
  page.click("autoAttack");
  action(page,"ストックに置く");
  const board=state(page);
  assert.equal(board.stock.at(-1).uid,uid);
  assert.equal(board.deck.length,3);
  assert.ok(!board.deck.some(card=>card.uid===uid));
  assert.equal(board.clock.length,1);
});

test("effect damage checks one card at a time, with ordered clock placement",()=>{
  const page=ruleGame(5,0,1);
  const expected=state(page).deck.slice(-3).reverse().map(card=>card.uid);
  page.run('match.turn.phase="main"; runDamage(0,3)');
  assert.equal(state(page).deck.length,4);
  assert.equal(state(page).clock.length,0);
  action(page,"次のカードを公開");
  assert.equal(state(page).deck.length,3);
  action(page,"次のカードを公開");
  assert.equal(state(page).clock.length,0);
  action(page,"キャンセルなしとしてクロック");
  assert.deepEqual(state(page).clock.map(card=>card.uid),expected);
});

test("an unclassified reveal can be continued or manually cancelled",()=>{
  for(const resume of [true,false]){
    const page=ruleGame(4,0,2);
    page.run("delete players[0].deck.at(-1).cx; runDamage(0,2)");
    assert.match(page.get("dialogTitle").textContent,/CX判定未登録/);
    if(resume)action(page,"次のカードを公開");
    action(page,resume?"キャンセルなしとしてクロック":"キャンセルとして控え室");
    assert.equal(state(page).clock.length,resume?2:0);
    assert.equal(state(page).waiting.length,resume?2:3);
  }
});

test("trigger resolution keeps both checks queued and separates private look from the reveal",()=>{
  const page=ruleGame(9,0,2);
  page.run('move(0,"hand",0,"front0"); match.turn.phase="attack"; match.turn.player=0; zoneClick(0,"front0")');
  const ordered=state(page).deck.slice().reverse();
  const [first,second,lookFirst,lookSecond,draw,stock]=ordered;
  page.click("autoAttack");
  action(page,"追加トリガーチェック");
  assert.equal(panel(page)[1].children.length,2);
  action(page,"控え室に置き、山札の上から2枚を見る");
  assert.match(page.get("dialogTitle").textContent,/自分だけ/);
  action(page,"2．"+lookSecond.id+"を手札へ");
  assert.equal(state(page).waiting.at(-1).uid,first.uid);
  assert.equal(state(page).hand.at(-1).uid,lookSecond.uid);
  assert.equal(state(page).stock.at(-1).uid,lookFirst.uid);
  action(page,"山札の上から1枚を手札に加える");
  action(page,"山札の上から1枚をストックに置く");
  assert.equal(state(page).hand.at(-1).uid,draw.uid);
  assert.equal(state(page).stock.at(-1).uid,stock.uid);
  assert.equal(page.run("!!match.attackExchange"),false);
  action(page,"手札に加えて、山札の上から1枚をストック");
  assert.equal(state(page).hand.at(-1).uid,second.uid);
  assert.equal(state(page).stock.at(-1).uid,ordered[6].uid);
  assert.equal(page.run("match.attackExchange.stage"),"counter");
});

test("counter discards only the selected hand card, pays stock and waits for manual effect completion",()=>{
  const page=ruleGame(4,0,2);
  page.run(`{
    const board=players[1];
    board.stock.push(board.deck.pop(),board.deck.pop());
    move(0,"hand",0,"front0");
    match.turn.phase="attack"; match.turn.player=0;
    zoneClick(0,"front0");
  }`);
  page.click("autoAttack");
  action(page,"ストックに置く");
  page.click("attackExchange");
  const hand=panel(page)[0],cost=panel(page)[1];
  const uid=page.run("players[1].hand[1].uid");
  const paid=page.run("players[1].stock.at(-1).uid");
  hand.value=uid;hand.onchange();cost.value="1";
  action(page,"カウンターを使う");
  assert.equal(page.run("players[1].waiting.at(-2).uid"),uid);
  assert.equal(page.run("players[1].waiting.at(-1).uid"),paid);
  assert.equal(page.run("players[1].stock.length"),1);
  assert.equal(page.run("match.attackExchange.stage"),"counter_effect");
  assert.equal(page.run("side"),1);
  page.click("attackExchange");
  action(page,"効果の処理を確定");
  assert.equal(page.run("match.attackExchange.stage"),"damage_input");
  page.click("attackExchange");
  panel(page)[0].value="0";
  action(page,"ダメージ枚数を確定");
  assert.equal(page.run("match.attackExchange"),null);
  assert.equal(page.run("players[1].clock.length"),0);
});

function startEncore(page){
  page.run('side=0; match.turn={player:0,phase:"attack",number:1}; renderTurnControls()');
  page.click("nextPhase");
  assert.match(page.get("encoreStatus").textContent,/ターンプレイヤー.*開始時/);
  assert.equal(page.get("nextPhase").disabled,true);
  page.click("encoreAction");
  assert.match(page.get("encoreStatus").textContent,/非ターンプレイヤー.*開始時/);
  page.click("encoreAction");
  assert.equal(page.run("match.encore.step"),"choose");
  assert.equal(page.run("side"),0);
}

test("encore requires two start confirmations, pays three stock and waits for each card",()=>{
  const page=ruleGame(8,0,1);
  page.run(`{
    const b=players[0];
    for(const zone of ["front0","front1"]){
      move(0,"hand",0,zone);
      b[zone][0].orientation=180;
    }
    b.stock.push(...b.deck.splice(0,3));
  }`);
  startEncore(page);
  const before=state(page);
  page.click("encoreAction");
  assert.equal(panel(page)[0].children.length,2);
  panel(page)[0].children[1].onclick();
  action(page,"3ストック");
  assert.equal(state(page).front1[0].orientation,90);
  assert.equal(state(page).front0[0].orientation,180);
  assert.equal(state(page).stock.length,0);
  assert.deepEqual(state(page).waiting.slice(-3).map(c=>c.uid),before.stock.map(c=>c.uid).reverse());
  assert.equal(page.get("dialog").open,false);
  assert.equal(page.get("encoreAction").textContent,"次のキャラへ");
  page.run(`{
    move(0,"hand",0,"back0");
    players[0].back0[0].orientation=180;
    players[0].front1[0].orientation=180;
    updateBoard();
  }`);
  page.click("encoreAction");
  assert.equal(page.get("dialog").open,false);
  page.click("encoreAction");
  assert.equal(panel(page)[0].children.length,2);
  panel(page)[0].children[0].onclick();
  assert.equal(panel(page).find(b=>b.textContent==="3ストック").disabled,true);
  action(page,"アンコールしない");
  assert.equal(state(page).front0.length,0);
  assert.equal(state(page).waiting.at(-1).uid,before.front0[0].uid);
});

test("encore paid by hand requires explicit confirmation, and other costs allow manual board changes",()=>{
  const page=ruleGame(8,0,1);
  page.run(`{
    for(const zone of ["front0","front1"]){
      move(0,"hand",0,zone);
      players[0][zone][0].orientation=180;
    }
  }`);
  startEncore(page);
  page.run('zoneClick(0,"front0")');
  page.click("encoreAction");
  action(page,"手札1枚を選ぶ");
  const pay=panel(page).find(b=>b.textContent==="選んだ手札を控え室へ");
  const hand=state(page).hand[1].uid;
  assert.equal(pay.disabled,true);
  panel(page)[0].children[1].onclick();
  assert.equal(pay.disabled,false);
  pay.onclick();
  assert.equal(state(page).waiting.at(-1).uid,hand);
  assert.equal(state(page).front0[0].orientation,90);
  page.click("encoreAction");
  page.run('zoneClick(0,"front1")');
  page.click("encoreAction");
  action(page,"その他");
  assert.equal(page.get("dialog").open,false);
  assert.equal(page.run("match.encore.step"),"other");
  page.run('move(0,"hand",0,"waiting")');
  page.click("encoreAction");
  action(page,"支払い済みとしてレスト");
  assert.equal(state(page).front1[0].orientation,90);
  assert.equal(page.run("match.encore.step"),"after");
});

test("clock encore refreshes and both players finish before end; newly reversed card gets a turn",()=>{
  const page=ruleGame(1,0,4);
  page.run(`{
    move(0,"hand",0,"front0");
    players[0].front0[0].orientation=180;
  }`);
  const clock=state(page).deck.at(-1).uid;
  startEncore(page);
  page.run('chooseEncoreCard(0,"front0",0)');
  action(page,"山札の上から1枚をクロック");
  assert.equal(state(page).clock[0].uid,clock);
  assert.equal(state(page).clock.length,2);
  assert.equal(state(page).deck.length,3);
  assert.equal(state(page).front0[0].orientation,90);
  page.click("encoreAction");
  page.click("encoreAction");
  assert.equal(page.run("side"),1);
  page.run(`{
    move(1,"hand",0,"back0");
    players[1].back0[0].orientation=180;
  }`);
  page.run('chooseEncoreCard(1,"back0",0)');
  action(page,"アンコールしない");
  page.click("encoreAction");
  page.click("encoreAction");
  assert.equal(page.run("match.encore.step"),"complete");
  page.run('move(0,"hand",0,"back0"); players[0].back0[0].orientation=180');
  page.click("nextPhase");
  assert.equal(page.run("match.encore.step"),"choose");
  page.run('chooseEncoreCard(0,"back0",0)');
  action(page,"アンコールしない");
  page.click("encoreAction");
  page.click("encoreAction");
  page.click("encoreAction");
  page.click("nextPhase");
  assert.equal(page.run("match.turn.phase"),"end");
  assert.equal(page.run("match.encore"),undefined);
});


test("Bot scenarios accept interchangeable player decks and keep the selected setup on reload",async()=>{
  const page=launch("",new Map([[key(0),JSON.stringify(legalFrieren)],[key(1),JSON.stringify(legalIdol)]]));
  page.get("botScenario").value="front";
  page.click("startBotBattle");
  assert.equal(snapshot(page).bot.scenario,"front");
  assert.equal(snapshot(page).decks[0].title,frieren.title);
  assert.equal(snapshot(page).players[1].front0.length,1);
  assert.equal(snapshot(page).players[1].deck.at(-1).cx,true);
  assert.equal(page.get("battleSide").disabled,true);
  const resumed=launch("",page.storage);
  assert.deepEqual(snapshot(resumed),snapshot(page));
  resumed.run('finishMatch("left")');
  resumed.click("nextBattle");
  const library=JSON.parse(page.storage.get(libraryKey));
  resumed.select(0,library.find(item=>item.deck.title===idol.title).id);
  resumed.get("botScenario").value="opening";
  resumed.click("startBotBattle");
  assert.equal(snapshot(resumed).decks[0].title,idol.title);
  assert.equal(snapshot(resumed).phase,"mulligan");
  resumed.click("confirmMulligan");
  assert.equal(snapshot(resumed).phase,"active");
  assert.equal(snapshot(resumed).players[1].hand.length,5);
  assert.equal(snapshot(resumed).players[0].hand.length,5);
});

test("フィレンの登場時能力は手札から誘発し、枠の選択と連続効果に反映する",async()=>{
  const deck={title:"テスト",list:[
    {card_number:"STS/W140-001",num:4,cx:false},
    {card_number:"STS/W140-002",num:4,cx:false},
    {card_number:"STS/W140-031",num:4,cx:true},
    ...frieren.list.slice(0,8).map(({card_number})=>({card_number,num:4,cx:false})),
    {card_number:"SFN/S128-021",num:2,cx:false},
    {card_number:"SFN/S128-022",num:4,cx:true}
  ]};
  const page=launch("",new Map([[key(0),JSON.stringify(deck)]]),null,100,null,true);
  await page.settle();
  page.get("botScenario").value="firen";
  page.click("startBotBattle");
  assert.equal(snapshot(page).phase,"active");
  page.run('move(0,"hand",players[0].hand.findIndex(card=>card.id==="STS/W140-002"),"front0")');
  const click=label=>{
    const button=page.get("dialogBody").children.find(el=>el.textContent===label);
    assert.ok(button,label);
    button.onclick();
  };
  assert.equal(page.get("dialogTitle").textContent,"控え室に置く手札を選ぶ");
  assert.ok(page.get("dialogBody").children.some(el=>el.textContent==="使わない"));
  click("黎明の刻 レイス");
  assert.equal(page.get("dialogTitle").textContent,"登場させる舞台の枠を選ぶ");
  click("後列②");
  assert.equal(snapshot(page).players[0].back1[0].botLevel,2);
  assert.equal(page.run("botStats(0,players[0].front0[0]).power"),7000);
  page.run('move(0,"hand",players[0].hand.findIndex(card=>card.id==="STS/W140-031"),"cx")');
  assert.equal(page.run("botStats(0,players[0].front0[0]).power"),8000);
  assert.equal(page.run("botStats(0,players[0].front0[0]).soul"),2);
  page.run('match.turn.phase="attack";startAutoAttack(0,"front0",0)');
  click("黎明の刻 レイス");
  click("手札へ");
  click("山札の上をストックへ");
  click("ダメージを与える");
  click("クロックへ");
  const {players}=snapshot(page);
  assert.equal(players[1].front0[0].orientation,180);
  assert.equal(players[1].clock.length,2);
  assert.equal(players[0].stock.length,1);
  assert.equal(players[0].hand.some(card=>card.id==="STS/W140-031"),true);
  assert.deepEqual(players.map(board=>Object.values(board).flat().length),[50,50]);
});


test("Bot draws, deploys and attacks only on its turn",()=>{
  const page=launch("",new Map([[key(0),JSON.stringify(legalFrieren)]]));
  page.get("botScenario").value="open";
  page.click("startBotBattle");
  assert.equal(page.get("botStep").disabled,true);
  page.run('finishEndTurn()');
  page.click("botStep");
  assert.equal(snapshot(page).players[1].hand.length,5);
  page.click("botStep");
  assert.deepEqual(["front0","front1","front2"].map(zone=>snapshot(page).players[1][zone].length),[1,1,1]);
  page.click("botStep");
  page.click("botStep");
  const confirm=page.get("dialogBody").children.find(e=>["クロックへ","控え室へ"].includes(e.textContent));
  assert.ok(confirm);
  confirm.onclick();
  const {players,side}=snapshot(page);
  assert.equal(side,0);
  assert.equal(players[1].front0[0].orientation,90);
  assert.equal(players[1].stock.length,1);
  assert.deepEqual(players.map(board=>Object.values(board).flat().length),[50,50]);
});

function launchRules(scenario="rules"){
  const page=launch("",new Map(),null,100,null,true);
  page.get("botScenario").value=scenario;
  page.click("startBotBattle");
  return page;
}
function ruleButton(page,text){
  const button=page.get("dialogBody").children.find(el=>el.textContent===text);
  assert.ok(button,text);
  button.onclick();
}
function ruleCounts(snapshot){
  return snapshot.players.map(board=>Object.values(board).flat().length);
}

test("自動ルール：レベル・ストック不足で中止し、2枚支払い後に登場と起動を解決する",()=>{
  const page=launchRules();
  page.run('botMove(players[0],"level",0,"waiting")');
  page.run('cardClick(0,"hand",2)');
  assert.equal(Boolean(page.get("dialog").open),false);
  assert.equal(page.run("selected"),null);
  page.run('botMove(players[0],"waiting",0,"level")');
  page.run('cardClick(0,"hand",2)');
  assert.equal(Boolean(page.get("dialog").open),false);
  assert.match(page.get("stagePlacementHint").textContent,/置く枠をタップ/);
  assert.equal(page.get("clearSelection").hidden,false);
  page.click("clearSelection");
  assert.equal(page.run("selected"),null);
  assert.equal(page.get("stagePlacementHint").hidden,true);
  page.run('cardClick(0,"hand",2);zoneClick(0,"front1")');
  let snap=snapshot(page);
  assert.equal(snap.players[0].front1[0].id,"BOT/W000-002");
  assert.equal(snap.players[0].stock.length,1);
  assert.equal(page.run("botStats(0,players[0].front1[0]).power"),4500,JSON.stringify(snap.bot.log));
  page.run('zoneClick(0,"front1")');
  assert.equal(Boolean(page.get("dialog").open),false);
  assert.match(page.get("stagePlacementHint").textContent,/前列②から移動する枠/);
  page.click("botAbility");
  ruleButton(page,"起動・ストック1枚でパワー＋500");
  ruleButton(page,"能力を使う");
  ruleButton(page,"コストを支払う");
  assert.equal(page.run("botStats(0,players[0].front1[0]).power"),5000);
  assert.equal(snapshot(page).players[0].stock.length,0);
  const selectionBefore=page.run("JSON.stringify(selected)");
  page.run('cardClick(0,"hand",2)');
  assert.equal(Boolean(page.get("dialog").open),false);
  assert.equal(page.run("JSON.stringify(selected)"),selectionBefore);
  assert.equal(page.run('autoRulePlace(0,players[0].hand[2].uid,"front2")'),false);
  assert.equal(snapshot(page).players[0].front2.length,0);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("自動ルール：CX、アタック時能力、トリガー、カウンター、ダメージ、バトルの順に解決する",()=>{
  const page=launchRules();
  page.run('autoRulePlace(0,players[0].hand[2].uid,"front1");advanceTurn()');
  const before=snapshot(page);
  page.run('cardClick(0,"hand",3)');
  let snap=snapshot(page);
  assert.equal(snap.players[0].cx.length,1);
  assert.equal(snap.players[0].deck.length,before.players[0].deck.length-1);
  assert.equal(page.run("botStats(0,players[0].front1[0]).soul"),2);
  page.run('advanceTurn();startAutoAttack(0,"front1",0)');
  ruleButton(page,"フロントアタック");
  snap=snapshot(page);
  assert.deepEqual(snap.bot.log.filter(line=>/CXコンボ|トリガー|カウンター|ソウル 4|ダメージ|バトル/.test(line)).map(line=>line.split(/[ （]/)[0]),[
    "CXコンボ・ソウル＋1","トリガー","仮カウンターを使用","ソウル","CXでダメージをキャンセル","バトル"
  ]);
  assert.equal(snap.players[0].front1[0].orientation,180);
  assert.equal(snap.players[1].front1[0].orientation,0);
  assert.equal(snap.players[1].stock.length,2);
  assert.equal(page.run("botStats(0,players[0].front1[0]).soul"),4);
  assert.deepEqual(ruleCounts(snap),[50,50]);
  page.run('advanceTurn()');
  assert.equal(snapshot(page).encore.step,"choose");
  page.run('zoneClick(0,"front1")');
  ruleButton(page,"アンコールしない");
  assert.equal(snapshot(page).players[0].front1.length,0);
  page.run('advanceTurn();advanceTurn()');
  assert.equal(snapshot(page).turn.player,1);
  assert.equal(snapshot(page).players[0].cx.length,0);
  assert.equal(snapshot(page).players[1].front1[0].botPower,4500);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("自動ルール：サイドはレベル分を引きバトルなし、ダイレクトはソウル追加、ドローとクロック2ドロー",()=>{
  const page=launchRules();
  page.run('autoRulePlace(0,players[0].hand[2].uid,"front1");setTurnPhase("attack");botMove(players[0],"deck",players[0].deck.length-1,"waiting");startAutoAttack(0,"front1",0)');
  ruleButton(page,"サイドアタック");
  let snap=snapshot(page);
  assert.equal(snap.players[1].stock.length,3);
  assert.equal(snap.players[1].front1[0].orientation,0);
  assert.ok(snap.bot.log.includes("ソウル 1"));
  page.run('startAutoAttack(0,"front0",0)');
  ruleButton(page,"ダイレクトアタック");
  assert.ok(snapshot(page).bot.log.includes("ソウル 2"));
  let hand=snapshot(page).players[0].hand.length;
  page.run('setTurnPhase("draw")');
  assert.equal(snapshot(page).players[0].hand.length,++hand);
  assert.equal(page.get("dialog").open,false);
  page.run('advanceTurn();selected={p:0,z:"hand",index:0};clockAction()');
  snap=snapshot(page);
  assert.equal(snap.turn.phase,"main");
  assert.equal(snap.players[0].hand.length,hand+1);
  assert.equal(snap.players[0].clock.length,1);
  assert.deepEqual(ruleCounts(snap),[50,50]);
});

test("仮カード5種：特徴・キーワードの全一致と応援の位置変更",()=>{
  const page=launchRules("practice-cards");
  const example=page.run(`(()=>{
    const chars=players[0];
    const all=[...chars.front0,...chars.back0,...chars.back1,...chars.deck.slice(-9,-7)];
    return JSON.stringify(all.map(c=>{
      const entry=botEffectCard(c);
      return [entry.cardNumber,botDefinition(c).color,WSEffects.matchTags(entry,"traits",{names:["任意の特徴"],mode:"all"}),
        WSEffects.matchTags(entry,"keywords",{names:["任意の能力"],mode:"all"})];
    }));
  })()`);
  assert.deepEqual(JSON.parse(example),[["101","red"],["102","blue"],["103","blue"],["105","blue"],["104","red"]]
    .map(([id,color])=>["BOT/W000-"+id,color,true,true]));
  assert.deepEqual(JSON.parse(page.run("JSON.stringify([botStats(0,players[0].front0[0]).power,botStats(0,players[0].front1[0]).power])")),[3500,3000]);
  page.run('botMove(players[0],"back0",0,"front2");updateBoard()');
  assert.equal(page.run("botStats(0,players[0].front0[0]).power"),3000);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("仮カード5種：集中の任意ドローと回収先、CXの1001、トリガー後のストック",()=>{
  const page=launchRules("practice-cards");
  const activate='activateBrainstorm(0,players[0].back1[0],{stock:1,reveal:5})';
  page.run('zoneClick(0,"back1")');
  page.click("botAbility");
  ruleButton(page,"集中（1ストック・自身レスト）");
  assert.match(page.get("dialogTitle").textContent,/最大2枚/);
  ruleButton(page,"2枚引く");
  let board=snapshot(page).players[0];
  assert.equal(board.back1[0].orientation,90);
  assert.equal(board.stock.length,2);
  assert.equal(board.hand.length,4);
  assert.equal(board.waiting.length,8);
  page.run(activate);
  assert.match(page.get("botStatus").textContent,/スタンドしていません/);
  assert.equal(snapshot(page).players[0].stock.length,2);
  page.run('setTurnPhase("attack");startAutoAttack(0,"front0",0)');
  ruleButton(page,"ダイレクトアタック");
  assert.match(page.get("dialogTitle").textContent,/カムバック/);
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent==="仮CX"),false);
  const current=page.get("dialogBody").children.find(el=>el.textContent==="仮キャラ");
  assert.ok(current);
  current.onclick();
  ruleButton(page,"選択を確定");
  assert.equal(snapshot(page).players[0].stock.at(-1).id,"BOT/W000-104");
  page.run('startAutoAttack(0,"front1",0)');
  ruleButton(page,"サイドアタック");
  assert.match(page.get("dialogTitle").textContent,/ゲート/);
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent==="仮キャラ"||el.textContent==="仮CX ゲート"),false);
  ruleButton(page,"仮CX");
  ruleButton(page,"選択を確定");
  assert.equal(snapshot(page).players[0].stock.at(-1).id,"BOT/W000-105");
  page.run('botMove(players[0],"stock",players[0].stock.length-1,"hand");setTurnPhase("climax")');
  assert.equal(page.run('autoRulePlace(0,players[0].hand.at(-1).uid,"cx")'),false);
  assert.match(page.get("notice").textContent,/同じ色が必要/);
  page.run('botMove(players[0],"back1",0,"clock")');
  assert.equal(page.run('autoRulePlace(0,players[0].hand.at(-1).uid,"cx")'),true);
  assert.deepEqual(JSON.parse(page.run("JSON.stringify(botStats(0,players[0].front0[0]))")),{power:4500,soul:3});
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("集中：山札切れのリフレッシュにめくり中のカードを含めず、0枚でも終了できる",()=>{
  const page=launchRules("practice-cards");
  page.run(`(()=>{
    const board=players[0],cx=board.deck.splice(board.deck.findIndex(card=>card.cx===true),1)[0];
    board.waiting.push(...board.deck.splice(0));
    board.deck.push(cx);
    window.firstRevealed=cx.uid;
    activateBrainstorm(0,board.back1[0],{stock:1,reveal:5});
  })()`);
  ruleButton(page,"引かない");
  const board=snapshot(page).players[0];
  const first=page.run("window.firstRevealed");
  assert.ok(board.waiting.some(card=>card.uid===first));
  assert.ok(!board.clock.some(card=>card.uid===first));
  assert.equal(board.hand.length,2);
  assert.equal(board.clock.length,1);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("仮Lv1：赤はレベル置場、青はクロックの色でプレイでき、カムバック連動は最大4枚から特徴を回収する",()=>{
  const page=launchRules("practice-level-one");
  const red=snapshot(page).players[0].hand.find(c=>c.id==="BOT/W000-106");
  const blue=snapshot(page).players[0].hand.find(c=>c.id==="BOT/W000-107");
  assert.equal(page.run(`autoRulePlace(0,${JSON.stringify(red.uid)},"front0")`),true);
  assert.equal(page.run(`autoRulePlace(0,${JSON.stringify(blue.uid)},"front1")`),true);
  assert.equal(page.run("botStats(0,players[0].front1[0]).power"),5000);
  page.run('setTurnPhase("climax")');
  assert.equal(page.run('autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-104").uid,"cx")'),true);
  page.run('setTurnPhase("attack");autoRuleAttack(0,"front0",players[0].front0[0].uid,"direct")');
  assert.match(page.get("dialogTitle").textContent,/山札を上から1枚ずつ見る/);
  const before=page.run("players[0].deck.length");
  ruleButton(page,"1枚見る");
  for(let n=1;n<4;n++)ruleButton(page,"次の1枚を見る");
  assert.match(page.get("dialogTitle").textContent,/巡遊者/);
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent.startsWith("2．")&&el.textContent.endsWith("を手札へ")),false);
  const option=page.get("dialogBody").children.find(el=>el.textContent?.startsWith("1．")&&el.textContent.endsWith("を手札へ"));
  assert.ok(option);
  option.onclick();
  const saved=snapshot(page);
  assert.equal(saved.players[0].deck.length,before-5);
  assert.equal(saved.players[0].waiting.length,3);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("仮Lv1：青は他の特徴持ち2体でパワー＋1000、支払いでトリガーを2回処理する",()=>{
  const page=launchRules("practice-level-one");
  page.run('autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-107").uid,"front1")');
  assert.equal(page.run("botStats(0,players[0].front1[0]).power"),5000);
  page.run('botMove(players[0],"back0",0,"waiting");updateBoard()');
  assert.equal(page.run("botStats(0,players[0].front1[0]).power"),4000);
  const start=page.run("players[0].deck.length");
  page.run('setTurnPhase("attack");autoRuleAttack(0,"front1",players[0].front1[0].uid,"side")');
  ruleButton(page,"1ストック払う");
  const saved=snapshot(page);
  assert.equal(saved.players[0].deck.length,start-2);
  assert.equal(saved.players[0].stock.length,4);
  assert.equal(saved.bot.log.filter(line=>line.startsWith("トリガー ")).length,2);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("仮Lv2：赤の1コストを支払い、後列から対象の現在レベル×500を加える",()=>{
  const page=launchRules("practice-level-two");
  const play='autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-108").uid,"back0")';
  const power=zone=>page.run(`botStats(0,players[0].${zone}[0]).power`);
  assert.equal(page.run(play),true);
  assert.equal(snapshot(page).players[0].stock.length,2);
  assert.equal(power("front0"),2500);
  assert.equal(power("front1"),5500);
  page.run('players[0].front1[0].botLevel=2;updateBoard()');
  assert.equal(power("front1"),6000);
  page.run('botMove(players[0],"back0",0,"waiting");updateBoard()');
  assert.equal(power("front1"),5000);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("仮Lv2：ソウルトリガー1と、前回の仮Lv1のトリガーなし",()=>{
  const page=launchRules("practice-level-two");
  assert.equal(page.run('JSON.stringify([practiceCards["106"].triggers,practiceCards["107"].triggers])'),"[[],[]]");
  page.run(`(()=>{
    const board=players[0];
    botMove(board,"hand",board.hand.findIndex(c=>c.id==="BOT/W000-108"),"deck");
    setTurnPhase("attack");
    autoRuleAttack(0,"front0",board.front0[0].uid,"direct");
  })()`);
  const saved=snapshot(page);
  assert.equal(saved.players[0].stock.at(-1).id,"BOT/W000-108");
  assert.equal(page.run('botStats(0,players[0].front0[0]).soul'),3);
  assert.ok(saved.bot.log.some(line=>line.includes("ソウル＋1")));
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

function enterGatePractice(page,cxNumber="105"){
  const initial=snapshot(page).players[0];
  assert.equal(page.run('autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-109").uid,"front0")'),true);
  const played=snapshot(page).players[0];
  assert.equal(played.stock.length,initial.stock.length-2);
  assert.deepEqual(played.clock.map(card=>card.uid),initial.clock.slice(0,-1).map(card=>card.uid));
  assert.equal(played.waiting.at(-1).uid,initial.clock.at(-1).uid);
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),10000);
  page.run(`(()=>{
    const board=players[0],id="BOT/W000-${cxNumber}";
    if(!board.hand.some(c=>c.id===id))botMove(board,"deck",board.deck.findIndex(c=>c.id===id),"hand");
    setTurnPhase("climax");
    autoRulePlace(0,board.hand.find(c=>c.id===id).uid,"cx");
    setTurnPhase("attack");
  })()`);
}
function attackWithGatePractice(page){
  page.run('autoRuleAttack(0,"front0",players[0].front0[0].uid,"direct")');
  return snapshot(page);
}

test("仮Lv3：クロックの一番上を回復し、ゲート連動は山札下4枚のCX数を通常アタック前に与える",()=>{
  const page=launchRules("practice-level-three");
  enterGatePractice(page);
  const bottom=snapshot(page).players[1].deck.slice(0,4);
  assert.equal(bottom.filter(c=>c.cx).length,2);
  const saved=attackWithGatePractice(page);
  assert.deepEqual(saved.players[1].waiting.slice(0,4).map(c=>c.uid),bottom.map(c=>c.uid));
  const log=saved.bot.log;
  const combo=log.findIndex(line=>line.includes("下から4枚／CX 2枚"));
  assert.ok(combo>=0);
  assert.match(log[combo+1],/^ダメージ 2枚/);
  assert.match(log[combo+2],/^トリガー /);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("仮Lv3：カムバックでは連動せず、ゲート連動の効果ダメージはキャンセルされる",()=>{
  const other=launchRules("practice-level-three");
  enterGatePractice(other,"104");
  const before=snapshot(other).players[1].deck.slice(0,4).map(c=>c.uid);
  const off=attackWithGatePractice(other);
  assert.deepEqual(off.players[1].deck.slice(0,4).map(c=>c.uid),before);
  assert.ok(!off.bot.log.some(line=>line.includes("ゲートCXコンボ")));

  const page=launchRules("practice-level-three");
  enterGatePractice(page);
  page.run('const rival=players[1];botMove(rival,"deck",rival.deck.findIndex((c,i)=>i>=4&&c.cx),"deck")');
  const saved=attackWithGatePractice(page);
  const combo=saved.bot.log.findIndex(line=>line.includes("下から4枚／CX 2枚"));
  assert.ok(combo>=0);
  assert.match(saved.bot.log[combo+1],/^CXでダメージをキャンセル/);
  assert.match(saved.bot.log[combo+2],/^トリガー /);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("仮Lv3：山札が尽きてもリフレッシュを挟んで残りを落とす",()=>{
  const page=launchRules("practice-level-three");
  enterGatePractice(page);
  page.run('const rival=players[1];rival.waiting.push(...rival.deck.splice(1))');
  const saved=attackWithGatePractice(page);
  assert.ok(saved.bot.log.some(line=>line.includes("下から4枚")));
  assert.ok(saved.players[1].clock.length>=1);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("仮Lv3：落とした4枚にCXがなければ効果ダメージは発生しない",()=>{
  const page=launchRules("practice-level-three");
  enterGatePractice(page);
  page.run(`(()=>{
    const deck=players[1].deck;
    for(let i=0;i<4;i++)if(deck[i].cx){
      const index=deck.findIndex((c,j)=>j>=4&&!c.cx);
      [deck[i],deck[index]]=[deck[index],deck[i]];
    }
  })()`);
  const saved=attackWithGatePractice(page);
  const combo=saved.bot.log.findIndex(line=>line.includes("下から4枚／CX 0枚"));
  assert.ok(combo>=0);
  assert.match(saved.bot.log[combo+1],/^トリガー /);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("青の仮Lv0：山札上2枚を入れ替え、1ストックと手札のCXで控え室のCXを回収",()=>{
  const page=launchRules("practice-entry");
  const before=snapshot(page).players[0];
  assert.equal(page.run('autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-110").uid,"back0")'),true);
  ruleButton(page,"1．仮キャラ 山札調整・CX回収・登場時・山札の上2枚");
  ruleButton(page,"上下を入れ替える");
  ruleButton(page,"能力を使う");
  ruleButton(page,"コストを支払う");
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent==="仮キャラ クロックサーチ"),false);
  ruleButton(page,"仮CX ゲート");
  ruleButton(page,"選択を確定");
  ruleButton(page,"コストを支払う");
  ruleButton(page,"仮CX カムバック");
  ruleButton(page,"選択を確定");
  const saved=snapshot(page),board=saved.players[0];
  assert.deepEqual(board.deck.slice(-2).map(c=>c.uid),before.deck.slice(-2).reverse().map(c=>c.uid));
  assert.equal(board.stock.length,before.stock.length-1);
  assert.ok(board.hand.some(c=>c.id==="BOT/W000-104"));
  assert.ok(board.waiting.some(c=>c.id==="BOT/W000-105"));
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("赤の仮Lv0：ストックを払って山札上をクロックに置き、Lv1以下をサーチし、アタックで別の巡遊者を強化",()=>{
  const page=launchRules("practice-entry");
  const before=snapshot(page).players[0];
  assert.equal(page.run('autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-111").uid,"front0")'),true);
  ruleButton(page,"1ストック払う");
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent==="仮キャラ ゲート連動"),false);
  assert.match(page.get("dialogTitle").textContent,/山札からレベル1以下/);
  ruleButton(page,"仮キャラ カムバック連動");
  assert.equal(Boolean(page.get("dialog").open),false);
  let saved=snapshot(page),board=saved.players[0];
  assert.equal(board.clock.at(-1).uid,before.deck.at(-1).uid);
  assert.equal(board.stock.length,before.stock.length-1);
  assert.ok(board.hand.some(c=>c.id==="BOT/W000-106"));
  const oldPower=page.run('botStats(0,players[0].front1[0]).power');
  page.run('const mine=players[0];botMove(mine,"deck",mine.deck.findIndex(c=>!c.cx),"deck");setTurnPhase("attack");autoRuleAttack(0,"front0",mine.front0[0].uid,"direct")');
  assert.match(page.get("dialogTitle").textContent,/巡遊者/);
  ruleButton(page,"仮キャラ 3000");
  ruleButton(page,"選択を確定");
  assert.equal(page.run('botStats(0,players[0].front1[0]).power'),oldPower+1000);
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),1500);
  saved=snapshot(page);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("赤の仮Lv0：最後の山札をクロックに置いた後、リフレッシュしてサーチできる",()=>{
  const page=launchRules("practice-entry");
  const top=page.run('const mine=players[0];mine.waiting.push(...mine.deck.splice(0,mine.deck.length-1));mine.deck.at(-1).uid');
  page.run('autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-111").uid,"front0")');
  ruleButton(page,"1ストック払う");
  ruleButton(page,"選ばず進む");
  const saved=snapshot(page);
  assert.equal(saved.players[0].clock[0].uid,top);
  assert.equal(saved.players[0].clock.length,2);
  assert.ok(saved.players[0].deck.length>0);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("赤Lv3：控え室のCX2枚以下で早出しし、手札を捨ててクロックをストックへ移す",()=>{
  const page=launchRules("practice-stock");
  const play='autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-112").uid,"front0")';
  page.run('const mine=players[0];botMove(mine,"deck",mine.deck.findIndex(c=>c.cx),"waiting")');
  assert.equal(page.run(play),false);
  assert.match(page.get("notice").textContent,/必要 Lv3/);
  page.run('botMove(mine,"waiting",mine.waiting.length-1,"deck")');
  const before=snapshot(page).players[0];
  assert.equal(page.run(play),true);
  ruleButton(page,"能力を使う");
  ruleButton(page,"仮カウンター");
  ruleButton(page,"選択を確定");
  ruleButton(page,"コストを支払う");
  const saved=snapshot(page),own=saved.players[0];
  assert.equal(own.stock.length,before.stock.length-1);
  assert.equal(own.stock.at(-1).uid,before.clock.at(-1).uid);
  assert.equal(own.stock.at(-1).faceUp,false);
  assert.deepEqual(own.clock.map(c=>c.uid),before.clock.slice(0,-1).map(c=>c.uid));
  assert.ok(own.waiting.some(c=>c.id==="BOT/W000-004"));
  assert.equal(page.run('botEffectCard(players[0].front0[0]).level'),3);
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),9500);
  page.run('botMove(mine,"back0",0,"waiting");updateBoard()');
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),9000);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("青Lv2イベント：自分が1ストック払い、相手のストックを相手の山札の上で同数入れ替える",()=>{
  const page=launchRules("practice-stock");
  const before=snapshot(page);
  page.run('cardClick(0,"hand",players[0].hand.findIndex(c=>c.id==="BOT/W000-113"))');
  assert.equal(Boolean(page.get("dialog").open),false);
  const saved=snapshot(page),[own,rival]=saved.players;
  assert.ok(saved.bot.log.some(line=>line.startsWith("光景・")));
  assert.equal(own.stock.length,before.players[0].stock.length-1);
  assert.deepEqual(own.deck,before.players[0].deck);
  assert.equal(own.waiting.at(-1).id,"BOT/W000-113");
  const count=before.players[1].stock.length;
  assert.deepEqual(rival.waiting.map(c=>c.uid),before.players[1].stock.map(c=>c.uid));
  assert.deepEqual(rival.stock.map(c=>c.uid),before.players[1].deck.slice(-count).reverse().map(c=>c.uid));
  assert.ok(rival.stock.every(c=>!c.faceUp));
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("青Lv2イベント：途中のリフレッシュ後も残りのストックを補充する",()=>{
  const page=launchRules("practice-stock");
  page.run('const rival=players[1];rival.waiting.push(...rival.deck.splice(0,rival.deck.length-1))');
  const before=snapshot(page).players[1],count=before.stock.length;
  assert.equal(page.run('autoRulePlayEvent(0,players[0].hand.find(c=>c.id==="BOT/W000-113").uid)'),true);
  const saved=snapshot(page),rival=saved.players[1];
  assert.equal(rival.stock.length,count);
  assert.equal(rival.stock[0].uid,before.deck.at(-1).uid);
  assert.equal(rival.clock.length,1);
  assert.deepEqual(ruleCounts(saved),[50,50]);
});

test("絆：手札を1枚捨て、指定カードだけを控え室から回収して舞台で強化する",()=>{
  const page=launchRules("practice-bond");
  const play=(number,zone)=>page.run(`autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-${number}").uid,"${zone}")`);
  const target=snapshot(page).players[0].waiting[0];
  assert.equal(play("115","back0"),true);
  ruleButton(page,"能力を使う");
  ruleButton(page,"仮カウンター");
  ruleButton(page,"選択を確定");
  ruleButton(page,"コストを支払う");
  assert.ok(!page.get("dialogBody").children.some(el=>el.textContent==="仮カウンター"));
  ruleButton(page,"仮キャラ 赤Lv1 5500");
  ruleButton(page,"選択を確定");
  const after=snapshot(page).players[0];
  assert.ok(after.hand.some(c=>c.uid===target.uid));
  assert.ok(after.waiting.some(c=>c.id==="BOT/W000-004"));
  assert.equal(play("114","front1"),true);
  assert.equal(page.run("botStats(0,players[0].front1[0]).power"),6500);
  page.run('botMove(players[0],"back0",0,"waiting");updateBoard()');
  assert.equal(page.run("botStats(0,players[0].front1[0]).power"),5500);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("絆：回収前に中止しても手札コストと控え室のカードはそのまま",()=>{
  const page=launchRules("practice-bond");
  const before=snapshot(page).players[0];
  page.run('autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-115").uid,"back0")');
  ruleButton(page,"能力を使う");
  ruleButton(page,"仮カウンター");
  ruleButton(page,"選択を確定");
  ruleButton(page,"コストを支払う");
  ruleButton(page,"効果確認を中止");
  const after=snapshot(page).players[0];
  assert.deepEqual(after.hand,before.hand.filter(c=>c.id!=="BOT/W000-115"));
  assert.deepEqual(after.waiting,before.waiting);
  assert.equal(after.back0[0].id,"BOT/W000-115");
});

test("青Lv2：正面がLv3の場合だけ攻撃したターンのパワーが＋6000される",()=>{
  for(const [lane,type,power] of [["front0","front",13500],["front0","side",13500],["front1","side",7500],["front2","direct",7500]]){
    const page=launchRules("practice-bond");
    if(type==="direct")page.run('botMove(players[1],"front0",0,"waiting")');
    const before=snapshot(page).players[0].stock.length;
    assert.equal(page.run(`autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-116").uid,"${lane}")`),true);
    assert.equal(snapshot(page).players[0].stock.length,before-1);
    assert.equal(page.run(`botStats(0,players[0].${lane}[0]).power`),7500);
    page.run(`setTurnPhase("attack");autoRuleAttack(0,"${lane}",players[0].${lane}[0].uid,"${type}")`);
    assert.equal(page.run(`botStats(0,players[0].${lane}[0]).power`),power);
    if(type==="front")assert.equal(snapshot(page).players[1].front2[0].orientation,180);
    page.run("botEndTurn(0)");
    assert.equal(page.run(`botStats(0,players[0].${lane}[0]).power`),7500);
    assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
  }
});

test("青Lv0は正面が空いていない場合にサイドアタックを選択できない",()=>{
  const page=launchRules("practice-waiting");
  page.run('setTurnPhase("attack");autoRuleAskAttack(0,"front1",0)');
  assert.ok(page.get("dialogBody").children.some(el=>el.textContent==="フロントアタック"));
  assert.ok(!page.get("dialogBody").children.some(el=>el.textContent==="サイドアタック"));
  const pagesBefore=snapshot(page);
  page.run('autoRuleAttack(0,"front1",players[0].front1[0].uid,"side")');
  assert.deepEqual(snapshot(page),pagesBefore);
  page.run('closeResolution();botMove(players[1],"front1",0,"waiting");autoRuleAskAttack(0,"front1",0)');
  assert.ok(page.get("dialogBody").children.some(el=>el.textContent==="ダイレクトアタック"));
});

test("青Lv0は舞台と手札の両方から控え室に置かれた時に誘発し、Lv1以上のイベントも選べる",()=>{
  const page=launchRules("practice-waiting");
  const before=snapshot(page).players[0];
  page.run('manualTransfer(0,"front1",0,"waiting")');
  assert.match(page.get("dialogTitle").textContent,/控え室に置かれた時/);
  ruleButton(page,"能力を使う");
  ruleButton(page,"仮カウンター");
  ruleButton(page,"選択を確定");
  ruleButton(page,"1枚見る");
  for(let n=1;n<4;n++)ruleButton(page,"次の1枚を見る");
  assert.ok(!page.get("dialogBody").children.some(el=>el.textContent.startsWith("1．")&&el.textContent.endsWith("を手札へ")));
  ruleButton(page,"3．仮イベント 光景を手札へ");
  const after=snapshot(page).players[0];
  assert.equal(after.hand.at(-1).uid,before.deck.at(-3).uid);
  assert.deepEqual(after.waiting.slice(-3).map(c=>c.uid),[before.deck.at(-1).uid,before.deck.at(-2).uid,before.deck.at(-4).uid]);
  page.run('manualTransfer(0,"hand",players[0].hand.findIndex(c=>c.id==="BOT/W000-117"),"waiting")');
  assert.match(page.get("dialogTitle").textContent,/控え室に置かれた時/);
  ruleButton(page,"使わない");
  page.run('updateBoard()');
  assert.equal(page.get("dialog").open,false);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("赤Lv0の2つの登場時能力は順に解決し、2つ目は特徴持ちだけを捨てて引く",()=>{
  const page=launchRules("practice-waiting");
  page.run('ruleSampleCards["004"].allTags=false');
  const before=snapshot(page).players[0];
  page.run('autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-118").uid,"back0")');
  ruleButton(page,"1．仮キャラ 特徴公開・手札交換・登場時・《巡遊者》公開と手札交換");
  assert.match(page.get("dialogTitle").textContent,/公開と手札交換/);
  ruleButton(page,"手札に加えて1枚捨てる");
  ruleButton(page,"レベル1の仮キャラ");
  ruleButton(page,"選択を確定");
  assert.match(page.get("dialogTitle").textContent,/捨ててドロー/);
  ruleButton(page,"能力を使う");
  assert.ok(!page.get("dialogBody").children.some(el=>el.textContent==="仮カウンター"));
  ruleButton(page,"仮キャラ");
  ruleButton(page,"選択を確定");
  const after=snapshot(page).players[0];
  assert.deepEqual(after.deck.map(c=>c.uid),before.deck.slice(0,-2).map(c=>c.uid));
  assert.equal(after.hand.at(-1).uid,before.deck.at(-2).uid);
  assert.equal(after.waiting.at(-1).uid,before.deck.at(-1).uid);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("赤Lv0：山札上に特徴がなければ元に戻し、控え室などからの登場では誘発しない",()=>{
  const page=launchRules("practice-waiting");
  page.run('ruleSampleCards["001"]={allTags:false};autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-118").uid,"back0")');
  const before=page.run("players[0].deck.at(-1).uid");
  ruleButton(page,"1．仮キャラ 特徴公開・手札交換・登場時・《巡遊者》公開と手札交換");
  ruleButton(page,"山札の上に戻す");
  ruleButton(page,"使わない");
  assert.equal(snapshot(page).players[0].deck.at(-1).uid,before);
  page.run('manualTransfer(0,"back0",0,"waiting");manualTransfer(0,"waiting",players[0].waiting.length-1,"back0")');
  assert.equal(page.get("dialog").open,false);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("最後の山札から控え室に置かれた青Lv0はリフレッシュ後も誘発する",()=>{
  const page=launchRules("practice-waiting");
  page.run(`runRuleOperation(done=>{
    const board=players[0];
    board.waiting.push(...board.deck.splice(0));
    botMove(board,"hand",board.hand.findIndex(c=>c.id==="BOT/W000-117"),"deck");
    done();
  });pullDeck(0,1,"waiting")`);
  assert.match(page.get("dialogTitle").textContent,/控え室に置かれた時/);
  ruleButton(page,"使わない");
  assert.equal(snapshot(page).players[0].clock.length,1);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("赤Lv0：特徴を持つ手札がなければ任意ドローは使えない",()=>{
  const page=launchRules("practice-waiting");
  page.run(`for(const number of ["001","003","004"])ruleSampleCards[number]={...ruleSampleCards[number],allTags:false};
    practiceCards["117"].allTags=false;
    autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-118").uid,"back0")`);
  ruleButton(page,"山札の上に戻す");
  assert.equal(page.get("dialog").open,false);
  assert.equal(snapshot(page).players[0].waiting.length,0);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

const playEarlyBackupTest='autoRulePlace(0,players[0].hand.find(c=>c.id==="BOT/W000-119").uid,"front0")';
test("赤Lv3は特徴4体でLv2からプレイでき、強化と助太刀封じは相手ターン終了まで",()=>{
  const page=launchRules("practice-backup");
  page.run('botMove(players[0],"back1",0,"waiting")');
  assert.equal(page.run(playEarlyBackupTest),false);
  page.run('botMove(players[0],"waiting",0,"back1")');
  assert.equal(page.run(playEarlyBackupTest),true);
  assert.equal(snapshot(page).players[0].stock.length,1);
  assert.equal(page.run('botEffectCard(players[0].front0[0]).level'),3);
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),13500);
  page.run('finishEndTurn()');
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),13500);
  const prior=page.run('players[0].stock.length');
  page.run('setTurnPhase("attack");autoRuleAttack(1,"front2",players[1].front2[0].uid,"front")');
  assert.equal(page.get("dialogTitle").textContent,"カウンター");
  assert.ok(!page.get("dialogBody").children.some(button=>button.textContent.includes("助太刀3000")));
  assert.ok(page.get("dialogBody").children.some(button=>button.textContent==="仮カウンターを使う"));
  ruleButton(page,"使わない");
  assert.match(page.get("dialogTitle").textContent,/リバースしたキャラ/);
  ruleButton(page,"払わない");
  assert.equal(page.run('players[0].stock.length'),prior);
  assert.ok(page.run('players[0].hand.some(card=>card.id==="BOT/W000-120")'));
  page.run('finishEndTurn()');
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),9000);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("赤Lv3のバトル中は相手が助太刀を使わず、リバースさせた相手を1ストックでクロックの上へ置く",()=>{
  const page=launchRules("practice-backup");
  page.run(playEarlyBackupTest);
  const target=snapshot(page).players[1].front2[0];
  const before=snapshot(page).players[0].stock.length;
  page.run('setTurnPhase("attack");autoRuleAttack(0,"front0",players[0].front0[0].uid,"front")');
  ruleButton(page,"1ストック払う");
  const {players}=snapshot(page);
  assert.equal(players[0].stock.length,before);
  assert.equal(players[1].clock.at(-1).uid,target.uid);
  assert.equal(players[1].front2.length,0);
  assert.ok(players[1].hand.some(card=>card.id==="BOT/W000-120"));
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("青Lv2の助太刀は色がなくてもフロントアタック時に1回使用でき、リバースさせた攻撃キャラを思い出へ送る",()=>{
  const page=launchRules("practice-backup");
  page.run('finishEndTurn();setTurnPhase("attack")');
  const before=snapshot(page);
  page.run('autoRuleAttack(1,"front1",players[1].front1[0].uid,"front")');
  ruleButton(page,"仮キャラ 助太刀3000・思い出送りを使う");
  const {players}=snapshot(page);
  assert.equal(players[0].stock.length,before.players[0].stock.length-1);
  assert.ok(players[0].waiting.some(card=>card.id==="BOT/W000-120"));
  assert.equal(page.run('botStats(0,players[0].front1[0]).power'),5500);
  assert.equal(players[1].memory.at(-1).uid,before.players[1].front1[0].uid);
  assert.equal(players[0].front1[0].orientation,0);
  assert.equal(page.get("dialog").open,false);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("相手ターン中に赤Lv3が舞台へ移動した場合は、その相手ターンの終了時に強化が切れる",()=>{
  const page=launchRules("practice-backup");
  page.run(`finishEndTurn();const own=players[0];botMove(own,"hand",own.hand.findIndex(c=>c.id==="BOT/W000-119"),"waiting");
    manualTransfer(0,"waiting",own.waiting.length-1,"front0")`);
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),13500);
  page.run('finishEndTurn()');
  assert.equal(page.run('botStats(0,players[0].front0[0]).power'),9000);
});

test("赤青デッキは確定した50枚で初手・マリガンから開始する",()=>{
  const page=launchRules("red-blue-deck");
  const before=snapshot(page);
  assert.equal(before.phase,"mulligan");
  assert.equal(before.turn.number,1);
  assert.equal(before.turn.phase,"stand");
  assert.equal(before.decks[0].title,"赤青デッキ");
  assert.deepEqual(before.decks[1],before.decks[0]);
  assert.deepEqual(before.decks[0].cards.map(({id,num})=>[id.slice(-3),num]),[
    ["101",2],["102",2],["103",2],["104",4],["105",4],["106",4],["107",2],["108",2],["109",4],["110",2],
    ["111",2],["112",2],["113",2],["114",4],["115",2],["116",2],["117",2],["118",2],["119",2],["120",2]
  ]);
  assert.equal(before.decks[0].cards.filter(c=>c.cx).reduce((sum,c)=>sum+c.num,0),8);
  assert.ok(before.players.every(b=>b.deck.length===45&&b.hand.length===5));
  assert.deepEqual(ruleCounts(before),[50,50]);
  page.click("confirmMulligan");
  assert.equal(snapshot(page).phase,"active");
  assert.equal(page.run('botDefinition({id:"BOT/W000-119"}).stats.power'),9000);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("赤青同士ではBotの効果選択を自動で処理し、トリガーとダメージの公開を確認する",()=>{
  const page=launchRules("red-blue-deck");
  page.click("confirmMulligan");
  page.run(`finishEndTurn();setTurnPhase("main");const b=players[1];
    for(const card of b.hand.splice(0))b.deck.unshift(card);
    const put=(id,to)=>botMove(b,"deck",b.deck.findIndex(c=>c.id.endsWith(id)),to);
    put("118","hand");put("106","hand");put("104","hand");put("114","hand");
    put("101","level");put("114","deck")`);
  page.click("botStep");
  assert.equal(snapshot(page).turn.phase,"climax");
  assert.ok(!page.get("dialog").open);
  assert.ok(snapshot(page).bot.log.some(line=>line.includes("公開と手札交換")));
  assert.ok(["front0","front1","front2"].some(slot=>snapshot(page).players[1][slot].some(c=>c.id==="BOT/W000-106")));
  page.click("botStep");
  assert.equal(snapshot(page).players[1].cx[0]?.id,"BOT/W000-104");
  page.run(`
    const deck=players[0].deck;
    const cancel=deck.filter(c=>c.cx).slice(0,3);
    for(const card of cancel)deck.push(...deck.splice(deck.indexOf(card),1));
  `);
  let sawCombo=false;
  for(let attack=0;attack<3;attack++){
    page.click("botStep");
    sawCombo||=snapshot(page).bot.log.some(line=>line.includes("CXコンボで"));
    assert.equal(page.get("dialogTitle").textContent,"Botのトリガーチェック");
    ruleButton(page,"確認して進む");
    assert.match(page.get("dialogTitle").textContent,/自分の.*ダメージ/);
    ruleButton(page,"確認して進む");
  }
  assert.ok(sawCombo);
  assert.ok(!page.get("dialog").open);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("赤青同士のBotが控え室誘発のコストと対象を自動で選ぶ",()=>{
  const page=launchRules("red-blue-deck");
  page.click("confirmMulligan");
  page.run(`const b=players[1];const put=(id,to)=>botMove(b,"deck",b.deck.findIndex(c=>c.id.endsWith(id)),to);
    put("114","deck");
    runRuleOperation(done=>{put("117","waiting");done()})`);
  assert.ok(!page.get("dialog").open);
  assert.ok(snapshot(page).bot.log.some(line=>line.includes("Lv1以上を探すで")));
  assert.ok(snapshot(page).players[1].hand.some(c=>c.id==="BOT/W000-114"));
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("赤青デッキの初手とカード詳細に、画像なしで名前・性能・効果を表示する",()=>{
  const page=launchRules("red-blue-deck");
  const flatten=node=>[node.textContent,...node.children.flatMap(flatten)].join(" ");
  const rows=page.get("mulliganCards").children.map(row=>row.children[0]);
  assert.equal(rows.length,5);
  for(const row of rows)assert.match(flatten(row),/仮.+トリガー.+残す/);
  rows[0].onclick();
  assert.match(flatten(page.get("mulliganCards").children[0].children[0]),/交換$/);
  page.click("confirmMulligan");
  page.run('showCardDetail({id:"BOT/W000-119"})');
  assert.match(page.get("dialogTitle").textContent,/早出し・助太刀封じ/);
  assert.match(flatten(page.get("dialogBody")),/パワー9000.+助太刀不可.+1ストック/);
});

test("赤青同士の自分のトリガーを確認するまでストックに置かない",()=>{
  const page=launchRules("red-blue-deck");
  page.click("confirmMulligan");
  page.run(`const own=players[0];
    while(own.hand.length)botMove(own,"hand",0,"deck");
    const put=(n,z)=>botMove(own,"deck",own.deck.findIndex(c=>c.id.endsWith(n)),z);
    put("101","front0");put("104","deck");
    setTurnPhase("attack");autoRuleAttack(0,"front0",own.front0[0].uid,"direct")`);
  assert.equal(page.get("dialogTitle").textContent,"自分のトリガーチェック");
  const [list,note]=page.get("dialogBody").children;
  assert.equal(list.children[0].children[0].dataset.cardNumber,"104");
  assert.match(note.textContent,/カムバック/);
  assert.equal(page.run("players[0].stock.length"),0);
  ruleButton(page,"確認して進む");
  ruleButton(page,"選ばず進む");
  assert.match(page.get("dialogTitle").textContent,/Botの.*ダメージ/);
  ruleButton(page,"確認して進む");
  assert.equal(snapshot(page).players[0].stock.at(-1).id,"BOT/W000-104");
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("選択解除でカードを動かさず、占有枠は確認するまで入れ替えない",()=>{
  const page=launchRules("red-blue-deck");
  page.click("confirmMulligan");
  page.run(`setTurnPhase("main");const own=players[0];
    while(own.hand.length)botMove(own,"hand",0,"deck");
    const put=(id,zone)=>botMove(own,"deck",own.deck.findIndex(c=>c.id.endsWith(id)),zone);
    put("101","front0");put("102","hand");cardClick(0,"hand",0)`);
  assert.equal(page.get("clearSelection").hidden,false);
  page.click("clearSelection");
  assert.equal(page.run("selected"),null);
  const before=snapshot(page);
  page.run('cardClick(0,"hand",0);zoneClick(0,"front0")');
  assert.match(page.get("dialogTitle").textContent,/入れ替えますか/);
  assert.deepEqual(snapshot(page),before);
  ruleButton(page,"キャンセル");
  assert.equal(page.run("selected"),null);
  assert.deepEqual(snapshot(page),before);
  page.run('cardClick(0,"hand",0);zoneClick(0,"front0")');
  ruleButton(page,"入れ替える");
  const own=snapshot(page).players[0];
  assert.equal(own.front0[0].id,"BOT/W000-102");
  assert.equal(own.waiting.at(-1).id,"BOT/W000-101");
});

test("オトハをLv2でプレイし、登場時のドロー後にリフレッシュを挟んで舞台の枠を選べる",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var testOtohaBoard=players[0];
    var testOtohaCard=(uid,id)=>({uid,id,faceUp:true,orientation:0,cx:false});
    for(const zone of zones)testOtohaBoard[zone]=[];
    testOtohaBoard.hand.push(testOtohaCard("otoha","STS/W140-003"));
    testOtohaBoard.level.push(testOtohaCard("green","STS/W140-001"),testOtohaCard("level2","BOT/W000-001"));
    for(const uid of ["stock1","stock2"])testOtohaBoard.stock.push(testOtohaCard(uid,"BOT/W000-006"));
    for(const uid of ["memory1","memory2"])testOtohaBoard.memory.push(testOtohaCard(uid,"BOT/W000-001"));
    testOtohaBoard.front1.push({...testOtohaCard("occupied","BOT/W000-001"),
      markers:[{card:testOtohaCard("marker","BOT/W000-001"),faceUp:false}]});
    testOtohaBoard.deck.push({...testOtohaCard("drawn","BOT/W000-003"),faceUp:false});
    testOtohaBoard.waiting.push(testOtohaCard("refresh1","BOT/W000-001"),testOtohaCard("refresh2","BOT/W000-001"));
  `);
  assert.equal(page.run('autoRuleHandLevel(0,testOtohaBoard.hand[0],botDefinition(testOtohaBoard.hand[0]))'),2);
  page.run('cardClick(0,"hand",0)');
  page.run('zoneClick(0,"front0")');
  assert.equal(page.run("testOtohaBoard.stock.length"),0);
  page.run('testOtohaBoard.front0[0].markers=[{card:testOtohaCard("own-marker","BOT/W000-001"),faceUp:false}]');
  assert.equal(page.run("botStats(0,testOtohaBoard.front0[0]).power"),11000);
  page.run("delete testOtohaBoard.front0[0].markers");
  assert.equal(page.run("botStats(0,testOtohaBoard.front0[0]).power"),6000);
  ruleButton(page,"1枚まで引き、コスト1以下のキャラを舞台へ");
  ruleButton(page,"行う");
  assert.equal(page.run("testOtohaBoard.clock.length"),1);
  assert.equal(page.run("testOtohaBoard.deck.length"),3);
  ruleButton(page,"レベル1の仮キャラ");
  ruleButton(page,"選択を確定");
  const replace=page.get("dialogBody").children.find(el=>el.textContent?.startsWith("前列②（"));
  assert.ok(replace);
  replace.onclick();
  assert.equal(page.run("testOtohaBoard.front1[0].uid"),"drawn");
  assert.equal(page.run("testOtohaBoard.front1.length"),1);
  assert.equal(page.run("testOtohaBoard.waiting.some(c=>c.uid==='occupied')"),true);
  assert.equal(page.run("testOtohaBoard.waiting.some(c=>c.uid==='marker'&&c.faceUp)"),true);
  assert.equal(page.run("testOtohaBoard.stock.length"),0);
  assert.equal(page.run("ruleBusy"),false);
});

test("ナツカのCXコンボとCXトリガー時の回復をアタック中に解決する",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var natsukaBoard=players[0], natsukaRival=players[1];
    var makeNatsukaCard=(uid,id,cx=false)=>({uid,id,cx,faceUp:true,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    natsukaBoard.front0.push({...makeNatsukaCard("natsuka","STS/W140-004"),
      markers:[{card:makeNatsukaCard("marker","BOT/W000-001"),faceUp:false}]});
    natsukaBoard.back0.push(makeNatsukaCard("ally","STS/W140-001"));
    natsukaBoard.cx.push(makeNatsukaCard("dream","STS/W140-032R",true));
    natsukaBoard.hand.push(makeNatsukaCard("discard","BOT/W000-001"));
    for(const uid of ["old","close","top"])natsukaBoard.clock.push(makeNatsukaCard(uid,"BOT/W000-001"));
    natsukaBoard.deck.push(makeNatsukaCard("remain","BOT/W000-001"),makeNatsukaCard("trigger","BOT/W000-012",true));
    for(let i=0;i<8;i++)natsukaRival.deck.push(makeNatsukaCard("r"+i,"BOT/W000-001"));
    natsukaRival.deck.push(makeNatsukaCard("cancel","BOT/W000-012",true));
    match.turn.phase="attack";
    autoRuleAttack(0,"front0","natsuka","direct");
  `);
  assert.match(page.get("dialogTitle").textContent,/手札を1枚捨てて/);
  ruleButton(page,"仮キャラ");
  assert.equal(page.run("natsukaRival.waiting[0].uid"),"cancel");
  assert.equal(page.run("natsukaBoard.waiting[0].uid"),"discard");
  assert.equal(page.run("natsukaBoard.stock[0].uid"),"trigger");
  ruleButton(page,"2枚回復");
  assert.equal(page.run("natsukaBoard.clock.map(c=>c.uid).join()"),"old");
  assert.equal(page.run("natsukaRival.clock.length"),4);
  assert.equal(page.run("match.bot.uses['natsuka:cx-trigger-damage-or-heal']"),1);
  assert.equal(page.run("ruleBusy"),false);
  page.run('botEndTurn(0)');
  assert.equal(page.run("natsukaBoard.front0[0].gainedAbilities"),undefined);
});

test("風に揺れる気持ち ナツカは1枚の時だけ風を与え、起動で同じ枠に交代する",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var windBoard=players[0],windRival=players[1];
    var windCard=(uid,id="STS/W140-019",cx=false)=>({uid,id,cx,faceUp:true,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    windBoard.front1.push(windCard("small"));
    windBoard.hand.push(windCard("large","STS/W140-004"));
    windRival.front0.push(windCard("opponent"));
    windBoard.level.push(...["l1","l2","l3"].map(uid=>windCard(uid)));
    windBoard.deck.push(windCard("remaining"));
    var treasure=windCard("treasure","STS/W140-032",true);
  `);
  assert.equal(page.run('botTriggerIcons(0,treasure).join()'),"トレジャー,風");
  page.run('windBoard.back0.push(windCard("another"))');
  assert.equal(page.run('botTriggerIcons(0,treasure).join()'),"トレジャー");
  page.run('windBoard.back0.pop(); runRuleOperation(done=>botResolveAttackTrigger(0,treasure,()=>null,done))');
  ruleButton(page,"風から解決");
  ruleButton(page,"前列①の風に揺れる気持ち ナツカ");
  ruleButton(page,"ストックに置かない");
  assert.equal(page.run('windBoard.hand.at(-1).uid'),"treasure");
  assert.equal(page.run('windRival.hand[0].uid'),"opponent");
  page.run(`
    windRival.back0.push(windCard("back-row"));
    var secondTreasure=windCard("second-treasure","STS/W140-032",true);
    runRuleOperation(done=>botResolveAttackTrigger(0,secondTreasure,()=>null,done));
  `);
  ruleButton(page,"トレジャーから解決");
  ruleButton(page,"ストックに置かない");
  ruleButton(page,"戻さない");
  assert.equal(page.run("windBoard.hand.at(-1).uid"),"second-treasure");
  assert.equal(page.run("windRival.back0[0].uid"),"back-row");
  page.run(`
    windBoard.memory.push(windCard("kanache","STS/W140-024"));
    windBoard.clock.push(windCard("heal"));
    selected={p:0,z:"front1",index:0};openBotAbility();
  `);
  ruleButton(page,"起動・爽風の才媛 ナツカに交代");
  ruleButton(page,"能力を使う");
  ruleButton(page,"同じ枠に出す");
  assert.equal(page.get("dialogTitle").textContent,"次に解決する効果を選ぶ");
  ruleButton(page,"2．回想・マーカーを置く");
  ruleButton(page,"思い出の1枚目をマーカーにする");
  ruleButton(page,"回復する");
  assert.equal(page.run("windBoard.front1[0].uid"),"large");
  assert.equal(page.run("windBoard.memory.length"),0);
  assert.equal(page.run("windBoard.front1[0].markers[0].card.uid"),"kanache");
  assert.equal(page.run("windBoard.front1[0].markers[0].faceUp"),true);
  assert.equal(page.run("windBoard.clock.length"),0);
  assert.equal(page.run("windBoard.waiting.some(card=>card.uid==='small')"),true);
  assert.equal(page.run("windBoard.front1[0].turnPowerBonus"),2000);
  assert.equal(page.run("windBoard.stock.length"),0);
  page.run("botEndTurn(0)");
  assert.equal(page.run("windBoard.front1[0].turnPowerBonus"),undefined);
});

test("カナーチェは思い出に移って回収し、登場したキャラのマーカーになり、離れると思い出に戻る",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var kaBoard=players[0],kaCard=(uid,id="STS/W140-001")=>({uid,id,faceUp:true,cx:false,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    kaBoard.front0.push(kaCard("ka","STS/W140-024"));
    kaBoard.waiting.push(kaCard("salvage"));
    selected={p:0,z:"front0",index:0};
    openBotAbility();
  `);
  ruleButton(page,"起動・思い出にしてキャラを回収");
  assert.equal(page.run("kaBoard.memory[0].uid"),"ka");
  assert.equal(page.run("kaBoard.hand[0].uid"),"salvage");
  page.run(`
    kaBoard.waiting.push(kaCard("host"));
    manualTransfer(0,"waiting",0,"front0");
  `);
  ruleButton(page,"思い出の1枚目をマーカーにする");
  assert.equal(page.run("kaBoard.front0[0].markers[0].faceUp"),true);
  page.run(`
    kaBoard.deck.push(kaCard("second"),kaCard("first"));
    runRuleOperation(done=>botDispatch(kaBoard.front0[0],"on_attack",done,0));
  `);
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"上下を入れ替える");
  assert.equal(page.run("kaBoard.deck.map(c=>c.uid).join()"),"first,second");
  page.run('botMove(kaBoard,"front0",0,"waiting")');
  assert.equal(page.run("kaBoard.memory[0].uid"),"ka");
  assert.equal(page.run("kaBoard.waiting[0].uid"),"host");
});

test("魔王ちゃんは他のキャラの最初のアタックでソウルを下げ、山札上のレベル0をストックへ置く",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var maouBoard=players[0],mkMaou=(uid,id,cx=false)=>({uid,id,cx,faceUp:true,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    maouBoard.back0.push(mkMaou("maou","STS/W140-008"));
    maouBoard.front0.push(mkMaou("attacker","STS/W140-004"));
    maouBoard.deck.push(mkMaou("second","STS/W140-004"),mkMaou("first","STS/W140-008"));
    runRuleOperation(done=>botDispatch(maouBoard.back0[0],"on_attack",done));
    runRuleOperation(done=>botDispatch(maouBoard.front0[0],"on_attack",done));
  `);
  ruleButton(page,"使わない");
  assert.equal(page.run("maouBoard.deck.at(-1).uid"),"first");
  assert.equal(page.run("maouBoard.front0[0].botSoul"),undefined);
  page.run('runRuleOperation(done=>botDispatch(maouBoard.front0[0],"on_attack",done))');
  ruleButton(page,"使う");
  ruleButton(page,"ストックに置く");
  assert.equal(page.run("maouBoard.front0[0].botSoul"),1);
  assert.equal(page.run("maouBoard.stock[0].uid"),"first");
  page.run('runRuleOperation(done=>botDispatch(maouBoard.front0[0],"on_attack",done))');
  assert.equal(page.run("maouBoard.front0[0].botSoul"),1);
  page.run('botEndTurn(0)');
  assert.equal(page.run("maouBoard.front0[0].botSoul"),2);
  page.run('runRuleOperation(done=>botDispatch(maouBoard.front0[0],"on_attack",done))');
  ruleButton(page,"使う");
  ruleButton(page,"元に戻す");
  assert.equal(page.run("maouBoard.deck.at(-1).uid"),"second");
});

test("魔王ちゃんの集中は4枚をめくり、CXの枚数まで控え室からキャラを回収できる",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var maouBoard=players[0],mkMaou=(uid,id="STS/W140-008",cx=false)=>({uid,id,cx,faceUp:true,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    maouBoard.back0.push(mkMaou("maou"));
    maouBoard.stock.push(mkMaou("pay"));
    maouBoard.deck.push(mkMaou("remain"),mkMaou("reveal"),mkMaou("cx","STS/W140-032",true),mkMaou("reveal2"),mkMaou("reveal3"));
    selected={p:0,z:"back0",index:0};
    openBotAbility();
  `);
  ruleButton(page,"集中（1ストック・自身レスト）");
  const publicCards=page.get("dialogBody").children[0].children;
  assert.match(publicCards[0].textContent,/公開カード 4枚（CX 1枚）/);
  assert.match(publicCards[1].children[2].children[0].src,/wsstsw140_152\.jpg$/);
  const target=page.get("dialogBody").children.find(el=>el.textContent==="魂の取引 魔王ちゃん");
  assert.match(target.className,/effect-card-choice/);
  assert.match(target.children[0].src,/wsstsw140_132\.jpg$/);
  ruleButton(page,"魂の取引 魔王ちゃん");
  ruleButton(page,"回収を確定");
  assert.equal(page.run("maouBoard.back0[0].orientation"),90);
  assert.equal(page.run("maouBoard.stock.length"),0);
  assert.equal(page.run("maouBoard.waiting.length"),4);
  assert.equal(page.run("maouBoard.hand[0].uid"),"pay");
  assert.equal(page.run("maouBoard.deck[0].uid"),"remain");
});

test("コゼットが付与した能力は自分がリバースした時にバトル相手とクロック上を入れ替える",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var drinkBoard=players[0],drinkRival=players[1];
    var drinkCard=(uid,id="BOT/W000-001")=>({uid,id,faceUp:true,cx:false,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    drinkBoard.front0.push(drinkCard("cosette","STS/W140-023"));
    drinkBoard.back0.push(drinkCard("ally"));
    drinkRival.front2.push(drinkCard("target","STS/W140-004"));
    drinkRival.level.push(drinkCard("level"));
    drinkRival.clock.push(drinkCard("older"),drinkCard("top"));
    drinkRival.deck.push(drinkCard("deck"));
    runRuleOperation(done=>botDispatch(drinkBoard.front0[0],"from_hand_to_stage",done));
  `);
  ruleButton(page,"ドリンクの誘惑 コゼット");
  ruleButton(page,"仮キャラ");
  ruleButton(page,"選択を確定");
  assert.equal(page.run("drinkBoard.back0[0].gainedAbilities.length"),1);
  page.run(`
    runRuleOperation(done=>autoRuleResolveReversals(botBattle(0,"front0","cosette","target","front2"),done));
  `);
  assert.equal(page.run("drinkBoard.front0[0].orientation"),180);
  assert.equal(page.run("drinkRival.front2[0].orientation"),0);
  ruleButton(page,"クロックを入れ替える");
  assert.equal(page.run("drinkRival.waiting[0].uid"),"top");
  assert.equal(page.run("drinkRival.clock.map(c=>c.uid).join()"),"older,target");
  assert.equal(page.run("drinkRival.front2.length"),0);
  page.run("botEndTurn(0)");
  assert.equal(page.run("drinkBoard.back0[0].gainedAbilities"),undefined);
});

test("コゼットは相手の山札上を非公開で確認し、順番を変えない",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var coBoard=players[0], coRival=players[1];
    var coCard=(uid,id="BOT/W000-001",cx=false)=>({uid,id,faceUp:true,cx,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    coBoard.front0.push(coCard("co","STS/W140-013"));
    coRival.deck.push(coCard("bottom"),coCard("second"),coCard("first"));
    runRuleOperation(done=>botDispatch(coBoard.front0[0],"from_hand_to_stage",done,0));
  `);
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"元の順番で戻す");
  assert.equal(page.run("coRival.deck.map(c=>c.uid).join()"),"bottom,second,first");
  assert.equal(page.run("ruleBusy"),false);
});

test("コゼットは自身を控え室に置き、双方から2枚落とし、相手の前列だけを戻せる",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var coBoard=players[0], coRival=players[1];
    var coCard=(uid,id="BOT/W000-001",cx=false)=>({uid,id,faceUp:true,cx,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    coBoard.front0.push(coCard("co","STS/W140-013"));
    coBoard.deck.push(coCard("a0"),coCard("a1"),coCard("a2"));
    coRival.deck.push(coCard("b0"),coCard("b1"),coCard("b2","BOT/W000-012",true));
    coRival.front0.push(coCard("target","STS/W140-004"));
    coRival.back0.push(coCard("back","STS/W140-013"));
    selected={p:0,z:"front0",index:0};
    openBotAbility();
  `);
  ruleButton(page,"起動・双方の山札を落として前列を戻す");
  ruleButton(page,"能力を使う");
  ruleButton(page,"コストを支払う");
  assert.equal(page.run("coBoard.waiting.map(c=>c.uid).join()"),"co,a2,a1");
  assert.equal(page.run("coRival.waiting.map(c=>c.uid).join()"),"b2,b1");
  ruleButton(page,"爽風の才媛 ナツカ");
  ruleButton(page,"選択を確定");
  assert.equal(page.run("coRival.hand[0].uid"),"target");
  assert.equal(page.run("coRival.back0[0].uid"),"back");
  assert.equal(page.run("ruleBusy"),false);
});

test("コゼットは山札切れでリフレッシュを挟み、CXがなければ対象を選ばない",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var coBoard=players[0], coRival=players[1];
    var coCard=(uid,id="BOT/W000-001")=>({uid,id,faceUp:true,cx:false,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    coBoard.front0.push(coCard("co","STS/W140-013"));
    coBoard.waiting.push(coCard("w1"),coCard("w2"),coCard("w3"));
    coBoard.deck.push(coCard("a2"));
    coRival.deck.push(coCard("b0"),coCard("b1"),coCard("b2"));
    coRival.front0.push(coCard("target","STS/W140-004"));
    selected={p:0,z:"front0",index:0};
    openBotAbility();
  `);
  ruleButton(page,"起動・双方の山札を落として前列を戻す");
  ruleButton(page,"能力を使う");
  ruleButton(page,"コストを支払う");
  assert.equal(page.run("coBoard.clock.length"),1);
  assert.equal(page.run("coBoard.waiting.length"),1);
  assert.equal(page.run("coRival.waiting.length"),2);
  assert.equal(page.run("coRival.front0[0].uid"),"target");
  assert.equal(page.run("ruleBusy"),false);
});

test("アヤメの登場時は山札を選んだ順に戻して相手のストックを入れ替える",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var ayameBoard=players[0], ayameRival=players[1];
    var ayameCard=(uid,id="BOT/W000-001",faceUp=true)=>({uid,id,faceUp,cx:false,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    ayameBoard.front0.push(ayameCard("ayame","STS/W140-076"));
    ayameBoard.deck.push(ayameCard("lower"),ayameCard("upper"));
    ayameRival.deck.push(ayameCard("rival-deck","BOT/W000-001",false));
    ayameRival.stock.push(ayameCard("old-stock","BOT/W000-001",false));
    runRuleOperation(done=>botDispatch(ayameBoard.front0[0],"from_hand_to_stage",done,0));
  `);
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"2．仮キャラ");
  ruleButton(page,"1．仮キャラ");
  ruleButton(page,"選択を確定");
  assert.equal(page.run("ayameBoard.deck.map(c=>c.uid).join()"),"upper,lower");
  assert.equal(page.run("ayameRival.stock.length"),1);
  assert.equal(page.run("ayameRival.stock[0].faceUp"),false);
  assert.equal(page.run("ayameRival.waiting.length"),0);
  assert.equal(page.run("[...ayameRival.stock,...ayameRival.deck].map(c=>c.uid).sort().join()"),"old-stock,rival-deck");
  assert.equal(page.run("ruleBusy"),false);
});

test("アヤメは手札を1枚払ったアタックだけ2回トリガーし、両方のソウルを加える",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var ayameBoard=players[0], ayameRival=players[1];
    var ayameCard=(uid,id="BOT/W000-001")=>({uid,id,faceUp:true,cx:false,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    ayameBoard.front0.push(ayameCard("ayame","STS/W140-076"));
    ayameBoard.hand.push(ayameCard("discard"),ayameCard("decline"));
    ayameBoard.deck.push(ayameCard("later"),ayameCard("second","STS/W140-076"),ayameCard("first","STS/W140-076"));
    for(let i=0;i<13;i++)ayameRival.deck.push(ayameCard("r"+i));
    match.turn.phase="attack";
    autoRuleAttack(0,"front0","ayame","direct");
  `);
  assert.match(page.get("dialogTitle").textContent,/手札を1枚捨てて/);
  ruleButton(page,"仮キャラ");
  assert.equal(page.run("ayameBoard.waiting[0].uid"),"discard");
  assert.equal(page.run("ayameBoard.stock.map(c=>c.uid).join()"),"first,second");
  assert.equal(page.run("ayameRival.clock.length"),5);
  assert.equal(page.run("ruleBusy"),false);
  page.run(`
    ayameRival.clock.length=0;
    ayameBoard.front1.push(ayameCard("another","STS/W140-076"));
    ayameBoard.deck.unshift(ayameCard("bottom"));
    autoRuleAttack(0,"front1","another","direct");
  `);
  ruleButton(page,"使わない");
  assert.equal(page.run("ayameBoard.hand[0].uid"),"decline");
  assert.equal(page.run("ayameBoard.stock.map(c=>c.uid).join()"),"first,second,later");
  assert.equal(page.run("ayameBoard.deck[0].uid"),"bottom");
  assert.equal(page.run("ayameRival.clock.length"),3);
  assert.equal(page.run("ruleBusy"),false);
});

test("ステラソラのミラー戦は19種50枚を両者が使用し、初手を別々に配る",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.get("botScenario").value="stella-sora-mirror";
  page.click("startBotBattle");
  assert.equal(page.run("match.phase"),"mulligan");
  assert.equal(page.run("match.decks[0].cards.length"),19);
  assert.equal(page.run("match.decks[0].cards.reduce((sum,c)=>sum+c.num,0)"),50);
  assert.equal(page.run("match.decks[0].cards.filter(c=>c.cx).reduce((sum,c)=>sum+c.num,0)"),8);
  assert.equal(page.run("JSON.stringify(match.decks[0])===JSON.stringify(match.decks[1])"),true);
  assert.equal(page.run("match.decks[0].cards.every(c=>botDefinition(c))"),true);
  assert.equal(page.run("players.map(b=>b.hand.length).join()"),"5,5");
  assert.equal(page.run("players.map(b=>b.deck.length).join()"),"45,45");
  assert.equal(page.run("new Set(players.flatMap(b=>[...b.hand,...b.deck].map(c=>c.uid))).size"),100);
  page.click("confirmMulligan");
  assert.equal(page.run("match.phase"),"active");
  assert.equal(page.run("match.turn.player"),0);
});

test("ヴェルジュは1枚を手札、1枚をストックに置き、解決後に思い出へ行く",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var sb=players[0],sc=(uid,no)=>({uid,id:"STS/W140-"+no,faceUp:true,cx:false,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    sb.hand.push(sc("event","030"));
    sb.stock.push(sc("pay","071"));
    sb.front0.push(sc("sacrifice","T03"));
    sb.deck.push(sc("remainder","T03"),sc("stock","077"),sc("hand","071"));
    runRuleOperation(done=>autoRuleResolveEvent(0,0,botDefinition(sb.hand[0]),stellaVerge,done));
  `);
  ruleButton(page,"1．巡遊者 コゼット");
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"ここでやめる");
  ruleButton(page,"1．弾む小雨 シーミャオ");
  ruleButton(page,"2．森のうっかりさん テレサ");
  ruleButton(page,"確認して進む");
  assert.equal(page.run("sb.hand[0].uid"),"hand");
  assert.equal(page.run("sb.stock[0].uid"),"stock");
  assert.equal(page.run("sb.memory[0].uid"),"event");
  page.run(`
    var triggered={...sc("trigger","032"),cx:true};
    var payment={...sc("cx-payment","031"),cx:true};
    sb.hand.push(payment);
    runRuleOperation(done=>botResolveAttackTrigger(0,triggered,()=>null,done));
  `);
  ruleButton(page,"ストックに置かない");
  ruleButton(page,"使う");
  ruleButton(page,"1．黎明告げる凱旋歌");
  ruleButton(page,"2．巡遊者 コゼット");
  assert.equal(page.run("sb.hand.at(-1).uid"),"sacrifice");
});

test("TDコゼットの登場時強化、山札公開と、リバース時の後列移動を処理する",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var sb=players[0],sc=(uid,no)=>({uid,id:"STS/W140-"+no,faceUp:true,cx:false,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    sb.front0.push(sc("source","T03"));
    sb.front1.push(sc("ally","071"));
    players[1].front2.push(sc("rival","025"));
    sb.deck.push(sc("remain","030"),sc("add","071"));
    runRuleOperation(done=>botDispatch(sb.front0[0],"from_hand_to_stage",done));
  `);
  assert.equal(page.run("botStats(0,sb.front0[0]).power"),3500);
  page.run('runRuleOperation(done=>botDispatch(sb.front0[0],"on_attack",done))');
  ruleButton(page,"確認して進む");
  ruleButton(page,"1．弾む小雨 シーミャオ");
  assert.equal(page.run("sb.waiting.at(-1).uid"),"add");
  page.run('runRuleOperation(done=>autoRuleResolveReversals(botBattle(0,"front0","source","rival","front2"),done))');
  ruleButton(page,"1．弾む小雨 シーミャオ");
  ruleButton(page,"後列①");
  assert.equal(page.run("sb.back0[0].uid"),"ally");
  assert.equal(page.run("sb.back0[0].orientation"),90);
});

test("巡遊者レイスは支払ったCXを回収でき、レベル0のバトル相手をクロックに置ける",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var sb=players[0],rb=players[1],sc=(uid,no,cx=false)=>({uid,id:"STS/W140-"+no,faceUp:true,cx,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    sb.front0.push(sc("source","025"));
    sb.back0.push(sc("cost","071"));
    sb.hand.push(sc("paid","032",true));
    rb.front2.push(sc("rival","T03"));
    rb.deck.push(sc("remaining","071"));
    rb.clock.push(sc("oldclock","025"));
    runRuleOperation(done=>botDispatch(sb.front0[0],"from_hand_to_stage",done));
  `);
  ruleButton(page,"1．夢の先へ");
  ruleButton(page,"1．弾む小雨 シーミャオ");
  assert.equal(page.run("sb.hand[0].uid"),"paid");
  page.run('runRuleOperation(done=>autoRuleResolveReversals(botBattle(0,"front0","source","rival","front2"),done))');
  ruleButton(page,"クロックを入れ替える");
  assert.equal(page.run("rb.clock[0].uid"),"rival");
  assert.equal(page.run("rb.waiting[0].uid"),"oldclock");
});

test("シーミャオは回想を持たないイベントを選べ、テレサはコストで落ちた自身を思い出にする",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var sb=players[0],sc=(uid,no)=>({uid,id:"STS/W140-"+no,faceUp:true,cx:false,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    sb.front0.push(sc("shimiao","071"));
    sb.front1.push(sc("teresa","077"));
    sb.deck.push(sc("remain","071"),sc("level1","030"),sc("take","030"));
    sb.waiting.push(sc("salvage","019"));
    sb.hand.push(sc("discard","071"));
    runRuleOperation(done=>botDispatch(sb.front0[0],"from_hand_to_stage",done));
  `);
  ruleButton(page,"1枚見る");
  assert.match(page.get("dialogTitle").textContent,/上から1枚目/);
  ruleButton(page,"ここでやめる");
  ruleButton(page,"1．星ノ塔スタッフ ヴェルジュ");
  ruleButton(page,"確認して進む");
  ruleButton(page,"1．弾む小雨 シーミャオ");
  assert.equal(page.run("sb.hand[0].uid"),"take");
  assert.equal(page.run("sb.deck.at(-1).uid"),"level1");
  assert.equal(page.run("botStats(0,sb.front0[0]).power"),3500);
  page.run('selected={p:0,z:"front1",index:0};openBotAbility()');
  ruleButton(page,"起動・キャラを回収してテレサを思い出へ");
  ruleButton(page,"使う");
  ruleButton(page,"1．星ノ塔スタッフ ヴェルジュ");
  ruleButton(page,"1．風に揺れる気持ち ナツカ");
  ruleButton(page,"1．森のうっかりさん テレサ");
  assert.equal(page.run("sb.memory[0].uid"),"teresa");
  assert.equal(page.run("sb.hand[0].uid"),"salvage");
});

test("フリージアはCXをレベル0として回収し、相手のターンだけ増加量が1500になる",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var sb=players[0],sc=(uid,no,cx=false)=>({uid,id:"STS/W140-"+no,faceUp:true,cx,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    sb.front0.push(sc("source","068"));
    sb.deck.push(sc("reveal","032",true));
    sb.waiting.push(sc("higher","019"));
    sb.hand.push(sc("discard","071"));
    runRuleOperation(done=>botDispatch(sb.front0[0],"from_hand_to_stage",done));
  `);
  ruleButton(page,"使う");
  ruleButton(page,"1．弾む小雨 シーミャオ");
  ruleButton(page,"確認して進む");
  ruleButton(page,"1．弾む小雨 シーミャオ");
  assert.equal(page.run("sb.hand[0].uid"),"discard");
  assert.equal(page.run("sb.deck[0].uid"),"reveal");
  assert.equal(page.run("botStats(0,sb.front0[0]).power"),2000);
  page.run("match.turn.player=1");
  assert.equal(page.run("botStats(0,sb.front0[0]).power"),3000);
});

test("黎明の刻 レイスは2回のカード選択でコストと山札サーチを解決する",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var rb=players[0],rc=(uid,id)=>({uid,id,faceUp:true,cx:false,orientation:0});
    for(const zone of zones)rb[zone]=[];
    rb.front0.push(rc("reis","STS/W140-001"));
    rb.stock.push(rc("payment","STS/W140-004"));
    rb.waiting.push(rc("clock-cost","STS/W140-T03"));
    rb.deck.push(rc("ineligible","STS/W140-004"),rc("wanted","STS/W140-071"));
    runRuleOperation(done=>botDispatch(rb.front0[0],"from_hand_to_stage",done));
  `);
  assert.match(page.get("dialogTitle").textContent,/クロックの下/);
  ruleButton(page,"巡遊者 コゼット");
  const target=page.get("dialogBody").children.find(el=>el.textContent==="弾む小雨 シーミャオ");
  assert.match(target.children[0].src,/wsstsw140_145\.jpg$/);
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent==="爽風の才媛 ナツカ"),false);
  ruleButton(page,"弾む小雨 シーミャオ");
  assert.equal(page.run("ruleBusy"),false);
  assert.equal(page.run("rb.clock[0].uid"),"clock-cost");
  assert.equal(page.run("rb.stock.length"),0);
  assert.equal(page.run("rb.hand[0].uid"),"wanted");
});

test("同時に発動した回想と魔王ちゃんの解決順を選べる",async()=>{
  const page=launchRules();
  await page.settle();
  page.run(`
    var b=players[0],mkOrder=(uid,no)=>({uid,id:"STS/W140-"+no,cx:false,faceUp:true,orientation:0});
    for(const zone of zones)b[zone]=[];
    var striker=mkOrder("atk","071");
    striker.markers=[{card:mkOrder("marker","024"),faceUp:true}];
    b.front0.push(striker);
    b.back0.push(mkOrder("maou","008"));
    b.deck.push(mkOrder("lv0","025"),mkOrder("lv3","004"));
    runRuleOperation(done=>botDispatch(striker,"on_attack",done));
  `);
  assert.equal(page.get("dialogTitle").textContent,"次に解決する効果を選ぶ");
  const marker=page.get("dialogBody").children.find(el=>el.textContent.startsWith("1．カリスマ教師の気苦労 カナーチェ"));
  assert.ok(marker);
  assert.equal(marker.children[0].textContent,"発動元 前列①のマーカー 1枚目");
  const maou=page.get("dialogBody").children.find(el=>el.textContent.includes("魔王ちゃん"));
  assert.equal(maou.children[0].textContent,"発動元 後列①");
  marker.onclick();
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"上下を入れ替える");
  ruleButton(page,"使う");
  ruleButton(page,"ストックに置く");
  assert.equal(page.run("b.stock[0].uid"),"lv0");
});

test("ステラソラBotは唯一出せる魔王ちゃんをクロックにせず前列に出す",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.get("botScenario").value="stella-sora-mirror";
  page.click("startBotBattle");
  page.click("confirmMulligan");
  page.run(`
    finishEndTurn();
    var b=players[1],mkMain=(uid,no)=>({uid,id:"STS/W140-"+no,cx:no==="032",faceUp:true,orientation:0});
    for(const zone of zones)b[zone]=[];
    b.hand.push(mkMain("only","008"),mkMain("cx","032"));
    b.deck.push(mkMain("remaining","004"));
    setTurnPhase("clock");
    autoRuleBotStep();
  `);
  assert.equal(page.run("b.clock.length"),0);
  assert.equal(page.run("match.turn.phase"),"main");
  page.run("autoRuleBotStep()");
  assert.equal(page.run("b.front0[0].uid"),"only");
  assert.equal(page.run("match.turn.phase"),"climax");
});

test("ステラソラBotは手札から出せなくても、攻撃可能な後列キャラを前列に移す",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.get("botScenario").value="stella-sora-mirror";
  page.click("startBotBattle");
  page.click("confirmMulligan");
  page.run(`
    finishEndTurn();
    var b=players[1];
    for(const zone of zones)b[zone]=[];
    b.back0.push({uid:"rear",id:"STS/W140-008",faceUp:true,orientation:0});
    setTurnPhase("main");
    autoRuleBotStep();
  `);
  assert.equal(page.run("b.front0[0].uid"),"rear");
  assert.equal(page.run("b.back0.length"),0);
});

test("ステラソラのCXは自分とBotがストック0枚でプレイできる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.get("botScenario").value="stella-sora-mirror";
  page.click("startBotBattle");
  page.click("confirmMulligan");
  page.run(`
    var cxCard=(uid,no,cx=false)=>({uid,id:"STS/W140-"+no,cx,faceUp:true,orientation:0});
    for(const b of players)for(const zone of zones)b[zone]=[];
    players[0].hand.push(cxCard("song","031",true),cxCard("dream","032",true));
    players[0].front0.push(cxCard("firen","002"));
    setTurnPhase("climax");
    cardClick(0,"hand",0);
  `);
  assert.equal(Boolean(page.get("dialog").open),false);
  assert.equal(page.run("selected"),null);
  assert.equal(page.run("players[0].cx.length"),0);
  page.run('players[0].clock.push(cxCard("green","008"));cardClick(0,"hand",0)');
  assert.equal(page.run("players[0].cx[0].uid"),"song");
  assert.equal(page.run("players[0].stock.length"),0);
  assert.equal(page.run("botStats(0,players[0].front0[0]).power"),4000);
  page.run('cardClick(0,"hand",0)');
  assert.equal(Boolean(page.get("dialog").open),false);
  assert.equal(page.run("selected"),null);
  assert.equal(page.run("players[0].cx[0].uid"),"song");
  page.run(`
    finishEndTurn();
    players[1].hand.push(cxCard("bot-song","031",true));
    players[1].clock.push(cxCard("bot-green","008"));
    players[1].front0.push(cxCard("bot-firen","002"));
    setTurnPhase("climax");
    autoRuleBotStep();
  `);
  assert.equal(page.run("players[1].cx[0].uid"),"bot-song");
  assert.equal(page.run("players[1].stock.length"),0);
  assert.equal(page.run("match.turn.phase"),"attack");
});

test("フィレンのCXコンボは控え室の対象が1枚なら移動先だけ選ぶ",async()=>{
  for(const choice of ["手札へ","ストックへ","使わない"]){
    const page=launch("",new Map(),null,100,null,true);
    await page.settle();
    page.get("botScenario").value="stella-sora-mirror";
    page.click("startBotBattle");
    page.click("confirmMulligan");
    page.run(`
      var b=players[0],make=(uid,no)=>({uid,id:"STS/W140-"+no,faceUp:true,orientation:0});
      b.waiting=[make("target","025")];
      b.cx=[make("song","031")];
      b.front0=[make("source","002")];
      runRuleOperation(done=>botDispatch(b.front0[0],"on_attack",done));
    `);
    assert.equal(page.get("dialogTitle").textContent,"選んだキャラをどこに置く？");
    ruleButton(page,choice);
    const zone={"手札へ":"hand","ストックへ":"stock","使わない":"waiting"}[choice];
    assert.equal(page.run(`b.${zone}.at(-1).uid`),"target");
    if(choice!=="使わない"){
      assert.match(page.get("dialogTitle").textContent,/自分のフィレン・(手札に回収|ストックへ)/);
      ruleButton(page,"確認して進む");
    }
    assert.equal(page.get("dialog").open,false);
  }
});

test("Bot戦では手動コマンドを隠し、舞台内の移動と公開領域の確認はできる",()=>{
  const page=launchRules();
  assert.equal(page.get("battleSideControl").hidden,true);
  assert.equal(page.get("shuffle").hidden,true);
  assert.equal(page.get("manualBattleHint").hidden,true);
  page.run('zoneClick(0,"deck");zoneClick(0,"stock");manualDestination(0,"hand",0)');
  assert.equal(Boolean(page.get("dialog").open),false);
  page.run('var originalUid=players[0].front0[0].uid;moveFromBoard(0,"front0",0,"back0")');
  assert.equal(page.run('players[0].back0[0].uid'),page.run('originalUid'));
  page.run('openList(0,"back0")');
  const buttons=page.get("dialogBody").children[0].children.flatMap(item=>item.children);
  assert.ok(buttons.length);
  assert.ok(buttons.every(button=>!["移動先を選択","縦向き","右90°","180°"].includes(button.textContent)));
});

test("集中はCXが0枚でも対戦ログに公開順で残す",()=>{
  const page=launchRules();
  page.run(`
    var concentration=players[0];
    concentration.deck=[...concentration.deck.filter(c=>c.cx),...concentration.deck.filter(c=>!c.cx)];
    var revealOrder=concentration.deck.slice(-2).reverse().map(c=>c.id);
    activateBrainstorm(0,concentration.front0[0],{stock:1,reveal:2});
  `);
  assert.equal(page.run('JSON.stringify(match.bot.battleLog.at(-1).cards)'),page.run("JSON.stringify(revealOrder)"));
  page.click("botBattleLog");
  assert.match(page.get("dialogBody").children[0].value,/2枚公開・CX 0枚/);
  assert.equal(page.get("close").hidden,false);
});

test("成立とキャンセルのダメージと公開順はリロード後も対戦ログで確認できる",()=>{
  const page=launchRules();
  page.run(`
    var own=players[0],opponent=players[1];
    function moveToTop(board,cx){
      const index=board.deck.findIndex(card=>card.cx===cx);
      board.deck.push(...board.deck.splice(index,1));
      return board.deck.at(-1).id;
    }
    var first=moveToTop(own,false);
    runRuleOperation(done=>botDamage(0,1,done));
    var cancelCx=moveToTop(opponent,true),beforeCx=moveToTop(opponent,false);
    runRuleOperation(done=>botDamage(1,3,done));
  `);
  const [hit,cancel]=snapshot(page).bot.battleLog;
  assert.equal(hit.p,0);
  assert.deepEqual(hit.cards,[page.run("first")]);
  assert.match(cancel.text,/キャンセル/);
  assert.equal(cancel.p,1);
  assert.deepEqual(cancel.cards,[page.run("beforeCx"),page.run("cancelCx")]);
  const reopened=launch("",page.storage);
  reopened.click("botBattleLog");
  const text=reopened.get("dialogBody").children[0].value;
  assert.match(text,/自分｜ダメージ 1枚/);
  assert.match(text,/Bot｜CXでダメージをキャンセル/);
  assert.ok(text.includes("["+cancel.cards[0]+"]、"));
});

async function launchStellaAbility(){
  const page=launchRules();
  await page.settle();
  page.run(`
    const own=players[0], opponent=players[1];
    const card=(no,uid,cx=false)=>({id:"STS/W140-"+no,uid,cx,faceUp:true,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
  `);
  return page;
}

test("コハクは捨てたLv0を登場させ、相手アタック開始時にスタンドして入れ替える",async()=>{
  const page=await launchStellaAbility();
  page.run('own.hand.push(card("038","kohaku"),card("040","laar"));own.stock.push(card("032","pay",true));autoRulePlace(0,"kohaku","front0")');
  ruleButton(page,"1．カモメのポテト ラール");
  ruleButton(page,"1．カモメのポテト ラール");
  ruleButton(page,"後列①");
  page.run('own.front0[0].orientation=90;own.back0[0].orientation=180;match.turn.player=1;setTurnPhase("attack")');
  const choose=page.get("dialogBody").children.find(el=>el.textContent.includes("コハク")&&el.textContent.includes("入れ替え"));
  assert.ok(choose);
  choose.onclick();
  ruleButton(page,"1．カモメのポテト ラール");
  assert.equal(page.run('own.front0[0].uid+":"+own.front0[0].orientation'),"laar:0");
  assert.equal(page.run('own.back0[0].uid+":"+own.back0[0].orientation'),"kohaku:0");
  assert.equal(page.run('own.stock.length'),0);
  ruleButton(page,"使わない");
});

test("ラールは自分のスタンドフェイズに起きず、条件を満たすとフロントアタックを受けた時に手札へ戻れる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.front0.push(card("040","laar"));
    own.front0[0].orientation=90;
    own.deck.push(card("016","reserve-own"),card("032","damage",true),card("016","milled"));
    opponent.front2.push(card("038","attacker"));
    opponent.deck.push(card("016","reserve"),card("016","trigger"));
    setTurnPhase("stand");
  `);
  assert.equal(page.run("own.front0[0].orientation"),90);
  page.run('match.turn.player=1;setTurnPhase("attack")');
  ruleButton(page,"使う");
  assert.equal(page.run('own.waiting[0].uid'),"milled");
  page.run('autoRuleAttack(1,"front2","attacker","front")');
  ruleButton(page,"使う");
  assert.equal(page.run('own.hand[0].uid'),"laar");
  assert.equal(page.run('own.front0.length'),0);
  assert.equal(page.run('own.waiting.some(c=>c.uid==="damage")'),true);
});

test("クルニスの2つの登場時能力は順番を選べて、自身をストックに置いた後も残りを解決する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.front1.push(card("038","ally"));
    own.deck.push(card("016","reserve"),card("030","event"),card("016","lv0"));
    own.hand.push(card("007","coronis"));
    autoRulePlace(0,"coronis","front0");
  `);
  const first=page.get("dialogBody").children.find(el=>el.textContent.includes("自身をストックへ"));
  assert.ok(first);
  first.onclick();
  ruleButton(page,"確認して進む");
  assert.equal(page.run('own.stock[0].uid'),"coronis");
  ruleButton(page,"1．銃弾のロンド コハク");
  ruleButton(page,"確認して進む");
  ruleButton(page,"確認して進む");
  assert.equal(page.run('own.hand.map(c=>c.uid).join()'),"lv0,event");
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"coronis,ally");
});

test("休暇フィレンは舞台から控え室に置かれた時だけ誘発し、落としたカードのLv合計とCXを参照する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.hand.push(card("008","discard"),card("016","fromHand"));
    own.front0.push(card("016","firen"));
    own.waiting.push(card("003","tooHigh"));
    own.deck.push(card("016","reserve"),card("008","stock"),card("025","other"),card("004","ignore"));
    own.deck.splice(2,2,card("032","cx",true),card("023","lv2"));
    runRuleOperation(done=>{botMove(own,"hand",1,"waiting");done()});
  `);
  assert.equal(Boolean(page.get("dialog").open),false);
  page.run('runRuleOperation(done=>{botMove(own,"front0",0,"waiting");done()})');
  ruleButton(page,"1．魂の取引 魔王ちゃん");
  assert.match(page.get("dialogTitle").textContent,/Lv2以下/);
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent.includes("長夜無明")),false);
  ruleButton(page,"選ばない");
  ruleButton(page,"使う");
  assert.equal(page.run('own.stock[0].uid'),"stock");
  assert.equal(page.run('own.waiting.some(c=>c.uid==="lv2")&&own.waiting.some(c=>c.uid==="cx")'),true);
});

test("Bot戦専用ページは両デッキの枚数を別々に編集し、保存した50枚で対戦を始める",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  assert.equal(page.get("setupScreen").hidden,true);
  assert.equal(page.get("botDeckEditorScreen").hidden,false);
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  const adjust=(target,name,delta)=>{
    const row=target.get("botDeckCardRows").children.find(entry=>entry.children[0].textContent===name);
    assert.ok(row,name);
    row.children[1].children[delta<0?0:2].onclick();
  };
  adjust(page,"巡遊者 グレイ",-1);
  assert.equal(page.get("startEditedBotBattle").disabled,true);
  adjust(page,"銃弾のロンド コハク",1);
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  page.click("editOpponentBotDeck");
  adjust(page,"黎明告げる凱旋歌",-1);
  adjust(page,"カモメのポテト ラール",1);
  assert.match(page.get("botDeckTotals").textContent,/相手 50\/50枚（CX 7\/8枚）/);
  assert.equal(page.get("startEditedBotBattle").disabled,true);
  adjust(page,"カモメのポテト ラール",-1);
  adjust(page,"黎明告げる凱旋歌",1);
  adjust(page,"巡遊者 グレイ",-1);
  adjust(page,"カモメのポテト ラール",1);
  assert.equal(page.get("startEditedBotBattle").disabled,false);

  const reopened=launch("",page.storage,null,100,null,true);
  await reopened.click("openBotDeckEditor");
  reopened.click("startEditedBotBattle");
  assert.equal(reopened.get("botDeckEditorScreen").hidden,true);
  assert.equal(reopened.run("match.bot.scenario"),"stella-custom");
  assert.deepEqual(ruleCounts(snapshot(reopened)),[50,50]);
  assert.equal(reopened.run('match.decks[0].cards.some(c=>c.id==="STS/W140-038")'),true);
  assert.equal(reopened.run('match.decks[0].cards.some(c=>c.id==="STS/W140-040")'),false);
  assert.equal(reopened.run('match.decks[1].cards.some(c=>c.id==="STS/W140-040")'),true);
  reopened.click("confirmMulligan");
  assert.equal(reopened.run("isAutoRules()"),true);
});

test("光り物と通常版で合計4枚を上限とし、光り物のカード番号で保存して対戦に使う",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  const row=page.get("botDeckCardRows").children.find(entry=>entry.children[0].textContent==="巡遊者 コゼット");
  const variants=row.children[0].children[1];
  const [minus,,plus]=row.children[1].children;
  assert.match(row.children[2].children[0].src,/wsstsw140t_026\.jpg$/);
  assert.equal(plus.disabled,true);
  minus.onclick();
  variants.value="STS/W140-T03SP";
  variants.onchange();
  assert.match(row.children[2].children[0].src,/wsstsw140t_002\.jpg$/);
  plus.onclick();
  assert.equal(plus.disabled,true);
  assert.equal(page.get("startEditedBotBattle").disabled,false);

  const reopened=launch("",page.storage,null,100,null,true);
  await reopened.click("openBotDeckEditor");
  reopened.click("startEditedBotBattle");
  assert.equal(reopened.run('match.decks[0].cards.find(c=>c.id==="STS/W140-T03SP").num'),1);
  assert.equal(reopened.run('match.decks[0].cards.find(c=>c.id==="STS/W140-T03").num'),3);
  assert.equal(reopened.run('botDefinition({id:"STS/W140-T03SP"}).cardNumber'),"STS/W140-T03");
  assert.match(reopened.run('effectChoiceImageUrl("STS/W140-T03SP")'),/wsstsw140t_002\.jpg$/);
});

test("ステラソラBot戦は集中0ヒットとキャンセルされたダメージをその場で見せる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("startEditedBotBattle");
  page.click("confirmMulligan");
  page.run(`
    const b=players[0];
    const put=(id,to)=>botMove(b,"deck",b.deck.findIndex(c=>c.id==="STS/W140-"+id),to);
    while(b.hand.length)botMove(b,"hand",0,"deck");
    put("008","back0");put("001","stock");put("032","deck");
    for(const id of ["019","023","068","071"])put(id,"deck");
    setTurnPhase("main");
    activateBrainstorm(0,b.back0[0],{stock:1,reveal:4,salvage:true});
  `);
  assert.match(page.get("dialogTitle").textContent,/自分の集中・CX 0枚/);
  assert.equal(page.get("dialogBody").children[0].children.length,4);
  ruleButton(page,"確認して進む");
  page.run('runRuleOperation(done=>botDamage(0,1,done))');
  assert.match(page.get("dialogTitle").textContent,/自分のCXでダメージをキャンセル/);
  assert.equal(page.get("dialogBody").children[0].children.length,1);
  ruleButton(page,"確認して進む");
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("オンライン用の新規作成はBotデッキと独立し、50枚とCX8枚を満たすデッキを登録する",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("editNewDeck");
  assert.equal(page.get("startEditedBotBattle").hidden,true);
  assert.match(page.get("botDeckTotals").textContent,/^0\/50枚/);
  page.get("builtOnlineDeckName").value="オンライン検証";
  page.get("builtOnlineDeckName").oninput();
  assert.equal(page.get("saveBuiltOnlineDeck").disabled,true);
  page.get("botDeckPreset").value="daqbe";
  page.click("applyBotDeckPreset");
  assert.equal(page.get("saveBuiltOnlineDeck").disabled,false);
  page.click("saveBuiltOnlineDeck");
  const [saved]=JSON.parse(page.storage.get(libraryKey));
  assert.equal(saved.deck.title,"オンライン検証");
  assert.equal(saved.deck.list.reduce((sum,card)=>sum+card.num,0),50);
  assert.equal(saved.deck.list.filter(card=>card.cx).reduce((sum,card)=>sum+card.num,0),8);
  assert.equal(saved.deck.list.find(card=>card.card_number==="STS/W140-094").num,1);
  assert.equal(page.get("botDeckEditorScreen").hidden,false);
  page.click("editOwnBotDeck");
  assert.equal(page.get("startEditedBotBattle").hidden,false);
  assert.match(page.get("botDeckTotals").textContent,/相手 50\/50枚/);
  const kohaku=page.get("botDeckCardRows").children.find(row=>row.children[0].textContent==="銃弾のロンド コハク");
  assert.equal(kohaku.children[1].children[1].textContent,"0");
});

test("共通のデッキ作成画面で大会を参考にした構成を保存し、Bot側に読み込んで対戦できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("editNewDeck");
  page.get("botDeckPreset").value="sendai";
  page.get("botDeckPreset").onchange();
  assert.equal(page.get("botDeckPresetLink").href,"https://ws-tcg.com/deckrecipe/5856/");
  page.click("applyBotDeckPreset");
  assert.match(page.get("botDeckTotals").textContent,/^50\/50枚（CX 8\/8枚）/);
  page.get("builtOnlineDeckName").value="仙台トリオ3位";
  page.get("builtOnlineDeckName").oninput();
  assert.equal(page.get("saveBuiltOnlineDeck").disabled,false);
  page.click("saveBuiltOnlineDeck");
  const [saved]=JSON.parse(page.storage.get(libraryKey));
  assert.equal(saved.deck.title,"仙台トリオ3位");
  assert.equal(page.get("botDeckEditorScreen").hidden,false);
  page.click("editOpponentBotDeck");
  page.get("loadBuilderDeck").value=saved.id;
  page.get("loadBuilderDeck").onchange();
  page.click("applyBuilderDeck");
  page.click("startEditedBotBattle");
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
  assert.equal(page.run('match.decks[0].cards.find(c=>c.id==="STS/W140-003").num'),2);
  assert.equal(page.run('match.decks[1].cards.find(c=>c.id==="STS/W140-003").num'),3);
  assert.deepEqual(JSON.parse(page.run('JSON.stringify(match.decks[1].cards.map(({id,num})=>[id.slice(9),num]).sort())')),[
    ["001",4],["002",4],["003",3],["004",4],["008",4],["019",1],["022",1],["023",1],["024",4],
    ["025",2],["030",3],["031",4],["032",4],["035",2],["071",4],["076",1],["T03",4]
  ]);
});

test("シアは登場時に見たカードを控え室へ置いてから回収でき、舞台から控え室へ移動した時にも誘発する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.hand.push(card("035SP","shia"),card("008","discard"),card("001","discard2"));
    own.stock.push(card("032","stock1",true),card("032","stock2",true));
    own.deck.push(card("004","reserve"),card("032","keep",true),card("023","recover"));
    autoRulePlace(0,"shia","front0");
  `);
  ruleButton(page,"1．波に先立つ兎 シア・登場時・山札の上を確認");
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"2．夢の先へ");
  ruleButton(page,"選択を確定");
  assert.equal(page.run("own.deck.at(-1).uid"),"keep");
  ruleButton(page,"1．魂の取引 魔王ちゃん");
  ruleButton(page,"1．ドリンクの誘惑 コゼット");
  assert.equal(page.run("own.stock.length"),1);
  assert.equal(page.run("own.hand.at(-1).uid"),"recover");
  page.run('runRuleOperation(done=>{botMove(own,"front0",0,"waiting");done()})');
  ruleButton(page,"1．黎明の刻 レイス");
  const shia=page.get("dialogBody").children.find(el=>el.textContent.endsWith("波に先立つ兎 シア"));
  assert.ok(shia);
  shia.onclick();
  assert.equal(page.run("own.stock.length"),0);
  assert.equal(page.run("own.hand.at(-1).uid"),"shia");
});

test("オトハの助太刀でパワーを上げ、追加コストで選んだ攻撃キャラの今回のダメージを減らす",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.level.push(card("001","level1"),card("035","level2"));
    own.hand.push(card("022S","backup"));
    own.front0.push(card("013","defender"));
    own.back0.push(card("025","cost"));
    own.stock.push(card("032","stock1",true),card("032","stock2",true));
    own.deck.push(card("004","damage"),card("004","keep"));
    opponent.front2.push(card("013","attacker"));
    opponent.back0.push(card("008","protected"));
    opponent.deck.push(card("025","reserve"),card("025","trigger"));
    match.turn.player=1;
    setTurnPhase("attack");
    autoRuleAttack(1,"front2","attacker","front");
  `);
  ruleButton(page,"千の貌を持つ女 オトハを使う");
  assert.equal(page.run('botStats(0,own.front0[0]).power'),11000);
  assert.equal(page.run("own.stock.length"),1);
  ruleButton(page,"2．巡遊者 レイス");
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent.includes("魔王ちゃん")),false);
  ruleButton(page,"1．ムーンシャドウ コゼット");
  assert.equal(page.run("own.stock.length"),0);
  assert.equal(page.run('own.waiting.some(c=>c.uid==="cost")'),true);
  assert.equal(page.run('botStats(1,opponent.front2[0]).soul'),0);
  assert.equal(page.run("own.clock.length"),0);
  assert.equal(page.get("dialog").open,false);
});

test("Botはオトハの助太刀と追加効果を使い、コストで控え室に置かれたシアの能力も解決する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.front0.push(card("013","attacker"));
    opponent.level.push(card("001","level1"),card("035","level2"));
    opponent.hand.push(card("022","backup"),card("030","discard"));
    opponent.front2.push(card("023","defender"));
    opponent.back0.push(card("035","shia"));
    opponent.stock.push(card("032","stock1",true),card("032","stock2",true),card("032","stock3",true));
    opponent.waiting.push(card("004","recover"));
    opponent.deck.push(card("001","reserve"));
    runRuleOperation(done=>autoRuleCounter(1,own.front0[0],opponent.front2[0],done));
  `);
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("opponent.back0.length"),0);
  assert.equal(page.run("opponent.hand.at(-1).uid"),"recover");
  assert.equal(page.run('botStats(1,opponent.front2[0]).power'),8000);
  assert.equal(page.run('botStats(0,own.front0[0]).soul'),0);
  assert.equal(Boolean(page.get("dialog").open),false);
});

test("新規制でアイゼンの旧プリセットを削除し、選択済みの旧レシピは修正するまでBot戦を止める",async()=>{
  assert.doesNotMatch(html,/<option value="frieren">/);
  const counts=Object.fromEntries(frieren.list.map(card=>[card.card_number,card.num]));
  const storage=new Map([["ws-stella-bot-decks-v1",JSON.stringify([counts,counts])]]);
  const page=launch("",storage,null,100,null,true);
  await page.click("openBotDeckEditor");
  assert.equal(page.get("startEditedBotBattle").disabled,true);
  assert.match(page.get("botDeckTotals").textContent,/アイゼンは1枚まで/);
  const eisen=page.get("botDeckCardRows").children.find(row=>row.children[0].textContent==="旅の日常 アイゼン");
  assert.equal(eisen.children[1].children[2].disabled,true);
  const legal=Object.fromEntries(legalFrieren.list.map(card=>[card.card_number,card.num]));
  const fixed=launch("",new Map([["ws-stella-bot-decks-v1",JSON.stringify([legal,legal])]]),null,100,null,true);
  await fixed.click("openBotDeckEditor");
  assert.equal(fixed.get("startEditedBotBattle").disabled,false);
  fixed.click("startEditedBotBattle");
  assert.deepEqual(ruleCounts(snapshot(fixed)),[50,50]);
});

test("勇者一行の像を思い出に置いて回収し、ヒンメルは各ターン最初のプレイだけ軽くなる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(number,uid,cx=false)=>({id:"SFN/"+number,uid,cx,faceUp:true,orientation:0});
    own.front0.push(fri("S128-017","statue"));
    own.stock.push(fri("S136-006","stock"),fri("S136-065","stock2"));
    own.waiting.push(fri("S108-T04","recover"));
    own.level.push(fri("S136-001","lv1"),fri("S136-001","lv2"),fri("S136-001","lv3"));
    own.deck.push(fri("S136-006","reserve"));
    own.hand.push(fri("S128-003","first"),fri("S128-003","second"));
    runRuleOperation(done=>frierenStatue(0,own.front0[0],done));
  `);
  ruleButton(page,"1．“勇者”ヒンメル");
  assert.equal(page.run("own.memory[0].uid"),"statue");
  assert.equal(page.run("own.hand.at(-1).uid"),"recover");
  assert.equal(page.run('autoRuleAttackAllowed(0,"front0",own.memory[0])'),false);
  assert.equal(page.run('autoRuleLegalPlay(0,own.hand[0],"main","character")'),"");
  page.run('autoRulePlace(0,"first","front0")');
  assert.equal(page.run("own.stock.length"),0);
  assert.match(page.run('autoRuleLegalPlay(0,own.hand[0],"main","character")'),/必要 2枚/);
});

test("チョイスでハイターが許可したイベントを回収し、トリガーしたCXはストックに置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(number,uid,cx=false)=>({id:"SFN/"+number,uid,cx,faceUp:true,orientation:0});
    const trigger=fri("S128-022OFR","choice",true);
    own.back0.push(fri("S136-005","heiter"));
    own.waiting.push(fri("S128-021","event"),fri("S136-076","noSoul"));
    runRuleOperation(done=>botResolveTriggerIcons(0,trigger,done));
  `);
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent.includes("フェルン")),false);
  ruleButton(page,"1．銅像の錆を綺麗に取る魔法");
  ruleButton(page,"手札へ");
  assert.equal(page.run("own.hand[0].uid"),"event");
  assert.equal(page.run("own.stock[0].uid"),"choice");
});

test("ヒンメルのCXコンボは下3枚のCXの枚数だけ2点を繰り返し、通常のダメージと独立する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(number,uid,cx=false)=>({id:"SFN/"+number,uid,cx,faceUp:true,orientation:0});
    own.front0.push(fri("S128-003","himmel"));
    own.back0.push(fri("S136-006","ally1"));
    own.back1.push(fri("S136-005","ally2"));
    own.cx.push(fri("S128-022","combo",true));
    opponent.deck.push(card("031","bottom1",true),card("004","bottom2"),card("032","bottom3",true));
    for(let i=0;i<5;i++)opponent.deck.push(card("001","damage"+i));
    runRuleOperation(done=>frierenHimmelCombo(0,own.front0[0],done));
  `);
  ruleButton(page,"確認して進む");
  assert.equal(page.run("opponent.waiting.map(card=>card.uid).join()"),"bottom1,bottom2,bottom3");
  assert.equal(page.run("opponent.clock.length"),4);
  assert.equal(page.run("match.bot.battleLog.filter(entry=>entry.text.startsWith(\"ダメージ\")).length"),2);
});

test("対応CXを置いた瞬間に思い出にアイゼンがなければ、控え室のアイゼン4枚を一度に思い出へ置ける",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(no,uid,cx=false)=>({id:"SFN/"+no,uid,cx,faceUp:true,orientation:0});
    own.deck.push(fri("S136-001","reserve"));
    own.hand.push(fri("S108-T09","cx",true),fri("S128-022","next-cx",true));
    own.clock.push(fri("S136-001","yellow"));
    for(let i=0;i<4;i++)own.waiting.push(fri(i===3?"S136-006S":"S136-006","eisen"+i));
    own.waiting.push(fri("S108-T04","other"));
    setTurnPhase("climax");
    autoRulePlace(0,"cx","cx");
  `);
  ruleButton(page,"すべて思い出にする");
  assert.equal(page.run("own.memory.map(c=>c.uid).join()"),"eisen0,eisen1,eisen2,eisen3");
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"other");
  page.run(`
    botMove(own,"memory",1,"waiting");
    botMove(own,"cx",0,"waiting");
    autoRulePlace(0,"next-cx","cx");
  `);
  assert.equal(Boolean(page.get("dialog").open),false);
  assert.equal(page.run('own.waiting.some(c=>c.uid==="eisen1")'),true);
});

test("アイゼンの誘発は置いた瞬間のカードを記録し、任意の枚数だけを思い出にできる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(no,uid,cx=false)=>({id:"SFN/"+no,uid,cx,faceUp:true,orientation:0});
    own.deck.push(fri("S136-001","reserve"));
    own.waiting.push(fri("S136-006","first"),fri("S136-006S","foil"));
    const queued=frierenEisenActions(0,fri("S128-022","cx",true));
    own.waiting.push(fri("S136-006","late"));
    runRuleOperation(done=>botResolveTriggered(0,queued,done));
  `);
  ruleButton(page,"2．旅の日常 アイゼン");
  ruleButton(page,"選んだカードを思い出にする");
  assert.equal(page.run("own.memory.map(c=>c.uid).join()"),"foil");
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"first,late");
});

test("思い出のアイゼン4枚分のパワーとアタック時能力が重複する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(no,uid)=>({id:"SFN/"+no,uid,faceUp:true,orientation:0});
    own.front0.push(fri("S128-003","himmel"));
    for(let i=0;i<4;i++)own.memory.push(fri("S136-006","eisen"+i),fri("S128-017","statue"+i));
    for(let i=0;i<6;i++)opponent.deck.push(card("001","top"+i));
    runRuleOperation(done=>botDispatch(own.front0[0],"on_attack",done));
  `);
  assert.equal(page.run('botStats(0,own.front0[0]).power'),13500);
  for(let i=0;i<4;i++)ruleButton(page,"山札の下に置く");
  assert.equal(page.run('opponent.deck.at(-1).uid'),"top1");
  assert.equal(Boolean(page.get("dialog").open),false);
});

test("Botのラヴィーネが手札を払い山札からカンネを登場させ、互いのアタック時能力を有効にする",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(no,uid,cx=false)=>({id:"SFN/"+no,uid,cx,faceUp:true,orientation:0});
    opponent.hand.push(fri("S136-033","lawine"),fri("S136-001","cost"));
    opponent.deck.push(fri("S136-034S","kanne"),fri("S108-T09","reserve",true),fri("S136-006","reserve2"));
    match.turn.player=1;
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"front0",done));
  `);
  assert.equal(page.run("opponent.front1[0].uid"),"kanne");
  assert.equal(page.run("opponent.waiting[0].uid"),"cost");
  page.run('runRuleOperation(done=>botDispatch(opponent.front1[0],"on_attack",done,1))');
  assert.equal(page.run("botStats(1,opponent.front1[0]).power"),3000);
  assert.equal(page.run("botStats(1,opponent.front1[0]).soul"),2);
  page.run('runRuleOperation(done=>botDispatch(opponent.front0[0],"on_attack",done,1))');
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),5000);
});

test("未来を予知できる能力は双方の山札を元の順番のまま見てストックに入る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(no,uid)=>({id:"SFN/"+no,uid,cx:false,faceUp:true,orientation:0});
    own.level.push(fri("S136-033","green"),fri("S136-001","yellow"));
    own.hand.push(fri("S136-048","event"));
    for(let i=0;i<4;i++){
      own.deck.push(fri("S136-001","own"+i));
      opponent.deck.push(card("001","opponent"+i));
    }
    autoRulePlayEvent(0,"event");
  `);
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"次の1枚を見る");
  assert.match(page.get("dialogTitle").textContent,/3枚目/);
  ruleButton(page,"ここでやめる");
  ruleButton(page,"1枚見る");
  assert.match(page.get("dialogTitle").textContent,/相手の山札/);
  ruleButton(page,"元の順番で戻す");
  assert.equal(page.run("own.deck.map(c=>c.uid).join()"),"own0,own1,own2,own3");
  assert.equal(page.run("opponent.deck.map(c=>c.uid).join()"),"opponent0,opponent1,opponent2,opponent3");
  assert.equal(page.run("own.stock[0].uid"),"event");
});

test("故郷の花は特徴持ち4枚で早出しでき、登場時回復と手札2枚を使う4ダメージを解決する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(no,uid)=>({id:"SFN/"+no,uid,cx:false,faceUp:true,orientation:0});
    own.level.push(fri("S136-001","lv1"),fri("S136-034","lv2"));
    own.clock.push(fri("S136-001","heal"));
    own.hand.push(fri("S128-002","flower"),fri("S136-006","discard0"),fri("S136-006","discard1"));
    for(const [i,slot] of ["front1","front2","back0","back1"].entries())own[slot].push(fri("S136-065","ally"+i));
    for(let i=0;i<5;i++){
      own.stock.push(fri("S136-006","pay"+i));
      opponent.deck.push(card("001","damage"+i));
    }
    own.deck.push(fri("S136-001","reserve"));
    autoRulePlace(0,"flower","front0");
  `);
  ruleButton(page,"使う");
  assert.equal(page.run("own.clock.length"),0);
  assert.equal(page.run("botStats(0,own.front0[0]).power"),10500);
  page.run('runRuleOperation(done=>botDispatch(own.front0[0],"on_attack",done))');
  ruleButton(page,"1．旅の日常 アイゼン");
  ruleButton(page,"2．旅の日常 アイゼン");
  ruleButton(page,"コストを払う");
  assert.equal(page.run("own.stock.length"),0);
  assert.equal(page.run("opponent.clock.length"),4);
});

test("メトーデはLv2以上をリバースさせるとCX条件で下5枚を落として1ダメージを与える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(no,uid,cx=false)=>({id:"SFN/"+no,uid,cx,faceUp:true,orientation:0});
    own.front0.push(fri("S136-036","methode"));
    own.cx.push(fri("S128-022","combo",true));
    opponent.front2.push(card("013","target"));
    for(let i=0;i<7;i++)opponent.deck.push(card("001","deck"+i,i===4));
    runRuleOperation(done=>botDispatch(own.front0[0],"from_hand_to_stage",done));
  `);
  assert.equal(page.run("botStats(0,own.front0[0]).power"),6500);
  page.run(`
    opponent.front2[0].orientation=180;
    runRuleOperation(done=>autoRuleResolveReversals([{owner:0,source:own.front0[0],target:opponent.front2[0],slot:"front2",sourceSlot:"front0"}],done));
  `);
  ruleButton(page,"確認して進む");
  assert.equal(page.run("opponent.waiting.length"),5);
  assert.equal(page.run("opponent.clock.length"),1);
});

test("魔法使いフリーレンはリバースした時にまだリバースしていないLv0の相手も山札下へ置ける",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.front0.push({id:"SFN/S108-T11",uid:"mage",faceUp:true,orientation:180,cx:false});
    opponent.front2.push(card("001","target"));
    opponent.deck.push(card("001","reserve"));
    runRuleOperation(done=>autoRuleResolveReversals([{owner:1,source:opponent.front2[0],target:own.front0[0],slot:"front0",sourceSlot:"front2"}],done));
  `);
  ruleButton(page,"山札の下に置く");
  assert.equal(page.run("opponent.front2.length"),0);
  assert.equal(page.run("opponent.deck[0].uid"),"target");
});

test("南の勇者の登場時にイベントを回収し、能力を与えた味方のリバースで早出しの相手をクロックへ送る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(no,uid)=>({id:"SFN/"+no,uid,cx:false,faceUp:true,orientation:0});
    own.level.push(fri("S136-033","green"),fri("S136-001","yellow"));
    own.hand.push(fri("S136-046","hero"),fri("S136-006","discard"));
    own.stock.push(fri("S136-006","cost"));
    own.waiting.push(fri("S136-048","event"));
    own.deck.push(fri("S136-001","reserve"));
    opponent.deck.push(card("001","reserve2"));
    opponent.front2.push(card("004","early"));
    opponent.clock.push(card("001","replace"));
    autoRulePlace(0,"hero","front0");
  `);
  ruleButton(page,"1．人類最強 南の勇者・登場時・最大2枚にリバース時能力を付与");
  ruleButton(page,"人類最強 南の勇者");
  ruleButton(page,"選択を確定");
  ruleButton(page,"1．旅の日常 アイゼン");
  ruleButton(page,"1．未来を予知できる能力");
  assert.equal(page.run("own.hand[0].uid"),"event");
  page.run(`
    own.front0[0].orientation=180;
    runRuleOperation(done=>autoRuleResolveReversals([{owner:1,source:opponent.front2[0],target:own.front0[0],slot:"front0",sourceSlot:"front2"}],done));
  `);
  ruleButton(page,"クロックを入れ替える");
  assert.equal(page.run("opponent.clock[0].uid"),"early");
  assert.equal(page.run("opponent.waiting[0].uid"),"replace");
});

test("Botはメインで確実に勝てる対面を作り、ダイレクトよりそのフロントから殴る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ownCard=(uid,power)=>({...card("001",uid),botPower:power});
    opponent.front0.push(ownCard("strong",6500));
    opponent.front1.push(ownCard("weak",1000));
    own.front0.push(ownCard("target",4000));
    match.turn.player=1;
    match.turn.number=2;
    match.bot.scenario="stella-sora-mirror";
    setTurnPhase("main");
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.front2[0].uid"),"strong");
  page.run(`
    opponent.deck.push(ownCard("trigger",1000),ownCard("reserve",1000));
    own.deck.push(ownCard("damage",1000),ownCard("reserve2",1000));
    setTurnPhase("attack");
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.front2[0].orientation"),90);
  assert.equal(page.run('opponent.front0.concat(opponent.front1).find(c=>c.uid==="weak").orientation'),0);
  ruleButton(page,"確認して進む");
  ruleButton(page,"確認して進む");
  assert.equal(page.run("own.front0[0].orientation"),180);
});

test("Botはパワー不足でもサイドで攻撃し、トリガーをストックに置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    opponent.front0.push(card("001","attacker"));
    opponent.deck.push(card("001","reserve"),card("001","trigger"));
    own.front2.push(card("004","lv3"));
    own.deck.push(card("001","reserve2"));
    match.turn.player=1;
    setTurnPhase("attack");
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.front0[0].orientation"),90);
  assert.equal(page.run("opponent.stock[0].uid"),"trigger");
  assert.equal(page.run("own.clock.length"),0);
  assert.equal(page.run("own.front2[0].orientation"),0);
});

test("Botは前列2枚と手札4枚があればクロックを省略する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    for(let i=0;i<4;i++)opponent.hand.push(card("001","hand"+i));
    opponent.front0.push(card("001","front0"));
    opponent.front1.push(card("001","front1"));
    match.bot.scenario="stella-sora-mirror";
    match.turn.player=1;
    setTurnPhase("clock");
    autoRuleBotStep();
  `);
  assert.equal(page.run("match.turn.phase"),"main");
  assert.equal(page.run("opponent.clock.length"),0);
  assert.equal(page.run("opponent.hand.length"),4);
});

test("Botは勝てる対面がなければ空き枠へ移動し、ソウルが高いサイドよりダイレクトを優先する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    opponent.front0.push({...card("001","side"),botSoul:5});
    opponent.front1.push(card("001","mover"));
    own.front2.push(card("004","occupied0"));
    own.front1.push(card("004","occupied1"));
    match.turn.player=1;
    match.turn.number=2;
    match.bot.scenario="stella-sora-mirror";
    setTurnPhase("main");
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.front2.length"),1);
  page.run(`
    opponent.front0.splice(0);
    opponent.front1.splice(0);
    opponent.front0.push({...card("001","side"),botSoul:8});
    opponent.deck.push(card("001","reserve"),card("001","trigger"));
    own.deck.push(card("001","reserve2"),card("001","damage"));
    setTurnPhase("attack");
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.front2[0].orientation"),90);
  assert.equal(page.run("opponent.front0[0].orientation"),0);
  assert.match(page.run("match.bot.log.join()"),/ダイレクトを優先/);
});


test("ステラソラBotも攻撃回数が減る場合に集中を1回使う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    opponent.front0.push(card("001","front"));
    opponent.back0.push(card("T03","support"));
    opponent.back1.push(card("008","brainstorm"));
    opponent.stock.push(card("001","starting-stock"));
    for(let i=0;i<12;i++){
      opponent.deck.push(card("002","trigger"+i));
      own.deck.push(card("001","damage"+i));
    }
    match.turn.player=1;
    match.turn.number=2;
    match.bot.scenario="stella-sora-mirror";
    setTurnPhase("main");
    autoRuleBotStep();
  `);
  assert.equal(page.get("dialogTitle").textContent,"Botの集中・CX 0枚");
  ruleButton(page,"確認して進む");
  page.run(`
    match.bot.scenario=autoRuleScenario;
    setTurnPhase("attack");
    for(let i=0;i<3;i++)autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.stock.length"),2);
  assert.equal(page.run("botSlots.slice(0,3).filter(slot=>opponent[slot][0]?.orientation===90).length"),2);
});

test("Botはレベル1でフィレンに合う色を選び、対応CXで次のターンの手札を補う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    opponent.hand.push(card("032","other-cx",true),card("002","firen"),card("031R","song",true));
    for(let i=0;i<6;i++)opponent.clock.push(card("076","blue"+i));
    opponent.clock.push(card("008","green"));
    opponent.waiting.push(card("025","salvage"));
    for(let i=0;i<5;i++){
      opponent.deck.push(card("001","trigger"+i));
      own.deck.push(card("001","damage"+i));
    }
    match.turn.player=1;
    match.turn.number=2;
    match.bot.scenario="stella-sora-mirror";
    openMandatoryLevel(1,()=>{});
    setTurnPhase("main");
    autoRuleBotStep();
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.level[0].uid"),"green");
  assert.equal(page.run("opponent.cx[0].uid"),"song");
  assert.equal(page.run('botSlots.slice(0,3).some(slot=>opponent[slot][0]?.uid==="firen")'),true);
  page.run("autoRuleBotStep()");
  ruleButton(page,"確認して進む");
  ruleButton(page,"確認して進む");
  ruleButton(page,"確認して進む");
  assert.equal(page.run("opponent.stock.length"),1);
  assert.equal(page.run("opponent.hand.at(-1).uid"),"salvage");
  assert.equal(page.get("botRecovery").hidden,false);
});

test("フィレン連動で回収できるときは、手札に展開札がなくても集中を温存する",async()=>{
  for(const recoverable of [true,false]){
    const page=await launchStellaAbility();
    page.run(`
      scheduleBotTurn=()=>{};
      match.bot.scenario=stellaCustomScenario;
      Object.assign(match.turn,{player:1,number:4,phase:"main"});
      opponent.level.push(card("008","green"));
      opponent.front0.push(card("002","firen"));
      opponent.hand.push(card("031","song",true));
      opponent.back0.push(card("008","brainstorm"));
      opponent.stock.push(card("001","stock"));
      if(${recoverable})opponent.waiting.push(card("025","recoverable"));
      for(let i=0;i<6;i++)opponent.deck.push(card("001","deck"+i));
      own.deck.push(card("001","rival"));
      autoRuleBotStep();
    `);
    if(!recoverable)ruleButton(page,"確認して進む");
    assert.equal(page.run("opponent.stock.length"),Number(recoverable));
    assert.equal(page.run("match.turn.phase"),"climax");
  }
});


test("Botは出せるキャラがなければ、集中で外した後にもう一度集中できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    opponent.back0.push(card("008","concentration1"));
    opponent.back1.push(card("008","concentration2"));
    opponent.stock.push(card("001","stock1"),card("001","stock2"));
    for(let i=0;i<10;i++)opponent.deck.push(card("001","miss"+i));
    match.turn.player=1;
    match.turn.number=2;
    match.bot.scenario="stella-sora-mirror";
    setTurnPhase("main");
    autoRuleBotStep();
  `);
  for(let i=0;i<2;i++){
    assert.equal(page.get("dialogTitle").textContent,"Botの集中・CX 0枚");
    ruleButton(page,"確認して進む");
  }
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("match.turn.phase"),"climax");
});

test("手札が6枚あるBotはフィレンの対応をストックに置き、対象を公開する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    for(let i=0;i<6;i++)opponent.hand.push(card("001","hand"+i));
    opponent.front0.push(card("002","firen"));
    opponent.cx.push(card("031","song",true));
    opponent.waiting.push(card("025","salvage"));
    match.bot.scenario="stella-sora-mirror";
    runRuleOperation(done=>botDispatch(opponent.front0[0],"on_attack",done,1));
  `);
  assert.equal(page.get("dialogTitle").textContent,"Botのフィレン・ストックへ");
  assert.equal(page.run("opponent.stock[0].uid"),"salvage");
  ruleButton(page,"確認して進む");
});

test("Botは集中で回収したカードを表示し、出せるキャラが手に入れば2回目を使わない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    opponent.back0.push(card("008","concentration1"));
    opponent.back1.push(card("008","concentration2"));
    opponent.stock.push(card("032","stock1",true),card("032","stock2",true));
    for(let i=0;i<8;i++)opponent.deck.push(card("T03","found"+i));
    opponent.deck.push(card("031","hit",true));
    match.turn.player=1;
    match.turn.number=2;
    match.bot.scenario="stella-sora-mirror";
    setTurnPhase("main");
    autoRuleBotStep();
  `);
  assert.equal(page.get("dialogTitle").textContent,"Botの集中・CX 1枚");
  ruleButton(page,"確認して進む");
  assert.equal(page.get("dialogTitle").textContent,"Botの集中・手札に回収");
  assert.equal(page.get("dialogBody").children[0].children.length,1);
  ruleButton(page,"確認して進む");
  assert.equal(page.run("opponent.stock.length"),1);
  assert.equal(page.run("match.turn.phase"),"climax");
  assert.ok(page.run("botSlots.slice(0,3).some(slot=>opponent[slot][0]?.uid.startsWith('found'))"));
});

test("BotのマリガンはLv0とレベル1の対応CXを残し、重複CXや終盤札を交換する",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.get("botScenario").value="stella-sora-mirror";
  page.click("startBotBattle");
  page.run(`
    const b=players[1];
    while(b.hand.length)botMove(b,"hand",0,"deck");
    for(const number of ["001","031","031","076","094"]){
      const i=b.deck.findIndex(card=>card.id.endsWith("-"+number));
      botMove(b,"deck",i,"hand");
    }
  `);
  const original=JSON.parse(page.run("JSON.stringify(players[1].hand)"));
  page.click("confirmMulligan");
  const after=snapshot(page);
  assert.equal(after.players[1].hand.length,5);
  assert.ok(after.players[1].hand.some(card=>card.uid===original[0].uid));
  assert.ok(after.players[1].hand.some(card=>card.uid===original[1].uid));
  assert.deepEqual(after.players[1].waiting.map(card=>card.uid),original.slice(2).reverse().map(card=>card.uid));
  assert.ok(after.bot.battleLog.some(entry=>entry.p===1&&entry.text==="マリガンで3枚交換"));
  assert.deepEqual(ruleCounts(after),[50,50]);
});

test("Botはレベル0でフィレンの対応CXを温存し、レベル置場は対応の緑を優先する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.decks[1]=stellaDeck;
    match.bot.scenario="stella-sora-mirror";
    match.turn.player=1;
    match.turn.number=2;
    opponent.front0.push(card("001","front"));
    opponent.hand.push(card("031","song",true));
    opponent.clock.push(card("076","blue"));
    for(let i=0;i<5;i++)opponent.clock.push(card("076","blue"+i));
    opponent.clock.push(card("008","green"));
    setTurnPhase("climax");
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.cx.length"),0);
  assert.equal(page.run("opponent.hand[0].uid"),"song");
  page.run("openMandatoryLevel(1,()=>{})");
  assert.equal(page.run("opponent.level[0].uid"),"green");
});

test("フリーレンのBotは対応CXが手札にあれば、レベル0のうちに勇者ヒンメルを回収する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.decks[1]=frierenDeck;
    match.bot.scenario="stella-custom";
    const fri=(no,uid,cx=false)=>({id:"SFN/"+no,uid,cx,faceUp:true,orientation:0});
    opponent.hand.push(fri("S108-T09","cx",true));
    opponent.waiting.push(fri("S136-001","level0"),fri("S108-T04","combo"));
    stellaSalvage(1,frierenAlly,()=>{});
  `);
  assert.equal(page.run("opponent.hand.at(-1).uid"),"combo");
});

test("Botはフィレンの登場時、同名を控え室または手札から用意して2面展開する",async()=>{
  for(const duplicateZone of ["waiting","hand","deck"]){
    const page=await launchStellaAbility();
    page.run(`
      match.decks[1]=stellaDeck;
      match.bot.scenario="stella-sora-mirror";
      match.turn.player=1;
      match.turn.number=4;
      opponent.level.push(card("008","green"));
      opponent.hand.push(card("002","firen"),card("031","song",true),card("094","spare"));
      opponent.deck.push(card("001","deck"));
      opponent[${JSON.stringify(duplicateZone)}].push(card("002SP","duplicate"));
      setTurnPhase("main");
      autoRuleBotStep();
    `);
    const expected=duplicateZone==="deck"?"firen":"duplicate,firen";
    assert.equal(page.run('botSlots.slice(0,3).flatMap(slot=>opponent[slot]).map(c=>c.uid).sort().join()'),expected,duplicateZone);
    assert.ok(page.run('opponent.hand.some(c=>c.uid==="song")'));
    assert.equal(page.run('opponent.hand.some(c=>c.uid==="spare")'),duplicateZone!=="waiting");
  }
});


test("カード情報のみの収録カードを含むデッキはBot戦を開始できない",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.run(`
    const newDeck={...stellaDeck,cards:stellaDeck.cards.map(card=>
      card.id==="STS/W140-094"?{...card,id:"STS/W140-014"}:card)};
    startBotMatch(newDeck,stellaCustomScenario,stellaDeck);
  `);
  assert.equal(page.run("isDeckSetup()"),true);
  assert.match(page.get("setupNotice").textContent,/Bot未対応/);
});

test("スタンバイでレベル＋1までのキャラをレストで出し、ルビーが対応CXを使ってスタンドする",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const oshi=(number,uid,cx=false)=>({id:"OSK/"+number,uid,cx,faceUp:true,orientation:0});
    match.turn.player=1;
    match.turn.phase="climax";
    opponent.level.push(oshi("S133-003","red"),oshi("S133-043","second"));
    opponent.back0.push(oshi("S133-003","ally-1"));
    opponent.back1.push(oshi("S133-043","ally-2"));
    opponent.waiting.push(oshi("S133-037","ruby"),oshi("S133-003","recover"));
    opponent.hand.push(oshi("S133-059","standby",true));
    opponent.deck.push(oshi("S133-003","deck"));
    autoRuleResolvePlay(1,0,"cx",()=>{});
  `);
  assert.equal(page.run("opponent.front0[0].orientation"),90);
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),11000);
  page.run('match.turn.phase="attack";autoRuleAttackStart(()=>{});');
  assert.equal(page.run("opponent.front0[0].orientation"),0);
  assert.equal(page.run("opponent.cx.length"),0);
  assert.equal(page.run('opponent.waiting.some(card=>card.uid==="standby")'),true);
  assert.equal(page.run("opponent.hand[0].uid"),"recover");
});

test("ルビーの攻撃時コンボは公開した山札上を残し、そのレベル以下のキャラだけ回収する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const oshi=(number,uid,cx=false)=>({id:"OSK/"+number,uid,cx,faceUp:true,orientation:0});
    match.turn.player=1;
    opponent.front0.push(oshi("S133-043","ruby"));
    opponent.back0.push(oshi("S133-003","ally"));
    opponent.deck.push(oshi("S133-059","top",true));
    opponent.cx.push(oshi("S133-060","combo",true));
    opponent.waiting.push(oshi("S133-037","too-high"),oshi("S133-003","eligible"));
    botDispatch(opponent.front0[0],"on_attack",()=>{},1);
  `);
  assert.equal(page.run("opponent.deck.at(-1).uid"),"top");
  assert.equal(page.run("opponent.hand[0].uid"),"eligible");
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),8000);
});

test("双星は芸能界4枚で早出しでき、登場時に回復し、バトルに勝つと手札へ戻れる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const oshi=(number,uid)=>({id:"OSK/"+number,uid,faceUp:true,orientation:0,cx:false});
    match.turn.player=1;
    match.turn.phase="main";
    for(const slot of botSlots.slice(1))opponent[slot].push(oshi("S133-003",slot));
    opponent.hand.push(oshi("S121-030","aqua-ruby"));
    opponent.level.push(oshi("S133-003","red"),oshi("S133-043","second"));
    opponent.clock.push(oshi("S133-003","damage"));
    opponent.stock.push(oshi("S133-003","stock1"),oshi("S133-003","stock2"));
    opponent.deck.push(oshi("S133-003","deck"));
    own.front2.push(card("001","opponent"));
  `);
  assert.equal(page.run('autoRuleLegalPlay(1,opponent.hand[0],"main","character")'),"");
  page.run('autoRuleResolvePlay(1,0,"front0",()=>{});');
  assert.equal(page.run("opponent.clock.length"),0);
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),10000);
  page.run('autoRuleResolveReversals(botBattle(1,"front0","aqua-ruby","opponent","front2"),()=>{});');
  assert.equal(page.run("opponent.hand[0]?.uid"),"aqua-ruby");
});

test("ツクヨミは自身以外を強化し、コストを払いクロックの下の札も回収する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const oshi=(number,uid)=>({id:"OSK/"+number,uid,faceUp:true,orientation:0,cx:false});
    match.turn.player=1;
    opponent.back0.push(oshi("S133-046","tsukuyomi"));
    opponent.front0.push(oshi("S133-003","ally"));
    opponent.stock.push(oshi("S133-003","stock1"),oshi("S133-003","stock2"));
    opponent.hand.push(oshi("S133-003","discard"));
    opponent.clock.push(oshi("S133-003","bottom"),oshi("S133-043","top"));
  `);
  assert.equal(page.run("botStats(1,opponent.back0[0]).power"),5000);
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),2500);
  page.run('oshiTsukuyomiClock(1,opponent.back0[0],()=>{});');
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("opponent.back0[0].orientation"),90);
  assert.equal(page.run("opponent.hand[0].uid"),"bottom");
  assert.equal(page.run("opponent.clock[0].uid"),"top");
});

test("メモ魔の助太刀は芸能界のキャラの枚数だけ相手の山札の下を落とす",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const oshi=(number,uid)=>({id:"OSK/"+number,uid,faceUp:true,orientation:0,cx:false});
    opponent.front0.push(oshi("S133-003","defender"));
    opponent.back0.push(oshi("S133-046","ally"));
    opponent.hand.push(oshi("S107-093","backup"));
    opponent.stock.push(oshi("S133-003","stock"));
    opponent.level.push(oshi("S133-003","lv1"),oshi("S133-003","lv2"));
    own.deck.push(card("001","bottom"),card("001","middle"),card("001","top"));
    autoRuleCounter(1,card("001","attacker"),opponent.front0[0],()=>{});
  `);
  assert.equal(page.run("opponent.front0[0].turnPowerBonus"),3000);
  assert.equal(page.run('own.waiting.map(card=>card.uid).join()'),"bottom,middle");
  assert.equal(page.run("own.deck[0].uid"),"top");
});

test("個人間オーディションは山札上の1枚を手札に加え、青の手札を捨てると戻る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const oshi=(number,uid)=>({id:"OSK/"+number,uid,faceUp:true,orientation:0,cx:false});
    opponent.front0.push(oshi("S133-003","ally"));
    opponent.hand.push(oshi("S133-095","event"),oshi("S133-061","blue"));
    opponent.stock.push(oshi("S133-003","stock"));
    opponent.deck.push(oshi("S133-003","unseen"),oshi("S133-003","third"),oshi("S133-003","second"),oshi("S133-003","first"));
    const definition=botDefinition(opponent.hand[0]);
    autoRuleResolveEvent(1,0,definition,autoRuleEventEffect(definition),()=>{});
  `);
  assert.equal(page.run('opponent.hand.map(card=>card.uid).join()'),"first,event");
  assert.equal(page.run('opponent.waiting.map(card=>card.uid).sort().join()'),"blue,second,stock,third");
  assert.equal(page.run("opponent.deck[0].uid"),"unseen");
});

test("9KFNGの21種すべてで推しの子同士のBot戦を開始できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.click("openBotDeckEditor");
  await page.settle();
  for(const tab of ["editOwnBotDeck","editOpponentBotDeck"]){
    page.click(tab);
    page.get("botDeckPreset").value="sakurarium";
    page.click("applyBotDeckPreset");
  }
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  page.click("startEditedBotBattle");
  for(const p of [0,1]){
    assert.equal(page.run(`match.decks[${p}].cards.length`),21);
    assert.equal(page.run(`match.decks[${p}].cards.reduce((n,c)=>n+c.num,0)`),50);
    assert.equal(page.run(`match.decks[${p}].cards.filter(c=>c.cx).reduce((n,c)=>n+c.num,0)`),8);
  }
  assert.equal(page.run('match.phase'),"mulligan");
});

test("聖夜のアイはリバース時にレベル0の相手もリバースできる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid)=>({id:"OSK/S"+n,uid,faceUp:true,orientation:0,cx:false});
    match.turn.player=0;
    own.front0.push(osk("133-061","attacker"));
    opponent.front2.push(osk("121-027","ai"));
    autoRuleResolveReversals(botBattle(0,"front0","attacker","ai","front2"),()=>{});
  `);
  assert.equal(page.run("own.front0[0].orientation"),180);
  assert.equal(page.run("opponent.front2[0].orientation"),180);
});

test("暗闇のアクアは自分を思い出に置き、別の芸能界キャラを手札へ戻す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid)=>({id:"OSK/S"+n,uid,faceUp:true,orientation:0,cx:false});
    opponent.back0.push(osk("107-035","aqua"));
    opponent.front2.push(osk("133-061","target"));
    opponent.stock.push(osk("133-003","payment"));
    oshiAquaCover(1,opponent.front2[0],()=>{});
  `);
  assert.equal(page.run("opponent.memory[0].uid"),"aqua");
  assert.equal(page.run("opponent.hand[0].uid"),"target");
  assert.equal(page.run("opponent.stock.length"),0);
});

test("集中でCXをめくった分だけ上3枚から獲得し、残りを控え室へ置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid,cx=false)=>({id:"OSK/S"+n,uid,faceUp:true,orientation:0,cx});
    opponent.back0.push(osk("133-P01","source"));
    opponent.stock.push(osk("133-003","stock"));
    for(let i=0;i<9;i++)opponent.deck.push(osk(i===7?"133-059":"133-003","deck-"+i,i===7));
    const source=opponent.back0[0];
    resolveBrainstorm(1,source,botDefinition(source).effects[0].brainstorm,()=>{});
  `);
  assert.equal(page.run("opponent.hand[0].uid"),"deck-4");
  assert.equal(page.run("opponent.waiting.length"),7);
  assert.equal(page.run("opponent.deck.length"),2);
});

test("クリスマスかなで移動を止められても舞台から控え室へは置ける",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid)=>({id:"OSK/S"+n,uid,faceUp:true,orientation:0,cx:false});
    opponent.front0.push(osk("133-001","kana"));
    own.front2.push(osk("133-061","akane"));
    botDispatch(opponent.front0[0],"from_hand_to_stage",()=>{},1);
  `);
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),3500);
  assert.equal(page.run('botMove(own,"front2",0,"front1")'),null);
  assert.equal(page.run('botMove(own,"front2",0,"waiting").uid'),"akane");
  assert.equal(page.run("own.waiting[0].oshiLockedUntil"),undefined);
});

test("暗闇のアクアは2回トリガーした後、上のストックだけを控え室へ置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid)=>({id:"OSK/S"+n,uid,faceUp:true,orientation:0,cx:false});
    match.turn.player=1;
    match.turn.phase="attack";
    match.turn.number=3;
    opponent.front0.push(osk("107-035","aqua"));
    opponent.stock.push(osk("133-003","old"));
    opponent.deck.push(osk("133-003","left"),osk("133-003","second"),osk("133-003","first"));
    for(let i=0;i<5;i++)own.deck.push(osk("133-003","damage-"+i));
    autoRuleAttack(1,"front0","aqua","direct");
  `);
  assert.equal(page.run('opponent.stock.map(card=>card.uid).join()'),"old,first");
  assert.equal(page.run("opponent.waiting.at(-1).uid"),"second");
  assert.equal(page.run("own.clock.length"),2);
});

test("バレンタインかなの早出しは控え室CXが2枚以下か6枚以上で有効になる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const kana={id:"OSK/S133-063",uid:"kana",faceUp:true,orientation:0,cx:false};
    const cx={id:"OSK/S133-059",faceUp:true,orientation:0,cx:true};
    const kanaLevel=n=>{
      opponent.waiting=Array.from({length:n},(_,i)=>({...cx,uid:"cx-"+i}));
      return autoRuleHandLevel(1,kana,botDefinition(kana));
    };
  `);
  assert.equal(page.run("[0,2,3,5,6,8].map(kanaLevel).join()"),"2,2,3,3,2,2");
});

test("共鳴の手札コストは、公開できる個人間オーディションを残す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const event={id:"OSK/S133-095",uid:"event",faceUp:true,orientation:0,cx:false};
    const ruby={id:"OSK/S133-082",uid:"ruby",faceUp:true,orientation:0,cx:false};
    opponent.hand.push(event);
    let paid;
    oshiHandCost(1,0,()=>true,result=>{paid=result},{resonance:true});
    const declined=paid===false&&opponent.hand[0]===event;
    opponent.hand.push(ruby);
    oshiHandCost(1,0,()=>true,result=>{paid=result},{resonance:true});
  `);
  assert.equal(page.run("declined&&paid===true"),true);
  assert.equal(page.run("opponent.waiting.at(-1).uid"),"ruby");
  assert.equal(page.run("opponent.hand[0].uid"),"event");
});

test("R6D3Nと13VHL0をプリセットから対戦に設定できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.click("openBotDeckEditor");
  await page.settle();
  for(const [tab,preset] of [["editOwnBotDeck","r6d3n"],["editOpponentBotDeck","vhl0"]]){
    page.click(tab);
    page.get("botDeckPreset").value=preset;
    page.click("applyBotDeckPreset");
  }
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  page.click("startEditedBotBattle");
  assert.equal(page.run("match.phase"),"mulligan");
  assert.equal(page.run("match.decks.map(d=>d.cards.length).join()"),"19,21");
  assert.equal(page.run("match.decks.map(d=>d.cards.reduce((sum,c)=>sum+c.num,0)).join()"),"50,50");
  assert.equal(page.run("match.decks.map(d=>d.cards.filter(c=>c.cx).reduce((sum,c)=>sum+c.num,0)).join()"),"8,8");
  assert.equal(page.run('match.decks[0].cards.find(c=>c.id==="OSK/S133-013").num'),4);
  assert.equal(page.run('match.decks[1].cards.find(c=>c.id==="OSK/S121-045").num'),2);
});

test("経験MEMちょは合計5で強化と手札アンコールを得る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid)=>({id:"OSK/S"+n,uid,faceUp:true,orientation:0,cx:false});
    match.turn.player=1;
    const mem=osk("133-013","mem");
    opponent.front0.push(mem);
    opponent.hand.push(osk("133-003","cost"));
    opponent.level.push(osk("133-037","level3"));
  `);
  assert.equal(page.run("botStats(1,mem).power"),7000);
  assert.equal(page.run("oshiEncoreHand(1,mem).length"),0);
  page.run('opponent.level.push(osk("121-047","level2"));');
  assert.equal(page.run("botStats(1,mem).power"),12000);
  page.run('oshiHandEncore(1,"front0",mem,oshiEncoreHand(1,mem)[0]);');
  assert.equal(page.run("opponent.front0[0].orientation"),90);
  assert.equal(page.run("opponent.waiting[0].uid"),"cost");
});

test("本番前ルビーの助太刀でリバースした相手を思い出へ置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid)=>({id:"OSK/S"+n,uid,faceUp:true,orientation:0,cx:false});
    match.turn.player=0;
    own.front0.push(osk("133-003","attacker"));
    opponent.front2.push(osk("107-034","defender"));
    opponent.hand.push(osk("107-014","backup"));
    opponent.level.push(osk("133-037","level1"),osk("121-047","level2"));
    opponent.stock.push(osk("133-003","stock"));
    autoRuleCounter(1,own.front0[0],opponent.front2[0],()=>{});
    const result=botBattle(0,"front0","attacker","defender","front2");
    autoRuleResolveReversals(result,()=>{});
  `);
  assert.equal(page.run("own.memory[0]?.uid"),"attacker");
  assert.equal(page.run("opponent.front2[0].turnPowerBonus"),3000);
});

test("Bot戦の実カードは能力情報があっても手札と拡大に選択した版の画像を表示する",async()=>{
  const page=await launchStellaAbility();
  const face=page.run(`
    const christmasKana={id:"OSK/S133-001SSP",cx:false};
    const handFace=document.createElement("div");
    renderHandCardFace(handFace,christmasKana);
    showCardDetail(christmasKana);
    handFace;
  `);
  assert.equal(face.children.length,1);
  assert.match(face.children[0].src,/wsosks133_002\.jpg$/);
  const zoom=page.get("dialogBody").children[0];
  assert.equal(zoom.children.length,1);
  assert.equal(zoom.children[0].children[0].src,face.children[0].src);

  const img=face.children[0];
  img.remove=()=>face.children.shift();
  img.onerror();
  assert.match(img.src,/osk_s133_001ssp\.png$/);
  img.onerror();
  assert.ok(face.children.some(child=>child.className==="practice-card-face"));
});

test("アタック宣言で連鎖した退場時能力をすべて解決してからトリガーする",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;
    match.turn.phase="attack";
    match.turn.number=3;
    opponent.front0.push(card("001","attacker"));
    opponent.back0.push(card("035","first"));
    opponent.back1.push(card("016","second"));
    opponent.deck.push(card("001","keep"),card("001","trigger"));
    for(let i=0;i<5;i++)own.deck.push(card("001","damage-"+i));
    const original=botTriggeredActions, trace=[];
    botTriggeredActions=(p,source,timing,context)=>{
      if(source.uid==="attacker"&&timing==="on_attack")return [{run:next=>{
        trace.push("宣言");
        botMove(opponent,"back0",0,"waiting");
        next();
      }}];
      if(timing==="from_stage_to_waiting")return [{run:next=>{
        trace.push(source.uid+":"+opponent.stock.length);
        if(source.uid==="first")botMove(opponent,"back1",0,"waiting");
        next();
      }}];
      return original(p,source,timing,context);
    };
    autoRuleAttack(1,"front0","attacker","direct");
  `);
  assert.equal(page.run("trace.join()"),"宣言,first:0,second:0");
  assert.equal(page.run("opponent.stock.at(-1).uid"),"trigger");
});

test("正面からのダメージを無効にしてもバトルを行い、クロック送り後のバーンは通る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;
    match.turn.phase="attack";
    match.turn.number=3;
    const attacker=card("004","attacker");
    const guard={...card("001","guard"),botEntryBattleBuff:{blocksOpposingDamage:true,until:3}};
    botDefinition(attacker).reverseMove={zone:"clock",damage:3};
    opponent.front0.push(attacker);
    own.front2.push(guard);
    opponent.deck.push(card("001","keep"),card("001","trigger"));
    for(let i=0;i<6;i++)own.deck.push(card("001","damage-"+i));
    autoRuleAttack(1,"front0","attacker","front");
  `);
  assert.equal(page.run('own.clock.map(card=>card.uid).join()'),"guard,damage-5,damage-4,damage-3");
  assert.equal(page.run("own.front2.length"),0);
  assert.equal(page.run("own.deck.length"),3);
});

test("実カードのマリガンは能力情報があっても選択前後で5枚とも画像を保つ",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.mulliganPlayer=0;
    own.hand.push(...["S133-013","S107-014","S107-044SP","S133-059","S133-037"].map((number,i)=>
      ({id:"OSK/"+number,uid:"opening-"+i,cx:i===3,faceUp:true,orientation:0})));
    renderMulligan();
  `);
  const root=page.get("mulliganCards");
  const choice=i=>root.children[i].children[0];
  const images=()=>root.children.map((_,i)=>choice(i).children[0].src);
  const initial=images();
  assert.equal(initial.length,5);
  assert.ok(initial.every(url=>url.includes("c-labo-online.jp")));
  assert.match(initial[2],/wsosks107_011\.jpg$/);
  choice(4).onclick();
  assert.deepEqual(images(),initial);
  assert.equal(choice(4).children[1].textContent,"交換");
  assert.match(page.get("mulliganProgress").textContent,/交換 1枚$/);
  choice(4).onclick();
  assert.deepEqual(images(),initial);
  assert.equal(choice(4).children[1].textContent,"残す");
});

test("Bot戦でストックがなくてもアンコールを見送って次に進める",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.front0.push({...card("001","reversed"),orientation:180});
    own.deck.push(card("001","own-deck"));
    opponent.deck.push(card("001","opponent-deck"));
    match.turn.player=0;
    encoreAction("enter");
    openEncoreAction();
  `);
  assert.equal(page.get("dialogTitle").textContent,"リバースしたキャラを選ぶ");
  page.get("dialogBody").children[0].children[0].onclick();
  assert.equal(page.get("dialogTitle").textContent,"アンコール方法");
  assert.equal(page.get("dialogBody").children[0].textContent,"アンコールしない");
  ruleButton(page,"アンコールしない");
  assert.equal(page.run("own.waiting.at(-1).uid"),"reversed");
  assert.equal(page.run("match.encore.step"),"complete");
});

test("フリーレンBotは攻撃要員がいないとき唯一のCXをクロックして展開する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const sfn=(n,uid,cx=false)=>({id:"SFN/"+n,uid,cx,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.turn.player=1;
    match.turn.number=8;
    match.turn.phase="clock";
    opponent.level.push(sfn("S108-T04","level-one"),sfn("S128-003","level-two"));
    opponent.hand.push(sfn("S108-T09","only-hand",true));
    for(let i=0;i<7;i++)opponent.stock.push(sfn("S136-076","stock-"+i));
    opponent.deck.push(sfn("S128-003","reserve"),sfn("S136-076","fern"),sfn("S108-T13","himmel"));
    own.deck.push(card("001","own-reserve"));
    autoRuleBotStep();
  `);
  assert.equal(page.run("match.turn.phase"),"main");
  assert.equal(page.run("opponent.clock.at(-1).uid"),"only-hand");
  assert.equal(page.run("opponent.hand.length"),2);
  page.run("autoRuleBotStep()");
  assert.equal(page.run("opponent.front0.length+opponent.front1.length+opponent.front2.length"),2);
});

test("手札が尽きたフリーレンBotは3回目の攻撃より集中を優先する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(number,uid)=>({id:"SFN/"+number,uid,cx:false,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="main";
    opponent.front0.push(fri("S108-T13","front-one"));
    opponent.front1.push(fri("S136-076","front-two"));
    opponent.back0.push(fri("S136-001","brainstorm"));
    opponent.stock.push(fri("S136-076","payment"));
    for(let i=0;i<6;i++)opponent.deck.push(fri("S136-076","miss-"+i));
    own.deck.push(card("001","reserve"));
    autoRuleBotStep();
  `);
  assert.equal(page.get("dialogTitle").textContent,"Botの集中・CX 0枚");
  ruleButton(page,"確認して進む");
  assert.equal(page.run("match.turn.phase"),"climax");
  assert.equal(page.run('opponent.back0[0].uid'),"brainstorm");
  assert.equal(page.run('opponent.back0[0].orientation'),90);
  assert.equal(page.run('opponent.front2.length'),0);
  assert.equal(page.run('opponent.stock.length'),0);
});

test("フリーレンBotは手札が3枚でも次の展開札がなければ攻撃より集中を優先する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(number,uid,cx=false)=>({id:"SFN/"+number,uid,cx,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="main";
    opponent.front0.push(fri("S108-T13","front-one"));
    opponent.front1.push(fri("S136-076","front-two"));
    opponent.back0.push(fri("S136-001","brainstorm"));
    opponent.hand.push(fri("S128-003","too-high"),fri("S108-T09","cx1",true),fri("S128-022","cx2",true));
    opponent.stock.push(fri("S136-076","payment"));
    for(let i=0;i<6;i++)opponent.deck.push(fri("S136-076","miss-"+i));
    own.deck.push(card("001","reserve"));
    autoRuleBotStep();
  `);
  assert.equal(page.get("dialogTitle").textContent,"Botの集中・CX 0枚");
  ruleButton(page,"確認して進む");
  assert.equal(page.run("opponent.hand.length"),3);
  assert.equal(page.run("opponent.back0[0].orientation"),90);
  assert.equal(page.run("opponent.front2.length"),0);
});

test("デッキ作成で採用版だけを表示し、画像を拡大できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("editNewDeck");
  const list=page.get("botDeckCardRows");
  const find=()=>list.children.find(row=>row.children[0]?.textContent==="爽風の才媛 ナツカ");
  const versions=find().children[0].children[1];
  versions.value="STS/W140-004SP";
  versions.onchange();
  find().children[1].children[2].onclick();
  const filter=page.get("builderIncludedOnly");
  filter.checked=true;
  filter.onchange();
  assert.equal(list.children.length,1);
  const [label,controls,preview]=find().children;
  assert.equal(label.children.length,1);
  preview.onclick();
  assert.equal(page.get("dialogTitle").textContent,"爽風の才媛 ナツカ");
  assert.match(page.get("dialogBody").children[0].children[0].children[0].src,/wsstsw140_009\.jpg$/);
  controls.children[0].onclick();
  assert.equal(list.children[0].textContent,"採用カードがありません");
  filter.checked=false;
  filter.onchange();
  assert.ok(list.children.length>1);
});

test("勇者一行Botは最後の1ストックを像より集中に使い、集中役を後列に残す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid)=>({id:"SFN/"+n,uid,cx:false,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="main";
    opponent.front0.push(fri("S108-T13","attacker"));
    opponent.back0.push(fri("S136-001","brainstorm"));
    opponent.back1.push(fri("S128-017","statue"));
    opponent.stock.push(fri("S128-017","payment"));
    opponent.waiting.push(fri("S108-T04","waiting-himmel"));
    for(let i=0;i<6;i++)opponent.deck.push(fri("S136-076","miss-"+i));
    own.deck.push(card("001","reserve"));
    autoRuleBotStep();
  `);
  assert.equal(page.get("dialogTitle").textContent,"Botの集中・CX 0枚");
  ruleButton(page,"確認して進む");
  assert.equal(page.run("match.turn.phase"),"climax");
  assert.equal(page.run("opponent.back0[0].uid"),"brainstorm");
  assert.equal(page.run("opponent.back1[0].uid"),"statue");
  assert.equal(page.run("opponent.hand.length"),0);
});

test("勇者一行Botは先攻の初手でフェルンを前列に置き、集中役を後列に残す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(number,uid)=>({id:"SFN/"+number,uid,cx:false,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.turn.player=match.firstPlayer=1;
    match.turn.number=1;
    match.turn.phase="main";
    opponent.hand.push(fri("S136-001","brainstorm"),fri("S108-T13","moon"),fri("S136-076","fern"));
    opponent.deck.push(fri("S136-076","reserve"));
    own.deck.push(card("001","reserve2"));
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.front0[0].uid"),"fern");
  assert.equal(page.run("opponent.back0[0].uid"),"brainstorm");
  assert.equal(page.run("opponent.hand[0].uid"),"moon");
});

test("勇者一行Botはリフレッシュ前に2回目の集中で非CXを戻すのを抑え、CXなら払う",async()=>{
  for(const cx of [false,true]){
    const page=await launchStellaAbility();
    page.run(`
      const fri=(n,uid,cx=false)=>({id:"SFN/"+n,uid,cx,faceUp:true,orientation:0});
      match.turn.player=1;
      match.turn.number=4;
      match.turn.phase="main";
      match.bot.scenario="stella-custom";
      opponent.front0.push(fri("S108-T13","front0"));
      opponent.front1.push(fri("S136-076","front1"));
      opponent.back0.push(fri("S136-001","brainstorm1"));
      opponent.back1.push(fri("S136-001","brainstorm2"));
      opponent.stock.push(fri(${cx?'"S108-T09"':'"S136-076"'},"second-payment",${cx}));
      opponent.stock.push(fri("S136-076","first-payment"));
      opponent.waiting.push(fri("S108-T09","waiting-cx",true));
      opponent.hand.push(fri("S128-003","too-high"));
      for(let i=0;i<8;i++)opponent.deck.push(fri("S136-076","miss-"+i));
      own.deck.push(card("001","reserve"));
      autoRuleBotStep();
    `);
    assert.equal(page.get("dialogTitle").textContent,"Botの集中・CX 0枚");
    ruleButton(page,"確認して進む");
    assert.equal(page.run("opponent.stock.length"),cx?0:1);
    assert.equal(page.run("opponent.back1[0]?.orientation"),cx?90:0);
  }
});

test("勇者一行Botのチョイスは手札枚数だけでストックを選ばない",async()=>{
  for(const [handSize,needStock,destination] of [[3,true,"hand"],[4,true,"stock"],[9,false,"hand"]]){
    const page=await launchStellaAbility();
    page.run(`
      const fri=(n,uid)=>({id:"SFN/"+n,uid,cx:false,faceUp:true,orientation:0});
      match.turn.player=1;
      match.turn.phase="attack";
      for(let i=0;i<${handSize};i++)opponent.hand.push(fri("S136-076","attacker-"+i));
      opponent.deck.push(fri("S136-076","last"));
      if(${needStock})opponent.back0.push(fri("S136-001","brainstorm"));
      opponent.waiting.push(fri("S128-009","recovered"));
      frierenChoiceTrigger(1,()=>{});
    `);
    assert.equal(page.run('opponent.hand.some(card=>card.uid==="recovered")'),destination==="hand");
    assert.equal(page.run('opponent.stock.some(card=>card.uid==="recovered")'),destination==="stock");
  }
});

test("勇者一行Botは山札9枚中CX5枚なら手札6枚でも集中を2回使って圧縮する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid,cx=false)=>({id:"SFN/"+n,uid,cx,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="main";
    match.decks[1].cards=[
      {id:"SFN/S108-T09",num:8,cx:true},{id:"SFN/S136-076",num:42,cx:false}
    ];
    for(let i=0;i<3;i++)opponent["front"+i].push(fri("S136-076","attacker-"+i));
    for(let i=0;i<2;i++){
      opponent["back"+i].push(fri("S136-001","brainstorm-"+i));
      opponent.stock.push(fri("S136-076","payment-"+i));
    }
    for(let i=0;i<6;i++)opponent.hand.push(fri("S136-076","hand-"+i));
    for(let i=0;i<3;i++)opponent.waiting.push(fri("S108-T09","waiting-cx-"+i,true));
    for(let i=0;i<25;i++)opponent.waiting.push(fri("S136-076","waiting-"+i));
    for(let i=0;i<9;i++){
      const cx=[1,2,5,6,8].includes(i);
      opponent.deck.push(fri(cx?"S108-T09":"S136-076","deck-"+i,cx));
    }
    own.deck.push(card("001","reserve"));
    autoRuleBotStep();
  `);
  for(const hits of [3,2]){
    assert.equal(page.get("dialogTitle").textContent,"Botの集中・CX "+hits+"枚");
    ruleButton(page,"確認して進む");
    ruleButton(page,"確認して進む");
  }
  assert.equal(page.run("opponent.deck.length"),1);
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("opponent.hand.length"),11);
});

test("魔法の世界フリーレンは＋1500で勝てるキャラに強化と後列移動を与える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid,botPower)=>({id:"SFN/"+n,uid,botPower,cx:false,faceUp:true,orientation:0});
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="main";
    const weak=fri("S136-078","spell",500);
    const matchUp=fri("S108-T13","himmel",2000);
    opponent.front0.push(weak);
    opponent.front1.push(matchUp);
    for(let i=0;i<3;i++)own["front"+i].push({...card("001","enemy-"+i),botPower:3200});
    frierenSpellPower(1,weak,()=>frierenSpellRetreat(1,weak,()=>{}));
  `);
  assert.equal(page.run("weak.turnPowerBonus"),undefined);
  assert.equal(page.run("matchUp.turnPowerBonus"),1500);
  assert.equal(page.run("matchUp.gainedAbilities[0]"),"frieren-reverse-retreat");
});

test("Botは後列移動を使えるキャラより先に別のキャラで攻撃し、攻撃済みの集中役を守る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid,botPower)=>({id:"SFN/"+n,uid,botPower,cx:false,faceUp:true,orientation:0});
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="attack";
    const source=fri("S136-078","spell",4000);
    source.gainedAbilities=["frieren-reverse-retreat"];
    const brainstorm=fri("S136-001","brainstorm",500);
    const standing=fri("S108-T13","standing",2000);
    opponent.front0.push(source);
    opponent.front1.push(brainstorm);
    opponent.front2.push(standing);
    own.front2.push({...card("001","enemy"),botPower:2000});
    const attacked=[];
    autoRuleAttack=(p,slot,uid)=>attacked.push(uid);
    autoRuleBotStep();
    brainstorm.orientation=90;
    autoRuleBotStep();
    frierenRetreat(1,source,()=>{});
  `);
  assert.equal(page.run("attacked.join()"),"brainstorm,spell");
  assert.equal(page.run("opponent.back0[0].uid"),"brainstorm");
  assert.equal(page.run("opponent.front2[0].uid"),"standing");
});

test("勇者一行Botは後攻1ターン目、集中役も前列に回して3回攻撃を狙う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid)=>({id:"SFN/"+n,uid,cx:false,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.firstPlayer=0;
    match.turn.player=1;
    match.turn.number=2;
    match.turn.phase="main";
    opponent.hand.push(fri("S136-001","brainstorm"),fri("S136-076","fern"),fri("S136-078","spell"));
    opponent.deck.push(fri("S136-076","reserve"));
    own.deck.push(card("001","reserve2"));
    own.front1.push({...card("001","enemy"),botPower:2800});
    autoRuleBotStep();
  `);
  assert.equal(page.run("match.turn.phase"),"climax");
  assert.equal(page.run("botSlots.slice(0,3).filter(slot=>autoRuleReadyAttacker(opponent[slot].at(-1))).length"),3);
  assert.equal(page.run("opponent.stock.length"),0);
});

test("勇者一行Botは0-5から旅の絆を残してクロックし、そのターンにレベル1へ上がる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid,cx=false)=>({id:"SFN/"+n,uid,cx,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.decks[1]=frierenDeck;
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="clock";
    for(let i=0;i<5;i++)opponent.clock.push(fri("S136-006","clock-"+i));
    opponent.hand.push(fri("S136-002","vow"),fri("S136-076","clockable"),fri("S136-078","spare"),
      fri("S108-T09","combo",true));
    opponent.stock.push(fri("S136-076","payment"));
    opponent.deck.push(fri("S136-076","reserve"),fri("S108-T04","level-one"),
      fri("S136-006","level-up"),fri("S136-076","draw-two"),fri("S136-076","draw-one"));
    own.deck.push(card("001","reserve2"));
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.clock.length"),6);
  assert.equal(page.run('opponent.hand.some(card=>card.uid==="vow")'),true);
  page.run("autoRuleBotStep()");
  assert.equal(page.run("opponent.level.length"),1);
  assert.equal(page.run('opponent.front0[0].uid'),"vow");
  assert.equal(page.run('botSlots.slice(0,3).some(slot=>opponent[slot].some(card=>card.uid==="level-one"))'),true);
});

test("旅の絆のBotはレベル0で合計2枚までクロックに置き、レベル1では使わない",async()=>{
  for(const level of [0,1]){
    const page=await launchStellaAbility();
    page.run(`
      const fri=(n,uid)=>({id:"SFN/"+n,uid,cx:false,faceUp:true,orientation:0});
      match.turn.player=1;
      match.turn.phase="main";
      if(${level})opponent.level.push(fri("S136-006","level"));
      for(let i=0;i<3;i++){
        opponent.stock.push(fri("S136-076","payment-"+i));
        opponent["front"+i].push(fri("S136-002","vow-"+i));
      }
      for(let i=0;i<8;i++)opponent.deck.push(fri("S136-076","deck-"+i));
      for(let i=0;i<3;i++)frierenVowSearch(1,opponent["front"+i][0],()=>{});
    `);
    assert.equal(page.run("opponent.clock.length"),level===0?2:0);
    assert.equal(page.run("opponent.stock.length"),level===0?1:3);
  }
});

test("レベル1の勇者一行Botは像を集中より優先し、3面目のヒンメルを出す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid,cx=false)=>({id:"SFN/"+n,uid,cx,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="main";
    opponent.level.push(fri("S136-006","level"));
    opponent.front0.push(fri("S108-T04","hero-0"));
    opponent.front1.push(fri("S108-T04","hero-1"));
    opponent.front2.push(fri("S136-076","front-2"));
    opponent.back0.push(fri("S136-001","brainstorm"));
    opponent.back1.push(fri("S128-017","statue"));
    opponent.waiting.push(fri("S108-T04","hero-2"));
    opponent.hand.push(fri("S108-T09","adventure",true));
    opponent.stock.push(fri("S136-076","cost"));
    for(let i=0;i<15;i++)opponent.deck.push(fri("S136-076","deck-"+i));
    own.deck.push(card("001","reserve"));
    autoRuleBotStep();
  `);
  assert.equal(page.run("match.turn.phase"),"climax");
  assert.equal(page.run('botSlots.slice(0,3).filter(slot=>frierenIs(opponent[slot].at(-1),"S108-T04")).length'),3);
  assert.equal(page.run("opponent.deck.length"),13);
  assert.equal(page.run("opponent.back0[0].orientation"),0);
});

test("勇者一行Botは旅の日常ハイターとアイゼンを使い、集中より先に3面目を探す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid,cx=false)=>({id:"SFN/"+n,uid,cx,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="main";
    opponent.level.push(fri("S136-006","level"));
    opponent.front0.push(fri("S108-T04","hero-0"));
    opponent.front1.push(fri("S108-T04","hero-1"));
    opponent.back0.push(fri("S136-001","brainstorm"));
    opponent.back1.push(fri("S136-005","heiter"));
    opponent.hand.push(fri("S108-T09","adventure",true),fri("S136-006","eisen"));
    opponent.stock.push(fri("S136-076","stock"));
    for(let i=0;i<6;i++)opponent.deck.push(fri("S136-076","deck-"+i));
    opponent.deck.push(fri("S108-T04","hero-2"),fri("S128-003","lv3"));
    own.deck.push(card("001","reserve"));
    autoRuleBotStep();
  `);
  assert.equal(page.run("match.turn.phase"),"climax");
  assert.equal(page.run('opponent.waiting.some(card=>card.uid==="heiter")&&opponent.waiting.some(card=>card.uid==="eisen")'),true);
  assert.equal(page.run('botSlots.slice(0,3).filter(slot=>frierenIs(opponent[slot].at(-1),"S108-T04")).length'),3);
  assert.equal(page.run("opponent.stock.length"),1);
  assert.equal(page.run("opponent.back0[0].orientation"),0);
});

test("勇者一行Botはレベル2で旅立ちヒンメルを集め、展開札がなければ出せる札を取る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid)=>({id:"SFN/"+n,uid,cx:false,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.decks[1]=frierenDeck;
    const targets=[fri("S128-003","finisher"),fri("S136-076","fern")];
    const best=()=>autoRuleBotOrderOpening(1,targets)[0].uid;
    opponent.hand.push(fri("S136-076","playable"));
  `);
  assert.equal(page.run("best()"),"fern");
  page.run('opponent.level.push(fri("S136-006","level1"),fri("S136-006","level2"))');
  assert.equal(page.run("best()"),"finisher");
  page.run("opponent.hand.length=0");
  assert.equal(page.run("best()"),"fern");
});

test("勇者一行Botのハイターは対応CXがなければ上5枚から像を優先する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const fri=(n,uid)=>({id:"SFN/"+n,uid,cx:false,faceUp:true,orientation:0});
    match.bot.scenario="stella-custom";
    match.decks[1]=frierenDeck;
    match.turn.player=1;
    match.turn.number=4;
    match.turn.phase="main";
    opponent.level.push(fri("S136-006","level"));
    opponent.front0.push(fri("S108-T04","hero"));
    opponent.front1.push(fri("S136-006","eisen"));
    opponent.back0.push(fri("S136-005","heiter"));
    for(let i=0;i<6;i++)opponent.deck.push(fri("S136-076","deck-"+i));
    opponent.deck.push(fri("S128-017","statue"),fri("S108-T04","another-hero"));
    own.deck.push(card("001","reserve"));
    autoRuleBotStep();
  `);
  assert.equal(page.run("match.turn.phase"),"climax");
  assert.equal(page.run("opponent.hand[0].uid"),"statue");
});

test("ステラソラのCX14種と対応キャラを通常版・パラレル版で認識する",async()=>{
  const page=await launchStellaAbility();
  const pairs={
    "002":"031","004":"032","005":"033","028":"034","036":"064","037":"065","051":"066",
    "059":"067","069":"097","070":"098","084":"100","095":"099","T06":"T11","T18":"T20"
  };
  for(const [source,cx] of Object.entries(pairs)){
    assert.equal(page.run(`autoRuleBotComboCx(card("${source}","source"))`),"STS/W140-"+cx);
    assert.equal(page.run(`Boolean(botDefinition(card("${source}","source")).catalogOnly)`),false);
    assert.equal(page.run(`Boolean(botDefinition(card("${cx}","cx",true)).catalogOnly)`),false);
    for(const variant of page.run(`botDefinition(card("${cx}","cx",true)).variants`)){
      assert.ok(page.run(`sameBotCardNumber(${JSON.stringify(variant)},"STS/W140-${cx}")`),variant);
      assert.ok(page.run(`isKnownClimaxImage(${JSON.stringify(variant)})`),variant);
    }
  }
});

test("ミスティはCX配置時に自身を手札に戻し、スタンバイで登場したシアはアタック開始時にスタンドする",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;
    opponent.back0.push(card("005","misty"));
    opponent.waiting.push(card("002","recover"));
    opponent.hand.push(card("033R","treasure",true));
    opponent.deck.push(card("001","deck"));
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"cx",done));
  `);
  assert.equal(page.run("opponent.stock[0].uid"),"recover");
  assert.equal(page.run("opponent.hand[0].uid"),"misty");
  page.run(`
    opponent.cx.length=0;
    opponent.front1.push(card("002","ally"));
    opponent.level.push(card("036","lv1"));
    opponent.waiting.push(card("051","shia"));
    opponent.hand.unshift(card("066R","standby",true));
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"cx",done));
  `);
  assert.equal(page.run("opponent.front0[0].orientation"),90);
  page.run(`
    opponent.front0[0].markers=[{card:card("007","marker"),faceUp:true}];
    runRuleOperation(autoRuleAttackStart);
  `);
  assert.equal(page.run("opponent.front0[0].orientation"),0);
});

test("セイナの通常ダメージはトリガーのソウルを加算してから1点ずつキャンセル判定する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;match.turn.number=2;match.turn.phase="attack";
    opponent.front0.push(card("028","seina"));
    opponent.hand.push(card("028S","discard"));
    for(let i=0;i<3;i++)opponent.stock.push(card("001","cost"+i));
    opponent.cx.push(card("034R","cx",true));
    opponent.deck.push(card("001","reserve"),card("028","soul"));
    for(let i=0;i<7;i++)own.deck.push(card("001","damage"+i));
    own.deck.push(card("031","cancel",true));
    autoRuleAttack(1,"front0","seina","direct");
  `);
  assert.equal(page.run("opponent.stock.map(c=>c.uid).join()"),"soul");
  assert.equal(page.run("own.waiting[0].uid"),"cancel");
  assert.equal(page.run("own.clock.length"),4);
  const actions=Array.from(page.run("match.bot.battleLog.map(entry=>entry.text)"));
  assert.ok(actions.findIndex(action=>action.startsWith("トリガーチェック"))<actions.indexOf("CXでダメージをキャンセル"));
  assert.equal(page.run("ruleBusy"),false);
});

test("フリージアとナズナのアタック終了時連動は通常ダメージとバトルの後に解決する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.bot.battleLog=[];match.turn.player=1;match.turn.number=2;match.turn.phase="attack";
    opponent.front0.push({...card("084","freesia"),markers:[{card:card("007","marker"),faceUp:true}]});
    opponent.back0.push(card("001","ally1"));
    opponent.back1.push(card("036","ally2"));
    opponent.cx.push(card("100R","cx",true));
    own.front2.push(card("001","defender"));
    for(let i=0;i<7;i++)own.deck.push(card("001","damage"+i));
    for(let i=0;i<5;i++)opponent.deck.push(card("036","take"+i));
    opponent.deck.push(card("001","trigger"));
    autoRuleAttack(1,"front0","freesia","front");
  `);
  assert.equal(page.run("own.front2[0].orientation"),180);
  assert.equal(page.run("opponent.hand.length"),4);
  assert.equal(page.run("own.clock.length"),2);
  const actions=Array.from(page.run("match.bot.battleLog.map(entry=>entry.text)"));
  assert.ok(actions.findIndex(action=>action.startsWith("バトル"))<actions.indexOf("CX → 控え室"));
  assert.equal(page.run("opponent.cx.length"),0);

  page.run(`
    opponent.front0[0]={...card("069","nazuna"),markers:[{card:card("007","marker2"),faceUp:true}]};
    opponent.cx.push(card("097R","cx2",true));
    opponent.waiting.push(card("001","recovered"),card("028","too-high"));
    opponent.deck.push(card("031","stock-target",true),card("001","second-trigger"));
    own.deck.push(card("032","cancel",true));
    own.front2.length=0;
    autoRuleAttack(1,"front0","nazuna","direct");
  `);
  assert.equal(page.run("opponent.stock.at(-1).uid"),"stock-target");
  assert.ok(page.run('opponent.hand.some(c=>c.uid==="recovered")'));
  assert.ok(page.run('opponent.waiting.some(c=>c.uid==="too-high")'));
  assert.equal(page.run("ruleBusy"),false);
});

test("穏やかな時間はLv1以下をストックに置き、アヤメはバトル相手のリバース後に最大2枚取る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.bot.battleLog=[];match.turn.player=1;match.turn.number=2;
    opponent.front0.push(card("095","ayame"));
    opponent.back0.push(card("001","ally"));
    opponent.hand.push(card("099R","calm",true));
    opponent.waiting.push(card("028","too-high"),card("001","resource"));
    opponent.deck.push(card("001","reserve"),card("001","take"),card("028","soul-top"),card("001","trigger"));
    own.front2.push(card("001","target"));
    own.deck.push(card("001","reserve"),card("001","second"),card("001","first"));
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"cx",done));
    autoRuleAttack(1,"front0","ayame","front");
  `);
  assert.equal(page.run("opponent.stock.map(c=>c.uid).join()"),"resource,trigger");
  assert.equal(page.run("own.clock.length"),2);
  assert.equal(page.run("opponent.hand.length"),2);
  assert.ok(page.run("opponent.hand.some(c=>c.uid==='soul-top')"));
  assert.equal(page.run("own.front2[0].orientation"),180);
  assert.equal(page.run("ruleBusy"),false);
  page.run('botMove(opponent,"front0",0,"hand");botMove(opponent,"hand",opponent.hand.length-1,"front0")');
  assert.equal(page.run("botStats(1,opponent.front0[0]).soul"),1);
});

test("コハクのTD連動は2点が通った場合のみトリガー前にクロックを追加する",async()=>{
  for(const cancel of [true,false]){
    const page=await launchStellaAbility();
    page.run(`
      match.bot.battleLog=[];match.turn.player=1;match.turn.number=2;match.turn.phase="attack";
      opponent.front0.push({...card("T18","kohaku"),markers:[{card:card("007","marker"),faceUp:true}]});
      opponent.cx.push(card("T20S","combo",true));
      opponent.stock.push(card("001","stock"));
      opponent.hand.push(card("T06","discard"));
      opponent.deck.push(card("001","reserve"),card("001","trigger"));
      for(let i=0;i<8;i++)own.deck.push(card("001","damage"+i));
      if(${cancel})own.deck.push(card("031","cancel",true));
      else own.deck.splice(4,0,card("032","normal-cancel",true));
      autoRuleAttack(1,"front0","kohaku","direct");
    `);
    const actions=Array.from(page.run("match.bot.battleLog.map(entry=>entry.text)"));
    assert.equal(actions.includes("山札 → クロック"),!cancel);
    if(!cancel)assert.ok(actions.indexOf("山札 → クロック")<actions.findIndex(action=>action.startsWith("トリガーチェック")));
    assert.equal(page.run("ruleBusy"),false);
  }
});

test("ミネルバ・コハク・TDセイナはアタック宣言時にそれぞれの条件で手札を増やす",async()=>{
  for(const [source,cx,top,expected] of [
    ["036","064R",["030","033"],"event"],
    ["059","067A",["030","001"],"character,event"],
    ["059","067A",["033","001"],""],
    ["T06","T11S",["030","001"],"character"]
  ]){
    const page=await launchStellaAbility();
    page.run(`
      match.bot.battleLog=[];match.turn.player=1;match.turn.number=2;match.turn.phase="attack";
      opponent.front0.push(card("${source}","source"));
      opponent.back0.push(card("001","ally"));
      opponent.cx.push(card("${cx}","combo",true));
      // The attack abilities inspect CX cards, but this fixture needs no trigger effect.
      const plainCx=uid=>({...card("031",uid,true),id:"BOT/W000-012"});
      opponent.deck.push(plainCx("reserve"),card("001","trigger"),plainCx("filler"));
      if("${source}"==="036")for(let i=0;i<3;i++)opponent.deck.push(plainCx("extra"+i));
      opponent.deck.push(
        card("${top[1]}","${top[1]==="001"?"character":"miss"}",${top[1]==="033"}),
        card("${top[0]}","${top[0]==="030"?"event":"miss-first"}",${top[0]==="033"}));
      own.deck.push(card("001","reserve"),card("031","cancel",true));
      autoRuleAttack(1,"front0","source","direct");
    `);
    assert.equal(page.run("opponent.hand.map(c=>c.uid).sort().join()"),expected,source);
    assert.equal(page.run("ruleBusy"),false);
    const actions=Array.from(page.run("match.bot.battleLog.map(entry=>entry.text)"));
    const recovery=actions.findIndex(action=>action.endsWith("→ 手札")||action.startsWith("選んだカードを公開"));
    if(expected)assert.ok(recovery>=0&&recovery<actions.findIndex(action=>action.startsWith("トリガーチェック")));
  }
});

test("フユカのバーンは宣言時、チトセの連続バーンは通常ダメージの後に解決する",async()=>{
  for(const [source,cx,level,expected] of [["037","065",2,2],["037","065",3,3],["070","098",2,1]]){
    const page=await launchStellaAbility();
    page.run(`
      match.bot.battleLog=[];match.turn.player=1;match.turn.number=2;match.turn.phase="attack";
      opponent.front0.push({...card("${source}","source"),markers:[{card:card("007","marker"),faceUp:true}]});
      opponent.back0.push(card("001","ally1"));
      opponent.back1.push(card("001","ally2"));
      opponent.cx.push(card("${cx}","combo",true));
      for(let i=0;i<3;i++)opponent.stock.push(card("001","cost"+i));
      opponent.hand.push(card("069","blue"));
      opponent.deck.push(card("031","reserve",true),card("001","trigger"));
      for(let i=0;i<${level};i++)own.level.push(card("001","level"+i));
      for(let i=0;i<5;i++)own.waiting.push(card("031","waiting"+i,true));
      for(let i=0;i<8;i++)own.deck.push(card("001","damage"+i));
      if("${source}"==="070")own.deck.push(card("032","cancel",true));
      else own.deck.splice(8-${expected},0,card("032","cancel",true));
      autoRuleAttack(1,"front0","source","direct");
    `);
    const actions=Array.from(page.run("match.bot.battleLog.map(entry=>entry.text)"));
    const trigger=actions.findIndex(action=>action.startsWith("トリガーチェック"));
    const damage=actions.indexOf("ダメージ "+expected+"枚");
    assert.ok(damage>=0);
    assert.equal(damage<trigger,source==="037");
    assert.equal(page.run("own.clock.length"),source==="037"?expected:4);
    assert.equal(page.run("ruleBusy"),false);
  }
});

test("ステラソラのCXはトリガー種別に従って回収・展開し、トレジャーだけ自身を手札へ戻す",async()=>{
  for(const [number,waitingNumber,waitingCx,expected] of [
    ["033","001",false,"treasure"],["067","001",false,"hand"],
    ["097","031",true,"hand"],["064","036",false,"stage"]
  ]){
    const page=await launchStellaAbility();
    page.run(`
      match.turn.player=1;
      opponent.waiting.push(card("${waitingNumber}","target",${waitingCx}));
      opponent.deck.push(card("001","reserve"),card("001","top"));
      runRuleOperation(done=>botResolveTriggerIcons(1,card("${number}","trigger",true),done));
    `);
    assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),
      expected==="treasure"?"trigger":expected==="hand"?"target":"",number);
    assert.equal(page.run("opponent.stock.map(c=>c.uid).join()"),expected==="treasure"?"top":"trigger",number);
    if(expected==="stage")assert.equal(page.run("opponent.front0[0].uid+':'+opponent.front0[0].orientation"),"target:90");
    assert.equal(page.run("ruleBusy"),false);
  }
});

test("ステラソラのR全22種と回想を持つ全13種をBot戦で使える",async()=>{
  const page=await launchStellaAbility();
  const inspect=expr=>Array.from(page.run(expr));
  assert.equal(page.run('botCatalog.cards.filter(c=>c.cardNumber.startsWith("STS/")&&c.rarity==="R").length'),22);
  assert.deepEqual(inspect('botCatalog.cards.filter(c=>c.cardNumber.startsWith("STS/")&&c.rarity==="R"&&c.catalogOnly).map(c=>c.cardNumber)'),[]);
  assert.equal(page.run('botCatalog.cards.filter(c=>c.cardNumber.startsWith("STS/")&&c.effects?.some(e=>e.timing==="own_character_enter_stage")).length'),13);
  assert.deepEqual(inspect('botCatalog.cards.filter(c=>c.cardNumber.startsWith("STS/")&&c.keywords?.includes("回想")&&c.catalogOnly).map(c=>c.cardNumber)'),[]);
});

test("回想マーカーのシーミャオはトリガー2回を選び、持ち主の退場時に思い出へ戻る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;match.turn.number=2;match.turn.phase="attack";match.bot.battleLog=[];
    opponent.memory.push(card("081S","marker"));
    opponent.front0.push(card("002","host"));
    opponent.stock.push(card("001","pay"));
    opponent.deck.push(card("001","reserve"),card("001","trigger2"),card("001","trigger1"));
    own.deck.push(card("001","reserve"),card("031","cancel",true));
    runRuleOperation(done=>botStageEntry(1,opponent.front0[0],"waiting",done));
    autoRuleAttack(1,"front0","host","direct");
  `);
  assert.equal(page.run('opponent.front0[0].markers[0].card.uid'),"marker");
  assert.equal(page.run('opponent.stock.map(c=>c.uid).join()'),"trigger1,trigger2");
  page.run('botMove(opponent,"front0",0,"waiting")');
  assert.equal(page.run("opponent.memory[0].uid"),"marker");
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).join()"),"pay,host");
});

test("ナノハの一時登場はターン終了時に控え室へ戻り、同名指定の回想マーカーは思い出へ戻る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;match.turn.number=2;match.turn.phase="main";
    opponent.hand.push(card("010","source"));
    opponent.stock.push(card("031","pay",true));
    opponent.waiting.push(card("017","marker"),card("002","temporary"));
    opponent.deck.push(card("001","reserve"));
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"front0",done));
  `);
  assert.equal(page.run("opponent.front1[0].uid"),"temporary");
  assert.equal(page.run("opponent.front0[0].markers[0].card.uid"),"marker");
  assert.equal(page.run("botStats(1,opponent.front0[0]).power-botDefinition(opponent.front0[0]).stats.power"),3000);
  page.run('match.turn.phase="end";autoRuleEndPhase(1);botMove(opponent,"front0",0,"waiting")');
  assert.equal(page.run('opponent.waiting.map(c=>c.uid).join()'),"pay,temporary,source");
  assert.equal(page.run('opponent.memory[0].uid'),"marker");
});

test("助太刀グレイは思い出へ入り、別のキャラに回想マーカーとして付けられる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=0;match.turn.number=2;match.turn.phase="attack";
    own.front0.push(card("002","attacker"));
    opponent.front2.push(card("036","defender"));
    opponent.hand.push(card("082S","backup"));
    opponent.level.push(card("036","level"));
    opponent.stock.push(card("001","pay"));
    opponent.deck.push(card("001","reserve"),card("031","cancel",true));
    own.deck.push(card("001","reserve"),card("001","trigger"));
    autoRuleAttack(0,"front0","attacker","front");
  `);
  assert.equal(page.run("opponent.memory[0].uid"),"backup");
  page.run(`
    match.turn.player=1;
    opponent.front0.push(card("036","host"));
    runRuleOperation(done=>botStageEntry(1,opponent.front0[0],"waiting",done));
  `);
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),9000);
});

test("チーシアで指定したカードをメインフェイズ中に色条件を無視して控え室からプレイできる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;match.turn.number=2;match.turn.phase="main";
    opponent.hand.push(card("039","chisia"),card("028","discard"));
    opponent.level.push(card("039","red"));
    opponent.waiting.push(card("002","target"));
    opponent.deck.push(card("031","reserve",true),card("031","mill1",true),card("031","mill2",true));
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"back0",done));
  `);
  assert.equal(page.run("stellaWaitingPlays(1)[0].uid"),"target");
  assert.match(page.run('autoRuleLegalPlay(1,opponent.waiting.find(c=>c.uid==="target"),"main","character")'),/同じ色/);
  page.run('runRuleOperation(done=>stellaPlayWaiting(1,done))');
  assert.equal(page.run("opponent.front0[0].uid"),"target");
  assert.equal(page.run("stellaWaitingPlays(1).length"),0);
});

test("先攻1ターン目のグレイはCXフェイズの開始時に山札の上をストックへ置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=match.firstPlayer=1;match.turn.number=1;match.turn.phase="main";
    opponent.front0.push(card("074","gray"));
    opponent.deck.push(card("001","reserve"),card("002","stock"));
    setTurnPhase("climax");
  `);
  assert.equal(page.run("opponent.stock[0].uid"),"stock");
  page.run('match.turn.number=3;setTurnPhase("main");setTurnPhase("climax")');
  assert.equal(page.run("opponent.stock.length"),1);
});

test("セイナのリバース時はソウル2個のCXだけを手札に加えられる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;match.turn.number=2;match.turn.phase="attack";
    const attacker=card("028","attacker");
    const seina=card("009","seina");
    own.front2.push(attacker);
    opponent.front0.push(seina);
    opponent.hand.push(card("001","discard"));
    opponent.deck.push(card("001","reserve"),card("034R","double",true),card("097","gate",true),card("064","standby",true));
    runRuleOperation(done=>autoRuleResolveReversals(botBattle(0,"front2","attacker","seina","front0"),done));
  `);
  assert.equal(page.run("opponent.front0[0].orientation"),180);
  assert.equal(page.run("opponent.hand[0].uid"),"double");
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).sort().join()"),"discard,gate,standby");
});

test("キャラメルの対赤強化とリバース後のクロック入れ替えを同じ攻撃で処理する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;match.turn.number=2;match.turn.phase="attack";
    opponent.front0.push(card("012","caramel"));
    opponent.back0.push(card("001","ally1"));
    opponent.back1.push(card("036","ally2"));
    own.front2.push(card("037","defender"));
    own.clock.push(card("001","old"));
    own.deck.push(card("001","reserve"),card("031","cancel",true));
    opponent.deck.push(card("001","reserve"),card("001","trigger"));
  `);
  assert.equal(page.run('botStats(1,opponent.front0[0]).power-botDefinition(opponent.front0[0]).stats.power'),10000);
  page.run('autoRuleAttack(1,"front0","caramel","front")');
  assert.equal(page.run("own.clock.map(c=>c.uid).join()"),"defender");
  assert.equal(page.run("own.waiting.map(c=>c.uid).sort().join()"),"cancel,old");
  assert.equal(page.run("ruleBusy"),false);
});

test("巡遊者ナズナは山札上の位置を選び、公開したカードの種類で回収先が変わる",async()=>{
  for(const moveBottom of [true,false]){
    const page=await launchStellaAbility();
    page.run(`
      own.front0.push(card("085S","nazuna"));
      own.stock.push(card("001","stock"));
      own.hand.push(card("030","discard"));
      own.waiting.push(card("031","cx-to-take",true),card("036","char-to-take"));
      own.deck.push(card("028","reserve"),card("001","level-zero"),card("034","cx-top",true));
      runRuleOperation(done=>botDispatch(own.front0[0],"from_hand_to_stage",done,0));
    `);
    ruleButton(page,"1．巡遊者 ナズナ・登場時・山札の上か下に置く");
    ruleButton(page,moveBottom?"山札の下に置く":"山札の上に戻す");
    ruleButton(page,"1．星ノ塔スタッフ ヴェルジュ");
    ruleButton(page,"確認して進む");
    ruleButton(page,moveBottom?"1．黎明告げる凱旋歌":"1．風の出発点 ミネルバ");
    assert.equal(page.run("own.deck.at(-1).uid"),moveBottom?"level-zero":"cx-top");
    assert.equal(page.run("own.hand[0].uid"),moveBottom?"cx-to-take":"char-to-take");
    assert.equal(page.run("own.stock.length"),0);
    assert.equal(page.run("ruleBusy"),false);
  }
});

test("巡遊者チトセは公開した対応特徴キャラを手札交換し、別の登場時能力で対応特徴キャラを捨てて引ける",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.front0.push(card("087","chitose"));
    own.hand.push(card("031","cx",true),card("001","cost"));
    own.deck.push(card("028","reserve"),card("036","draw"),card("075","revealed"));
    runRuleOperation(done=>botDispatch(own.front0[0],"from_hand_to_stage",done,0));
  `);
  ruleButton(page,"1．巡遊者 チトセ・登場時・山札の上を公開して手札交換");
  ruleButton(page,"確認して進む");
  ruleButton(page,"1．黎明告げる凱旋歌");
  ruleButton(page,"1．黎明の刻 レイス");
  assert.equal(page.run("own.hand.map(c=>c.uid).join()"),"revealed,draw");
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"cx,cost");
  assert.equal(page.run("ruleBusy"),false);
});

test("巡遊者ナノハはCX配置時に1ストックで上4枚から対応特徴キャラを加えられる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    match.turn.player=1;match.turn.number=2;match.turn.phase="climax";
    opponent.back0.push(card("T01SP","nanoha"));
    opponent.hand.push(card("031","cx",true));
    opponent.stock.push(card("001","pay"));
    opponent.deck.push(card("001","reserve"),card("030","event"),card("031","miss1",true),card("002","target"),card("034","miss2",true));
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"cx",done));
  `);
  assert.equal(page.run("opponent.hand[0].uid"),"target");
  assert.equal(page.run("opponent.deck[0].uid"),"reserve");
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).sort().join()"),"event,miss1,miss2,pay");
  assert.equal(page.run("ruleBusy"),false);
});

test("巡遊者ナノハは相手のアタック開始時にストックか舞台の他キャラを払って空いた後列へ動く",async()=>{
  for(const sacrifice of [true,false]){
    const page=await launchStellaAbility();
    page.run(`
      match.turn.player=1;match.turn.number=2;match.turn.phase="climax";
      const nanoha={...card("T01","nanoha"),orientation:90,markers:[{card:card("015","recall"),faceUp:true}]};
      own.front0.push(nanoha);
      own.deck.push(card("001","reserve"));
      own.back1.push(card("002","rear1"));
      if(${sacrifice})own.back0.push(card("001","rear0"));
      else own.stock.push(card("001","stock"));
      setTurnPhase("attack");
    `);
    ruleButton(page,sacrifice?"他の舞台のキャラを控え室へ":"1ストック払う");
    if(sacrifice)ruleButton(page,"1．黎明の刻 レイス");
    assert.equal(page.run("own.front0.length"),0);
    assert.equal(page.run("own.back0[0].uid"),"nanoha");
    assert.equal(page.run("own.back0[0].orientation"),90);
    assert.equal(page.run("own.back0[0].markers[0].card.uid"),"recall");
    assert.equal(page.run("own.waiting[0].uid"),sacrifice?"rear0":"stock");
    assert.equal(page.run("ruleBusy"),false);
  }
});

test("反逆の炎とワンダーの連動は、思い出を伏せて作り、ダイレクトのダメージ成立後に追撃する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(number,uid,cx=false)=>({...card(number,uid,cx),id:"PRS/S138-"+number});
    match.turn.player=1;match.turn.number=2;match.turn.phase="main";match.bot.battleLog=[];
    opponent.front0.push(prs("061","wonder"));
    opponent.front1.push(prs("061SSP","other-wonder"));
    opponent.back0.push(prs("062","navi"));
    opponent.level.push(prs("063","red"),prs("064","red2"),prs("059","red3"));
    opponent.hand.push(prs("092","event"),prs("094R","combo",true),prs("087","cost1"),prs("072","cost2"));
    opponent.deck.push(prs("063","persona-reserve"),prs("064","trigger"));
    own.front2.push(card("036","defender"));
    own.hand.push(card("028","secret"));
    own.deck.push(card("001","reserve"),card("001","after2"),card("001","after1"),card("031","cancel",true),
      ...Array.from({length:4},(_,i)=>card("001","normal"+i)));
    runRuleOperation(done=>autoRuleResolveEvent(1,0,botDefinition(opponent.hand[0]),autoRuleEventEffect(botDefinition(opponent.hand[0])),done));
  `);
  ruleButton(page,"1．ワイルドドライブ セイナ");
  ruleButton(page,"使わない");
  assert.equal(page.run("own.memory[0].faceUp"),false);
  assert.equal(page.run('botBattleLogText().includes("ワイルドドライブ セイナ")'),false);
  assert.equal(page.run('own.hand[0].uid'),"defender");
  page.run(`
    match.turn.phase="climax";
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"cx",done));
    match.turn.phase="attack";
    autoRuleAttack(1,"front0","wonder","direct");
  `);
  const actions=Array.from(page.run("match.bot.battleLog.map(entry=>entry.text)"));
  const normal=actions.indexOf("ダメージ 4枚"),cancel=actions.indexOf("CXでダメージをキャンセル");
  assert.ok(normal>=0&&normal<cancel&&cancel<actions.indexOf("ダメージ 2枚"));
  assert.equal(page.run("own.clock.length"),6);
  assert.equal(page.run("own.memory.length"),0);
  assert.equal(page.run('own.waiting.find(c=>c.uid==="secret").faceUp'),true);
  assert.equal(page.run("opponent.hand.length"),0);
  assert.equal(page.run("ruleBusy"),false);
});

test("P5主人公の同名2面はCX配置時にイベントを手札とストックへ振り分ける",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    match.turn.player=1;match.turn.number=2;match.turn.phase="climax";
    opponent.front0.push(prs("073","protagonist"));
    opponent.front1.push(prs("073S","other"));
    opponent.hand.push(prs("096A","cx",true));
    opponent.waiting.push(prs("092","hand-event"));
    opponent.deck.push(prs("064","reserve"),prs("092","stock-event"));
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"cx",done));
  `);
  assert.equal(page.run("opponent.hand[0].uid"),"hand-event");
  assert.equal(page.run("opponent.stock[0].uid"),"stock-event");
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),6500);
  assert.equal(page.run("botStats(1,opponent.front1[0]).power"),6500);
  assert.equal(page.run("ruleBusy"),false);
});

test("ナビの集中は扉だけを数え、1枚につきキャラ回収とソウル付与を1回ずつ行う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    match.turn.player=1;match.turn.phase="main";
    opponent.back0.push(prs("062","navi"));
    opponent.front0.push(prs("063","target"));
    opponent.stock.push(prs("064","pay"));
    opponent.deck.push(prs("064","reserve"),prs("059","recover"),card("031","treasure",true),
      prs("094","comeback1",true),prs("096","comeback2",true));
    runRuleOperation(done=>resolveBrainstorm(1,opponent.back0[0],botDefinition(opponent.back0[0]).effects[1].brainstorm,done));
  `);
  assert.equal(page.run("opponent.back0[0].orientation"),90);
  assert.equal(page.run("opponent.hand.length"),2);
  assert.equal(page.run("botStats(1,opponent.front0[0]).soul"),3);
  assert.equal(page.run("ruleBusy"),false);
});

test("クローザーとのバトルでリバースしたキャラは3ストックアンコールを選べない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u)=>({...card(n,u),id:"PRS/S138-"+n});
    match.turn.player=1;match.turn.number=2;match.turn.phase="attack";
    opponent.front0.push(prs("084","closer"));
    own.front2.push(prs("064","defender"));
    own.stock.push(prs("063","pay1"),prs("063","pay2"),prs("063","pay3"));
    own.deck.push(prs("063","reserve"),prs("094","cancel",true));own.deck.at(-1).cx=true;
    opponent.deck.push(prs("063","persona-reserve"),prs("063","trigger"));
    autoRuleAttack(1,"front0","closer","front");
    encoreAction("enter");
    chooseEncoreCard(0,"front2",0);
  `);
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent==="3ストック"),false);
  ruleButton(page,"アンコールしない");
  assert.equal(page.run("own.front2.length"),0);
  assert.equal(page.run("own.stock.length"),3);
});

test("ワンダーの宣言時2点がダイレクト中に通ると、トリガー前に追撃を解決できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    match.turn.player=0;match.turn.number=2;match.turn.phase="attack";match.bot.battleLog=[];
    own.front0.push(prs("061","wonder"));own.front1.push(prs("061","other"));
    own.cx.push(prs("094","combo",true));
    own.deck.push(prs("064","reserve-self"),prs("064","trigger"));
    own.stock.push(prs("064","pay"));
    own.hand.push(prs("087","cost1"),prs("072","cost2"));
    opponent.memory.push({...prs("064","hidden"),faceUp:false});
    opponent.deck.push(prs("064","reserve-rival"),prs("094","normal-cancel",true),prs("096","chase2",true),
      prs("094","chase1",true),prs("064","burn2"),prs("064","burn1"));
    personaWonderCombo(0,own.front0[0],()=>{});
    autoRuleAttack(0,"front0","wonder","direct");
  `);
  ruleButton(page,"使う");
  ruleButton(page,"使う");
  ruleButton(page,"1．“ウィンド”多祢村理子");
  ruleButton(page,"1．モルガナ in クラブ・ベルベット");
  const lines=Array.from(page.run("match.bot.battleLog.map(entry=>entry.text)"));
  const trigger=lines.indexOf("トリガーチェック");
  assert.ok(lines.indexOf("ダメージ 2枚")<lines.indexOf("思い出 → 控え室"));
  assert.equal(lines.slice(0,trigger).filter(line=>line==="CXでダメージをキャンセル").length,2);
  assert.equal(lines.slice(trigger).filter(line=>line==="CXでダメージをキャンセル").length,1);
  assert.equal(page.run("opponent.clock.length"),2);
  assert.equal(page.run("ruleBusy"),false);
});

test("主人公＆アルセーヌの旧版と再録SRは同じペルソナデッキに入れられる",async()=>{
  const storage=new Map();
  const page=launch("",storage,null,100,null,true);
  await page.settle();
  page.click("openBotDeckEditor");
  await page.settle();
  const key="ws-stella-bot-decks-v1";
  const counts=[{},JSON.parse(page.run("JSON.stringify(Object.fromEntries(stellaDeck.cards.map(card=>[card.id,card.num])))"))];
  counts[0]=Object.fromEntries([
      ["S138-059",4],["S138-062",3],["S138-063",3],["S138-064",4],["S138-069",3],["S138-072",2],
      ["S138-073",4],["S138-083",3],["S138-084",3],["S138-075",1],["S138-087",1],
      ["S138-060",3],["S138-061",4],["S138-092",4],["S138-094",4],["S138-096",4]
        ].map(([number,num])=>["PRS/"+number,num]));
  counts[0]["PRS/S138-061"]=1;
  counts[0]["P5/S45-001"]=1;
  counts[0]["P5/S45-001SP"]=1;
  counts[0]["PRS/S138-127S"]=1;
  storage.set(key,JSON.stringify(counts));
  const reopened=launch("",storage,null,100,null,true);
  await reopened.settle();
  reopened.click("openBotDeckEditor");
  await reopened.settle();
  assert.equal(reopened.get("builderTitleFilter").value,"PRS");
  assert.equal(reopened.get("startEditedBotBattle").disabled,false);
  reopened.click("startEditedBotBattle");
  assert.equal(reopened.run("match.decks[0].title"),"ペルソナ");
  assert.equal(reopened.run("match.decks[0].cards.filter(personaArsene).length"),3);
  assert.ok(reopened.run('sameBotCardNumber("P5/S45-001SP","PRS/S138-127S")'));
});

test("主人公＆アルセーヌは自分のアンコール開始時に前列の怪盗の枚数分だけ総攻撃する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    const joker={...prs("127S","joker"),orientation:180};
    match.turn.player=1;match.turn.phase="attack";match.bot.battleLog=[];
    opponent.front0.push(joker);
    opponent.front1.push(prs("073","front1"));
    opponent.front2.push(prs("061","front2"));
    opponent.back0.push(prs("062","back"));
    own.front2.push({...card("036","defender"),orientation:180});
    opponent.stock.push(prs("062","cost-stock1"),prs("062","cost-stock2"),prs("062","cost-stock3"));
    opponent.hand.push(card("036","not-a-thief"),prs("069","cost-hand"));
    opponent.deck.push(prs("062","deck-spare"),prs("094","deck-cx",true),prs("092","deck-event"),prs("060","deck-level3"));
    for(let i=0;i<9;i++)own.deck.push(card("001","damage"+i));
  `);
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),10500);
  page.run('encoreAction("enter")');
  assert.equal(page.run("own.clock.length"),4);
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("opponent.hand[0].uid"),"not-a-thief");
  assert.equal(page.run('match.bot.battleLog.filter(e=>e.text.startsWith("山札の上を公開：")).length'),3);
  assert.equal(page.run("opponent.deck.length"),4);
  assert.equal(page.run("ruleBusy"),false);
});

test("主人公＆アルセーヌの総攻撃は相手前列にリバースしていないキャラがいる時と相手ターンには使えない",async()=>{
  for(const [turn,orientation] of [[1,90],[0,180]]){
    const page=await launchStellaAbility();
    page.run(`
      const prs=(n,u)=>({...card(n,u),id:"PRS/S138-"+n});
      match.turn.player=${turn};match.turn.phase="attack";
      opponent.front0.push({...prs("127S","joker"),id:"P5/S45-001SP"});
      own.front2.push({...card("036","defender"),orientation:${orientation}});
      opponent.stock.push(prs("062","stock1"),prs("062","stock2"),prs("062","stock3"));
      opponent.hand.push(prs("069","cost-hand"));
      opponent.deck.push(prs("060","deck-level3"),prs("060","deck-level3-2"));
      own.deck.push(card("001","reserve"),card("001","reserve2"));
      encoreAction("enter");
    `);
    assert.equal(page.run("opponent.stock.length"),3);
    assert.equal(page.run("opponent.hand[0].uid"),"cost-hand");
    assert.equal(page.run("own.clock.length"),0);
    assert.equal(page.run("ruleBusy"),false);
  }
});

test("ワンダー軸BotはマリガンでLv1主人公2枚と対応CXを残し、回収でも不足する2枚目を優先する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    const personaDeck={cards:[{id:"PRS/S138-073",num:4},{id:"PRS/S138-096",num:4}]};
    match.decks[1]=personaDeck;
    opponent.hand.push(prs("073","first"),prs("073S","second"),prs("096","cx",true),prs("064","attacker"),prs("060","queen"));
  `);
  assert.equal(page.run("autoRuleBotMulligan(1).join()"),"4");
  page.run(`
    match.bot.scenario=stellaCustomScenario;
    opponent.waiting.push(opponent.hand.splice(1,1)[0],prs("064","other"));
  `);
  assert.equal(page.run("autoRuleBotOrderOpening(1,opponent.waiting.slice().reverse())[0].uid"),"second");
});

test("ワンダー軸Botは連動を準備できるクロック6枚なら、攻撃枠が足りていてもレベルを上げる",async()=>{
  for(const [level,stock,rivalLevel,advances] of [[0,0,0,true],[2,5,3,true],[2,4,3,false],[2,5,1,false]]){
    const page=await launchStellaAbility();
    page.run(`
      const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
      scheduleBotTurn=()=>{};
      match.bot.scenario=stellaCustomScenario;
      Object.assign(match.turn,{player:1,number:6,phase:"clock"});
      for(let i=0;i<${level};i++)opponent.level.push(prs("063","level"+i));
      for(let i=0;i<${rivalLevel};i++)own.level.push(prs("063","rivalLevel"+i));
      for(let i=0;i<${stock};i++)opponent.stock.push(prs("063","stock"+i));
      for(let i=0;i<6;i++)opponent.clock.push(prs("064","clock"+i));
      for(const slot of personaFront)opponent[slot].push(prs("064",slot));
      const source=${level}===0?"073":"061",climax=${level}===0?"096":"094";
      opponent.hand.push(prs(source,"first"),prs(source,"second"),prs(climax,"combo",true),prs("060","spare"));
      opponent.deck.push(prs("064","reserve"),prs("064","draw1"),prs("064","draw2"));
      autoRuleBotStep();
    `);
    assert.equal(page.run("opponent.level.length"),level+Number(advances));
    assert.equal(page.run("opponent.hand.slice(0,3).map(card=>card.uid).join()"),"first,second,combo");
    assert.equal(page.run('opponent.hand.some(card=>card.uid==="spare")'),!advances);
    assert.equal(page.run("match.turn.phase"),"main");
  }
});

test("ワンダー軸BotはLv2で反逆の炎1枚とワンダー2面用の4ストックを残す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    match.turn.player=1;match.turn.number=4;match.turn.phase="main";
    opponent.level.push(prs("063","level1"),prs("063","level2"));
    opponent.front0.push(prs("073","pro1"));opponent.front1.push(prs("073","pro2"));
    opponent.back0.push(prs("062","navi"));opponent.back1.push(prs("064","cattle"));
    opponent.hand.push(prs("060","queen"),prs("061","wonder1"),prs("061","wonder2"),prs("092","flame"),prs("094","go",true));
    for(let i=0;i<4;i++)opponent.stock.push(prs("063","spare"+i));
    own.front2.push(card("036","blocker"));
    own.deck.push(card("001","own-reserve"));
    opponent.deck.push(prs("063","enemy-reserve"),prs("063","draw"));
    runRuleOperation(done=>autoRuleBotMain(1,done));
  `);
  assert.equal(page.run("opponent.stock.length"),4);
  assert.ok(page.run('opponent.hand.some(card=>card.uid==="flame")'));
  assert.ok(page.run('opponent.hand.some(card=>card.uid==="queen")'));
  assert.ok(page.run('opponent.hand.some(card=>card.uid==="go")'));
  assert.equal(page.run("ruleBusy"),false);
});

test("ワンダー軸Botは連動や展開札があれば集中を温存し、次の手がなければ3面埋まっていても集中する",async()=>{
  const cases=[
    {secondPro:"073",hand:"096",event:true,hit:0,uses:0},
    {secondPro:"064",hand:"096",event:true,hit:2,uses:2},
    {secondPro:"064",hand:"075",event:false,hit:1,uses:1,recovery:"064"},
    {secondPro:"064",hand:"084",event:false,hit:1,uses:0},
    {secondPro:"073",hand:"096",event:false,hit:1,uses:1},
  ];
  for(const config of cases){
    const page=await launchStellaAbility();
    page.run(`
      const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
      const scenario=${JSON.stringify(config)};
      scheduleBotTurn=()=>{};
      match.bot.scenario=stellaCustomScenario;
      Object.assign(match.turn,{player:1,number:4,phase:"main"});
      opponent.level.push(prs("063","level"));
      opponent.front0.push(prs("073","first"));
      opponent.front1.push(prs(scenario.secondPro,"second"));
      opponent.front2.push(prs("063","third"));
      opponent.back0.push(prs("062","navi1"));opponent.back1.push(prs("062","navi2"));
      opponent.hand.push(prs(scenario.hand,"held",scenario.hand==="096"));
      opponent.waiting.push(prs("061","late"),prs(scenario.recovery??"073","recovery"));
      if(scenario.event)opponent.waiting.push(prs("092","flame"));
      opponent.stock.push(prs("063","stock1"),prs("063","stock2"));
      opponent.deck.push(prs("064","reserve"));
      for(let i=8;i>=1;i--)opponent.deck.push(i===scenario.hit*4?prs("094","hit",true):prs("064","deck"+i));
      own.deck.push(card("001","rivalReserve"));
      autoRuleBotStep();
    `);
    for(let i=0;i<config.uses;i++)ruleButton(page,"確認して進む");
    assert.equal(page.run("match.turn.phase"),"climax");
    assert.equal(page.run("opponent.stock.length"),2-config.uses);
    assert.equal(page.run('opponent.hand.some(card=>card.uid==="recovery")'),config.uses>0);
    assert.equal(page.run('match.bot.battleLog.filter(entry=>entry.text.startsWith("集中を使用")).length'),config.uses);
  }
});

test("ワンダー軸Botは2面を展開し、手札2枚を残してイベントでダイレクト枠を作る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    match.turn.player=1;match.turn.number=6;match.turn.phase="main";
    for(let i=0;i<3;i++)opponent.level.push(prs("063","level"+i));
    opponent.hand.push(prs("061","wonder1"),prs("061","wonder2"),prs("092","flame"),
      prs("094","go",true),prs("063","extra1"),prs("064","extra2"));
    for(let i=0;i<5;i++)opponent.stock.push(prs("063","spare"+i));
    own.front0.push(card("036","blocking0"));own.front1.push(card("002","blocking1"));own.front2.push(card("028","blocking2"));
    own.hand.push(card("001","hidden"));
    own.deck.push(card("001","own-reserve"));
    opponent.deck.push(prs("063","enemy-reserve"),prs("063","draw"));
    runRuleOperation(done=>autoRuleBotMain(1,()=>{autoRuleArrangeBotFront(1);done()}));
  `);
  ruleButton(page,"1．黎明の刻 レイス");
  ruleButton(page,"使わない");
  assert.equal(page.run('personaCopies(personaFrontCards(1),"061")'),2);
  assert.equal(page.run("opponent.hand.map(card=>card.uid).join()"),"go,extra1,extra2");
  assert.equal(page.run("personaMemory(0).length"),1);
  assert.equal(page.run('personaFront.some(slot=>personaIs(opponent[slot].at(-1),"061")&&!own[autoRuleOpposite(slot)].length)'),true);
  assert.equal(page.run("opponent.stock.length"),1);
  assert.equal(page.run("ruleBusy"),false);
  page.run('match.bot.scenario=stellaCustomScenario;match.turn.phase="climax";autoRuleBotStep()');
  assert.equal(page.run("opponent.cx[0].uid"),"go");
  assert.equal(page.run('personaFrontCards(1).filter(card=>card.gainedAbilities?.includes("persona-wonder-direct")).length'),2);
  assert.equal(page.run("opponent.hand.length"),2);
});

test("ワンダー軸Botは控え室からのCX交換に余ったCXを使い、温存中のGO BEYONDは捨てない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    match.turn.player=1;match.turn.number=2;match.turn.phase="main";match.bot.scenario=stellaCustomScenario;
    opponent.front0.push(prs("072","morgana"));
    opponent.hand.push(prs("094","finisher",true),prs("094","spare",true));
    opponent.waiting.push(prs("096","early",true));
    opponent.stock.push(prs("064","cost"));
    opponent.deck.push(prs("064","reserve"));
    runRuleOperation(done=>botDispatch(opponent.front0[0],"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run("opponent.hand.map(card=>card.uid).join()"),"finisher,early");
  assert.equal(page.run("opponent.stock.length"),0);
});

test("ワンダー軸Botは終盤のCXを貼らず、モルガナでGO BEYONDへ交換する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prs=(n,u,cx=false)=>({...card(n,u,cx),id:"PRS/S138-"+n});
    Object.assign(match.turn,{player:1,number:6,phase:"climax"});
    match.bot.scenario=stellaCustomScenario;
    scheduleBotTurn=()=>{};
    opponent.level.push(prs("063","level1"),prs("063","level2"));
    for(const slot of personaFront)opponent[slot].push(prs("064",slot));
    opponent.hand.push(prs("072","morgana"),prs("096","exchange",true));
    opponent.waiting.push(prs("094","go",true));
    opponent.stock.push(prs("064","pay"));
    opponent.deck.push(prs("064","reserve"));
    own.deck.push(card("001","rivalReserve"));
    autoRuleBotStep();
  `);
  assert.equal(page.run("opponent.cx.length"),0);
  assert.ok(page.run('opponent.hand.some(card=>card.uid==="exchange")'));
  page.run('match.turn.phase="main";autoRuleBotStep()');
  assert.equal(page.run("opponent.back0[0].uid"),"morgana");
  assert.equal(page.run("opponent.hand.map(card=>card.uid).join()"),"go");
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("ruleBusy"),false);
});

test("Botは展開札がないときや、リフ前に払うストックのCXで山を強くできるときに3ストックアンコールする",async()=>{
  const cases=[
    {mode:"hand",expected:true},
    {mode:"playable",expected:false},
    {mode:"locked",expected:false},
    {mode:"refresh",expected:true},
    {mode:"opposingTurn",expected:true},
    {mode:"tooFar",expected:false},
    {mode:"buried",expected:false},
    {mode:"dilutes",expected:false},
  ];
  for(const {mode,expected} of cases){
    const page=await launchStellaAbility();
    page.run(`
      const mode=${JSON.stringify(mode)}, near=["refresh","opposingTurn","tooFar","buried","dilutes"].includes(mode);
      scheduleBotTurn=()=>{};
      match.bot.scenario=stellaCustomScenario;
      Object.assign(match.turn,{player:1,number:4,phase:"attack"});
      opponent.front0.push({...card("002","target"),orientation:180,...(mode==="locked"?{personaNoEncoreTurn:4}:{})});
      opponent.hand.push(mode==="playable"?card("001","attacker"):card("031","hand-cx",true));
      for(let i=0;i<(mode==="tooFar"||!near?6:2);i++)opponent.deck.push(card("001","deck"+i));
      own.deck.push(card("001","rivalDeck"));
      if(near){
        opponent.front1.push({...card("001","survivor"),orientation:90});
        for(const slot of botSlots.slice(0,3))recordBotBattleAction(labels[slot]+"からフロントアタック",1);
        for(let i=0;i<2;i++)recordBotBattleAction("トリガーチェック",1,[card("031","cx-trigger"+i,true)]);
        for(let i=0;i<4;i++)opponent.waiting.push(card(mode==="dilutes"?"031":"001","waiting"+i,mode==="dilutes"));
      }
      if(mode==="buried")opponent.stock.push(card("031","buriedCx",true));
      opponent.stock.push(card(near&&mode!=="buried"?"031":"001","pay1",near&&mode!=="buried"),
        card("001","pay2"),card("001","pay3"));
      if(mode==="opposingTurn")Object.assign(match.turn,{player:0,number:5});
      encoreAction("enter");
      autoRuleBotStep();
    `);
    assert.equal(page.run('opponent.front0[0]?.uid==="target"'),expected,mode);
    assert.equal(page.run("opponent.stock.length"),expected?0:mode==="buried"?4:3,mode);
    if(expected)assert.equal(page.run("opponent.front0[0].orientation"),90,mode);
    if(mode==="refresh")assert.ok(page.run('opponent.waiting.some(card=>card.uid==="pay1"&&card.cx)'));
  }
});

test("初弾・新装版どちらの対応CXでもアウラの連動を解決する",async()=>{
  for(const cx of ["S108-044","S128-044"]){
    const page=await launchStellaAbility();
    page.run(`
      const sfn=(number,uid,cx=false)=>({...card("",uid,cx),id:"SFN/"+number});
      const aura=sfn("S108-026","aura");
      opponent.front0.push(aura);
      opponent.cx.push(sfn("${cx}","combo",true));
      for(const slot of ["front1","front2","back0","back1"])opponent[slot].push(sfn("S108-001",slot));
      own.front2.push(sfn("S108-001","rival"));
      frierenExpansionActions["sfn-aura-scale"](1,aura,()=>{});
    `);
    assert.equal(page.run("own.front2.length"),0);
    assert.equal(page.run("own.clock.at(-1)?.uid"),"rival");
    assert.equal(page.run("opponent.front0.at(-1)?.uid"),"aura");
  }
});

test("飛行魔法の使用には舞台に《冒険者》か《魔法》が必要",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const sfn=(number,uid)=>({...card("",uid),id:"SFN/"+number});
    const flight=sfn("S108-104","flight");
    own.level.push(sfn("S108-071","level"));
    own.front0.push(card("001","unrelated"));
    const flightError=()=>frierenExpansionEventError(0,botDefinition(flight));
  `);
  assert.match(page.run("flightError()"),/《冒険者》か《魔法》/);
  page.run('own.back0.push(sfn("S108-025","serie"))');
  assert.equal(page.run("flightError()"),"");
});

test("フリーレンの通常Rは全版でBot未対応の対象外",async()=>{
  const page=await launchStellaAbility();
  assert.equal(page.run('botCatalog.cards.filter(card=>card.cardNumber.startsWith("SFN/")&&card.rarity==="R"&&card.catalogOnly).length'),0);
  for(const id of ["S108-005","S128-005"]){
    assert.equal(page.run(`botDefinition({id:"SFN/${id}"}).effects[0].id`),"sfn-kiss-search");
  }
});

test("警戒態勢フェルンの早出しは控え室のドローCXだけを数える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const sfn=(number,uid,cx=false)=>({...card("",uid,cx),id:"SFN/"+number});
    const fern=sfn("S136-080","fern");
    const handLevel=()=>autoRuleHandLevel(1,fern,botDefinition(fern));
    opponent.waiting.push(sfn("S108-110","book1",true),sfn("S128-111","book2",true),sfn("S108-109","gate",true));
  `);
  assert.equal(page.run("handLevel()"),3);
  page.run('opponent.waiting.push(sfn("S108-111","book3",true))');
  assert.equal(page.run("handLevel()"),2);
});

test("討伐依頼フリーレンのイベント誘発はレベルとパワーを一度だけ上げ、ソウルは変えない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const hunter={...card("","hunter"),id:"SFN/S108-080"};
    opponent.front0.push(hunter);
    const before=botEffectCard(hunter);
    botDispatch(hunter,"on_own_event",()=>{},1);
    botDispatch(hunter,"on_own_event",()=>{},1);
  `);
  assert.equal(page.run("botEffectCard(hunter).level-before.level"),1);
  assert.equal(page.run("botEffectCard(hunter).power-before.power"),1000);
  assert.equal(page.run("botEffectCard(hunter).soul"),page.run("before.soul"));
});

test("デッキ編集では全タイトルのBot未対応カードを増やせず、保存済みのカードは減らせる",async()=>{
  const key="ws-stella-bot-decks-v1";
  const catalog=require("../card-data/catalog.json").cards;
  const pending=catalog.find(card=>card.catalogOnly&&card.cardNumber.startsWith("SFN/"));
  const storage=new Map([[key,JSON.stringify([{[pending.cardNumber]:1},{}])]]);
  const page=launch("",storage,null,100,null,true);
  await page.click("openBotDeckEditor");
  for(const title of ["STS","SFN","OSK","AOH","PRS"]){
    const filter=page.get("builderTitleFilter");
    filter.value=title;
    filter.onchange();
    for(const row of page.get("botDeckCardRows").children){
      if(row.children[0].children.some(child=>child.textContent.includes("Bot未対応")))
        assert.equal(row.children[1].children[2].disabled,true);
    }
  }
  const filter=page.get("builderTitleFilter");
  filter.value="SFN";
  filter.onchange();
  const row=page.get("botDeckCardRows").children.find(row=>
    row.children[0].children[0].textContent.startsWith(pending.cardNumber+" ／"));
  const [minus,count,plus]=row.children[1].children;
  assert.equal(count.textContent,"1");
  plus.onclick();
  assert.equal(count.textContent,"1");
  assert.equal(minus.disabled,false);
  minus.onclick();
  assert.equal(count.textContent,"0");
  assert.equal(JSON.parse(storage.get(key))[0][pending.cardNumber],undefined);
});

test("推しの子の未対応RRとCXは通常版・パラレル版で同じ能力を使う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const oskCards=botCatalog.cards.filter(c=>c.cardNumber.startsWith("OSK/"));
    const osk=(n,uid,cx=false)=>({...card("",uid,cx),id:"OSK/S"+n});
    const mem=osk("133-002SSP","mem");
    const choice=osk("133-023R","cx",true);
    const options=botDefinition(mem).effects.find(e=>e.brainstorm).brainstorm;
  `);
  assert.equal(page.run('oskCards.filter(c=>c.catalogOnly&&(c.rarity==="RR"||c.type==="climax")).length'),0);
  assert.equal(page.run("options.requiredTrigger"),"チョイス");
  assert.equal(page.run("botDefinition(choice).catalogOnly??false"),false);
});

test("推しの子のPR版CXはカード番号を保ったまま通常版と同じ処理で使える",async()=>{
  const page=await launchStellaAbility();
  for(const [base,promo] of [["057","105"],["058","106"],["059","107"],["060","108"]]){
    const number="OSK/S133-"+promo;
    for(const id of [number,number+"S"]){
      assert.equal(page.run(`sameBotCardNumber("${id}","OSK/S133-${base}")`),true);
      assert.equal(page.run(`botDefinition({id:"${id}"}).type`),"climax");
    }
  }
  page.run(`
    const standby={...card("","promo",true),id:"OSK/S133-107"};
    const target={...card("","ruby"),id:"OSK/S133-043"};
    opponent.cx.push(standby);
    opponent.waiting.push(target);
    botDispatch(standby,"on_cx_play",()=>{},1);
  `);
  assert.equal(page.run("opponent.cx[0].id"),"OSK/S133-107");
  assert.equal(page.run("opponent.front0[0].uid"),"ruby");
  assert.equal(page.run("opponent.front0[0].orientation"),90);
});

test("水族館デートかなは巨星の演技の別版で連動し、舞台の人数が足りなければ山札を触らない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid,cx=false)=>({...card("",uid,cx),id:"OSK/S"+n});
    const kana=osk("121-028SSP","kana");
    opponent.front0.push(kana);
    opponent.front1.push(osk("121-001","ally1"));
    opponent.back0.push(osk("121-002","ally2"));
    opponent.cx.push(osk("121-061EX","combo",true));
    opponent.deck.push(osk("121-001","reserve"),osk("121-001","next"),
      osk("121-002","next2"),osk("121-066","next3"),osk("121-028","recover"));
    const runCombo=()=>botDispatch(kana,"on_attack",()=>{},1);
    runCombo();
  `);
  assert.equal(page.run("opponent.hand.length"),0);
  page.run('opponent.back1.push(osk("121-003","ally3"));runCombo()');
  assert.equal(page.run("opponent.hand.length"),1);
});

test("推しの子Vol.3の青CXは配置時に引き、選んだ最大2体のソウルを上げる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid,cx=false)=>({...card("",uid,cx),id:"OSK/S"+n});
    const blue=osk("133-097R","cx",true);
    const first=osk("133-001","first");
    const second=osk("133-002","second");
    opponent.front0.push(first);
    opponent.front1.push(second);
    opponent.deck.push(osk("133-001","reserve"),osk("133-002","drawn"));
    opponent.cx.push(blue);
    botDispatch(blue,"on_cx_play",()=>{},1);
  `);
  assert.equal(page.run("opponent.hand[0]?.uid"),"drawn");
  assert.equal(page.run('first.turnSoulBonus'),1);
  assert.equal(page.run('second.turnSoulBonus'),1);
});

test("推しの子のRとイベントをデッキに採用でき、光り物でも処理が共有される",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid,cx=false)=>({...card("",uid,cx),id:"OSK/S"+n});
    const oskCards=botCatalog.cards.filter(c=>c.cardNumber.startsWith("OSK/"));
    opponent.back0.push(osk("121-006","support"));
    opponent.front0.push(osk("121-004","ruby"));
    opponent.level.push(osk("121-005","experience"));
  `);
  assert.equal(page.run('oskCards.filter(c=>c.catalogOnly&&(c.rarity==="R"||c.type==="event")).length'),0);
  assert.equal(page.run('botDefinition(osk("107-029S","event")).oshiEvent'),"first-stage");
  assert.equal(page.run('oshiLevel(opponent.front0[0])'),1);
  assert.equal(page.run('oshiRarePower(1,opponent.front0[0])'),4000);
});

test("スキャンダルの使用には芸能界が必要で、注目のきっかけはイベントを手札に加えて思い出へ",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid,cx=false)=>({...card("",uid,cx),id:"OSK/S"+n});
    const attention=osk("121-022","attention");
    const scandal=osk("133-096","scandal");
    const runAttention=()=>{
      opponent.hand.push(attention);
      opponent.deck.push(osk("121-005","reserve"),scandal);
      const def=botDefinition(attention);
      autoRuleResolveEvent(1,0,def,autoRuleEventEffect(def),()=>{});
    };
  `);
  assert.match(page.run('oshiEventError(1,botDefinition(scandal))'),/芸能界/);
  page.run('opponent.front0.push(osk("121-005","actor"));runAttention()');
  assert.equal(page.run('oshiEventError(1,botDefinition(scandal))'),"");
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"scandal");
  assert.equal(page.run('opponent.memory.at(-1)?.uid'),"attention");
});

test("お仕事デート アクアは応援し、あかねの裏向きマーカーで起動コストを代替できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid,faceUp=true)=>({...card("",uid),id:"OSK/S"+n,faceUp});
    const aqua=osk("107-081S","aqua"), akane=osk("107-071S","akane");
    const marked=[osk("121-007","marker-1",false),osk("121-008","marker-2",false)];
    akane.markers=marked.map(card=>({card,faceUp:false}));
    own.back0.push(aqua);
    own.back1.push(akane);
    own.front0.push(osk("107-068","left"));
    own.front2.push(osk("107-068","right"));
    own.stock.push(osk("121-005","stock-1",false));
    own.hand.push(osk("107-074S","profiling"));
    own.deck.push(osk("121-006","reserve",false));
    match.turn.player=0;match.turn.phase="main";
  `);
  assert.equal(page.run('autoRuleBuff(0,own.front0[0]).power'),1500);
  assert.equal(page.run('autoRuleBuff(0,own.front2[0]).power'),0);
  assert.equal(page.run('oshiDateAquaReady(0,aqua)'),false);
  page.run('own.stock.push(osk("121-006","stock-2",false));selected={p:0,z:"back0",index:0};openBotAbility()');
  ruleButton(page,"プロファイリング 黒川あかねを出す");
  ruleButton(page,"お仕事デート 黒川あかね（後列②）のマーカー 2");
  ruleButton(page,"キャンセル");
  assert.equal(page.run('own.stock.length+":"+akane.markers.length+":"+aqua.orientation'),"2:2:0");
  page.run('selected={p:0,z:"back0",index:0};openBotAbility()');
  ruleButton(page,"プロファイリング 黒川あかねを出す");
  ruleButton(page,"お仕事デート 黒川あかね（後列②）のマーカー 2");
  ruleButton(page,"お仕事デート 黒川あかね（後列②）のマーカー 1");
  ruleButton(page,"2ストックを払う");
  ruleButton(page,"1．プロファイリング 黒川あかね");
  ruleButton(page,"前列②");
  assert.equal(page.run('own.front1[0]?.uid'),"profiling");
  assert.equal(page.run('own.stock.length+":"+akane.markers.length+":"+aqua.orientation'),"0:0:90");
  assert.equal(page.run('own.waiting.filter(c=>c.uid.startsWith("marker-")&&c.faceUp).length'),2);
});

test("お仕事デート アクアはマーカーなしでも4ストックで起動し、登場を見送れる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const osk=(n,uid)=>({...card("",uid),id:"OSK/S"+n});
    const aqua=osk("107-081","aqua");
    own.back0.push(aqua);
    own.stock.push(...Array.from({length:4},(_,i)=>osk("121-005","stock-"+i)));
    own.hand.push(osk("107-074","profiling"));
    oshiDateAquaDeploy(0,aqua,()=>{});
  `);
  ruleButton(page,"選ばない");
  assert.equal(page.run('own.stock.length+":"+aqua.orientation+":"+own.hand[0]?.uid'),"0:90:profiling");
});

test("マリガンの拡大と盤面確認を閉じても交換の選択が残る",()=>{
  const page=launchRules("red-blue-deck");
  const entry=page.get("mulliganCards").children[0];
  entry.children[0].onclick();
  page.get("mulliganCards").children[0].children[1].onclick();
  assert.equal(page.get("inspectionDialog").open,true);
  assert.match(page.get("inspectionTitle").textContent,/^仮/);
  page.click("inspectionBack");
  page.click("mulliganInspect");
  assert.equal(page.get("inspectionTitle").textContent,"盤面・公開カード");
  page.click("inspectionBack");
  assert.equal(page.get("inspectionDialog").open,false);
  assert.equal(page.run("mulliganSelection.has(0)"),true);
  assert.match(page.get("mulliganProgress").textContent,/交換 1枚/);
});

test("集中の候補拡大と公開領域の閲覧を挟んでも選択と解決画面が残る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const collectible=card("005","take");
    own.waiting.push(collectible);
    own.memory.push(card("008","hidden"),card("019","visible"));
    own.memory[0].faceUp=false;
    opponent.hand.push(card("077","private"));
    resolveBrainstormSalvage(0,1,[card("001","revealed")],()=>{});
  `);
  const dialog=page.get("dialog"),body=page.get("dialogBody");
  const candidate=body.children.find(node=>node.className?.includes("effect-card-choice"));
  candidate.onclick();
  page.click("resolutionInspectCards");
  assert.equal(page.get("inspectionTitle").textContent,"候補カード");
  page.get("inspectionBody").children[0].children[0].children.at(-1).onclick();
  assert.equal(page.get("inspectionDialog").open,true);
  page.click("inspectionBack");
  page.click("inspectionBack");
  assert.equal(dialog.open,true);
  assert.ok(body.children.includes(candidate));
  page.click("resolutionInspectBoard");
  const ownBoard=page.get("inspectionBody").children[1];
  const publicZones=ownBoard.children.at(-1);
  publicZones.children.find(button=>button.textContent==="思い出 2枚").onclick();
  const [list,hidden]=page.get("inspectionBody").children;
  assert.equal(list.children.length,1);
  assert.match(list.children[0].children[1].textContent,/ナツカ/);
  assert.equal(hidden.textContent,"裏向き 1枚");
  page.click("inspectionBack");
  page.click("inspectionBack");
  assert.equal(dialog.open,true);
  ruleButton(page,"回収を確定");
  assert.equal(page.run("own.hand[0]?.uid"),"take");
});

test("デッキ作成の色・レベル・名前を組み合わせて絞り込める",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  const rows=()=>page.get("botDeckCardRows").children;
  const color=page.get("builderColorFilter"),level=page.get("builderLevelFilter"),name=page.get("builderNameFilter");
  color.value="緑";color.onchange();
  level.value="2";level.onchange();
  name.value=" かなーちぇ ";name.oninput();
  assert.equal(rows().length,1);
  assert.equal(rows()[0].children[0].textContent,"カリスマ教師の気苦労 カナーチェ");
  color.value="赤";color.onchange();
  assert.equal(rows()[0].textContent,"条件に一致するカードがありません");
  assert.match(page.get("botDeckTotals").textContent,/50\/50枚/);
});

test("デッキ作成から削除すると共通の保存一覧と両プレイヤーの選択を更新する",async()=>{
  const storage=new Map([
    [libraryKey,JSON.stringify([{id:"remove",deck:frieren},{id:"keep",deck:{...frieren,title:"残すデッキ"}}])],
    ["ws-manual-deck-selected-v1-p0","remove"],["ws-manual-deck-selected-v1-p1","remove"]
  ]);
  const page=launch("",storage,null,100,null,true);
  await page.click("openBotDeckEditor");
  const saved=page.get("loadBuilderDeck"),remove=page.get("deleteBuilderDeck");
  saved.value="remove";saved.onchange();
  assert.equal(remove.disabled,false);
  page.confirm(false);remove.onclick();
  assert.equal(JSON.parse(storage.get(libraryKey)).length,2);
  page.confirm(true);remove.onclick();
  assert.deepEqual(JSON.parse(storage.get(libraryKey)).map(entry=>entry.id),["keep"]);
  assert.equal(storage.has("ws-manual-deck-selected-v1-p0"),false);
  assert.equal(storage.has("ws-manual-deck-selected-v1-p1"),false);
  assert.equal(saved.value,"");
  assert.equal(remove.disabled,true);
  assert.equal(page.get("savedDeckSelect").children.some(option=>option.value==="remove"),false);
});

test("モデル撮影 ルビーは自ターンの他の《芸能界》を強化し、PR版の扉でもストックを補充して手札を交換できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ruby={...card("","ruby"),id:"OSK/S133-047S"};
    const ally={...card("","ally"),id:"OSK/S133-030"};
    own.back0.push(ruby);
    own.front0.push(ally);
    own.front1.push(card("016","non-ally"));
    match.turn.player=0;
  `);
  assert.equal(page.run('botDefinition(ruby).catalogOnly'),undefined);
  assert.equal(page.run('oshiPower(0,ruby)'),0);
  assert.equal(page.run('oshiPower(0,ally)'),500);
  assert.equal(page.run('oshiPower(0,own.front1[0])'),0);
  assert.equal(page.run('match.turn.player=1;oshiPower(0,ally)'),0);
  page.run(`
    match.turn.player=0;
    own.deck.push(card("016","reserve"),card("016","draw"),card("016","stock"));
    const door={...card("","door",true),id:"OSK/S133-105"};
    const standby={...card("","standby",true),id:"OSK/S133-107"};
  `);
  assert.equal(page.run('oshiRareTriggerActions(0,ally,standby).length'),0);
  page.run('let resolved=false;botResolveAttackTrigger(0,door,()=>ally,()=>{resolved=true})');
  ruleButton(page,"使う");
  ruleButton(page,"使う");
  ruleButton(page,"1．多忙な上司に休日を フィレン");
  assert.equal(page.run('resolved'),true);
  assert.equal(page.run('own.stock.map(c=>c.uid).join()'),"stock");
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"door,draw");
});

test("再共演 黒川あかねは手札5枚から強化され、ストック4枚以下ならリバースした相手を山札下へ送れる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const akane={...card("","akane"),id:"OSK/S107-077"};
    const target={...card("","target"),id:"OSK/S133-061",orientation:180};
    opponent.front0.push(akane);
    own.front2.push(target);
    own.deck.push(card("016","existing-top"));
    for(let i=0;i<4;i++)opponent.hand.push(card("016","hand"+i));
    for(let i=0;i<5;i++)opponent.stock.push(card("016","stock"+i));
    const reverse=()=>autoRuleResolveReversals([{owner:1,source:akane,target,slot:"front2",sourceSlot:"front0"}],()=>{});
  `);
  assert.equal(page.run('botDefinition(akane).catalogOnly'),undefined);
  assert.equal(page.run('botStats(1,akane).power'),1500);
  assert.equal(page.run('opponent.hand.push(card("016","fifth"));botStats(1,akane).power'),3500);
  page.run('reverse()');
  assert.equal(page.run('own.front2[0].uid'),"target");
  page.run('opponent.stock.pop();reverse()');
  assert.equal(page.run('own.front2.length'),0);
  assert.equal(page.run('own.deck.map(c=>c.uid).join()'),"target,existing-top");
  assert.equal(page.run('opponent.stock.length'),4);
});

test("Happy New Year アイは控え室が空でもコストを払い、捨てたルビーを同じ枠に出せる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ai={...card("","ai"),id:"OSK/S133-029"};
    const ruby={...card("","ruby"),id:"OSK/S133-030S"};
    own.back0.push(ai);
    own.hand.push(ruby,card("016","discard"));
    let resolved=false;
    botDispatch(ai,"at_climax_start",()=>{resolved=true});
  `);
  ruleButton(page,"1．Happy Summer ルビー");
  ruleButton(page,"1．多忙な上司に休日を フィレン");
  ruleButton(page,"1．Happy Summer ルビー");
  assert.equal(page.run("resolved"),true);
  assert.equal(page.run("own.back0[0].uid"),"ruby");
  assert.equal(page.run("own.waiting[0].uid"),"discard");
  assert.equal(page.run("own.memory[0].uid+':'+own.memory[0].faceUp"),"ai:true");
});

test("Happy New Year アイはルビーを出せなくても思い出を表にできる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ai={...card("","ai"),id:"OSK/S133-029"};
    own.back0.push(ai);
    own.hand.push(card("016","first"),card("016","second"));
    own.memory.push({...card("016","hidden"),faceUp:false});
    let resolved=false;
    botDispatch(ai,"at_climax_start",()=>{resolved=true});
  `);
  ruleButton(page,"1．多忙な上司に休日を フィレン");
  ruleButton(page,"1．多忙な上司に休日を フィレン");
  ruleButton(page,"1．多忙な上司に休日を フィレン");
  assert.equal(page.run("resolved"),true);
  assert.equal(page.run("own.back0.length"),0);
  assert.equal(page.run("own.waiting.length"),2);
  assert.equal(page.run("own.memory.map(c=>c.uid+':'+c.faceUp).join()"),"hidden:true,ai:true");
});

test("Happy Summer ルビーの連動で思い出は両側の盤面で裏向きになり、相手は拡大できない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ruby={...card("","ruby"),id:"OSK/S133-030"};
    own.front0.push(ruby);
    own.cx.push({...card("","door",true),id:"OSK/S133-106"});
    for(let i=0;i<4;i++)own.memory.push(card("016","memory"+i));
    botDispatch(ruby,"on_attack",()=>{});
  `);
  assert.equal(page.get("dialogTitle").textContent,"Happy Summer ルビーのCXコンボ");
  assert.equal(page.run("own.memory.filter(c=>!c.faceUp).length"),4);
  assert.equal(page.run("botStats(0,ruby).power"),13000);
  page.run(`
    const memoryView=document.createElement("div");
    appendZonePreview(memoryView,own.memory[0],"memory",side);
    const ownChoice=makeZoneCardButton(own.memory[0],side,"memory",0,()=>{});
    const rivalChoice=makeZoneCardButton(own.memory[0],1-side,"memory",0,()=>{});
  `);
  assert.equal(page.run("memoryView.children[0].children.length"),0);
  assert.equal(page.run("ownChoice.children[0].className"),"card-back");
  assert.equal(page.run("typeof ownChoice.onclick"),"function");
  assert.equal(page.run("rivalChoice.disabled"),true);
  assert.equal(page.run("typeof rivalChoice.onclick"),"undefined");
  assert.equal(page.run("rivalChoice.children[1].textContent"),"裏向き");
});

test("青ブタ『卯‼️』は指定の21種50枚をプリセットから読み込みBot戦を開始できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.click("openBotDeckEditor");
  await page.settle();
  page.click("editOpponentBotDeck");
  page.get("botDeckPreset").value="sbyUzuki";
  page.click("applyBotDeckPreset");
  assert.equal(page.get("builderTitleFilter").value,"SBY");
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  page.click("startEditedBotBattle");
  assert.equal(page.run("match.phase"),"mulligan");
  assert.equal(page.run("match.decks[1].cards.length"),21);
  assert.equal(page.run("match.decks[1].cards.reduce((n,card)=>n+card.num,0)"),50);
  assert.equal(page.run("match.decks[1].cards.filter(card=>card.cx).reduce((n,card)=>n+card.num,0)"),8);
  assert.equal(page.run('match.decks[1].cards.find(card=>card.id==="SBY/W136-P03S").num'),1);
});

test("青ブタの卯月はチョイス配置で味方を強化し、別の卯月はトリガーにチョイスを得る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const sby=(n,uid,cx=false)=>({...card("",uid,cx),id:"SBY/W136-"+n});
    const support=sby("005","support");
    const uzuki=sby("002","uzuki");
    const trigger=sby("009","trigger");
    opponent.front0.push(uzuki);
    opponent.front1.push(sby("001","ally1"));
    opponent.back0.push(support);
    opponent.back1.push(sby("001","ally2"));
    match.turn.player=1;
    const before=botTriggerIcons(1,trigger).join();
    opponent.cx.push(sby("022","cx",true));
    botDispatch(support,"own_cx_placed",()=>{},1);
  `);
  assert.equal(page.run("before"),"");
  assert.equal(page.run("botTriggerIcons(1,trigger).join()"),"チョイス");
  assert.equal(page.run("support.orientation"),90);
  assert.equal(page.run('sfnActive(uzuki,"sbyDouble")'),true);
  assert.equal(page.run("botStats(1,uzuki).power"),8500);
  assert.equal(page.run("stellaStage(1).filter(c=>sfnActive(c,'sbyDouble')).length"),2);
  page.run(`
    opponent.deck.push(sby("001","reserve"),sby("022","top-cx",true),sby("009","keep"),sby("021","get"));
    let resolved=false;
    botDispatch(uzuki,"on_attack",()=>{resolved=true},1);
  `);
  assert.equal(page.run("resolved"),true);
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"get");
  assert.equal(page.run("opponent.deck.map(c=>c.uid).join()"),"reserve,top-cx,keep");
});

test("のどかのアタック終了時連動で入れ替わった卯月はスタンド状態で登場し山札上をストックにできる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const sby=(n,uid,cx=false)=>({...card("",uid,cx),id:"SBY/W136-"+n});
    const nodoka={...sby("003","nodoka"),orientation:90};
    const returnUzuki=sby("008","return");
    opponent.front0.push(nodoka);
    opponent.back0.push(sby("005","cost-stage"));
    opponent.waiting.push(returnUzuki);
    opponent.cx.push(sby("023","cx",true));
    opponent.hand.push(sby("009","cost-hand"),sby("001","keep1"),sby("001","keep2"));
    opponent.stock.push(...Array.from({length:3},(_,i)=>sby("009","stock"+i)));
    opponent.deck.push(sby("001","reserve"),sby("009","top"));
    match.turn.player=1;
    let resolved=false;
    botDispatch(nodoka,"on_attack_end",()=>{resolved=true},1);
  `);
  assert.equal(page.run("resolved"),true);
  assert.equal(page.run("opponent.front0[0].uid+':'+opponent.front0[0].orientation"),"return:0");
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).join()"),"cost-hand,cost-stage,nodoka");
  assert.equal(page.run("opponent.stock.at(-1).uid"),"top");
  assert.equal(page.run('sfnActive(returnUzuki,"sbyStagePower")'),true);
});

test("再びステージへ 広川 卯月は対応CXもコストにして2ダメージを2回処理する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const sby=(n,uid,cx=false)=>({...card("",uid,cx),id:"SBY/W136-"+n});
    const uzuki=sby("008","uzuki");
    opponent.front0.push(uzuki);
    opponent.cx.push(sby("023","cx",true));
    opponent.hand.push(sby("001","cost1"),sby("001","cost2"));
    opponent.stock.push(...Array.from({length:3},(_,i)=>sby("009","stock"+i)));
    match.turn.player=1;
    const damage=[];
    botAbilityDamage=(target,amount,next,source)=>{damage.push([target,amount,source.uid]);next()};
    let resolved=false;
    botDispatch(uzuki,"on_attack_end",()=>{resolved=true},1);
  `);
  assert.equal(page.run("resolved"),true);
  assert.equal(page.run("opponent.hand.length+':'+opponent.stock.length+':'+opponent.cx.length"),"0:0:0");
  assert.equal(page.run("opponent.waiting.at(-1).uid"),"cx");
  assert.equal(page.run("damage.flat().join()"),"0,2,uzuki,0,2,uzuki");
});

test("純白の夢結は攻撃時にソウルを9下げ、終了時に2点・3点・4点を別々に与える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/S127-"+n});
    const yuyu=lily("052","yuyu");
    opponent.front0.push(yuyu);
    opponent.back0.push(lily("051","ally"));
    opponent.cx.push(lily("069","cx",true));
    opponent.stock.push(lily("001","stock1"),lily("001","stock2"));
    opponent.hand.push(lily("001","hand1"),lily("001","hand2"));
    match.turn.player=1;
    const damage=[];
    botAbilityDamage=(target,amount,next,source)=>{damage.push([target,amount,source.uid]);next()};
    botDispatch(yuyu,"on_attack_end",()=>{},1);
    botDispatch(yuyu,"on_attack",()=>{},1);
  `);
  assert.equal(page.run("opponent.stock.length"),2);
  assert.equal(page.run("botStats(1,yuyu).soul"),-6);
  page.run('botDispatch(yuyu,"on_attack_end",()=>{},1)');
  assert.equal(page.run("opponent.stock.length+':'+opponent.hand.length"),"0:0");
  assert.equal(page.run("damage.flat().join()"),"0,2,yuyu,0,3,yuyu,0,4,yuyu");
});

test("突き進む梨璃は前列の夢結の表向きマーカーになり、相手が残すCX2枚を選ぶ",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/S127-"+n});
    const yuyu=lily("052","yuyu"),riri=lily("055","riri");
    opponent.front0.push(yuyu);
    opponent.front1.push(riri);
    opponent.cx.push(lily("069","cx",true));
    opponent.waiting.push(lily("001","recover-a"),lily("002","recover-b"));
    own.waiting.push(card("032","cx-a",true),card("031","cx-b",true),
      card("031","cx-c",true),card("016","character"));
    own.deck.push(card("016","reserve"));
    match.turn.player=1;
    let resolved=false;
    botDispatch(riri,"on_attack_end",()=>{resolved=true},1);
  `);
  assert.equal(page.run("yuyu.markers[0].card.uid+':'+yuyu.markers[0].faceUp"),"riri:true");
  assert.equal(page.run("opponent.front1.length"),0);
  assert.equal(page.run("opponent.hand.length"),2);
  assert.equal(page.run("resolved"),false);
  for(let i=0;i<2;i++){
    const choice=page.get("dialogBody").children.find(el=>el.className?.includes("effect-card-choice"));
    assert.ok(choice);
    choice.onclick();
  }
  assert.equal(page.run("resolved"),true);
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"cx-a,cx-b");
  assert.equal(page.run("own.deck.map(c=>c.uid).sort().join()"),"character,cx-c,reserve");
});

test("ラプラスはメイン開始時にストック上のCXを出し、非CXを一番下に置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/S127-"+n});
    opponent.back0.push(lily("051","riri"));
    opponent.stock.push(lily("001","old-stock"),lily("069","stock-cx",true));
    opponent.waiting.push(lily("001","replace"));
    opponent.deck.push(lily("001","reserve"));
    match.turn.player=1;
    match.turn.number++;
    setTurnPhase("main");
  `);
  assert.equal(page.run("opponent.stock.map(c=>c.uid).join()"),"replace,old-stock");
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).join()"),"stock-cx");
});


test("巡遊者 アヤメはアタック時に特徴を問わず自分のキャラ1枚を＋1000する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ayame=card("T12S","ayame");
    const ruby={...card("","ruby"),id:"OSK/S133-030"};
    own.front0.push(ayame);
    own.back0.push(ruby);
    botDispatch(ayame,"on_attack",()=>{});
  `);
  ruleButton(page,"2．Happy Summer ルビー");
  assert.equal(page.run("botStats(0,ruby).power"),11000);
  assert.equal(page.run("botStats(0,ayame).power"),1000);
});

test("巡遊者 アヤメは舞台から控え室に置かれた時だけ誘発し、コストを払って山札を2枚まで見られる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    own.hand.push(card("T12","discard"));
    own.front0.push(card("T12","ayame"));
    own.stock.push(card("016","stock"));
    own.deck.push(card("016","unseen"),card("032","cx",true),card("T12","take"),card("016","clock"));
    runRuleOperation(done=>{botMove(own,"hand",0,"waiting");done()});
  `);
  assert.ok(!page.get("dialog").open);
  page.run('runRuleOperation(done=>{botMove(own,"front0",0,"waiting");done()})');
  ruleButton(page,"使う");
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"1．巡遊者 アヤメ");
  ruleButton(page,"確認して進む"); // 残りのCXは選べない
  ruleButton(page,"確認して進む"); // 選んだカードを公開
  assert.equal(page.run("own.stock.length"),0);
  assert.equal(page.run("own.clock.map(c=>c.uid).join()"),"clock");
  assert.equal(page.run("own.hand.map(c=>c.uid).join()"),"take");
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"discard,ayame,stock,cx");
  assert.equal(page.run("own.deck.map(c=>c.uid).join()"),"unseen");
});

test("Botの巡遊者 アヤメは対応特徴のキャラを2枚とも手札に加えられる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    opponent.front0.push(card("T12","ayame"));
    opponent.stock.push(card("016","stock"));
    opponent.deck.push(card("016","unseen"),card("T12","first"),card("T12S","second"),card("016","clock"));
    runRuleOperation(done=>{botMove(opponent,"front0",0,"waiting");done()});
  `);
  assert.equal(page.run("opponent.hand.map(c=>c.uid).sort().join()"),"first,second");
  assert.equal(page.run("opponent.clock.map(c=>c.uid).join()"),"clock");
});

test("CX置場の永続効果は自分の舞台だけにパワー＋1000とソウル＋1を適用する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const rightRuby={...card("","right-ruby"),id:"OSK/S133-030"};
    const leftRuby={...card("","left-ruby"),id:"OSK/S133-030",botPower:13500};
    const rivalRuby={...card("","rival-ruby"),id:"OSK/S133-030"};
    own.front2.push(rightRuby);
    own.front0.push(leftRuby);
    opponent.front0.push(rivalRuby);
    const rubyStats=()=>[[0,rightRuby],[0,leftRuby],[1,rivalRuby]].map(([p,ruby])=>{
      const {power,soul}=botStats(p,ruby);
      return power+":"+soul;
    }).join(",");
  `);
  assert.equal(page.run("rubyStats()"),"10000:2,13500:2,10000:2");
  for(const number of ["OSK/S133-058","OSK/S133-058A","SFN/S128-023"]){
    page.run(`own.cx.push({...card("","cx",true),id:${JSON.stringify(number)}})`);
    assert.equal(page.run("rubyStats()"),"11000:3,14500:3,10000:2",number);
    page.run("own.cx.pop()");
    assert.equal(page.run("rubyStats()"),"10000:2,13500:2,10000:2",number);
  }
});

test("アサルトリリィのソウル＋2とストックに置くCXは配置時の処理が異なる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(no,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+no});
    const ally=lily("S127-001","ally");
    own.front0.push(ally);
    own.cx.push(lily("S76-T15","soul",true));
    const stats=()=>[botStats(0,ally).power,botStats(0,ally).soul].join(":");
  `);
  assert.equal(page.run("stats()"),"2000:3");
  page.run(`
    own.cx.splice(0,1,lily("S76-033","stockCx",true));
    own.waiting.push(lily("S127-001","stockTarget"));
    botDispatch(own.cx[0],"on_cx_play",()=>{});
  `);
  ruleButton(page,"1．純白に輝くリリィ 叶星");
  assert.equal(page.run("own.stock[0].uid"),"stockTarget");
  assert.equal(page.run("stats()"),"2000:2");
});

test("ミリアムはパラレル版の対応電源でアタック開始時にスタンドできる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const miriam={...card("","miriam"),id:"ALL/S127-061",orientation:90};
    own.front0.push(miriam);
    const start=()=>botDispatch(miriam,"at_attack_start",()=>{});
    own.cx.push({...card("","wrong",true),id:"ALL/S127-024R"});
    start();
  `);
  assert.equal(page.run("miriam.orientation"),90);
  page.run('own.cx[0].id="ALL/S127-071R";start()');
  ruleButton(page,"使う");
  assert.equal(page.run("miriam.orientation"),0);
});

test("アサルトリリィの風は相手のキャラを1枚まで戻し、CXはストックに置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const wind={...card("","wind",true),id:"ALL/S90-031"};
    own.front0.push(card("016","target"));
    own.front1.push(card("016","other"));
    botResolveTriggerIcons(1,wind,()=>{});
  `);
  assert.equal(page.run("own.hand.map(c=>c.uid).join()"),"target");
  assert.equal(page.run("own.front1[0].uid"),"other");
  assert.equal(page.run("opponent.stock[0].uid"),"wind");
});

test("ロゼの2タイトルはデッキ編集でカードを見られ、パラレルの拡大もできる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  const filter=page.get("builderTitleFilter");
  const list=page.get("botDeckCardRows");
  for(const [code,expected] of [["OS11",107],["OS10",114]]){
    filter.value=code;
    filter.onchange();
    assert.equal(list.children.length,expected);
  }
  const [label,controls,preview]=list.children.find(row=>row.children[0]?.textContent==="お嬢様の品格 ユルシュール").children;
  const edition=label.children[1];
  edition.value="OS10/R10-001S";
  edition.onchange();
  assert.equal(label.children[0].textContent,"OS10/R10-001S ／ 黄 ／ Lv0");
  assert.equal(controls.children[2].disabled,false);
  preview.onclick();
  assert.match(page.get("dialogBody").children[0].children[0].children[0].src,/wsros10r10_037\.jpg$/);
});

test("Navelの通常版・箔押し版・PR版CXとソウルだけのCXを区別して適用する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const navel=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS10/R10-"+no});
    const ally=navel("002OFR","kaede");
    own.front0.push(ally);
    opponent.front0.push(navel("002","rival"));
    const stats=(p,target)=>Object.values(botStats(p,target)).join(":");
  `);
  for(const id of ["024","024S","P03S","P05S","P06S","P07S"]){
    page.run(`own.cx=[navel("${id}","cx",true)]`);
    assert.equal(page.run("stats(0,ally)"),"11000:3",id);
    assert.equal(page.run("stats(1,opponent.front0[0])"),"10000:2",id);
  }
  page.run('own.cx=[navel("049","cx",true)]');
  assert.equal(page.run("stats(0,ally)"),"10000:4");
  page.run(`
    own.cx=[navel("076","cx",true)];
    own.waiting.push(navel("005","eligible"),navel("P12","too-high"));
    botDispatch(own.cx[0],"on_cx_play",()=>{});
  `);
  ruleButton(page,"1．家族で恋人でお隣さん メリル");
  assert.equal(page.run("own.stock.map(c=>c.uid).join()"),"eligible");
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"too-high");
  assert.equal(page.run("stats(0,ally)"),"10000:3");
  page.run('own.front1.push(navel("002","later"))');
  assert.equal(page.run("stats(0,own.front1[0])"),"10000:2");
});

test("Navelの楓は控え室のCX枚数で早出し判定し、PR版「夏の夜の約束」で回復できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const navel=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS10/R10-"+no});
    const kaede=navel("002EX","kaede");
    own.waiting.push(navel("024","cx1",true),navel("025","cx2",true));
    const handLevel=()=>autoRuleHandLevel(0,kaede,botDefinition(kaede));
  `);
  assert.equal(page.run("handLevel()"),2);
  page.run('own.waiting.push(navel("026","cx3",true))');
  assert.equal(page.run("handLevel()"),3);
  page.run(`
    own.front0.push(kaede);
    own.cx.push(navel("P03S","promo",true));
    own.stock.push(navel("005","cost"));
    own.clock.push(navel("002","clock1"),navel("043","clock2"));
    botDispatch(kaede,"on_attack",()=>{});
  `);
  ruleButton(page,"使う");
  ruleButton(page,"クロックを2枚まで控え室へ");
  ruleButton(page,"1．白玉と黒玉 プリムラ");
  ruleButton(page,"1．人間界のプリンセス 芙蓉楓");
  assert.equal(page.run("own.clock.length"),0);
  assert.equal(page.run("own.stock.length"),0);
});

test("NavelのCXは通常版・PR版と名前が異なる対応カードでも合計制限を共有する",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  const filter=page.get("builderTitleFilter");
  filter.value="OS10";
  filter.onchange();
  const name=page.get("builderNameFilter");
  function controls(number){
    return page.get("botDeckCardRows").children.find(row=>
      row.children[0].children[0].textContent.startsWith("OS10/R10-"+number+" ／")).children[1].children;
  }
  name.value="そして";
  name.oninput();
  const [remove,,add]=controls("100");
  add.onclick();
  add.onclick();
  controls("P06S")[2].onclick();
  controls("P07S")[2].onclick();
  assert.equal(controls("101")[2].disabled,true);
  assert.equal(add.disabled,true);
  remove.onclick();
  assert.equal(controls("101")[2].disabled,false);
  controls("101")[2].onclick();
  assert.equal(controls("P06S")[2].disabled,true);
});

test("Navelの集中は集中持ち自身を含めずに他の2枚をレストして使える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const navel=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS10/R10-"+no});
    const source=navel("059S","brainstorm"), first=navel("005","first"), second=navel("002","second");
    opponent.front0.push(first);
    opponent.front1.push(second);
    opponent.back0.push(source);
    opponent.stock.push(navel("038","pay"));
    opponent.deck.push(...Array.from({length:5},(_,i)=>navel("038","deck"+i)));
    const brainstorm=botDefinition(source).effects.find(e=>e.brainstorm).brainstorm;
    resolveBrainstorm(1,source,brainstorm,()=>{});
  `);
  assert.equal(page.run("[first.orientation,second.orientation,source.orientation].join()"),"90,90,0");
  assert.equal(page.run("opponent.waiting.length"),5);
});

test("対応済みのCとPRを含むNavelの50枚デッキでBot戦を開始できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.run(`
    const entries=[
      ["002OFR",2],["003",4],["005",4],["014",4],["016",4],["018",4],
      ["021",4],["022",4],["036",4],["058",4],["059",2],["P12S",2],
      ["P03S",4,true],["026S",4,true]
    ];
    const deck={title:"Navel",cards:entries.map(([number,num,cx=false])=>({id:"OS10/R10-"+number,num,cx}))};
    startBotMatch(deck,stellaCustomScenario,deck);
  `);
  assert.equal(page.run("isDeckSetup()"),false);
  assert.equal(page.run("players.every(board=>board.hand.length===5&&board.deck.length===45)"),true);
  assert.equal(page.run('players.every(board=>[...board.hand,...board.deck].filter(card=>card.cx).length===8)'),true);
});

test("Purple softwareのショットは通常ダメージのキャンセル時に1点を追加する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const purple=(n,uid,cx=false)=>({...card("",uid,cx),id:"OS11/R11-"+n});
    const attacker=purple("010","attacker");
    own.front0.push(attacker);
    own.deck.push(purple("041","spare"),purple("025S","shot",true));
    opponent.deck.push(purple("041","reserve"),purple("041","burn"),purple("075","cancel",true));
    setTurnPhase("attack");
    autoRuleAttack(0,"front0","attacker","direct");
  `);
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).join()"),"cancel");
  assert.equal(page.run("opponent.clock.map(c=>c.uid).join()"),"burn");
  assert.equal(page.run("own.stock.map(c=>c.uid).join()"),"shot");
});

test("Purple softwareの箔押し春姫は対応CXでのみトリガーチェックが2回になる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const spring={...card("","spring"),id:"OS11/R11-003SEC"};
    own.front0.push(spring);
    let checks=1;
    const attack=()=>botDispatch(spring,"on_attack",()=>{},0,{setTriggerChecks:n=>{checks=n}});
    own.cx.push({...card("","cx",true),id:"OS11/R11-026"});
    attack();
  `);
  assert.equal(page.run("checks"),1);
  page.run('own.cx[0].id="OS11/R11-025S";attack()');
  assert.equal(page.run("checks"),2);
});

test("CとPRを含むPurple softwareの50枚デッキでBot戦を開始できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  page.run(`
    const entries=[
      ["003SEC",2],["010",4],["012",4],["015",4],["036",4],["040",4],
      ["041",4],["062",4],["064",4],["066",2],["P06S",4],["P08S",2],
      ["025S",4,true],["049",4,true]
    ];
    const deck={title:"Purple software",cards:entries.map(([number,num,cx=false])=>({id:"OS11/R11-"+number,num,cx}))};
    startBotMatch(deck,stellaCustomScenario,deck);
  `);
  assert.equal(page.run("isDeckSetup()"),false);
  assert.equal(page.run("players.every(board=>board.hand.length===5&&board.deck.length===45)"),true);
  assert.equal(page.run('players.every(board=>[...board.hand,...board.deck].filter(card=>card.cx).length===8)'),true);
});

test("Purple softwareの追加77種はすべてBot戦用の定義を持つ",async()=>{
  const page=await launchStellaAbility();
  const result=page.run(`
    botCatalog.cards.filter(card=>card.title==="Purple software").map(card=>({
      number:card.cardNumber,pending:!!card.catalogOnly,type:card.type,
      routed:card.effects.every(ability=>ability.type!=="auto"&&ability.type!=="activated"||
        Object.hasOwn(purpleActions,ability.id)||ability.brainstorm||["backup","encore"].includes(ability.timing))
    }))
  `);
  assert.equal(result.length,107);
  for(const card of result){
    assert.equal(card.pending,false,card.number);
    assert.ok(card.type&&card.routed,card.number);
  }
});

test("Purple softwareの春姫は条件を満たしてCXを置くと山札と控え室でも対象のショットが増える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const purple=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS11/R11-"+no});
    const ruler=purple("007OFR","ruler");
    own.back0.push(ruler);
    own.front0.push(purple("009","shin"),purple("002","yuri"));
    own.hand.push(purple("019","discard"));
    own.deck.push(purple("003","deck"));
    own.waiting.push(purple("093","waiting"),purple("041","unrelated"));
    own.cx.push(purple("025S","cx",true));
    botDispatch(ruler,"own_cx_placed",()=>{});
  `);
  ruleButton(page,"1．共にする食事 春姫");
  assert.equal(page.run("botTriggerIcons(0,own.deck[0]).join()"),"ソウル,ショット");
  assert.equal(page.run("botTriggerIcons(0,own.waiting.find(c=>c.uid==='waiting')).join()"),"ソウル,ショット");
  assert.equal(page.run("botTriggerIcons(0,own.waiting.find(c=>c.uid==='unrelated')).join()"),"");
  page.run('stellaMove(own,"back0",ruler,"waiting")');
  assert.equal(page.run("botTriggerIcons(0,own.deck[0]).join()"),"ソウル");
});

test("Purple softwareの控え室展開は相手ターンの終了までレベルを加える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const purple=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS11/R11-"+no});
    const source=purple("033","source"), hina=purple("041","hina");
    opponent.front0.push(source);
    opponent.back0.push(purple("040","ally"));
    opponent.hand.push(purple("015","discard"));
    opponent.waiting.push(hina);
    opponent.cx.push(purple("050","cx",true));
    botDispatch(source,"own_cx_placed",()=>{},1);
  `);
  assert.equal(page.run("stellaLevel(hina)"),2);
  page.run("match.turn.number++");
  assert.equal(page.run("stellaLevel(hina)"),2);
  page.run("match.turn.number++");
  assert.equal(page.run("stellaLevel(hina)"),1);
});

test("Navelの追加69種を含む全114種をBot戦で採用でき、エラッタに従って山科京と小鳩をキャラとして扱う",async()=>{
  const page=await launchStellaAbility();
  const result=page.run(`
    botCatalog.cards.filter(card=>card.title==="Navel").map(card=>({
      number:card.cardNumber,pending:!!card.catalogOnly,type:card.type,
      routed:card.effects.every(ability=>ability.type!=="auto"&&ability.type!=="activated"||
        Object.hasOwn(navelActions,ability.id)||Object.hasOwn(navelActivated,ability.id)||
        ability.brainstorm||ability.clockSearchCost||ability.steps||["backup","encore"].includes(ability.timing))
    }))
  `);
  assert.equal(result.length,114);
  for(const card of result){
    assert.equal(card.pending,false,card.number);
    assert.ok(card.type&&card.routed,card.number);
  }
  for(const number of ["096","097"])
    assert.equal(page.run(`botDefinition({id:"OS10/R10-${number}S"}).type`),"character");
});

test("Navelのマーカーからホークにチェンジすると別の姿と元のカードを引き継ぐ",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const navel=(n,uid)=>({...card("",uid),id:"OS10/R10-"+n});
    const hawk=navel("087","hawk"),eagle=navel("017","eagle"),hana=navel("081","hana");
    hana.markers=[{card:hawk,faceUp:true},{card:eagle,faceUp:true}];
    opponent.front1.push(hana);
    botDispatch(hana,"at_climax_start",()=>{},1);
  `);
  assert.equal(page.run("opponent.front1[0].uid"),"hawk");
  assert.equal(page.run("hawk.markers.map(m=>m.card.uid).join()"),"eagle,hana");
  assert.equal(page.run("Boolean(hana.markers)"),false);
  assert.equal(page.run("opponent.waiting.length"),0);
});

test("Navelのお嬢様の品格 ユルシュールは相手だけに2ストックアンコールを与える",async()=>{
  const page=await launchStellaAbility();
  page.run('own.front0.push({...card("","yurshule"),id:"OS10/R10-001S"})');
  assert.equal(page.run("purpleStockEncoreCost(0)"),3);
  assert.equal(page.run("purpleStockEncoreCost(1)"),2);
  page.run('stellaMove(own,"front0",own.front0[0],"waiting")');
  assert.equal(page.run("purpleStockEncoreCost(1)"),3);
});

test("ロケットビートの箔押し版で味方全体が強化され記念写真の連動が使える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ccs=(number,uid,cx=false)=>({...card("",uid,cx),id:"CCS/W113-"+number});
    const photo=ccs("001S","photo"), ally=ccs("003","ally");
    match.turn.player=1;
    opponent.front1.push(photo);
    opponent.front2.push(ally);
    opponent.back0.push(ccs("051","support"));
    opponent.deck.push(ccs("041","spare"),ccs("023","miss",true),ccs("021","sakura"),
      ccs("024","another-cx",true),ccs("047","treasure",true));
    opponent.cx.push(ccs("023R","rocket",true));
    const photoStats=botStats(1,photo), allyStats=botStats(1,ally);
    botDispatch(photo,"on_attack",()=>{},1);
  `);
  assert.equal(page.run("photoStats.power"),7500);
  assert.equal(page.run("photoStats.soul"),3);
  assert.equal(page.run("allyStats.power"),11500);
  assert.equal(page.run("allyStats.soul"),3);
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"sakura");
  assert.equal(page.run("opponent.waiting.length"),3);
});

test("歩んだ軌跡はレベル置場の同名イベントを経験に重複加算しない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ccs=(number,uid,cx=false)=>({...card("",uid,cx),id:"CCS/W113-"+number});
    const finisher=ccs("003SSP","finisher");
    match.turn.player=1;
    opponent.front1.push(finisher);
    opponent.cx.push(ccs("024","cx",true));
    opponent.stock.push(ccs("001","stock1"),ccs("001","stock2"));
    opponent.hand.push(ccs("050","hand1"),ccs("050","hand2"));
    opponent.level.push(ccs("022","clow1"),ccs("070","clow2"));
    own.deck.push(ccs("051","reserve"),ccs("053","first"),ccs("076","second"));
    const attack=()=>botDispatch(finisher,"on_attack",()=>{},1);
    attack();
  `);
  assert.equal(page.run("sakuraExperience(1)"),1);
  assert.equal(page.run("own.clock.length"),0);
  page.run('opponent.level.push(ccs("021","sakura"));attack()');
  assert.equal(page.run("sakuraExperience(1)"),2);
  assert.equal(page.run("own.clock.length"),2);
});

test("取り戻すための戦い ペコリーヌは3色経験で2枚削りとCX枚数ダメージを3回行う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prd=(number,uid,cx=false)=>({...card("",uid,cx),id:"PRD/W100-"+number});
    const peco=prd("002SSP","peco"), filler=uid=>prd("001",uid), cx=uid=>prd("022",uid,true);
    match.turn.player=1;
    opponent.front0.push(peco);
    opponent.cx.push(prd("022R","combo",true));
    opponent.stock.push(filler("cost"));
    opponent.hand.push(filler("discard"));
    opponent.level.push(prd("001","yellow"),prd("027","green"),prd("043","green2"));
    own.deck.push(filler("reserve"),filler("damage3b"),filler("damage3a"),cx("third2"),cx("third1"),
      filler("second2"),filler("second1"),filler("damage1"),filler("first2"),cx("first1"));
    const attack=()=>botDispatch(peco,"on_attack",()=>{},1);
    const base=botStats(1,peco).power;
    attack();
  `);
  assert.equal(page.run("opponent.stock.length"),1);
  assert.equal(page.run("own.waiting.length"),0);
  page.run('opponent.level[2]=prd("080","blue");attack()');
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("opponent.hand.length"),0);
  assert.equal(page.run("own.waiting.length"),6);
  assert.equal(page.run("own.clock.map(c=>c.uid).join()"),"damage1,damage3a,damage3b");
  assert.equal(page.run("botStats(1,peco).power-base"),4000);
});

test("モニカとツムギの付与能力が、トリガーとリバースの各タイミングで発動する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const prd=(number,uid,cx=false)=>({...card("",uid,cx),id:"PRD/W100-"+number});
    match.turn.player=1;
    const monika=prd("001SP","monika"),tsumugi=prd("082","tsumugi"),target=prd("085","target");
    opponent.front0.push(monika);
    opponent.front1.push(tsumugi);
    opponent.deck.push(prd("004","spare"));
    own.deck.push(prd("004","rival-spare"));
    opponent.waiting.push(prd("004","salvaged"));
    opponent.stock.push(prd("022","cost",true));
    own.front2.push(target);
    opponent.hand.push(prd("107","combo",true));
    autoRuleResolvePlay(1,0,"cx",()=>{});
    botResolveTriggered(1,purplePhaseCards(1,"climax"),()=>{});
    let checks=1;
    botResolveTriggered(1,prdAttackGifts(1,monika,{setTriggerChecks:n=>{checks=n}}),()=>{});
    target.orientation=180;
    autoRuleResolveReversals([{owner:1,source:monika,target,slot:"front2",sourceSlot:"front0"}],()=>{});
  `);
  assert.equal(page.run("checks"),2);
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"salvaged");
  assert.equal(page.run("botStats(1,monika).power"),3000);
});

test("メイガスナイトの訂正後の処理は実際にクロックに置いた札がCXの時だけストックを補充する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const thp=(number,uid,cx=false)=>({...card("",uid,cx),id:"THP/S130-"+number});
    const source=thp("128S","marisa"),cap=thp("112S","clock-cx",true);
    match.turn.player=1;
    opponent.front0.push(source);
    opponent.stock.push(thp("002","cost"));
    opponent.deck.push(thp("002","reserve1"),thp("002","reserve2"),thp("007","searched"),cap);
    thpActions["thp-marisa-search"](1,source,()=>{});
  `);
  assert.equal(page.run("opponent.clock.at(-1).uid"),"clock-cx");
  assert.equal(page.run("opponent.hand.at(-1).uid"),"searched");
  assert.equal(page.run("opponent.stock.length"),1);
  page.run('opponent.deck.push(thp("001","clock-character"));thpActions["thp-marisa-search"](1,source,()=>{})');
  assert.equal(page.run("opponent.clock.at(-1).uid"),"clock-character");
  assert.equal(page.run("opponent.stock.length"),0);
});

test("ブレイジングスターは再録CXでも所定のコストで同じ数のダメージを2回与える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const thp=(number,uid,cx=false)=>({...card("",uid,cx),id:"THP/S130-"+number});
    const source=thp("003EX","marisa");
    match.turn.player=1;
    opponent.front0.push(source);
    opponent.front1.push(thp("007","sacrifice"));
    opponent.back0.push(thp("004","support"));
    opponent.stock.push(thp("002","cost1"),thp("002","cost2"));
    opponent.hand.push(thp("007","discard1"),thp("007","discard2"));
    opponent.cx.push(thp("112S","combo",true));
    own.deck.push(...Array.from({length:7},(_,i)=>thp("001","damage"+i)));
    botDispatch(source,"on_attack",()=>{},1);
  `);
  assert.equal(page.run("opponent.hand.length"),0);
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("opponent.front1.length"),0);
  assert.equal(page.run("own.clock.length"),6);
});

test("東方の巫女のマーカーは、夢想天生で得た能力のダメージが通った回数だけ置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const thp=(number,uid,cx=false)=>({...card("",uid,cx),id:"THP/S130-"+number});
    const source=thp("063","reimu"),markerHost=thp("074S","shrine");
    match.turn.player=1;
    opponent.front1.push(source);
    opponent.back0.push(thp("064","support"));
    opponent.back1.push(markerHost);
    opponent.cx.push(thp("085","cx",true));
    opponent.stock.push(...Array.from({length:4},(_,i)=>thp("002","cost"+i)));
    opponent.hand.push(thp("063","discard-reimu"),...Array.from({length:4},(_,i)=>thp("001","discard"+i)));
    opponent.deck.push(thp("001","deck"));
    const seen=[];
    botAbilityDamage=(p,n,done)=>{
      seen.push(n);
      done({cancelled:n===2,cards:[{}]});
    };
    botDispatch(source,"at_attack_start",()=>{},1);
    botDispatch(source,"on_attack_end",()=>autoRuleResolveWaiting(()=>{}),1);
  `);
  assert.equal(page.run("seen.join()"),"1,1,2,2,3,3,4");
  assert.equal(page.run("markerHost.markers.length"),5);
  assert.equal(page.run("markerHost.markers.every(marker=>!marker.faceUp)"),true);
});

test("グラブルの再録CXも強制パワー・ソウル補正を適用する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const gbf=(number,uid,cx=false)=>({...card("",uid,cx),id:"GBF/S134-"+number});
    const source=gbf("134S","sandalphon"),ally=gbf("004","lucifer");
    match.turn.player=1;
    opponent.front0.push(source);
    opponent.back1.push(ally);
    const before=[botStats(1,source),botStats(1,ally)];
    opponent.cx.push(gbf("119S","triple-zero",true));
    const after=[botStats(1,source),botStats(1,ally)];
  `);
  assert.equal(page.run("after.every((card,i)=>card.power===before[i].power+1000&&card.soul===before[i].soul+1)"),true);
});

test("サンダルフォンは思い出からマーカーを得て、異なる名前の数だけ積んでから4ダメージを与える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const gbf=(number,uid,cx=false)=>({...card("",uid,cx),id:"GBF/S134-"+number});
    const source=gbf("134S","sandalphon");
    match.turn.player=1;
    opponent.front0.push(source);
    opponent.front1.push(gbf("001","galleon"));
    opponent.back0.push(gbf("003","lu-oh"));
    opponent.back1.push(gbf("005","lucio"));
    opponent.cx.push(gbf("119S","triple-zero",true));
    opponent.stock.push(gbf("005","paid"));
    opponent.hand.push(gbf("005","discard"));
    opponent.memory.push(gbf("004","angel1"),gbf("004S","angel2"),gbf("016","angel3"));
    own.waiting.push(gbf("005","stack1"),gbf("005","stack2"),gbf("005","stay"));
    own.deck.push(gbf("005","reserve"),gbf("005","hit1"),gbf("005","hit2"));
    botResolveTriggered(1,botAttackTriggeredActions(1,source),()=>
      botDispatch(source,"on_attack_end",()=>{},1));
  `);
  assert.equal(page.run("source.markers.length"),3);
  assert.equal(page.run("source.markers.every(marker=>marker.faceUp)"),true);
  assert.equal(page.run("opponent.memory.length"),0);
  assert.equal(page.run("own.waiting.map(card=>card.uid).join()"),"stay");
  assert.equal(page.run("own.clock.map(card=>card.uid).join()"),"stack1,stack2,hit2,hit1");
  assert.equal(page.run("opponent.stock.length+opponent.hand.length"),0);
});

test("シエテの起動能力から、同じターンにカシウスとベアトリクスが1度だけ反応する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const gbf=(number,uid,cx=false)=>({...card("",uid,cx),id:"GBF/S134-"+number});
    const siete=gbf("027","siete"),cassius=gbf("035","cassius"),bea=gbf("056","bea");
    match.turn.player=1;
    opponent.front0.push(siete);
    opponent.front1.push(cassius);
    opponent.front2.push(bea);
    opponent.back0.push(gbf("025","anila"));
    opponent.hand.push(gbf("121S","cx",true),gbf("055","discard"));
    own.deck.push(...Array.from({length:5},(_,i)=>gbf("005","damage"+i)));
    opponent.deck.push(...Array.from({length:6},(_,i)=>gbf("005","draw"+i)));
    const beaPower=botStats(1,bea).power;
    gbfStartAct(1,siete,()=>{});
    gbfActives(1,()=>{});
  `);
  assert.equal(page.run("own.clock.length"),3);
  assert.equal(page.run("opponent.clock.length"),1);
  assert.equal(page.run("opponent.stock.length"),1);
  assert.equal(page.run("botStats(1,bea).power-beaPower"),1000);
});

test("ガレヲンは別のキャラの集中でも、CXが控え室に置かれれば反応する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const gbf=(number,uid,cx=false)=>({...card("",uid,cx),id:"GBF/S134-"+number});
    const galleon=gbf("P03S","galleon"),lucifer=gbf("014","lucifer");
    match.turn.player=1;
    opponent.level.push(gbf("001","level1"),gbf("001","level2"));
    opponent.back0.push(galleon);
    opponent.back1.push(lucifer);
    opponent.stock.push(gbf("005","pay-burn"),gbf("005","pay-brainstorm"));
    opponent.deck.push(gbf("005","reserve"),gbf("005","mill1"),gbf("005","mill2"),
      gbf("005","mill3"),gbf("051","non-choice-cx",true));
    own.deck.push(gbf("005","reserve-other"),gbf("005","damage"));
    const brainstorm=botDefinition(lucifer).effects.find(effect=>effect.brainstorm).brainstorm;
    finishBrainstorm(1,lucifer,brainstorm,[lucifer],()=>{});
  `);
  assert.equal(page.run("opponent.waiting.some(card=>card.uid==='non-choice-cx')"),true);
  assert.equal(page.run("opponent.deck[0].uid"),"galleon");
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("own.clock.at(-1).uid"),"damage");
});

test("Bot未対応カードを含む大会入賞レシピは元の50枚を新規デッキで確認できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  for(const [code,title] of [["2L6EL4","GBF"],["1BKPNQ","THP"],["73D1C","PRD"]]){
    page.click("editOwnBotDeck");
    page.get("botDeckPreset").value=code;
    page.click("applyBotDeckPreset");
    assert.equal(page.get("builderTitleFilter").value,title);
    assert.match(page.get("botDeckTotals").textContent,/^50\/50枚（CX 8\/8枚）（Bot未対応 \d+枚）$/);
    assert.equal(page.get("startEditedBotBattle").hidden,true);
    assert.equal(page.get("saveBuiltOnlineDeck").disabled,true);
  }
  page.click("editOwnBotDeck");
  assert.match(page.get("botDeckTotals").textContent,/^自分 50\/50枚（CX 8\/8枚） ／ 相手 50\/50枚/);
  assert.equal(page.get("startEditedBotBattle").disabled,false);
});

test("NavelとPurple softwareの入賞プリセットでBot戦を開始できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  for(const [code,title] of [["QNS68","OS10"],["293CWU","OS11"]]){
    if(code==="293CWU")page.click("editOpponentBotDeck");
    page.get("botDeckPreset").value=code;
    page.click("applyBotDeckPreset");
    assert.equal(page.get("builderTitleFilter").value,title);
    assert.equal(page.get("startEditedBotBattle").disabled,false);
  }
  page.click("startEditedBotBattle");
  assert.equal(page.run("match.phase"),"mulligan");
  const {decks}=snapshot(page);
  for(const [deck,types] of decks.map((deck,i)=>[deck,i===0?21:17])){
    assert.equal(deck.cards.length,types);
    assert.equal(deck.cards.reduce((n,card)=>n+card.num,0),50);
    assert.equal(deck.cards.filter(card=>card.cx).reduce((n,card)=>n+card.num,0),8);
  }
  assert.equal(decks[0].cards.find(card=>card.id==="OS10/R10-P09EX").num,1);
  assert.equal(decks[0].cards.find(card=>card.id==="OS10/R10-080SSP").num,3);
  assert.equal(decks[1].cards.find(card=>card.id==="OS11/R11-098").num,3);
  page.click("confirmMulligan");
  assert.equal(snapshot(page).phase,"active");
});

test("カードキャプターさくらの入賞レシピは使え、4種選抜に触れるアサルトリリィのプリセットは外す",async()=>{
  assert.doesNotMatch(html,/<option value="14P7U0">/);
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.get("botDeckPreset").value="5Z6JW";
  page.click("applyBotDeckPreset");
  assert.equal(page.get("startEditedBotBattle").hidden,false);
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  page.click("editOpponentBotDeck");
  page.get("botDeckPreset").value="daqbe";
  page.click("applyBotDeckPreset");
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  page.click("startEditedBotBattle");
  assert.equal(page.run("match.phase"),"mulligan");
  const [deck]=snapshot(page).decks;
  assert.equal(deck.cards.reduce((n,c)=>n+c.num,0),50);
  for(const id of ["084","086","090"]){
    assert.equal(deck.cards.find(c=>c.id==="CCS/W113-"+id).num,2);
  }
});

test("なかよし桜の大活躍と審判者 月の応援は条件を満たす間だけ有効",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ccs=(n,uid)=>({...card("",uid),id:"CCS/W113-"+n});
    const guard=ccs("086","guard");
    own.front1.push(guard);
    own.back0.push(ccs("084","yue"));
    own.back1.push(ccs("001","ally"));
    own.level.push(ccs("021","event"));
    botDispatch(guard,"from_hand_to_stage",()=>{});
  `);
  assert.equal(page.run("botStats(0,guard).power"),11000);
  page.run("match.turn.player=1;match.turn.number++");
  assert.equal(page.run("botStats(0,guard).power"),13000);
  assert.equal(page.run('frierenExpansionStandout(1,"front0")'),"front1");
  page.run("match.turn.player=0;match.turn.number++");
  assert.equal(page.run("botStats(0,guard).power"),11000);
  assert.equal(page.run('frierenExpansionStandout(1,"front0")'),"front2");
});

test("恋花はリリィ2枚をレストし、選んだキャラが相手をリバースした時にストックを増やす",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const renka={...card("","renka"),id:"ALL/S127-P15"};
    const shenlin={...card("","shenlin"),id:"ALL/S127-028"};
    const yujia={...card("","yujia"),id:"ALL/S127-034"};
    const stockTop={...card("","stock-top"),id:"ALL/S127-028"};
    own.back0.push(renka);
    own.back1.push(yujia);
    own.front0.push(shenlin);
    own.deck.push(stockTop,{...stockTop,uid:"first-stock"});
    opponent.front2.push({...card("","rival"),id:"ALL/S127-P15"});
    match.turn.player=0;match.turn.phase="main";
    selected={p:0,z:"back0",index:0};
    openBotAbility();
  `);
  assert.equal(page.run(`
    JSON.stringify(botDefinition({...renka,id:"ALL/S90-079SP"}).effects)===
    JSON.stringify(botDefinition(renka).effects)
  `),true);
  ruleButton(page,"《リリィ》2枚をレストして、リバース時ストック能力を付与");
  ruleButton(page,"2．“ヘルヴォルの名を冠する者”恋花");
  ruleButton(page,"2．小さな勇気 雨嘉");
  ruleButton(page,"1．誇り高き矜持 神琳");
  assert.equal(page.run("[renka.orientation,yujia.orientation,shenlin.orientation].join()"),"90,90,0");
  assert.equal(page.run("own.stock.length"),0);
  page.run(`
    const resolveRenkaReverse=()=>runRuleOperation(done=>autoRuleResolveReversals([{
      owner:0,source:shenlin,target:opponent.front2[0],slot:"front2",sourceSlot:"front0"
    }],done));
    resolveRenkaReverse();
  `);
  ruleButton(page,"使う");
  assert.equal(page.run("own.stock.at(-1).uid"),"first-stock");
  page.run("match.turn.number++;resolveRenkaReverse()");
  assert.equal(page.run("own.stock.length"),1);
  assert.equal(page.get("dialog").open,false);
});

test("蒔菜で落としたカードは回収先を選ぶ前に双方の控え室表示に反映される",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const makina={...card("","makina"),id:"ALL/S127-090"};
    const lily={...card("","ally"),id:"ALL/S127-034"};
    own.front0.push(makina);
    own.front1.push(lily);
    own.deck.push({...lily,uid:"own-bottom"},{...lily,uid:"own-milled"});
    opponent.deck.push({...lily,uid:"rival-bottom"},{...lily,id:"ALL/S127-069",uid:"rival-milled",cx:true});
    const waitingZones=()=>Array.from(document.getElementById("boards").children)
      .flatMap(section=>Array.from(section.children))
      .flatMap(board=>Array.from(board.children))
      .filter(zone=>zone.dataset.z==="waiting");
    render();
    runRuleOperation(done=>lilyActions["lily-makina-mill"](0,makina,done));
  `);
  assert.match(page.get("dialogTitle").textContent,/控え室から手札に戻す/);
  assert.equal(page.run('waitingZones().map(zone=>zone.getAttribute("aria-label")).join()'),"控え室 1枚,控え室 1枚");
  assert.equal(page.run("own.waiting.at(-1).uid"),"own-milled");
  assert.equal(page.run("opponent.waiting.at(-1).uid"),"rival-milled");
  ruleButton(page,"1．小さな勇気 雨嘉");
  assert.equal(page.run("own.hand.at(-1).uid"),"own-milled");
  assert.equal(page.run('waitingZones().map(zone=>zone.getAttribute("aria-label")).join()'),"控え室 1枚,控え室 0枚");
});

test("雨嘉のアラームは自分のCXフェイズ開始時にクロック最上段と舞台のリリィを確認する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const alarm={...card("","alarm"),id:"ALL/S127-027SP"};
    const ally={...card("","ally"),id:"ALL/S127-028"};
    const cost={...card("","cost"),id:"ALL/S127-034"};
    const recover={...card("","recover"),id:"ALL/S127-090"};
    const cx={...card("","cx"),id:"ALL/S127-069",cx:true};
    own.hand.push(cost,cx);
    own.deck.push({...ally,uid:"own-deck"});
    opponent.deck.push({...ally,uid:"opponent-deck"});
    own.waiting.push(recover);
    own.clock.push(alarm);
    match.turn.player=0;
    match.turn.phase="climax";
    enterTurnPhase();
  `);
  assert.ok(!page.get("dialog").open);
  page.run("own.front0.push(ally);own.clock.push({...cost,uid:'cover'});enterTurnPhase()");
  assert.ok(!page.get("dialog").open);
  page.run("own.clock.pop();enterTurnPhase()");
  assert.match(page.get("dialogTitle").textContent,/雨嘉のアラーム/);
  ruleButton(page,"1．小さな勇気 雨嘉");
  assert.equal(page.run("own.waiting.at(-1).uid"),"cost");
  ruleButton(page,"1．“クエレブレ”蒔菜");
  assert.equal(page.run("own.hand.map(c=>c.uid).join()"),"cx,recover");
  assert.equal(page.run("own.clock.at(-1).uid"),"alarm");
});

test("大切にしたいもの 雨嘉の登場時は手札を捨て、公開したCXを山札上に残してレベル0を回収する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(number,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+number});
    own.front0.push(lily("S127-027","source"));
    own.hand.push(lily("S127-090","cost"));
    own.deck.push(lily("S127-069","top",true));
    own.waiting.push(lily("S127-034","level-one"),lily("S127-001","level-zero"));
    runRuleOperation(done=>botStageEntry(0,own.front0[0],"hand",done));
  `);
  ruleButton(page,"1．“クエレブレ”蒔菜");
  assert.match(page.get("dialogTitle").textContent,/山札の上を公開/);
  ruleButton(page,"確認して進む");
  ruleButton(page,"1．純白に輝くリリィ 叶星");
  assert.equal(page.run("own.deck.at(-1).uid"),"top");
  assert.equal(page.run("own.hand.at(-1).uid"),"level-zero");
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"level-one,cost");
});

test("小さな勇気 雨嘉は前列の神琳のマーカーとなり、別のマーカー持ち神琳にも能力を与えられる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(number,uid)=>({...card("",uid),id:"ALL/"+number});
    const yujia=lily("S127-034","yujia");
    const host=lily("S127-028","host");
    const gifted=lily("S127-028","gifted");
    gifted.markers=[{card:lily("S127-090","existing-marker"),faceUp:true}];
    own.front0.push(yujia);
    own.front1.push(host);
    own.back0.push(gifted);
    own.back1.push(lily("S127-028","unmarked"));
    own.deck.push(lily("S127-001","own-deck"));
    match.turn.player=0;
    runRuleOperation(done=>botDispatch(yujia,"on_attack_end",done,0));
  `);
  ruleButton(page,"1．誇り高き矜持 神琳");
  assert.deepEqual(page.get("dialogBody").children
    .filter(el=>el.className?.includes("effect-card-choice")).map(el=>el.textContent),[
    "1．前列② · 誇り高き矜持 神琳",
    "2．後列① · 誇り高き矜持 神琳"
  ]);
  ruleButton(page,"2．後列① · 誇り高き矜持 神琳");
  assert.equal(page.run("host.markers[0].card.uid"),"yujia");
  assert.equal(page.run("own.front0.length"),0);
  assert.equal(page.run("botStats(0,gifted).soul"),2);
  assert.equal(page.run("botStats(0,host).soul"),1);
  page.run(`
    match.turn.player=1;
    match.turn.number++;
    runRuleOperation(done=>{stellaMove(own,"back0",gifted,"waiting");done()});
  `);
  ruleButton(page,"ストックに置く");
  assert.equal(page.run("own.stock.at(-1).uid"),"gifted");
  assert.equal(page.run("own.waiting.at(-1).uid"),"existing-marker");
});

test("一柳隊 夢結はリリィ4枚で早出しでき、登場ターンに相手を思い出に送り終了時に退場する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(number,uid)=>({...card("",uid),id:"ALL/"+number});
    const yuyu=lily("S90-067","yuyu");
    const rival=lily("S127-090","rival");
    own.front1.push(lily("S127-001","one"));
    own.front2.push(lily("S127-001","two"));
    own.back0.push(lily("S127-001","three"));
    opponent.front2.push(rival);
    own.deck.push(lily("S127-001","own-deck"));
    opponent.deck.push(lily("S127-001","rival-deck"));
    match.turn.player=0;
  `);
  assert.equal(page.run("autoRuleHandLevel(0,yuyu,botDefinition(yuyu))"),2);
  page.run('own.back1.push(lily("S127-001","four"))');
  assert.equal(page.run("autoRuleHandLevel(0,yuyu,botDefinition(yuyu))"),1);
  page.run('own.front0.push(yuyu);runRuleOperation(done=>botStageEntry(0,yuyu,"hand",done))');
  assert.equal(page.run("botStats(0,yuyu).power"),13500);
  assert.equal(page.run("stellaCanTarget(yuyu)"),false);
  page.run('runRuleOperation(done=>autoRuleResolveReversals(botBattle(0,"front0","yuyu","rival","front2"),done))');
  ruleButton(page,"使う");
  assert.equal(page.run("opponent.memory.at(-1).uid"),"rival");
  page.run('match.turn.phase="end";autoRuleEndPhase(0)');
  assert.equal(page.run("own.waiting.at(-1).uid"),"yuyu");
  assert.equal(page.run("match.turn.player"),0);
  assert.equal(page.run("stellaCanTarget(yuyu)"),true);
});

test("アサルトリリィの扉はキャラを回収または見送ってからストックに置き、Botも回収できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const door=(uid)=>({...card("",uid,true),id:"ALL/S127-069"});
    const lily=(uid)=>({...card("",uid),id:"ALL/S127-090"});
    own.waiting.push(door("waiting-cx"),lily("recover"));
    own.deck.push(lily("own-deck"));
    opponent.deck.push(lily("bot-deck"));
    runRuleOperation(done=>botResolveTriggerIcons(0,door("trigger"),done));
  `);
  assert.match(page.get("dialogTitle").textContent,/カムバック/);
  assert.equal(page.run("own.stock.length"),0);
  ruleButton(page,"1．“クエレブレ”蒔菜");
  assert.equal(page.run("own.hand.at(-1).uid"),"recover");
  assert.equal(page.run("own.stock.at(-1).uid"),"trigger");
  assert.equal(page.run("own.stock.at(-1).faceUp"),false);
  page.run(`
    own.waiting.push(lily("declined"));
    runRuleOperation(done=>botResolveTriggerIcons(0,door("second-trigger"),done));
  `);
  ruleButton(page,"選ばない");
  assert.equal(page.run("own.waiting.at(-1).uid"),"declined");
  assert.equal(page.run("own.stock.at(-1).uid"),"second-trigger");
  page.run(`
    opponent.waiting.push(lily("bot-recover"));
    runRuleOperation(done=>botResolveTriggerIcons(1,door("bot-trigger"),done));
  `);
  assert.equal(page.run("opponent.hand.at(-1).uid"),"bot-recover");
  assert.equal(page.run("opponent.stock.at(-1).uid"),"bot-trigger");
});

test("叶星4枚入りのアサルトリリィ宝扉50枚でBot戦を開始できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  const result=page.run(`
    const build=[
      ["S127-001",4],["S127-030",4],["S127-050",4],["S127-012",2],
      ["S76-046",1],["S76-P13",2],["S127-051",3],["S127-028",4],
      ["S127-034",4],["S76-040",1],["S127-043",2],["S127-060",2],
      ["S76-074",1],["S127-052",4],["S127-055",3],["S76-003",1],
      ["S127-047",4,true],["S127-069",4,true]
    ].map(([number,num,cx=false])=>({id:"ALL/"+number,num,cx}));
    const deck={title:"アサルトリリィ 宝扉",cards:build};
    const illegal={...deck,cards:deck.cards.map(card=>card.id==="ALL/S127-043"?{...card,id:"ALL/S127-037S"}:card)};
    startBotMatch(deck,stellaCustomScenario,illegal);
    if(!isDeckSetup())throw Error("4種選抜に違反したBotデッキで開始された");
    startBotMatch(deck,stellaCustomScenario,deck);
    [match.phase,players.every(board=>board.hand.length===5&&board.deck.length===45)].join()
  `);
  assert.equal(result,"mulligan,true");
});

test("聖＆汐里は控え室のリリィをクロック下に置いてトリガーを追加する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+n});
    const unit=lily("S127-030S","attack"), cost=lily("S127-001","cost");
    opponent.front0.push(unit);
    opponent.waiting.push(cost);
    opponent.clock.push(lily("S127-001","existing"));
    let checks=1;
    botDispatch(unit,"on_attack",()=>{},1,{setTriggerChecks:n=>{checks=n}});
  `);
  assert.equal(page.run("checks"),2);
  assert.equal(page.run("opponent.clock.map(entry=>entry.uid).join()"),"cost,existing");
});

test("来夢＆幸恵は舞台と手札でコストを払い、4枚からCXも選べる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+n});
    const source=lily("S127-012","source"), sacrifice=lily("S127-001","stage-cost");
    own.front0.push(source);
    own.back0.push(sacrifice);
    own.hand.push(lily("S127-001","hand-cost"));
    own.deck.push(lily("S127-001","reserve"),lily("S127-001","one"),
      lily("S127-001","two"),lily("S127-001","three"),lily("S127-047","treasure",true));
    botDispatch(source,"from_hand_to_stage",()=>{},0);
  `);
  assert.equal(page.run("botStats(0,source).power"),2500);
  ruleButton(page,"1．純白に輝くリリィ 叶星");
  ruleButton(page,"1．純白に輝くリリィ 叶星");
  ruleButton(page,"1枚見る");
  for(let i=0;i<3;i++)ruleButton(page,"次の1枚を見る");
  ruleButton(page,"1．吐息を重ねて");
  assert.equal(page.run("own.deck.map(entry=>entry.uid).join()"),"stage-cost,reserve");
  assert.equal(page.run("own.hand.map(entry=>entry.uid).join()"),"treasure");
  assert.equal(page.run("own.waiting.length"),4);
  assert.equal(page.run("botStats(0,source).power"),1000);
});

test("二水は登場時に山札を並べ替え、手札のCXを控え室のCXに交換できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+n});
    const source=lily("S76-046","source");
    own.front0.push(source);
    own.deck.push(lily("S127-001","second"),lily("S127-001","first"));
    own.hand.push(lily("S127-069","discard",true));
    own.stock.push(lily("S127-001","pay"));
    own.waiting.push(lily("S127-047","recover",true));
    botDispatch(source,"from_hand_to_stage",()=>{},0);
  `);
  ruleButton(page,"1．くつろぎの時間 二水・山札の上2枚までを見て上に並べ替える");
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"2．純白に輝くリリィ 叶星");
  ruleButton(page,"1．純白に輝くリリィ 叶星");
  ruleButton(page,"1．大切を数えよう");
  ruleButton(page,"1．吐息を重ねて");
  assert.equal(page.run("own.deck.map(entry=>entry.uid).join()"),"first,second");
  assert.equal(page.run("own.hand[0].uid"),"recover");
  assert.equal(page.run("own.stock.length"),0);
});

test("戦場に舞う梨璃のCXパンプとリリィ展梨璃の相手CX時ストックが順に解決する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+n});
    const battle=lily("S76-040","battle"), exhibit=lily("S76-P13","exhibit");
    const ally=lily("S127-001","ally");
    opponent.back0.push(battle);
    own.front0.push(exhibit);
    own.back0.push(ally);
    opponent.hand.push(lily("S127-069","cx",true));
    match.turn.player=1;match.turn.phase="climax";
    autoRuleResolvePlay(1,0,"cx",()=>{});
  `);
  assert.equal(page.run("botStats(1,battle).power"),6000);
  assert.equal(page.run("botStats(0,ally).power"),2500);
  ruleButton(page,"使う");
  assert.equal(page.run("own.stock[0].uid"),"exhibit");
  assert.equal(page.run("botStats(0,ally).power"),2000);
});

test("乃彩＆弥宙のアラームはレベル2以上でクロック最上段の時に発動する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid)=>({...card("",uid),id:"ALL/"+n});
    own.level.push(lily("S127-001","l1"),lily("S127-001","l2"));
    own.clock.push(lily("S127-060S","lower"),lily("S127-060","upper"));
    own.deck.push(lily("S127-001","deck"));
    match.turn.number++;
    setTurnPhase("main");
  `);
  ruleButton(page,"使う");
  assert.equal(page.run("own.clock.map(entry=>entry.uid).join()"),"lower");
  assert.equal(page.run("own.deck.map(entry=>entry.uid).join()"),"upper,deck");
});

test("梅の助太刀は追加2ストックで助太刀本体と支払いを含む控え室を山に戻す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+n});
    const target=lily("S127-001","target"), attacker=lily("S127-001","attacker");
    own.front0.push(target);
    opponent.front2.push(attacker);
    own.level.push(lily("S127-001","l1"),lily("S127-001","l2"));
    own.hand.push(lily("S76-074S","backup"));
    own.stock.push(...[0,1,2].map(i=>lily("S127-001","pay"+i)));
    own.waiting.push(lily("S127-047","door",true));
    own.deck.push(lily("S127-001","deck"));
    match.turn.player=1;match.turn.phase="attack";
    autoRuleCounter(0,attacker,target,()=>{});
  `);
  ruleButton(page,"穏やかな午睡 梅を使う");
  assert.equal(page.run("botStats(0,target).power"),4500);
  ruleButton(page,"使う");
  assert.equal(page.run("own.stock.length+','+own.waiting.length"),"0,0");
  assert.equal(page.run("own.deck.map(entry=>entry.uid).sort().join()"),"backup,deck,door,pay0,pay1,pay2");
});

test("パジャマ梨璃の扉連動は前列2面でそれぞれ回収し、他のキャラを強化する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+n});
    const left=lily("S90-050","left"),right=lily("S90-050SSP","right");
    const rear=lily("S90-050","rear"),kaede=lily("S127-058","kaede");
    opponent.front0.push(left);opponent.front1.push(right);opponent.front2.push(kaede);
    opponent.back0.push(rear);
    opponent.waiting.push(lily("S127-001","first"),card("040","foreign"),lily("S127-027","second"));
    opponent.deck.push(lily("S127-001","deck"));own.deck.push(card("040","own-deck"));
    opponent.hand.push(lily("S90-076OFR","door",true));
    match.turn.player=1;match.turn.phase="climax";
    autoRuleResolvePlay(1,0,"cx",()=>{});
  `);
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"first,second");
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).join()"),"foreign");
  assert.equal(page.run("[left,right,rear,kaede].map(c=>botStats(1,c).power).join()"),"7000,7000,8000,7500");
});

test("高貴な楓はマーカーのない前列のパジャマ梨璃を選び、山から1枚ずつ手札と控え室へ置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid)=>({...card("",uid),id:"ALL/"+n});
    const kaede=lily("S127-058","kaede"),host=lily("S90-050","host");
    const occupied=lily("S90-050","occupied");
    occupied.markers=[{card:lily("S127-058","old-marker"),faceUp:true}];
    opponent.front0.push(kaede);opponent.front1.push(occupied);opponent.front2.push(host);
    opponent.deck.push(lily("S127-001","take"),lily("S127-027","mill"),{...card("032","cx",true)});
    own.front0.push(lily("S76-014","defender"));
    match.turn.player=1;match.turn.phase="main";
    botStageEntry(1,kaede,"hand",()=>{});
  `);
  assert.equal(page.run("botStats(1,kaede).power"),6500);
  page.run('match.turn.phase="attack";autoRuleResolveReversals(botBattle(1,"front0","kaede","defender"),()=>{})');
  assert.equal(page.run("host.markers.map(m=>m.card.uid+':'+m.faceUp).join()"),"kaede:true");
  assert.equal(page.run("opponent.front0.length+':'+occupied.markers.length"),"0:1");
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"take");
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).join()"),"mill");
  assert.equal(page.run("opponent.deck.map(c=>c.uid).join()"),"cx");
});

test("司令塔の閑は手札を任意でストックに置き、バトルでリバースすると自分全体のアンコールを封じる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid)=>({...card("",uid),id:"ALL/"+n});
    const shizuka=lily("S76-014","shizuka"),ally=lily("S127-001","ally");
    own.front0.push(shizuka);own.front2.push(ally);
    own.hand.push(lily("S127-001","stock-card"));
    opponent.front0.push(lily("S90-050","riri"));
    botStageEntry(0,shizuka,"hand",()=>{});
  `);
  ruleButton(page,"1．純白に輝くリリィ 叶星");
  assert.equal(page.run("own.stock.at(-1).uid"),"stock-card");
  page.run('match.turn.player=1;match.turn.phase="attack";autoRuleResolveReversals(botBattle(1,"front0","riri","shizuka"),()=>{})');
  assert.equal(page.run("shizuka.orientation"),180);
  assert.equal(page.run("autoRuleEncoreLocked(0,ally)"),true);
  assert.equal(page.run("autoRuleEncoreLocked(1,opponent.front0[0])"),false);
  page.run("botEndTurn(1)");
  assert.equal(page.run("autoRuleEncoreLocked(0,ally)"),false);
});

test("叶星と梨璃＆夢結を4枚にしたアサルトリリィ8扉50枚でBot戦を開始できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.settle();
  const result=page.run(`
    const cards=[
      ["S76-003",1],["S127-052",4],["S127-055",1],["S90-067",2],
      ["S127-058",4],["S90-050",4],["S127-001",4],["S127-012",3],["S76-001",4],
      ["S127-027",2],["S76-014",1],["S127-051",4],["S127-050",4],["S90-068",1],
      ["S90-079",3],["S90-076",4,true],["S127-069",4,true]
    ].map(([number,num,cx=false])=>({id:"ALL/"+number,num,cx}));
    const deck={title:"アサルトリリィ 8扉",cards};
    if(cards.some(card=>!botDefinition(card)||botDefinition(card).catalogOnly))throw new Error(cards.filter(card=>!botDefinition(card)||botDefinition(card).catalogOnly).map(card=>card.id).join());
    startBotMatch(deck,stellaCustomScenario,deck);
    [match.phase,players.every(board=>board.hand.length===5&&board.deck.length===45)].join()
  `);
  assert.equal(result,"mulligan,true");
});

test("聖恋の自ターン補正と相手のフロントアタック時の手札戻し",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+n});
    const seren=lily("S127-013S","seren");
    own.front0.push(seren);
    own.deck.push(lily("S127-001","reserve"),lily("S127-069","cancel",true),lily("S127-043","milled"));
    opponent.front2.push(card("038","attacker"));
    opponent.deck.push(card("016","reserve"),card("016","trigger"));
    match.turn.player=0;
  `);
  assert.equal(page.run("botDefinition(seren).catalogOnly"),undefined);
  assert.equal(page.run("botStats(0,seren).power"),2500);
  page.run('match.turn.player=1;setTurnPhase("attack")');
  assert.equal(page.run("botStats(0,seren).power"),1500);
  ruleButton(page,"使う");
  assert.equal(page.run("own.waiting.at(-1).uid"),"milled");
  page.run('autoRuleAttack(1,"front2","attacker","front")');
  ruleButton(page,"使う");
  assert.equal(page.run("own.hand.at(-1).uid"),"seren");
  assert.equal(page.run("own.front0.length"),0);
  assert.equal(page.run('own.waiting.some(c=>c.uid==="cancel")'),true);
});

test("聖恋は《リリィ》以外がいると山を削らず、CXやレベル3を落としても手札戻しを得ない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const lily=(n,uid,cx=false)=>({...card("",uid,cx),id:"ALL/"+n});
    const seren=lily("S127-013","seren");
    opponent.front0.push(seren);
    opponent.back0.push(card("038","foreign"));
    opponent.deck.push(lily("S127-001","reserve"),lily("S127-052","lv3"),lily("S127-069","cx",true));
    match.turn.player=0;
    setTurnPhase("attack");
  `);
  assert.equal(page.run("opponent.deck.at(-1).uid"),"cx");
  page.run('opponent.back0.pop();autoRuleAttackStart(()=>{})');
  assert.equal(page.run("opponent.waiting.at(-1).uid"),"cx");
  assert.equal(page.run("seren.gainedAbilities"),undefined);
  page.run('autoRuleAttackStart(()=>{})');
  assert.equal(page.run("opponent.waiting.at(-1).uid"),"lv3");
  assert.equal(page.run("seren.gainedAbilities"),undefined);
});

test("秩父の同名CX5種で両キャラの連動が成立する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const thp=(n,uid,cx=false)=>({...card("",uid,cx),id:"THP/S130-"+n});
    const reimu=thp("P31","reimu"),marisa=thp("P32","marisa");
    const climaxes=[33,34,35,36,37].map(n=>thp("P"+n,"cx"+n,true));
    opponent.front0.push(reimu);
    opponent.front1.push(marisa);
    opponent.back0.push(thp("T05","ally"));
    match.turn.player=1;
  `);
  assert.equal(page.run('climaxes.every(cx=>[reimu,marisa].every(c=>autoRuleBotHasCombo(c,[cx])))'),true);
  assert.equal(page.run('botStats(1,marisa).power'),7000);
  page.run(`
    opponent.cx.push(climaxes[4]);
    opponent.deck.push(thp("T05","reserve"),thp("P33","extra-cx",true),
      thp("P15","event"),thp("P24","not-gensokyo"),thp("P31","take"));
    botDispatch(marisa,"on_attack",()=>{},1);
  `);
  assert.equal(page.run('opponent.hand.map(c=>c.uid).join()'),"take");
  assert.equal(page.run('opponent.waiting.some(c=>c.uid==="not-gensokyo")'),true);
  page.run(`
    opponent.hand.push(thp("T05","discard"));
    opponent.stock.push(thp("T05","pay"));
    own.deck.push(...["reserve","hit1","hit2","hit3"].map(uid=>thp("T05",uid)));
    botDispatch(reimu,"on_attack",()=>{},1);
  `);
  assert.equal(page.run('opponent.stock.length'),0);
  assert.equal(page.run('own.clock.length'),3);
});

test("秩父CXのディスカバリーは3枚公開し、キャラ1枚を手札へ、残りを控え室へ置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const thp=(n,uid,cx=false)=>({...card("",uid,cx),id:"THP/S130-"+n});
    const discovery=thp("P37","trigger",true);
    opponent.deck.push(thp("T05","reserve"),thp("P35","cx",true),
      thp("P15","event"),thp("P32","character"));
    botResolveAttackTrigger(1,discovery,()=>null,()=>{});
  `);
  assert.equal(page.run('opponent.hand.map(c=>c.uid).join()'),"character");
  assert.equal(page.run('opponent.waiting.map(c=>c.uid).sort().join()'),"cx,event");
  assert.equal(page.run('opponent.stock.at(-1).uid'),"trigger");
  assert.equal(page.run('opponent.deck.at(-1).uid'),"reserve");
});

test("魔法少女ノ魔女裁判の桜羽エマはCXフェイズにレベル2からヒロへ交代できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const mjs=(n,uid,cx=false)=>({...card("",uid,cx),id:"MJS/S137-"+n});
    const emma=mjs("T15","emma");
    opponent.front0.push(emma);
    opponent.back0.push(mjs("T02","noa"));
    opponent.back1.push(mjs("T03","hanna"));
    opponent.hand.push(mjs("T06S","hiro"));
    opponent.stock.push(mjs("T04","stock"));
    opponent.deck.push(mjs("T03","reserve"));
    opponent.level.push(mjs("T03","blue"),mjs("T03","blue2"));
    opponent.cx.push(mjs("T18","gate",true));
    match.turn.player=1;
    setTurnPhase("climax");
    botDispatch(emma,"own_cx_placed",()=>{},1);
  `);
  assert.equal(page.run("opponent.front0.at(-1).uid"),"hiro");
  assert.equal(page.run("opponent.waiting.some(c=>c.uid==='emma')"),true);
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("botStats(1,opponent.front0[0]).power"),16500);
});

test("心に刻んだ禁忌で攻撃開始時にCXを交換し、ヒロの連動が退場時の能力を付与する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const mjs=(n,uid,cx=false)=>({...card("",uid,cx),id:"MJS/S137-"+n});
    const hiro=mjs("T06","hiro"),event=mjs("T08","event");
    opponent.front0.push(hiro);
    opponent.back0.push(mjs("T02","ally"));
    opponent.memory.push(event);
    opponent.cx.push(mjs("T18","old",true));
    opponent.hand.push(mjs("T09","new",true));
    own.deck.push(...["reserve","hit1","hit2"].map(uid=>mjs("T03",uid)));
    opponent.deck.push(mjs("T03","stocked"),mjs("T03","reserve"));
    match.turn.player=1;
    setTurnPhase("attack");
    autoRuleAttackStart(()=>{});
    botDispatch(hiro,"on_attack_end",()=>{},1);
  `);
  assert.equal(page.run("opponent.cx.at(-1).uid"),"new");
  assert.equal(page.run("event.faceUp"),false);
  assert.equal(page.run("own.clock.length"),2);
  page.run("botMove(opponent,'front0',0,'waiting');autoRuleResolveWaiting(()=>{})");
  assert.equal(page.run("opponent.stock.at(-1).uid"),"reserve");
});

test("魔法少女ノ魔女裁判をデッキ作成で選び、50枚のデッキでBot戦を開始できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("clearBotDeck");
  const filter=page.get("builderTitleFilter");
  filter.value="MJS";
  filter.onchange();
  const rows=page.get("botDeckCardRows").children;
  assert.equal(rows.length,20);
  const add=(row,count)=>{
    const plus=row.children[1].children[2];
    assert.equal(plus.disabled,false);
    for(let i=0;i<count;i++)plus.onclick();
  };
  const characters=rows.filter(row=>row.children[0].textContent!=="心に刻んだ禁忌").slice(0,11);
  characters.forEach((row,i)=>add(row,i===10?2:4));
  for(const name of ["この世の悪を排す","最悪の物語"]){
    add(rows.find(row=>row.children[0].textContent===name),4);
  }
  assert.match(page.get("botDeckTotals").textContent,/自分 50\/50枚（CX 8\/8枚）/);
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  page.click("startEditedBotBattle");
  const [deck]=snapshot(page).decks;
  assert.equal(deck.cards.reduce((total,card)=>total+card.num,0),50);
  assert.ok(deck.cards.every(card=>card.id.startsWith("MJS/")));
});

test("Happy Valentines Day 黒川あかねの同名コストを舞台の枠で選べる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const akane=(uid)=>({...card("",uid),id:"OSK/S133-061"});
    own.front0.push(akane("attacker"));
    own.front2.push(akane("front"));
    own.back0.push(akane("back"));
    let paid=false;
    oshiStageCost(0,own.front0[0],value=>{paid=value});
  `);
  const choices=page.get("dialogBody").children.map(el=>el.textContent);
  assert.ok(choices.includes("1．前列③ · Happy Valentines Day 黒川あかね"));
  assert.ok(choices.includes("2．後列① · Happy Valentines Day 黒川あかね"));
  ruleButton(page,"2．後列① · Happy Valentines Day 黒川あかね");
  assert.equal(page.run('paid && own.front2[0].uid==="front" && own.waiting[0].uid==="back"'),true);
});

test("聖夜の待ち合わせ アイは選べない4枚目も山札の確認結果に表示する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ai={...card("","ai"),id:"OSK/S121-027"};
    const ruby={...card("","ruby"),id:"OSK/S121-045"};
    own.memory.push(...["m1","m2","m3"].map(uid=>card("016",uid)));
    own.hand.push(ruby);
    own.deck.push(card("016","reserve"),{...ai,uid:"target-miss"},card("016","third"),card("016","second"),{...ruby,uid:"target-hit"});
    let resolved=false;
    botDispatch(ai,"from_stage_to_waiting",()=>{resolved=true});
  `);
  ruleButton(page,"1．近況報告 ルビー");
  ruleButton(page,"1枚見る");
  for(let n=1;n<4;n++)ruleButton(page,"次の1枚を見る");
  const choices=page.get("dialogBody").children.filter(el=>el.className?.includes("effect-card-choice"));
  assert.equal(choices.length,4);
  assert.equal(choices[3].textContent,"4．聖夜の待ち合わせ アイ（対象外）");
  assert.equal(choices[3].disabled,true);
  page.click("resolutionInspectCards");
  assert.equal(page.get("inspectionBody").children[0].children.length,4);
  page.click("inspectionBack");
  ruleButton(page,"1．近況報告 ルビー");
  ruleButton(page,"確認して進む");
  assert.equal(page.run('resolved && own.hand[0].uid==="target-hit" && own.waiting.at(-1).uid==="target-miss"'),true);
});

test("セリア・アステリアはデッキで使え、集中とCX配置時の山札操作を行える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const asteria={...card("","asteria"),id:"ORG/S01-001"};
    const cx=uid=>({...card("",uid,true),id:"ORG/S01-010"});
    own.hand.push(asteria);
    own.stock.push(card("001","cost"));
    own.deck.push(card("001","reserve"),card("001","second"),card("001","first"),card("001","mill-1"),cx("hit"),card("001","mill-2"),card("001","mill-3"));
    setTurnPhase("main");
    autoRulePlace(0,asteria.uid,"back0");
    selected={p:0,z:"back0",index:0};
    openBotAbility();
  `);
  assert.equal(page.run('botDefinition(asteria).name'),"セリア・アステリア");
  assert.equal(page.run('cardImageUrl(asteria.id)'),"original-card/ORG-S01-001.png");
  ruleButton(page,"集中・控え室からキャラを回収");
  assert.match(page.get("dialogBody").children[0].children[0].textContent,/公開カード 4枚（CX 1枚）/);
  ruleButton(page,"黎明の刻 レイス");
  ruleButton(page,"回収を確定");
  assert.equal(page.run('own.stock.length===0&&own.back0[0].orientation===90&&own.hand[0].uid==="cost"'),true);
  page.run(`
    own.hand.push(cx("placed"));
    own.clock.push({...asteria,uid:"yellow"});
    setTurnPhase("climax");
    autoRulePlace(0,"placed","cx");
  `);
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"上下を入れ替える");
  assert.equal(page.run('own.deck.map(card=>card.uid).join()'),"reserve,first,second");
  page.run('runRuleOperation(done=>botDispatch(asteria,"own_cx_placed",done))');
  ruleButton(page,"見ない");
  assert.equal(page.run('own.deck.map(card=>card.uid).join()'),"reserve,first,second");
});

test("アステリアが舞台に1体だけなら原初の魔法セリアの追撃が1点増える",async()=>{
  const cases=[
    {source:"ORG/S01-002",supports:1,mill:3,expected:4},
    {source:"ORG/S01-002SP",supports:1,mill:0,expected:1},
    {source:"ORG/S01-002",supports:2,mill:3,expected:3},
    {source:"ORG/S01-002SP",supports:0,mill:3,expected:3},
    {source:"ORG/S01-002SP",supports:0,mill:0,expected:0},
    {source:"STS/W140-001",supports:1,mill:3,expected:3}
  ];
  for(const {source,supports,mill,expected} of cases){
    const page=await launchStellaAbility();
    page.run(`
      const asteria=uid=>({...card("",uid),id:"ORG/S01-001"});
      const source={...card("","source"),id:${JSON.stringify(source)},gainedAbilities:[celiaShot]};
      own.front0.push(source);
      for(let i=0;i<${supports};i++)own["back"+i].push(asteria("support-"+i));
      opponent.back0.push(asteria("opponent-support"));
      own.waiting.push(asteria("waiting-support"));
      own.deck.push(card("001","reserve"),${mill?'({...card("","mill"),id:"ORG/S01-002"})':'({...card("","mill",true),id:"ORG/S01-010"})'});
      opponent.deck.push(...Array.from({length:6},(_,i)=>card("001","damage-"+i)));
      runRuleOperation(done=>botResolveTriggered(0,autoRuleCeliaCancelActions(0,source),done));
    `);
    ruleButton(page,"確認して進む");
    assert.equal(page.run("opponent.clock.length"),expected,JSON.stringify({source,supports,mill}));
    assert.equal(page.run('own.waiting.at(-1).uid'),"mill");
    assert.equal(page.run('autoRuleCeliaCancelActions(0,source).length'),0);
  }
});

test("原初の魔法セリアの付与能力によるダメージは増え、通常ダメージとショットは増えない",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const celia={...card("","celia"),id:"ORG/S01-002SP"};
    own.front0.push(celia);
    own.back0.push({...card("","asteria"),id:"ORG/S01-001"});
    own.deck.push(card("001","own-reserve"));
    opponent.deck.push(...Array.from({length:7},(_,i)=>card("001","damage-"+i)));
    const grantedBurn={id:"test-granted-burn",type:"auto",timing:"on_attack",optional:false,
      steps:[{handler:"dealDamage",params:{side:"opponent",count:2}}]};
    runRuleOperation(done=>botGuide(celia,grantedBurn,done,0,false));
  `);
  assert.equal(page.run("opponent.clock.length"),3);
  page.run("runRuleOperation(done=>botDamage(1,1,done))");
  assert.equal(page.run("opponent.clock.length"),4);
  page.run(`
    const attacker=own.front0[0];
    runRuleOperation(done=>botResolveTriggerIcon(0,"ショット",{attacker:()=>attacker},
      ()=>autoRuleResolveShots(attacker,{cards:["cancelled"],cancelled:true},done)));
  `);
  assert.equal(page.run("opponent.clock.length"),5);
});

test("オリジナル1のセリアはRR・SPともに手札かマーカーから登場すると回復できる",async()=>{
  assert.match(html,/<optgroup label="ヴァイスシュヴァルツロゼ">[\s\S]*?<\/optgroup>\s*<optgroup label="オリジナル">\s*<option value="ORG">オリジナル1<\/option>/);
  const page=await launchStellaAbility();
  page.run(`
    const rr={...card("", "rr"),id:"ORG/S01-002"};
    const sp={...card("", "sp"),id:"ORG/S01-002SP"};
    own.front0.push(rr);
    own.front1.push(sp);
    own.clock.push(card("001","bottom"),card("001","top"));
    own.deck.push(card("001","reserve"));
  `);
  assert.equal(page.run('botDefinition(rr)===botDefinition(sp) && sameBotCardNumber(rr.id,sp.id)'),true);
  assert.equal(page.run('cardImageUrl(sp.id)'),"original-card/ORG-S01-002SP.png");
  page.run('runRuleOperation(done=>botStageEntry(0,rr,"hand",done))');
  ruleButton(page,"回復する");
  assert.equal(page.run('own.waiting.at(-1)?.uid'),"top");
  page.run('runRuleOperation(done=>botStageEntry(0,sp,"hand",done))');
  ruleButton(page,"回復しない");
  assert.equal(page.run('own.clock.at(-1)?.uid'),"bottom");
  page.run('runRuleOperation(done=>botStageEntry(0,sp,"marker",done))');
  ruleButton(page,"回復する");
  assert.equal(page.run('own.waiting.at(-1)?.uid'),"bottom");
  page.run('own.clock.push(card("001","new-top")); runRuleOperation(done=>botStageEntry(0,rr,"waiting",done))');
  assert.equal(page.run('own.clock.at(-1)?.uid'),"new-top");
  assert.equal(page.run('ruleBusy'),false);
});

test("セリアのCXコンボは前列・思い出3枚で3面に付与し、付与先ごとにキャンセル時の追撃を1回行う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const celia={...card("","celia"),id:"ORG/S01-002SP"};
    const cx={...card("","combo",true),id:"ORG/S01-010"};
    own.deck.push(card("001","reserve"),{...celia,uid:"mill"});
    own.front0.push(celia);
    own.front1.push(card("001","first"));
    own.back0.push(card("001","second"));
    own.back1.push(card("001","third"));
    own.memory.push(card("001","memory1"),card("001","memory2"));
    own.cx.push(cx);
  `);
  assert.equal(page.run('botTriggeredActions(0,celia,"at_attack_start").length'),0);
  page.run('own.memory.push(card("001","memory3")); own.front0.pop(); own.back1.push(celia)');
  assert.equal(page.run('botTriggeredActions(0,celia,"at_attack_start").length'),0);
  page.run(`
    own.back1.pop(); own.front0.push(celia); own.cx.pop(); own.hand.push(cx);
    own.clock.push({...celia,uid:"yellow"});
    setTurnPhase("climax");
    autoRulePlace(0,cx.uid,"cx");
  `);
  assert.equal(page.run('own.cx.at(-1)?.uid'),"combo");
  assert.equal(page.run('autoRuleBotComboCx(celia)'),"ORG/S01-010");
  assert.equal(page.run('botTriggerIcons(0,cx).join()'),"フォーカス");
  assert.equal(page.run('cardImageUrl(cx.id)'),"original-card/ORG-S01-010.png");
  assert.equal(page.run('Boolean(own.front0[0].gainedAbilities?.includes(celiaShot))'),false);
  page.run("advanceTurn()");
  ruleButton(page,"1．前列② · 黎明の刻 レイス");
  ruleButton(page,"1．後列① · 黎明の刻 レイス");
  assert.equal(page.run('stellaStage(0).map(c=>c.turnPowerBonus??0).join()'),"1500,1500,1500,0");
  assert.equal(page.run('botStats(0,celia).power'),12000);
  assert.equal(page.run('botStats(0,celia).soul'),3);
  assert.equal(page.run('botStats(0,own.back1[0]).power-botDefinition(own.back1[0]).stats.power'),1000);
  page.run(`
    opponent.deck.push(card("001","spare"),card("031","second-cancel",true),card("001","hit1"),card("001","hit2"),card("001","hit3"),card("031","cancel",true));
    runRuleOperation(done=>botAbilityDamage(1,1,done,own.front1[0]));
  `);
  ruleButton(page,"確認して進む");
  assert.equal(page.run('opponent.clock.length'),3);
  assert.equal(page.run('own.waiting.at(-1)?.uid'),"mill");
  page.run('runRuleOperation(done=>botAbilityDamage(1,1,done,own.front1[0]))');
  assert.equal(page.run('own.deck.at(-1)?.uid'),"reserve");
  assert.equal(page.run('autoRuleCeliaCancelActions(0,celia).length'),1);
});

test("優しい微笑みセリアは自ターンに7500となり、対応CXと他のキャラがいればアタック時に4ルックする",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(number,uid,cx=false)=>({...card("",uid,cx),id:"ORG/S01-"+number});
    const celia=original("003","celia"), matching=original("009","matching",true), wrong=original("010","wrong",true);
    own.front0.push(celia);
    own.deck.push(card("001","reserve"),card("001","trigger"),card("001","foreign-bottom"),
      original("009","look-cx",true),original("001","take"),card("001","foreign-top"));
    opponent.deck.push(...Array.from({length:6},(_,i)=>card("001","opponent-"+i)));
  `);
  assert.equal(page.run('botStats(0,celia).power'),7500);
  page.run('match.turn.player=1');
  assert.equal(page.run('botStats(0,celia).power'),2500);
  page.run('match.turn.player=0; own.cx.push(matching)');
  assert.equal(page.run('botTriggeredActions(0,celia,"on_attack").length'),0);
  page.run('own.cx[0]=wrong; own.back0.push(card("001","ally"))');
  assert.equal(page.run('botTriggeredActions(0,celia,"on_attack").length'),0);
  page.run(`
    own.cx.pop();
    own.clock.push(original("001","yellow"));
    own.hand.push(matching);
  `);
  assert.equal(page.run('autoRuleBotHasResourceCombo(0,matching)'),true);
  page.run('setTurnPhase("climax"); autoRulePlace(0,matching.uid,"cx")');
  assert.equal(page.run('botStats(0,celia).power+":"+botStats(0,celia).soul'),"8500:2");
  assert.equal(page.run('botTriggerIcons(0,matching).join()'),"フォーカス");
  assert.equal(page.run('autoRuleBotComboCx(celia)'),"ORG/S01-009");
  assert.equal(page.run('cardImageUrl(matching.id)'),"original-card/ORG-S01-009.png");
  page.run('setTurnPhase("attack"); autoRuleAttack(0,"front0",celia.uid,"direct")');
  ruleButton(page,"1枚見る");
  for(let n=1;n<4;n++)ruleButton(page,"次の1枚を見る");
  assert.equal(page.get("dialogBody").children.find(el=>el.textContent==="1．黎明の刻 レイス（対象外）")?.disabled,true);
  assert.equal(page.get("dialogBody").children.find(el=>el.textContent==="3．君の隣で（対象外）")?.disabled,true);
  ruleButton(page,"2．セリア・アステリア");
  assert.equal(page.get("dialogTitle").textContent,"選んだカードを公開");
  ruleButton(page,"確認して進む");
  assert.equal(page.run('own.hand.map(c=>c.uid).join()'),"take");
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"foreign-top,look-cx,foreign-bottom");
  assert.equal(page.run('own.deck.at(-1)?.uid'),"reserve");
  assert.equal(page.run('own.stock.at(-1)?.uid'),"trigger");
});

test("優しい微笑みセリアの4ルックは途中で止めて加えずに解決でき、Botも連動を使える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(number,uid,cx=false)=>({...card("",uid,cx),id:"ORG/S01-"+number});
    const celia=original("003","celia");
    own.front0.push(celia);
    own.back0.push(card("001","ally"));
    own.cx.push(original("009","matching",true));
    own.deck.push(card("001","reserve"),original("001","untouched"),original("003","seen"));
    runRuleOperation(done=>botDispatch(celia,"on_attack",done));
  `);
  ruleButton(page,"1枚見る");
  ruleButton(page,"ここでやめる");
  ruleButton(page,"選ばない");
  assert.equal(page.run('own.hand.length'),0);
  assert.equal(page.run('own.waiting.at(-1)?.uid'),"seen");
  assert.equal(page.run('own.deck.at(-1)?.uid'),"untouched");
  page.run(`
    const botCelia=original("003","bot-celia");
    opponent.front0.push(botCelia);
    opponent.back0.push(card("001","bot-ally"));
    opponent.cx.push(original("009","bot-cx",true));
    opponent.deck.push(card("001","bot-reserve"),card("001","bot-mill"),original("001","bot-take"),
      original("009","bot-look-cx",true),card("001","bot-first"));
    match.turn.player=1;
    runRuleOperation(done=>botDispatch(botCelia,"on_attack",done,1));
  `);
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"bot-take");
  assert.equal(page.run('opponent.waiting.length'),3);
  assert.equal(page.run('opponent.deck.at(-1)?.uid'),"bot-reserve");
});

test("星環都市ルミナリアは舞台コストで3ルックし、キャラをストックに置いて思い出になる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(number,uid,cx=false)=>({...card("",uid,cx),id:"ORG/S01-"+number});
    const city=original("004","city"), asteria=original("001","asteria");
    own.hand.push(city);
    own.level.push(original("001","yellow"));
    own.stock.push(card("001","pay-1"),card("001","pay-2"));
    own.back0.push(asteria);
    own.back1.push(card("001","spare-ally"));
    own.deck.push(card("001","reserve"),original("009","kept",true),card("001","mill"),card("001","take"));
    setTurnPhase("main");
    autoRulePlayEvent(0,city.uid);
  `);
  assert.equal(page.run('cardImageUrl(city.id)'),"original-card/ORG-S01-004.png");
  ruleButton(page,"1．セリア・アステリア");
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"ここでやめる");
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent==="選ばない"),true);
  ruleButton(page,"1．黎明の刻 レイス");
  ruleButton(page,"1．セリア・アステリア");
  assert.equal(page.run('own.hand.map(c=>c.uid).join()'),"take");
  assert.equal(page.run('own.memory.at(-1)?.uid'),"city");
  assert.equal(page.run('own.stock.at(-1)?.uid+":"+own.stock.at(-1)?.faceUp'),"asteria:false");
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"pay-2,mill");
  assert.equal(page.run('own.deck.at(-1)?.uid'),"kept");
  assert.equal(page.run('botEffectCard(own.deck.at(-1)).level'),1);
  page.run('own.hand.push(original("004","declined")); autoRulePlayEvent(0,"declined")');
  ruleButton(page,"選ばない");
  assert.equal(page.run('own.waiting.at(-1)?.uid'),"declined");
  assert.equal(page.run('own.memory.length'),1);
});

test("ルミナリアは手札とストックを見送り、見たカードだけを控え室に置いて思い出になる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(number,uid)=>({...card("",uid),id:"ORG/S01-"+number});
    own.hand.push(original("004","city"));
    own.level.push(original("001","yellow"));
    own.stock.push(card("001","stock-cost"));
    own.back0.push(original("001","stage-cost"));
    own.deck.push(card("001","reserve"),original("003","not-seen"),card("001","seen-2"),card("001","seen-1"));
    setTurnPhase("main");
    autoRulePlayEvent(0,"city");
  `);
  ruleButton(page,"1．セリア・アステリア");
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"ここでやめる");
  ruleButton(page,"選ばない");
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent==="1．セリア・アステリア"),true);
  ruleButton(page,"選ばない");
  assert.equal(page.run('own.hand.length+":"+own.stock.length'),"0:0");
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"stock-cost,stage-cost,seen-1,seen-2");
  assert.equal(page.run('own.deck.at(-1)?.uid'),"not-seen");
  assert.equal(page.run('own.memory.at(-1)?.uid'),"city");
});

test("ルミナリアの記憶でフォーカスにセリアRR・SPを追加する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(number,uid)=>({...card("",uid),id:"ORG/S01-"+number});
    own.waiting.push(original("002","rr"),original("002SP","sp"),original("001","zero"),original("004","event"));
    own.deck.push(card("001","reserve"));
    let focus=()=>runRuleOperation(done=>botResolveTriggerIcon(0,"フォーカス",{},done));
    focus();
  `);
  const countCelia=()=>page.get("dialogBody").children.filter(el=>el.textContent.includes("原初の魔法")).length;
  assert.equal(countCelia(),0);
  ruleButton(page,"選ばない");
  page.run('opponent.memory.push(original("004","rival-city")); focus()');
  assert.equal(countCelia(),0);
  ruleButton(page,"選ばない");
  page.run('own.memory.push(original("004","city")); focus()');
  assert.equal(countCelia(),2);
  ruleButton(page,"2．“原初の魔法” セリア");
  assert.equal(page.run('own.hand.at(-1)?.uid'),"sp");
});

test("ルミナリアの枚数を自分のCXのレベルとして参照し、原初の魔法の追撃に使う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(number,uid,cx=false)=>({...card("",uid,cx),id:"ORG/S01-"+number});
    const source=original("002SP","source");
    source.gainedAbilities=[celiaShot];
    own.front0.push(source);
    own.memory.push(original("004","city-1"),original("004","city-2"),{...original("004","hidden"),faceUp:false});
    own.deck.push(card("001","reserve"),original("010","mill",true));
    own.waiting.push(original("009","saved-cx",true));
    opponent.deck.push(card("001","reserve"),card("001","damage-1"),card("001","damage-2"));
    opponent.waiting.push(original("009","rival-cx",true));
  `);
  assert.equal(page.run('botEffectBoard(0).self.deck.at(-1).level'),2);
  assert.equal(page.run('botEffectBoard(0).opponent.waiting[0].level'),null);
  page.run('botApplyEffect(botEffectBoard(0),new Map(),0); own.memory.shift()');
  assert.equal(page.run('botEffectCard(own.waiting[0]).level'),1);
  page.run('own.memory.unshift(original("004","city-3")); runRuleOperation(done=>botResolveTriggered(0,autoRuleCeliaCancelActions(0,own.front0[0]),done))');
  ruleButton(page,"確認して進む");
  assert.equal(page.run('opponent.clock.length'),2);
  assert.equal(page.run('own.waiting.at(-1)?.uid'),"mill");
  page.run('own.memory.length=0');
  assert.equal(page.run('botEffectCard(own.waiting[0]).level'),null);
});

test("試作CXは通常どおりプレイでき、カード固有のトリガー定義なしでリカバリーが動く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const sample=uid=>({...card("",uid,true),id:"ORG/TEST-001"});
    own.front0.push(card("001","ally"));
    own.clock.push(card("001","green"));
    own.hand.push(sample("play"));
    own.deck.push(card("001","reserve"));
    setTurnPhase("climax");
    autoRulePlace(0,"play","cx");
  `);
  assert.equal(page.run('own.cx.at(-1)?.uid'),"play");
  assert.equal(page.run('botStats(0,own.front0[0]).power-botDefinition(own.front0[0]).stats.power'),1000);
  assert.equal(page.run('botStats(0,own.front0[0]).soul-botDefinition(own.front0[0]).stats.soul'),1);
  assert.equal(page.run('cardImageUrl("ORG/TEST-001")'),"original-card/ORG-TEST-001.png");
  page.run(`
    own.clock.push(card("001","top"));
    own.waiting.push(card("001","zero"));
    runRuleOperation(done=>botResolveAttackTrigger(0,sample("trigger"),()=>own.front0[0],done));
  `);
  ruleButton(page,"クロックの一番下を控え室へ");
  assert.equal(page.run('own.clock.map(c=>c.uid).join()'),"top");
  assert.equal(page.run('own.waiting.at(-1).uid'),"green");
  assert.equal(page.run('own.stock.at(-1).uid'),"trigger");
  page.run('runRuleOperation(done=>botResolveTriggerIcons(0,sample("recover"),done))');
  ruleButton(page,"コスト0以下のキャラを手札へ");
  ruleButton(page,"1．黎明の刻 レイス");
  assert.equal(page.run('own.hand.at(-1)?.uid'),"zero");
  assert.equal(page.run('own.clock.at(-1)?.uid'),"top");
  assert.equal(page.run('own.stock.at(-1).uid'),"recover");
});

test("チャンスはトリガー札を控え室に置き、公開した2枚を選んだ行き先へ移す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const chance=card("031","chance",true);
    own.deck.push(card("001","reserve"),card("001","hand"),card("001","stock"));
    runRuleOperation(done=>botResolveTriggerIcons(0,chance,done,{icons:["チャンス"]}));
  `);
  assert.equal(page.run('own.waiting.at(-1).uid'),"chance");
  ruleButton(page,"2枚");
  ruleButton(page,"確認して進む");
  ruleButton(page,"1．黎明の刻 レイス");
  assert.equal(page.run('own.stock.map(c=>c.uid).join()'),"stock");
  assert.equal(page.run('own.stock[0].faceUp'),false);
  assert.equal(page.run('own.hand.map(c=>c.uid).join()'),"hand");
  assert.equal(page.run('own.deck.at(-1).uid'),"reserve");
});

test("フォーカスは作品に関係なくイベントか 0 コストのキャラだけを回収できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const event={...card("001","event"),id:"SFN/S128-021"};
    own.waiting.push(event,card("003","paid"),card("031","cx",true));
    own.deck.push(card("001","reserve"));
    const focus={...card("","focus",true),id:"ORG/S01-010"};
    runRuleOperation(done=>botResolveTriggerIcons(0,focus,done));
  `);
  assert.doesNotMatch(page.get("dialogBody").children.map(el=>el.textContent).join(),/凱旋歌/);
  ruleButton(page,"1．銅像の錆を綺麗に取る魔法");
  assert.equal(page.run('own.hand.at(-1).uid'),"event");
  assert.equal(page.run('own.stock.at(-1).uid'),"focus");
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"paid,cx");
});

test("カード固有の効果定義がなくても宝は手札へ戻り、ストックを断れる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const treasure={...card("","treasure",true),id:"ORG/TEST-001"};
    own.deck.push(card("001","reserve"));
    runRuleOperation(done=>botResolveTriggerIcons(0,treasure,done,{icons:["トレジャー"]}));
  `);
  assert.equal(page.run('own.hand.at(-1)?.uid'),"treasure");
  ruleButton(page,"ストックに置かない");
  assert.equal(page.run('own.deck.at(-1)?.uid'),"reserve");
  assert.equal(page.run('own.stock.length'),0);
});

test("NavelのBotはリバースで使えるCXを置き、対応キャラのサーチを解決する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const navel=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS10/R10-"+no});
    const yurshule=navel("018","yurshule");
    opponent.front0.push(yurshule);
    own[autoRuleOpposite("front0")].push({...navel("005","defender"),botPower:500});
    opponent.clock.push(navel("005","color"));
    opponent.hand.push(navel("026","combo",true));
    opponent.deck.push(navel("005","search"));
    match.bot.scenario=stellaCustomScenario;
    Object.assign(match.turn,{number:2,player:1,phase:"climax"});
    autoRuleBotStep();
  `);
  assert.equal(page.run('opponent.cx.at(-1)?.uid'),"combo");
  page.run(`
    const slot=autoRuleOpposite("front0"), target=own[slot][0];
    target.orientation=180;
    autoRuleResolveReversals([{owner:1,source:yurshule,target,slot,sourceSlot:"front0"}],()=>{});
  `);
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"search");
});

test("Navelのルナはクロックサーチの支払いからカード選択へ直接進む",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const navel=(no,uid)=>({...card("",uid),id:"OS10/R10-"+no});
    const luna=navel("077","luna");
    own.front0.push(luna);
    own.stock.push(navel("005","payment"));
    own.deck.push(navel("005","search"),navel("077","clock"));
    const search=botDefinition(luna).effects.find(effect=>effect.id==="navel-luna-search");
    let resolved=false;
    autoRuleClockSearch(0,luna,search,()=>{resolved=true});
  `);
  ruleButton(page,"1ストック払う");
  assert.match(page.get("dialogTitle").textContent,/山札からレベル1以下/);
  ruleButton(page,"家族で恋人でお隣さん メリル");
  assert.equal(page.run('resolved&&own.stock.length===0&&own.clock[0].uid==="clock"&&own.hand[0].uid==="search"'),true);
  assert.equal(Boolean(page.get("dialog").open),false);
});

test("NavelのBotは桜小路ルナのCX配置時連動を両方の対応CXで使える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const navel=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS10/R10-"+no});
    const luna=navel("080","luna");
    const setup=(number,allies)=>{
      opponent.cx=[];
      opponent.front0=[luna];
      for(const [i,slot] of botSlots.slice(1).entries())opponent[slot]=i<allies?[navel("005","ally"+i)]:[];
      opponent.hand=[navel(number,"combo",true)];
      opponent.clock=[navel("077","color")];
      opponent.stock=[navel("005","payment")];
      match.bot.scenario=stellaCustomScenario;
      Object.assign(match.turn,{number:2,player:1,phase:"climax"});
    };
  `);
  for(const cx of ["100","101","P07S"]){
    page.run(`setup("${cx}",4);autoRuleBotStep()`);
    assert.equal(page.run('opponent.cx.at(-1)?.uid'),"combo",cx);
    assert.equal(page.run('opponent.stock.length'),0,cx);
    assert.equal(page.run('opponent.front1[0].navelRivalReturns'),1,cx);
  }
  page.run('setup("100",3)');
  assert.equal(page.run('navelBotClimaxScore(1,opponent.hand[0])'),0);
});

test("りそなの連動は通常・PR版CXでフロントのリバースからキャラと指定イベントを回収する",async()=>{
  for(const [number,cx] of [["079","099"],["079SSP","099S"],["079OFR","P05S"]]){
    const page=await launchStellaAbility();
    page.run(`
      const navel=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS10/R10-"+no});
      Object.assign(match.turn,{player:0,number:2,phase:"attack"});
      own.front0.push(navel("${number}","risona"));
      own.back0.push(navel("005","ally"));
      own.cx.push(navel("${cx}","combo",true));
      own.hand.push(navel("100","cost",true));
      own.waiting.push(navel("023","event"),navel("005","meryl"),navel("098","other-event"));
      own.deck.push(navel("005","reserve"),navel("005","trigger"));
      opponent.front2.push({...card("001","defender"),botPower:500});
      opponent.deck.push(...[0,1,2,3,4].map(i=>card("001","damage"+i)));
      autoRuleAttack(0,"front0","risona","front");
    `);
    assert.equal(page.run("opponent.front2[0].orientation"),180,cx);
    assert.match(page.get("dialogTitle").textContent,/控え室に置く手札/,cx);
    ruleButton(page,"1．そして麗しき日々を");
    assert.equal(page.get("dialogBody").children.some(el=>el.textContent.includes("フィリア・クリスマス・コレクション")),false);
    ruleButton(page,"1．コレクション・ド・ラ・フィリア");
    ruleButton(page,"1．家族で恋人でお隣さん メリル");
    assert.equal(page.run('own.hand.map(c=>c.uid).join()'),"event,meryl",cx);
    assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"other-event,cost",cx);
    assert.equal(page.run("ruleBusy"),false,cx);
  }
});

test("Navelの明日香の連動は対応CXのPR版を認識する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const navel=(no,uid,cx=false)=>({...card("",uid,cx),id:"OS10/R10-"+no});
    const asuka=navel("051","asuka");
    own.front0.push(asuka);
    own.cx.push(navel("P04S","combo",true));
  `);
  assert.equal(page.run('botTriggeredActions(0,asuka,"on_attack").length'),1);
  page.run('own.cx=[navel("P05S","different-cx",true)]');
  assert.equal(page.run('botTriggeredActions(0,asuka,"on_attack").length'),0);
});

test("君を誘うセリアは手札から登場した時だけ任意でRR・SPを表向きのマーカーにする",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(no,uid)=>({...card("",uid),id:"ORG/S01-"+no});
    const inviting=original("006","inviting");
    own.hand.push(inviting);
    own.waiting.push(card("001","unrelated"),original("002","rr"),original("002SP","sp"));
    own.stock.push(card("001","extra"),card("001","play-cost"));
    own.level.push(original("001","yellow"),card("001","green"));
    own.deck.push(card("001","reserve"));
    setTurnPhase("main");
    autoRulePlace(0,inviting.uid,"back0");
  `);
  assert.equal(page.run('cardImageUrl(inviting.id)'),"original-card/ORG-S01-006.png");
  assert.equal(page.get("dialogBody").children.filter(el=>el.textContent.includes("原初の魔法")).length,2);
  ruleButton(page,"選ばない");
  assert.equal(page.run('own.stock.length+":"+(inviting.markers?.length??0)'),"1:0");
  page.run('runRuleOperation(done=>botStageEntry(0,inviting,"marker",done))');
  assert.equal(page.run('ruleBusy'),false);
  page.run('runRuleOperation(done=>botStageEntry(0,inviting,"hand",done))');
  ruleButton(page,"2．“原初の魔法” セリア");
  assert.equal(page.run('inviting.markers.map(m=>m.card.uid+":"+m.faceUp).join()'),"sp:true");
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"unrelated,rr,play-cost,extra");
  assert.equal(page.run('own.stock.length'),0);
  page.run('runRuleOperation(done=>botStageEntry(0,inviting,"hand",done))');
  assert.equal(page.run('ruleBusy'),false);
});

test("君を誘うセリアのCX連動は選んだ登場元を保ち、同じ枠に置いてもアタックフェイズに原初セリアが連動する",async()=>{
  for(const from of ["marker","hand"]){
    const page=await launchStellaAbility();
    page.run(`
      const original=(no,uid,cx=false)=>({...card("",uid,cx),id:"ORG/S01-"+no});
      const inviting=original("006","inviting"), rr=original("002","rr"), sp=original("002SP","sp");
      inviting.markers=[{card:sp,faceUp:true},{card:card("001","other-marker"),faceUp:true}];
      own.front1.push(inviting);
      own.front0.push(card("001","occupant"));
      own.level.push(original("001","yellow"));
      own.clock.push(card("001","heal"));
      own.memory.push(card("001","mem1"),card("001","mem2"),card("001","mem3"));
      own.deck.push(card("001","reserve"));
      own.hand.push(rr,original("010","combo",true));
      setTurnPhase("climax");
      autoRulePlace(0,"combo","cx");
    `);
    if(from==="marker"){
      ruleButton(page,"前列②のマーカー 1枚目 · “原初の魔法” セリア");
      ruleButton(page,"前列②・入れ替え");
    }else{
      ruleButton(page,"手札 1枚目 · “原初の魔法” セリア");
      ruleButton(page,"前列①・入れ替え");
    }
    ruleButton(page,"回復する");
    assert.equal(page.run('own.clock.length'),0);
    assert.equal(page.run('ruleBusy'),false);
    assert.equal(page.run('own.waiting.filter(c=>c.uid==="inviting").length'),1);
    assert.equal(page.run('own.waiting.filter(c=>c.uid==="other-marker").length'),1);
    assert.equal(page.run('own.waiting.some(c=>c.uid==="sp")'),from==="hand");
    assert.equal(page.run('own.hand.some(c=>c.uid==="rr")'),from==="marker");
    assert.equal(page.run('own.waiting.some(c=>c.uid==="occupant")'),from==="hand");
    assert.equal(page.run(from==="marker"?'own.front1.map(c=>c.uid).join()':'own.front0.map(c=>c.uid).join()'),
      from==="marker"?"sp":"rr");
    const entrant=from==="marker"?"own.front1[0]":"own.front0[0]";
    assert.equal(page.run(`Boolean(${entrant}.gainedAbilities?.includes(celiaShot))`),false);
    page.run('advanceTurn()');
    if(from==="marker")ruleButton(page,"1．黎明の刻 レイス");
    assert.equal(page.run('match.turn.phase'),"attack");
    assert.equal(page.run(`${entrant}.gainedAbilities?.includes(celiaShot)`),true);
    assert.equal(page.run(`botStats(0,${entrant}).power`),12000);
    assert.equal(page.run('ruleBusy'),false);
  }
});

test("君を誘うセリアのCX違い・レスト・対象なしでは誘発せず、連動は見送れる",async()=>{
  for(const scenario of ["wrong","rest","empty","skip"]){
    const page=await launchStellaAbility();
    page.run(`
      const original=(no,uid,cx=false)=>({...card("",uid,cx),id:"ORG/S01-"+no});
      const inviting=original("006","inviting"), rr=original("002","rr");
      own.back0.push(inviting);
      own.level.push(original("001","yellow"));
      own.deck.push(card("001","reserve"));
      if("${scenario}"!=="empty")own.hand.push(rr);
      if("${scenario}"==="rest")inviting.orientation=90;
      own.hand.push(original("${scenario==="wrong"?"009":"010"}","cx",true));
      setTurnPhase("climax");
      autoRulePlace(0,"cx","cx");
    `);
    if(scenario==="skip")ruleButton(page,"使わない");
    assert.equal(page.run('ruleBusy'),false,scenario);
    assert.equal(page.run('own.back0[0]?.uid'),"inviting",scenario);
    assert.equal(page.run('own.hand.some(c=>c.uid==="rr")'),scenario!=="empty");
  }
});

test("君を誘うセリアの永続は他のオリジナルだけを強化し、レベル変更と退場を即時反映する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(no,uid)=>({...card("",uid),id:"ORG/S01-"+no});
    const inviting=original("006","inviting"), ally=original("002SP","ally"), unrelated=card("001","unrelated");
    own.back0.push(inviting);
    own.front0.push(ally);
    own.front1.push(unrelated);
    match.turn.player=1;
    const power=entry=>botStats(0,entry).power;
  `);
  assert.equal(page.run('power(inviting)'),5000);
  assert.equal(page.run('power(ally)'),11000);
  assert.equal(page.run('power(unrelated)'),page.run('botDefinition(unrelated).stats.power'));
  page.run('ally.botLevel=1');
  assert.equal(page.run('power(ally)'),10000);
  page.run('own.back1.push(original("006","second"))');
  assert.equal(page.run('power(ally)'),10500);
  assert.equal(page.run('power(inviting)'),6000);
  page.run('botMove(own,"back0",0,"waiting");botMove(own,"back1",0,"waiting")');
  assert.equal(page.run('power(ally)'),9500);
});

test("原初セリアのアタックフェイズ開始時連動は対応CX・前列・思い出3枚を要求する",async()=>{
  for(const {cx,slot,memory} of [
    {cx:"009",slot:"front0",memory:3},
    {cx:"010",slot:"back0",memory:3},
    {cx:"010",slot:"front0",memory:2}
  ]){
    const page=await launchStellaAbility();
    page.run(`
      const celia={...card("","celia"),id:"ORG/S01-002"};
      own[${JSON.stringify(slot)}].push(celia);
      own.cx.push({...card("","cx",true),id:"ORG/S01-${cx}"});
      own.memory.push(...Array.from({length:${memory}},(_,i)=>card("001","mem"+i)));
      setTurnPhase("climax");
      advanceTurn();
    `);
    assert.equal(page.run('Boolean(celia.gainedAbilities?.includes(celiaShot))'),false);
    assert.equal(page.run('ruleBusy'),false);
  }
});

test("戦う覚悟セリアの登場時CX交換は任意で捨てたCXも回収できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const celia={...card("","celia"),id:"ORG/S01-005"};
    const costCx={...card("","cost-cx",true),id:"ORG/S01-010"};
    own.hand.push(celia,costCx,card("001","unrelated"));
    own.stock.push(card("001","cost-stock"),card("001","spare-stock"));
    own.deck.push(card("001","reserve"));
    setTurnPhase("main");
    autoRulePlace(0,celia.uid,"front0");
  `);
  assert.equal(page.run('cardImageUrl(celia.id)'),"original-card/ORG-S01-005.png");
  assert.equal(page.get("dialogBody").children.some(el=>el.textContent.includes("レイス")),false);
  ruleButton(page,"選ばない");
  assert.equal(page.run('own.stock.length'),2);
  assert.equal(page.run('own.hand.some(c=>c.uid==="cost-cx")'),true);
  page.run('runRuleOperation(done=>botStageEntry(0,celia,"marker",done))');
  assert.equal(page.run('ruleBusy'),false);
  page.run('runRuleOperation(done=>botStageEntry(0,celia,"hand",done))');
  ruleButton(page,"1．初めての魔法");
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"spare-stock,cost-cx");
  ruleButton(page,"1．初めての魔法");
  assert.equal(page.run('own.stock.length'),1);
  assert.equal(page.run('own.hand.at(-1).uid'),"cost-cx");
});

test("戦う覚悟セリアの3ルックはレベル1以上のイベントを加えてから手札を捨てられる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const original=(no,uid,cx=false)=>({...card("",uid,cx),id:"ORG/S01-"+no});
    const celia=original("005","celia"), dispatch=()=>runRuleOperation(done=>botDispatch(celia,"on_attack",done));
    own.front0.push(celia);
    own.deck.push(card("001","reserve"),original("003","fourth"),original("004","event"),original("009","cx",true),original("001","zero"));
    dispatch();
  `);
  assert.equal(page.run('botStats(0,celia).power'),2000);
  ruleButton(page,"見ない");
  assert.equal(page.run('own.hand.length+":"+own.deck.length+":"+own.waiting.length'),"0:5:0");
  page.run('dispatch()');
  ruleButton(page,"1枚見る");
  ruleButton(page,"次の1枚を見る");
  ruleButton(page,"次の1枚を見る");
  for(const position of [1,2])assert.equal(page.get("dialogBody").children.some(el=>
    el.textContent.startsWith(position+"．")&&el.textContent.endsWith("（対象外）")&&el.disabled),true);
  ruleButton(page,"3．星環都市ルミナリア");
  ruleButton(page,"確認して進む");
  assert.equal(page.run('own.hand.map(c=>c.uid).join()'),"event");
  ruleButton(page,"1．星環都市ルミナリア");
  assert.equal(page.run('own.hand.length'),0);
  assert.equal(page.run('own.waiting.map(c=>c.uid).join()'),"zero,cx,event");
  assert.equal(page.run('own.deck.at(-1).uid'),"fourth");
});

test("ぱれっとの通常100種を表示し、効果実装済みのカードを採用できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  const filter=page.get("builderTitleFilter");
  const rose=html.match(/<optgroup label="ヴァイスシュヴァルツロゼ">([\s\S]*?)<\/optgroup>/)[1];
  assert.match(rose,/<option value="OS11">Purple software<\/option>\s*<option value="OS14">ぱれっと<\/option>/);
  assert.equal(html.match(/<option value="OS14">/g).length,1);
  assert.ok(!filter.children.some(option=>option.value==="OS14"));
  filter.value="OS14";
  filter.onchange();
  const rows=page.get("botDeckCardRows").children;
  assert.equal(rows.length,100);
  const row=rows.find(entry=>entry.children[0].textContent==="秋夜の出会い 愛理");
  const editions=row.children[0].children.find(child=>child.value==="OS14/R14-001OFR");
  assert.deepEqual(editions.children.map(option=>option.value),["OS14/R14-001","OS14/R14-001OFR","OS14/R14-001SSP"]);
  assert.equal(row.children[1].children[2].disabled,false);
  const pendingName=page.run('botCatalog.cards.find(card=>card.cardNumber.startsWith("OS14/")&&card.catalogOnly)?.name');
  if(pendingName){
    const pending=rows.find(entry=>entry.children[0].textContent===pendingName);
    assert.equal(pending.children[1].children[2].disabled,true);
  }
  assert.match(page.run('cardImageUrl("OS14/R14-001OFR")'),/^https:\/\/livedoor\.blogimg\.jp\//);
  assert.ok(page.run('isKnownClimaxImage("OS14/R14-100S")'));
});

test("秋夜の出会い 愛理は同じOSの仲間で強化され、正面に相手がいれば前列を移動できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const airi={...card("001","airi"),id:"OS14/R14-001OFR"};
    own.front0.push(airi);
    own.back0.push(card("001","other-title"));
  `);
  assert.equal(page.run('botStats(0,airi).power'),1500);
  page.run('own.back1.push({...card("001","ally"),id:"OS14/R14-003"})');
  assert.equal(page.run('botStats(0,airi).power'),3000);
  assert.equal(page.run('botTriggeredActions(0,airi,"at_opponent_attack_start").length'),0);
  page.run('opponent.front2.push(card("001","enemy")); match.turn.player=1; runRuleOperation(done=>autoRuleAttackStart(done))');
  ruleButton(page,"前列②");
  assert.equal(page.run('own.front1.at(-1)?.uid'),"airi");
  assert.equal(page.run('own.front0.length'),0);
});

test("野良メイド アンジェは公開札のレベル以下を回収し、舞台から落ちたら同じOSを回収できる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const ange={...card("001","ange"),id:"OS14/R14-019SSP"};
    opponent.front0.push(ange);
    opponent.hand.push(card("001","cost"));
    opponent.waiting.push({...card("001","high"),botLevel:3},card("001","low"));
    opponent.deck.push({...card("001","top"),botLevel:0});
    runRuleOperation(done=>botDispatch(ange,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"low");
  assert.equal(page.run('opponent.deck.at(-1)?.uid'),"top");
  page.run(`
    opponent.stock.push(card("001","first"),card("001","second"));
    opponent.waiting.push({...card("001","local"),id:"OS14/R14-001"});
    runRuleOperation(done=>{botMove(opponent,"front0",0,"waiting");autoRuleResolveWaiting(done)});
  `);
  assert.equal(page.run('opponent.stock.length'),0);
  assert.ok(page.run('opponent.hand.some(entry=>["local","ange"].includes(entry.uid))'));
});

test("無防備な妹 こなみの4色連動は山札上5枚のCXごとに2ダメージとパワー増加を解決する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const konami={...card("001","konami"),id:"OS14/R14-020SP"};
    opponent.front0.push(konami);
    opponent.front1.push({...card("001","yellow"),id:"OS14/R14-001"});
    opponent.front2.push({...card("001","blue"),id:"ORG/S01-001"});
    opponent.cx.push({...card("001","combo",true),id:"OS14/R14-039"});
  `);
  assert.equal(page.run('botTriggeredActions(1,konami,"on_attack").length'),0);
  page.run(`
    const red=botCatalog.cards.find(c=>c.color==="赤"&&c.type==="character");
    const blue=botCatalog.cards.find(c=>c.color==="青"&&c.type==="character");
    opponent.front2[0].id=blue.cardNumber;
    opponent.back0.push({...card("001","red"),id:red.cardNumber});
    opponent.hand.push(card("001","cost"));
    opponent.stock.push(card("001","stock-1"),card("001","stock-2"));
    opponent.deck.push(card("001","reserve"),card("001","mill-1"),card("032","hit-1",true),
      card("001","mill-2"),card("032","hit-2",true),card("001","mill-3"));
    own.deck.push(...Array.from({length:6},(_,i)=>card("001","damage-"+i)));
    runRuleOperation(done=>botDispatch(konami,"on_attack",done,1));
  `);
  assert.equal(page.run('opponent.deck.length'),1);
  assert.equal(page.run('own.clock.length'),4);
  assert.equal(page.run('botStats(1,konami).power'),16000);
});

test("隣を歩む靴音 愛理の連動はソウルトリガー持ちのキャラをストックに置ける",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const airi=palette("002","airi");
    const target=card("001","target");
    target.orientation=180;
    own.front0.push(airi);
    own.back0.push(palette("001","friend-one"));
    own.back1.push(palette("019","friend-two"));
    opponent.front2.push(target);
    own.waiting.push(palette("001","zero"),palette("020","soul"));
    own.cx.push(palette("017","link",true));
    runRuleOperation(done=>autoRuleResolveReversals([{owner:0,source:airi,target,slot:"front2",sourceSlot:"front0"}],done));
  `);
  ruleButton(page,"1．無防備な妹 こなみ");
  ruleButton(page,"ストックへ");
  assert.equal(page.run('own.stock.at(-1)?.uid'),"soul");
  assert.equal(page.run('botStats(0,airi).power'),6500);
});

test("ティッシュ配りのバイト みうは同名経験で早出しでき、混色タイトルの仲間がいると対象耐性を失う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const miu={...card("001","miu"),id:"OS14/R14-044SEC"};
    own.level.push({...card("001","experience"),id:"OS14/R14-044"});
  `);
  assert.equal(page.run('autoRuleHandLevel(0,miu,botDefinition(miu))'),2);
  page.run('own.front0.push(miu)');
  assert.equal(page.run('botStats(0,miu).power'),10000);
  assert.equal(page.run('stellaCanTarget(miu)'),false);
  page.run('own.back0.push(card("001","other-os"))');
  assert.equal(page.run('botStats(0,miu).power'),7500);
  assert.equal(page.run('stellaCanTarget(miu)'),true);
});

test("一緒に変わっていける二人 紗凪は自ターンのアンコール開始時だけ3ダメージを与える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const sana=palette("045","sana");
    opponent.front0.push(sana);
    opponent.back0.push(palette("001","ally"));
    opponent.cx.push(palette("071","combo",true));
    opponent.hand.push(palette("019","payment"));
    opponent.stock.push(card("001","stock"));
    own.deck.push(...Array.from({length:5},(_,i)=>card("001","damage-"+i)));
  `);
  assert.equal(page.run('botTriggeredActions(1,sana,"at_encore_start").length'),0);
  page.run('match.turn.player=1; runRuleOperation(done=>autoRuleDispatchBoard(1,"at_encore_start",done))');
  assert.equal(page.run('own.clock.length'),3);
  assert.equal(page.run('opponent.stock.length'),0);
});

test("寒い冬は体を寄せ合う 桜乃のリバース時ドローはターンに一度で、集中は自身だけをレストする",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid)=>({...card("001",uid),id:"OS14/R14-"+n});
    const sakuno=palette("074","sakuno");
    const reversed=palette("001","reversed");
    const other=palette("019","other");
    opponent.back0.push(sakuno);
    opponent.front0.push(reversed);
    opponent.front1.push(other);
    opponent.deck.push(card("001","reserve"),card("001","draw"));
    runRuleOperation(done=>botResolveTriggered(1,paletteSakunoReverseActions(1,reversed),done));
  `);
  assert.equal(page.run('opponent.waiting.at(-1)?.uid'),"draw");
  assert.equal(page.run('paletteSakunoReverseActions(1,other).length'),0);
  assert.equal(page.run("match.turn.number++; paletteSakunoReverseActions(1,other).length"),1);
  assert.deepEqual(JSON.parse(page.run('JSON.stringify(botDefinition(sakuno).effects.find(e=>e.brainstorm).brainstorm)')),
    {stock:1,reveal:4,salvage:true});
});

test("ふたりで下着選び 紗凪のサーチにはましろ色シンフォニーも含まれる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid)=>({...card("001",uid),id:"OS14/R14-"+n});
    const sana=palette("042","sana");
    opponent.front0.push(sana);
    opponent.stock.push(card("001","stock"));
    opponent.deck.push(palette("097","event"),palette("044","too-high"),card("001","clock"));
    runRuleOperation(done=>botDispatch(sana,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run('opponent.clock.at(-1)?.uid'),"clock");
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"event");
  assert.equal(page.run('opponent.deck.at(-1)?.uid'),"too-high");
});

test("新吾＆みうの連動は山札上の同OSを加え、キャンセル時の回復を1回だけ行う",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const couple=palette("043","couple");
    opponent.front0.push(couple);
    opponent.back0.push(palette("001","friend"));
    opponent.cx.push(palette("070","climax",true));
    opponent.deck.push(card("001","reserve"),palette("019","take"));
    opponent.clock.push(card("001","first"),card("001","second"));
    runRuleOperation(done=>botDispatch(couple,"own_cx_placed",done,1));
    runRuleOperation(done=>botResolveTriggered(1,botAttackTriggeredActions(1,couple),done));
  `);
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"take");
  page.run('runRuleOperation(done=>oshiRrDamageCancel(0,couple,{cancelled:true},done))');
  assert.equal(page.run('opponent.clock.length'),1);
  page.run('runRuleOperation(done=>oshiRrDamageCancel(0,couple,{cancelled:true},done))');
  assert.equal(page.run('opponent.clock.length'),1);
});

test("兄妹から恋人へ 桜乃は登場ターンに一度再スタンドし、4回目の連動では2点を選ぶ",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const sakuno=palette("075","sakuno");
    sakuno.orientation=90;
    sakuno.stellaEntryTurn=match.turn.number;
    opponent.front0.push(sakuno);
    opponent.back0.push(palette("001","friend"));
    opponent.cx.push(palette("098","climax",true));
    opponent.deck.push(card("001","reserve"),palette("020","soul"));
    own.deck.push(card("001","reserve"),card("001","damage-1"),card("001","damage-2"));
    runRuleOperation(done=>botDispatch(sakuno,"on_battle_opponent_reverse",done,1));
  `);
  assert.equal(page.run('sakuno.orientation'),0);
  assert.equal(page.run('botTriggeredActions(1,sakuno,"on_battle_opponent_reverse").length'),0);
  page.run('runRuleOperation(done=>botDispatch(sakuno,"on_attack",done,1,{attackNumber:4}))');
  assert.equal(page.run('own.clock.length'),2);
});

test("ぱれっとの宝CXは全体を強化し、幸せも愛も、二人分はレベル1以下をストックに置く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const airi=palette("001","airi");
    opponent.front0.push(airi);
    opponent.cx.push(palette("039","treasure",true));
  `);
  assert.equal(page.run('botStats(1,airi).power'),2500);
  assert.equal(page.run('botStats(1,airi).soul'),2);
  assert.equal(page.run('botTriggerIcons(1,opponent.cx[0]).join()'),"トレジャー");
  assert.equal(page.run('botTriggerIcons(1,palette("017","choice",true)).join()'),"チョイス");
  assert.ok(page.run('botDefinition(palette("017","choice",true)).keywords.includes("ましろ色")'));
  page.run(`
    opponent.cx.length=0;
    opponent.hand.push(palette("073","stock-cx",true));
    opponent.waiting.push(palette("020","too-high"),palette("019","eligible"));
    runRuleOperation(done=>autoRuleResolvePlay(1,0,"cx",done));
  `);
  assert.equal(page.run('opponent.stock.at(-1)?.uid'),"eligible");
  assert.equal(page.run('botStats(1,airi).power'),1500);
  assert.equal(page.run('botStats(1,airi).soul'),2);
  assert.equal(page.run('botTriggerIcons(1,opponent.cx[0]).join()'),"ソウル,ソウル");
});

test("蘭華はチョイスにソウルを足し、公開したCXで味方2体のパワーを上げる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const ranka=palette("013","ranka");
    const airi=palette("002","airi");
    const ange=palette("019","ange");
    opponent.back0.push(ranka);
    opponent.front0.push(airi);
    opponent.front1.push(ange);
    opponent.deck.push(palette("017S","choice",true));
  `);
  assert.equal(page.run('botTriggerIcons(1,opponent.deck.at(-1)).join()'),"チョイス,ソウル");
  assert.equal(page.run('botTriggerIcons(0,opponent.deck.at(-1)).join()'),"チョイス");
  assert.equal(page.run('botStats(1,airi).power'),6000);
  page.run('runRuleOperation(done=>paletteActions["palette-ranka-pump"](1,ranka,done))');
  assert.equal(page.run('ranka.orientation'),90);
  assert.equal(page.run('botStats(1,airi).power'),8000);
  assert.equal(page.run('botStats(1,ange).power'),2500);
  assert.equal(page.run('opponent.deck.at(-1)?.uid'),"choice");
});

test("神社の娘巫女 美桜は早出しし、対応CXで次の相手ターンにソウルを下げる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const mio=palette("015","mio");
    opponent.clock.push(palette("004SR","clock"));
    opponent.front0.push(mio);
    opponent.cx.push(palette("018","combo",true));
    opponent.deck.push(palette("097","event"));
    own.front0.push(card("001","rival"));
  `);
  assert.equal(page.run('autoRuleHandLevel(1,mio,botDefinition(mio))'),2);
  page.run('runRuleOperation(done=>botDispatch(mio,"on_attack",done,1))');
  assert.equal(page.run('botStats(1,mio).power'),11500);
  page.run('match.turn.number++; runRuleOperation(done=>autoRuleDispatchBoard(1,"at_opponent_attack_start",done))');
  assert.equal(page.run('botStats(0,own.front0[0]).soul'),0);
  page.run('match.turn.number++; opponent.cx.length=0');
  assert.equal(page.run('botStats(1,mio).power'),9000);
});

test("アンジェ＆新吾と杏は対応CXで同OSのキャラをそれぞれ1枚、2枚まで手札に加える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const ange=palette("022","ange");
    const anzu=palette("067","anzu");
    opponent.front0.push(ange);
    opponent.front1.push(anzu);
    opponent.cx.push(palette("040","ange-cx",true));
    opponent.deck.push(card("001","reserve"),palette("097","event"),palette("019","first"),
      palette("001","second"),palette("002","third"));
    runRuleOperation(done=>botDispatch(ange,"on_battle_opponent_reverse",done,1));
  `);
  assert.equal(page.run('opponent.hand.length'),1);
  assert.equal(page.run('opponent.waiting.length'),3);
  page.run(`
    opponent.cx.splice(0,1,palette("073","anzu-cx",true));
    opponent.deck.push(palette("001","fourth"),palette("019","fifth"),palette("097","event-2"));
    runRuleOperation(done=>botDispatch(anzu,"on_battle_opponent_reverse",done,1));
  `);
  assert.equal(page.run('opponent.hand.length'),3);
  assert.equal(page.run('botStats(1,ange).power'),4000);
});

test("溢れ出した想い こなみはCX配置で強化され、連動でサーチと2ストックアンコールを得る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const konami=palette("031","konami");
    opponent.front0.push(konami);
    opponent.back0.push(palette("001","ally"));
    opponent.cx.push(palette("041","link",true));
    opponent.deck.push(card("001","reserve"),palette("019","take"));
    runRuleOperation(done=>botDispatch(konami,"own_cx_placed",done,1));
    runRuleOperation(done=>botDispatch(konami,"on_battle_opponent_reverse",done,1));
  `);
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"take");
  assert.equal(page.run('botStats(1,konami).power'),7000);
  assert.equal(page.run('autoRuleStockEncoreCost(1,konami)'),2);
  assert.equal(page.run('match.turn.number+=2; autoRuleStockEncoreCost(1,konami)'),3);
});

test("失恋の悲しみ 紗凪は指定カードを思い出にして記憶連動を使える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const sana=palette("048","sana");
    opponent.front0.push(sana);
    opponent.waiting.push(palette("058","miu"),palette("076","shingo"));
    opponent.cx.push(palette("072","combo",true));
    opponent.deck.push(card("001","reserve"),card("001","draw-1"),card("001","draw-2"));
    runRuleOperation(done=>botDispatch(sana,"from_hand_to_stage",done,1));
    runRuleOperation(done=>botDispatch(sana,"on_battle_opponent_reverse",done,1));
  `);
  assert.equal(page.run('opponent.memory.map(card=>card.uid).join()'),"miu,shingo");
  assert.equal(page.run('opponent.hand.length'),1);
  assert.equal(page.run('opponent.waiting.length'),1);
});

test("ティナの2種は同じCXで獲得能力と、次の自分のドロー開始時の登場を別々に解決する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const tina=palette("077","retiring-tina");
    const comboTina=palette("090","combo-tina");
    own.front0.push(comboTina);
    own.back0.push(tina);
    own.cx.push(palette("099","combo",true));
    own.waiting.push(palette("090","memory-tina"));
    own.deck.push(card("001","reserve"),card("001","stock"));
    runRuleOperation(done=>botDispatch(comboTina,"own_cx_placed",done,0));
  `);
  ruleButton(page,"アタック時にストック");
  page.run('runRuleOperation(done=>botDispatch(comboTina,"on_attack",done,0))');
  ruleButton(page,"使う");
  assert.equal(page.run('own.stock.at(-1)?.uid'),"stock");
  page.run('runRuleOperation(done=>botDispatch(tina,"at_encore_start",done,0))');
  ruleButton(page,"使う");
  ruleButton(page,"2．近づく終わり ティナ");
  ruleButton(page,"1．全てのはじまりの場所で ティナ");
  assert.equal(page.run('own.memory.at(-1)?.uid'),"memory-tina");
  assert.equal(page.run('own.cx.length'),0);
  assert.equal(page.run('match.turn.number++; paletteTinaDrawActions(0).length'),0);
  page.run('match.turn.number++; runRuleOperation(done=>autoRuleDispatchBoard(0,"at_draw_start",done))');
  ruleButton(page,"1．全てのはじまりの場所で ティナ");
  ruleButton(page,"前列②");
  assert.equal(page.run('own.front1.at(-1)?.uid'),"memory-tina");
  assert.equal(page.run('paletteTinaDrawActions(0).length'),0);
});

test("夕莉は山札上3枚に含まれる異なる色の数をCX・イベントも数えてダメージにする",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const yuri=palette("096","yuri");
    opponent.front0.push(yuri);
    opponent.cx.push(palette("100","combo",true));
    opponent.stock.push(card("001","stock-1"),card("001","stock-2"));
    opponent.deck.push(card("001","reserve"),palette("097","blue-event"),palette("098","blue-cx",true),palette("042","red"));
    own.deck.push(...Array.from({length:5},(_,i)=>card("001","damage-"+i)));
    runRuleOperation(done=>botDispatch(yuri,"on_attack",done,1));
  `);
  assert.equal(page.run('opponent.stock.length'),0);
  assert.equal(page.run('opponent.deck.length'),1);
  assert.equal(page.run('own.clock.length'),2);
});

test("恋がさくころ桜どきは舞台の同OSを要求し、新しく思い出に置いた分も数えて引く",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid)=>({...card("001",uid),id:"OS14/R14-"+n});
    const event=palette("069","event");
    own.hand.push(event);
    own.level.push(palette("042","red"),palette("001","second-level"));
    own.stock.push(card("001","stock"));
    own.memory.push(palette("069S","old"),{...palette("069","hidden"),faceUp:false});
    own.deck.push(card("001","reserve"),card("001","draw-2"),card("001","draw-1"));
    setTurnPhase("main");
  `);
  assert.match(page.run('autoRuleLegalPlay(0,event,"main","event")'),/同OS/);
  page.run('own.front0.push(palette("001","airi")); autoRulePlayEvent(0,"event")');
  ruleButton(page,"2枚");
  assert.equal(page.run('own.hand.map(card=>card.uid).join()'),"draw-1,draw-2");
  assert.equal(page.run('own.memory.at(-1)?.uid'),"event");
  assert.equal(page.run('own.stock.length'),0);
});

test("ましろ色シンフォニーは青なしでプレイでき、思い出にある間だけ自分の対象キャラにリンクを与える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+n});
    const event=palette("097","event");
    const normal=palette("004","mio");
    const airi=palette("001","airi");
    const rivalAiri=palette("001","rival-airi");
    own.level.push(palette("001","yellow"));
    own.front0.push(airi);
    opponent.front0.push(rivalAiri);
    own.hand.push(event);
    own.stock.push(card("001","stock"));
    own.deck.push(card("001","reserve"),normal,palette("017","cx",true),palette("001","take"));
    setTurnPhase("main");
  `);
  assert.equal(page.run('autoRuleLegalPlay(0,event,"main","event")'),"");
  assert.equal(page.run('Boolean(paletteMashiroLink(0,airi))'),false);
  page.run('autoRulePlayEvent(0,"event")');
  ruleButton(page,"1枚見る");
  ruleButton(page,"ここでやめる");
  ruleButton(page,"1．秋夜の出会い 愛理");
  ruleButton(page,"確認して進む");
  assert.equal(page.run('own.memory.at(-1)?.uid'),"event");
  assert.equal(page.run('own.hand.at(-1)?.uid'),"take");
  assert.ok(page.run('botEffectCard(airi).keywords.includes("ましろ色")'));
  assert.equal(page.run('Boolean(paletteMashiroLink(0,normal))'),false);
  assert.equal(page.run('Boolean(paletteMashiroLink(1,rivalAiri))'),false);
  page.run('own.memory[0].faceUp=false');
  assert.equal(page.run('Boolean(botEffectCard(airi).keywords?.includes("ましろ色"))'),false);
});

test("母娘の和解 愛理はイベントでましろ色リンクを得たキャラを山札から探せる",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid)=>({...card("001",uid),id:"OS14/R14-"+n});
    const airi=palette("007","airi");
    opponent.front0.push(airi);
    opponent.memory.push(palette("097","memory"));
    opponent.hand.push(palette("003","payment"));
    opponent.deck.push(card("001","reserve"),palette("005","link"),palette("004","not-link"));
    runRuleOperation(done=>botDispatch(airi,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run('opponent.clock.at(-1)?.uid'),"payment");
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"link");
  assert.ok(page.run('opponent.deck.some(card=>card.uid==="not-link")'));
});

test("浅葉悠真の表向きマーカーは集中とティナの色数条件に反映される",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid,more={})=>({...card("001",uid),id:"OS14/R14-"+n,...more});
    const yuma=palette("021","yuma");
    const tina=palette("081","tina");
    opponent.back0.push(yuma);
    opponent.front0.push(palette("001","yellow"));
    opponent.front1.push(palette("076","blue"));
    opponent.waiting.push(palette("042","red"));
    runRuleOperation(done=>botDispatch(yuma,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run('yuma.markers[0].card.uid'),"red");
  assert.equal(page.run('paletteStageColors(1).size'),4);
  assert.equal(page.run('autoRuleHandLevel(1,tina,botDefinition(tina))'),2);
  page.run('yuma.markers[0].faceUp=false');
  assert.equal(page.run('paletteStageColors(1).size'),3);
  assert.equal(page.run('autoRuleHandLevel(1,tina,botDefinition(tina))'),3);
});

test("乗り越えたトラウマ 美桜は同OSの仲間を元の枠へレストで戻す",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid)=>({...card("001",uid),id:"OS14/R14-"+n});
    const mio=palette("006","mio");
    const ally=palette("001","ally");
    opponent.back0.push(mio);
    opponent.front0.push(ally);
    opponent.deck.push(card("001","reserve"));
    autoRuleCollectWaiting();
    runRuleOperation(done=>{botMove(opponent,"front0",0,"waiting");done()});
  `);
  assert.equal(page.run('opponent.front0.at(-1)?.uid'),"ally");
  assert.equal(page.run('opponent.front0.at(-1)?.orientation'),90);
  assert.equal(page.run('opponent.waiting.at(-1)?.uid'),"mio");
});

test("ぱんにゃは起動能力に反応してましろ色リンクにソウルをターン1回与える",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid)=>({...card("001",uid),id:"OS14/R14-"+n});
    const pannya=palette("046","pannya");
    const airi=palette("002","airi");
    opponent.back0.push(pannya);
    opponent.front0.push(airi);
    runRuleOperation(done=>gbfActives(1,done));
    runRuleOperation(done=>gbfActives(1,done));
  `);
  assert.equal(page.run('botStats(1,airi).soul'),2);
});

test("もう一人のあたし 杏はエレオノーラと入れ替わり、ターン終了時に元へ戻る",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid)=>({...card("001",uid),id:"OS14/R14-"+n});
    const anzu=palette("047","anzu");
    const eleonora=palette("093","eleonora");
    opponent.front0.push(anzu);
    opponent.waiting.push(eleonora);
    runRuleOperation(done=>paletteRareActions["palette-anzu-marker"](1,anzu,done));
    anzu.orientation=0;
    runRuleOperation(done=>paletteRareActions["palette-anzu-swap"](1,anzu,done));
  `);
  assert.equal(page.run('opponent.front0.at(-1)?.uid'),"eleonora");
  assert.equal(page.run('eleonora.markers[0].card.uid'),"anzu");
  assert.equal(page.run('paletteStageColors(1).size'),2);
  page.run('runRuleOperation(done=>botResolveTriggered(1,paletteAnzuEndActions(1),done))');
  assert.equal(page.run('opponent.front0.at(-1)?.uid'),"anzu");
  assert.equal(page.run('anzu.markers[0].card.uid'),"eleonora");
});

test("瓜生新吾はストックの兄妹から恋人へ 桜乃を手札と交換する",async()=>{
  const page=await launchStellaAbility();
  page.run(`
    const palette=(n,uid)=>({...card("001",uid),id:"OS14/R14-"+n});
    const shingo=palette("076","shingo");
    opponent.front0.push(shingo);
    opponent.hand.push(card("001","replacement"));
    opponent.stock.push(card("001","reserve"),palette("075SP","sakuno"));
    runRuleOperation(done=>botDispatch(shingo,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run('opponent.hand.at(-1)?.uid'),"sakuno");
  assert.equal(page.run('opponent.stock.map(card=>card.uid).join()'),"reserve,replacement");
  page.run('match.turn.player=1; setTurnPhase("climax")');
  assert.equal(page.run('botStats(1,shingo).power'),1500);
});

async function launchPaletteCommon(){
  const page=await launchStellaAbility();
  page.run(`
    const palette=(number,uid,cx=false)=>({...card("001",uid,cx),id:"OS14/R14-"+number});
    own.deck.push(card("001","own-reserve"));
    opponent.deck.push(card("001","rival-reserve"));
  `);
  return page;
}

test("ぱれっとの通常100種と各色のCをデッキに採用できる",()=>{
  const {cards}=require("../card-data/catalog.json");
  const palette=cards.filter(card=>card.title==="ぱれっと");
  assert.equal(palette.length,100);
  assert.deepEqual(palette.filter(card=>card.catalogOnly).map(card=>card.cardNumber),[]);
  assert.deepEqual(["黄","緑","赤","青"].map(color=>palette.filter(card=>card.color===color).length),[18,23,32,27]);
});

test("男性恐怖症 美桜はマーカーで応援と《涙》を得てレベルアップで解除する",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const mio=palette("010","mio"), ally=palette("002","ally");
    opponent.back0.push(mio);
    opponent.front0.push(ally);
    opponent.waiting.push(palette("021","yuma"));
    runRuleOperation(done=>paletteCommonActions["palette-c-gender-marker"](1,mio,done));
  `);
  assert.equal(page.run("botStats(1,ally).power"),3500);
  assert.ok(page.run('botEffectCard(mio).traits.includes("涙")'));
  page.run(`
    opponent.clock.push(...Array.from({length:7},(_,i)=>card("001","clock-"+i)));
    runRuleOperation(done=>openMandatoryLevel(1,done));
  `);
  assert.equal(page.run("botStats(1,ally).power"),2500);
  assert.ok(page.run('opponent.waiting.some(card=>card.uid==="yuma")'));
});

test("プールでのひととき こなみは3色で回収し、2色以下なら公開した札を山札に残す",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const konami=palette("025","konami");
    opponent.front0.push(konami);
    opponent.deck.push(palette("042","red"),palette("076","blue"),palette("001","yellow"));
    runRuleOperation(done=>botDispatch(konami,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run('opponent.hand.map(card=>card.uid).join()'),"yellow");
  assert.equal(page.run('opponent.waiting.map(card=>card.uid).sort().join()'),"blue,red");
  page.run(`
    opponent.deck.push(palette("001","yellow-1"),palette("001","yellow-2"),palette("042","red-2"));
    runRuleOperation(done=>botDispatch(konami,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run('opponent.deck.slice(-3).map(card=>card.uid).join()'),"yellow-1,yellow-2,red-2");
});

test("こなみの後列フロントアタックは後列だけをリバースし、大活躍があれば中央に向かう",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const konami=palette("036","konami");
    own.front1.push(konami);
    own.deck.push(card("001","trigger"));
    opponent.deck.push(card("001","damage"));
    opponent.back0.push(card("001","rear"));
    opponent.front1.push(card("001","standout"));
    const center=opponent.front1[0];
    sfnApply(center,"greatPerformance");
  `);
  assert.equal(page.run('paletteRearAttackSlots(0,"front1",konami).length'),0);
  assert.equal(page.run('autoRuleBotAttackPlan(0,"front1").target.uid'),"standout");
  page.run(`
    delete center.frierenUntil;
    setTurnPhase("attack");
    autoRuleAttack(0,"front1","konami","front","back0");
  `);
  assert.equal(page.run("opponent.back0[0].orientation"),180);
  assert.equal(page.run("center.orientation"),0);
});

test("策に溺れる アンジェは相手のキャラ回収にターン1回だけ反応する",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    opponent.back0.push(palette("038","ange"));
    opponent.deck.push(card("001","unused"),card("001","stock"));
    own.waiting.push(card("001","first"),card("001","second"));
    runRuleOperation(done=>{botMove(own,"waiting",0,"hand");botMove(own,"waiting",0,"hand");done()});
  `);
  assert.equal(page.run('opponent.stock.map(card=>card.uid).join()'),"stock");
});

test("子供扱いされたくない みうはクロックを支払い紗凪を実際の防御キャラにする",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    own.front0.push(palette("036","attacker"));
    own.deck.push(card("001","trigger"));
    opponent.deck.push(card("001","damage"));
    opponent.front2.push(palette("052","miu"));
    opponent.hand.push(palette("062","sana"));
    setTurnPhase("attack");
    autoRuleAttack(0,"front0","attacker","front");
  `);
  assert.ok(page.run('opponent.clock.some(card=>card.uid==="miu")'));
  assert.equal(page.run('opponent.front2[0].uid'),"sana");
  assert.equal(page.run('botStats(1,opponent.front2[0]).power'),7000);
  assert.equal(page.run('own.front0[0].orientation'),180);
});

test("マーカーと記憶で他のみうを守り、相手に与えた2ストックアンコールは付与元が離れると消える",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const protect=palette("054","protect"),grant=palette("053","grant");
    const miu=palette("052","miu"),rival=card("001","rival");
    own.back0.push(protect);
    own.back1.push(grant);
    own.front0.push(miu);
    opponent.front0.push(rival);
    own.memory.push(palette("097","memory"));
  `);
  assert.equal(page.run("stellaCanTarget(miu)"),true);
  page.run('protect.markers=[{card:palette("076","shingo"),faceUp:true}]');
  assert.equal(page.run("stellaCanTarget(miu)"),false);
  assert.equal(page.run("stellaCanTarget(protect)"),true);
  assert.equal(page.run("autoRuleStockEncoreCost(1,rival)"),2);
  page.run('stellaMove(own,"back1",grant,"waiting")');
  assert.equal(page.run("autoRuleStockEncoreCost(1,rival)"),3);
});

test("結子と理央は指定名を強化し、紗凪への扉アイコンは自分のCX置場の扉を参照する",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const miu=palette("052","miu"),sana=palette("045","sana");
    own.back0.push(palette("061","yuiko"));
    own.back1.push(palette("064","assist"));
    own.front0.push(miu);
    own.front2.push(sana);
    own.front1.push(palette("060","rio"));
  `);
  assert.equal(page.run("botStats(0,miu).power"),1500);
  assert.ok(page.run('botEffectCard(miu).traits.includes("上手いキスの仕方")'));
  assert.equal(page.run("botStats(0,sana).soul"),3);
  assert.equal(page.run('botTriggerIcons(0,sana).includes("カムバック")'),false);
  page.run('own.cx.push(palette("070","door",true))');
  assert.equal(page.run('botTriggerIcons(0,sana).includes("カムバック")'),true);
  assert.equal(page.run('botTriggerIcons(0,palette("042","other")).includes("カムバック")'),false);
});

test("TOP3独占 紗凪はBotのクロックドローを止め、ティナはイベントと助太刀のプレイを止める",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    opponent.front0.push(palette("068","sana"));
    opponent.hand.push(palette("012","backup"));
    match.turn.player=1;
    match.turn.phase="clock";
    autoRuleBotStep();
  `);
  assert.equal(page.run("match.turn.phase"),"main");
  assert.equal(page.run("opponent.clock.length"),0);
  assert.equal(page.run("opponent.hand.length"),1);
  page.run(`
    opponent.back0.push(palette("085","tina"));
    opponent.level.push(palette("076","level1"),palette("082","level2"));
    opponent.stock.push(card("001","stock"));
    const attacker=palette("036","attacker");
    runRuleOperation(done=>autoRuleCounter(1,attacker,opponent.front0[0],done));
  `);
  assert.equal(page.run("opponent.hand.length"),1);
  assert.match(page.run('autoRuleLegalPlay(1,palette("097","event"),"main","event")'),/ティナ/);
});

test("桜乃のマーカーと記憶は桜乃だけの色条件を免除し、相手への移動制限はターン終了で切れる",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const sakuno=palette("083","support"),other=palette("088","other"),yuri=palette("092","yuri");
    opponent.back0.push(sakuno);
    opponent.level.push(palette("042","red"));
    opponent.stock.push(card("001","stock1"),card("001","stock2"));
    match.turn.player=1;
    match.turn.phase="main";
  `);
  assert.match(page.run('autoRuleLegalPlay(1,other,"main","character")'),/色/);
  page.run(`
    opponent.memory.push(palette("097","memory"));
    sakuno.markers=[{card:palette("076","shingo"),faceUp:true}];
  `);
  assert.equal(page.run('autoRuleLegalPlay(1,other,"main","character")'),"");
  assert.match(page.run('autoRuleLegalPlay(1,yuri,"main","character")'),/レベル/);
  page.run(`
    own.front0.push(yuri);
    const source=palette("086","source");
    opponent.front0.push(source);
    runRuleOperation(done=>botDispatch(source,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run("oshiCanMove(yuri)"),false);
  page.run("match.turn.number++");
  assert.equal(page.run("oshiCanMove(yuri)"),false);
  page.run("match.turn.number++");
  assert.equal(page.run("oshiCanMove(yuri)"),true);
});

test("コタローのチェンジは手札に戻り、真の姿の登場時効果も解決する",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const kotaro=palette("089","kotaro"),real=palette("095","real"),victim=card("001","victim");
    opponent.front0.push(kotaro);
    opponent.waiting.push(real);
    opponent.hand.push(palette("042","sana"),palette("076","shingo"),palette("083","sakuno"));
    opponent.stock.push(card("001","stock1"),card("001","stock2"));
    own.front0.push(victim);
    match.turn.player=1;
    setTurnPhase("climax");
  `);
  assert.equal(page.run('opponent.front0[0].uid'),"real");
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("own.front0.length"),0);
  assert.equal(page.run('own.deck.at(-1).uid'),"victim");
});

test("夕莉は悠真をマーカーにするとパワーとソウルを得てカード名も追加される",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const yuri=palette("092","yuri");
    opponent.front0.push(yuri);
    opponent.waiting.push(palette("021","yuma"));
    runRuleOperation(done=>botDispatch(yuri,"from_hand_to_stage",done,1));
  `);
  assert.equal(page.run("botStats(1,yuri).power"),10500);
  assert.equal(page.run("botStats(1,yuri).soul"),2);
  assert.ok(page.run('sfnNamed(yuri,"手錠で急接近 夕莉＆悠真")'));
  assert.ok(page.run('sfnNamed(yuri,"夕莉")'));
});

test("紗凪と桜乃の防御時能力は実際のバトル相手を強化し、桜乃はターン中に《嘘》を失う",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    own.front0.push(palette("036","attacker"));
    own.deck.push(card("001","trigger"));
    opponent.deck.push(card("001","damage"));
    opponent.front2.push(palette("054","miu"));
    opponent.back0.push(palette("062","sana"));
    const sakuno=palette("088","sakuno");
    opponent.back1.push(sakuno);
    opponent.hand.push(palette("070","door",true));
    opponent.front1.push(palette("042","ally"));
    const basePower=botStats(1,opponent.front2[0]).power;
    setTurnPhase("attack");
    autoRuleAttack(0,"front0","attacker","front");
  `);
  assert.ok(page.run('opponent.waiting.some(card=>card.uid==="sana")'));
  assert.equal(page.run("botStats(1,opponent.front2[0]).power-basePower"),5500);
  assert.equal(page.run('botEffectCard(sakuno).traits.includes("嘘")'),false);
});

test("別れの言葉 夕莉は悠真をコストに山札上を加え、自身が離れてもアンコール開始時に悠真を回収する",async()=>{
  const page=await launchPaletteCommon();
  page.run(`
    const yuri=palette("087","yuri"),yuma=palette("021","yuma");
    opponent.front0.push(yuri);
    opponent.back0.push(yuma);
    opponent.deck.push(palette("001","top"));
    match.turn.player=1;
    runRuleOperation(done=>botDispatch(yuri,"on_attack",done,1));
  `);
  assert.equal(page.run('opponent.hand.map(card=>card.uid).join()'),"top");
  page.run(`
    stellaMove(opponent,"front0",yuri,"waiting");
    runRuleOperation(done=>autoRuleDispatchBoard(1,"at_encore_start",done));
  `);
  assert.equal(page.run('opponent.hand.map(card=>card.uid).join()'),"top,yuma");
});

test("1人回しは双方がマリガンし、先攻とターン交代で操作盤面を切り替える",async()=>{
  const page=launch("",new Map(),null,101,null,true);
  await page.click("openBotDeckEditor");
  assert.equal(page.get("startSoloPractice").disabled,false);
  page.click("startSoloPractice");
  assert.equal(page.run("isSoloPractice()"),true);
  assert.equal(page.run("match.firstPlayer"),1);
  page.click("confirmMulligan");
  assert.equal(page.run("match.phase"),"mulligan");
  assert.equal(page.run("match.mulliganPlayer"),1);
  page.run("mulliganSelection.add(0)");
  page.click("confirmMulligan");
  assert.equal(page.run("match.phase"),"active");
  assert.equal(page.run("side"),1);
  assert.equal(page.run("players[1].waiting.length"),1);
  assert.equal(page.run("botCanStep()"),false);
  assert.equal(page.get("nextPhase").disabled,false);
  assert.deepEqual(page.get("boards").children.map(section=>section.dataset.player),["1","0"]);
  page.click("nextPhase");
  assert.equal(page.run("match.turn.phase"),"draw");
  assert.equal(page.run("players[1].hand.length"),6);
  page.click("nextPhase");
  assert.equal(page.run("match.turn.phase"),"clock");
  const before=page.run("players[1].hand.length");
  page.run('cardClick(1,"hand",0)');
  page.click("clockAction");
  assert.equal(page.run("match.turn.phase"),"main");
  assert.equal(page.run("players[1].clock.length"),1);
  assert.equal(page.run("players[1].hand.length"),before+1);
  const resumed=launch("",page.storage,null,101,null,true);
  await resumed.settle();
  assert.equal(resumed.run("side"),1);
  assert.equal(resumed.run("isSoloPractice()"),true);
  resumed.run('match.turn.phase="end"; finishEndTurn()');
  assert.equal(resumed.run("side"),0);
  assert.equal(resumed.run("match.turn.player"),0);
});

test("1人回しのプレイヤー2はプレイと起動能力を自分で選択できる",async()=>{
  const page=launch("",new Map(),null,101,null,true);
  await page.click("openBotDeckEditor");
  page.click("startSoloPractice");
  page.click("confirmMulligan");
  page.click("confirmMulligan");
  page.run(`
    const board=players[1], own=players[0];
    const card=(id,uid,cx=false)=>({id:"STS/W140-"+id,uid,cx,faceUp:true,orientation:0});
    for(const zone of zones)board[zone]=[];
    board.hand.push(card("008","brainstorm"),card("032","climax",true));
    board.stock.push(card("001","cost"));
    for(let i=0;i<6;i++)board.deck.push(card("001","deck-"+i));
    own.deck.push(card("001","extra"));
    setTurnPhase("main");
    cardClick(1,"hand",0);
    autoRulePlace(1,"brainstorm","back0");
  `);
  assert.equal(page.run('board.back0[0].uid'),"brainstorm");
  page.run('cardClick(1,"back0",0)');
  assert.equal(page.get("botAbility").hidden,false);
  page.click("botAbility");
  const choice=page.get("dialogBody").children.find(el=>el.textContent.includes("集中"));
  assert.ok(choice);
  choice.onclick();
  assert.equal(page.run("board.stock.length"),0);
  assert.equal(page.run("board.back0[0].orientation"),90);
  const confirm=page.get("dialogBody").children.find(el=>el.textContent==="確認して進む");
  if(confirm)confirm.onclick();
  page.run('board.clock.push({...card("008","color")}); setTurnPhase("climax"); cardClick(1,"hand",0)');
  assert.equal(page.run('board.cx.at(-1)?.uid'),"climax");
});

test("1人回しのプレイヤー2のカウンターとアンコールは手動で選び、終了後にターン側へ戻る",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("startSoloPractice");
  page.click("confirmMulligan");
  page.click("confirmMulligan");
  page.run(`
    const own=players[0], other=players[1];
    const card=(id,uid,cx=false)=>({id:"STS/W140-"+id,uid,cx,faceUp:true,orientation:0});
    for(const board of players)for(const zone of zones)board[zone]=[];
    own.front0.push(card("002","attacker"));
    other.front2.push(card("001","defender"));
    const backup={...card("001","backup"),id:"OS14/R14-012"};
    other.hand.push(backup);
    other.level.push(card("001","level1"),card("001","level2"));
    other.stock.push(card("001","stock"));
    for(const board of players)board.deck.push(card("001","deck"+players.indexOf(board)));
    setTurnPhase("attack");
    runRuleOperation(done=>autoRuleCounter(1,own.front0[0],other.front2[0],done));
  `);
  assert.equal(page.get("dialogTitle").textContent,"プレイヤー2・カウンター");
  assert.equal(page.run("other.hand.length"),1);
  ruleButton(page,"使わない");
  page.run('other.front2[0].orientation=180; encoreAction("enter")');
  assert.equal(page.run("side"),1);
  assert.equal(page.get("encoreAction").disabled,false);
  page.run('chooseEncoreCard(1,"front2",0)');
  page.run('resolveEncore("decline")');
  assert.equal(page.run("other.front2.length"),0);
  assert.equal(page.run("side"),0);
});

test("1人回しではプレイヤー2のアタック宣言とトリガーを手動で進められる",async()=>{
  const page=launch("",new Map(),null,101,null,true);
  await page.click("openBotDeckEditor");
  page.click("startSoloPractice");
  page.click("confirmMulligan");
  page.click("confirmMulligan");
  page.run(`
    var own=players[0], other=players[1];
    const card=(uid,id="002")=>({id:"STS/W140-"+id,uid,faceUp:true,orientation:0,cx:false});
    for(const board of players)for(const zone of zones)board[zone]=[];
    other.front0.push(card("p2-attacker"));
    for(let i=0;i<5;i++){own.deck.push(card("damage-"+i));other.deck.push(card("trigger-"+i))}
    setTurnPhase("attack");
    startAutoAttack(1,"front0",0);
  `);
  assert.match(page.get("dialogTitle").textContent,/アタックを宣言/);
  ruleButton(page,"ダイレクトアタック");
  assert.equal(page.get("dialogTitle").textContent,"プレイヤー2のトリガーチェック");
  ruleButton(page,"確認して進む");
  const next=page.get("dialogBody").children.find(el=>el.textContent==="確認して進む");
  if(page.get("dialog").open&&next)next.onclick();
  assert.equal(page.run("other.front0[0].orientation"),90);
  assert.equal(page.run("other.stock.length"),1);
  assert.ok(page.run("own.clock.length")>0);
  assert.equal(page.run("side"),1);
});

test("超かぐや姫！の通常版・箔押しを選び、CX8枚のデッキを手動対戦で使える",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("editNewDeck");
  page.get("builderTitleFilter").value="CPK";
  page.get("builderTitleFilter").onchange();
  const rows=page.get("botDeckCardRows").children;
  assert.equal(rows.length,73);
  const rowFor=name=>rows.find(row=>row.children[0].textContent===name);
  const cx=rowFor("プロゲーマーの実力");
  const editions=cx.children[0].children.find(child=>child.value==="CPK/WE53-69");
  editions.value="CPK/WE53-69PRRA";
  editions.onchange();
  for(let i=0;i<8;i++)cx.children[1].children[2].onclick();
  assert.equal(cx.children[1].children[1].textContent,"8");
  assert.equal(cx.children[1].children[2].disabled,true);
  editions.value="CPK/WE53-69PRRB";
  editions.onchange();
  assert.equal(cx.children[1].children[2].disabled,true);
  assert.ok(rows.every(row=>!row.children[0].children[0].textContent.includes("手動対戦用")));
  const characters=rows.filter(row=>row.children[0].children[0].textContent.includes("Lv")).slice(0,11);
  assert.equal(characters.length,11);
  for(const [i,row] of characters.entries())for(let j=0;j<(i===10?2:4);j++)row.children[1].children[2].onclick();
  page.get("builtOnlineDeckName").value="超かぐや姫！";
  page.get("builtOnlineDeckName").oninput();
  assert.equal(page.get("saveBuiltOnlineDeck").disabled,false);
  page.click("saveBuiltOnlineDeck");
  const [saved]=JSON.parse(page.storage.get(libraryKey));
  assert.equal(saved.deck.list.find(c=>c.card_number==="CPK/WE53-69PRRA").num,8);
  page.click("closeBotDeckEditor");
  assert.equal(page.get("manualTitleMatchActions").hidden,false);
  assert.equal(page.get("startBattle").disabled,true);
  for(const id of ["manualDeck1","manualDeck2"]){
    const select=page.get(id);
    select.value=saved.id;
    select.onchange();
  }
  assert.equal(page.get("startBattle").disabled,false);
  page.click("startBattle");
  page.click("confirmMulligan");
  page.click("confirmMulligan");
  assert.equal(page.run("match.phase"),"active");
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
  const restored=launch("",page.storage,null,100,null,true);
  assert.equal(restored.run("match.phase"),"active");
});

async function launchCpkEffects(){
  const page=await launchStellaAbility();
  page.run(`
    const cpk=(number,uid,cx=false)=>({...card("001",uid,cx),id:"CPK/WE53-"+number});
    own.deck.push(cpk("08","reserve"));
    opponent.deck.push(cpk("08","rival-reserve"));
  `);
  return page;
}

test("超かぐや姫！のブースターCX7種と連動13キャラは各版で同じ能力を使う",async()=>{
  const page=await launchCpkEffects();
  for(const n of ["30","31","32","33","68","69","70"]){
    assert.equal(page.run(`botDefinition(cpk("${n}","cx",true)).catalogOnly`),undefined);
  }
  for(const n of ["07","09","14","16","23","25","27","28","50","54","62","64","65"]){
    assert.ok(page.run(`botDefinition(cpk("${n}","source")).effects.every(effect=>effect.implementationStatus==="implemented")`));
  }
  page.run(`
    const ally=cpk("50","cpk-ally");
    own.front0.push(ally);
    own.cx.push(cpk("68PRRD","cx",true));
  `);
  assert.equal(page.run("botStats(0,ally).power"),page.run("botDefinition(ally).stats.power+1000"));
  assert.equal(page.run("botStats(0,ally).soul"),page.run("botDefinition(ally).stats.soul+1"));
});

test("超かぐや姫！のプロゲーマーの実力は引くか選び、対応特徴の2枚までにソウルを与える",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const one=cpk("50","one"),two=cpk("16","two"),outside=card("001","outside");
    own.front0.push(one);own.front1.push(two);own.back0.push(outside);
    own.hand.push(cpk("69PRRA","draw",true));
    own.deck.push(cpk("08","top"));
    own.level.push(cpk("65","blue"));
    setTurnPhase("climax");
    autoRuleResolvePlay(0,0,"cx",()=>{});
  `);
  ruleButton(page,"0枚");
  ruleButton(page,"1．\"歌\"で繋がる少女たち 彩葉");
  const second=page.get("dialogBody").children.find(el=>el.textContent.includes("トップライバー ヤチヨ"));
  assert.ok(second);second.onclick();
  assert.equal(page.run("own.hand.length"),0);
  assert.equal(page.run("one.turnSoulBonus"),1);
  assert.equal(page.run("two.turnSoulBonus"),1);
  assert.equal(page.run("outside.turnSoulBonus"),undefined);
});

test("超かぐや姫！の8000年の旅路はレベル置場と表向きの思い出を要求し、彩葉を早出しして連動する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const iroha=cpk("64","iroha"),journey=cpk("37","journey");
    opponent.level.push(journey,cpk("08","farewell-level"));
    opponent.memory.push({...cpk("08","farewell-memory"),faceUp:false});
    opponent.front0.push(iroha);
    opponent.waiting.push(cpk("28","kaguya"));
    opponent.clock.push(cpk("37","clocked"));
    opponent.hand.push(cpk("70PRR","happy",true));
  `);
  assert.equal(page.run("autoRuleHandLevel(1,iroha,botDefinition(iroha))"),3);
  page.run("opponent.memory[0].faceUp=true");
  assert.ok(page.run("cpkExperience(1)>=8000"));
  assert.equal(page.run("stellaLevel(journey)"),8000+page.run("botDefinition(journey).stats.level"));
  assert.equal(page.run("autoRuleHandLevel(1,iroha,botDefinition(iroha))"),2);
  page.run('match.turn.player=1;setTurnPhase("climax");autoRuleResolvePlay(1,0,"cx",()=>{})');
  assert.equal(page.run('opponent.front1[0]?.uid'),"kaguya");
  assert.equal(page.run('opponent.stock[0]?.uid'),"clocked");
});

test("超かぐや姫！のヤチヨは対応CXで得たキャンセル後のストックをターンに一度だけ使う",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const yachiyo=cpk("16PRR","yachiyo");
    opponent.front0.push(yachiyo);
    opponent.waiting.push(cpk("14","usable"),cpk("08","spare"));
    opponent.deck.push(...Array.from({length:5},(_,i)=>cpk("08","extra-"+i)));
    opponent.cx.push(cpk("30PRR","sea",true));
    botDispatch(yachiyo,"on_attack",()=>{},1);
  `);
  assert.equal(page.run('sfnActive(yachiyo,"cpkYachiyoCancel")'),true);
  page.run("cpkYachiyoCancel(0,yachiyo,{cancelled:false},()=>{})");
  assert.equal(page.run("opponent.stock.length"),0);
  page.run("cpkYachiyoCancel(0,yachiyo,{cancelled:true},()=>{});cpkYachiyoCancel(0,yachiyo,{cancelled:true},()=>{})");
  assert.equal(page.run("opponent.stock.length"),1);
});

test("超かぐや姫！のチェンジはCXフェイズに登場時回復を行い、終了時に元のキャラへ戻る",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const original=cpk("26","original"),finisher=cpk("25","finisher");
    opponent.front0.push(original);
    opponent.waiting.push(finisher);
    opponent.clock.push(cpk("14","bottom"),cpk("08","top"));
    match.turn.player=1;
    setTurnPhase("climax");
  `);
  assert.equal(page.run('opponent.front0[0].uid'),"finisher");
  assert.equal(page.run('finisher.markers[0].card.uid'),"original");
  assert.equal(page.run('opponent.clock[0].uid'),"top");
  page.run('autoRuleDispatchBoard(1,"at_turn_end",()=>{})');
  assert.equal(page.run('opponent.front0[0].uid'),"original");
  assert.equal(page.run('original.markers[0].card.uid'),"finisher");
  assert.equal(page.run('opponent.waiting.some(card=>card.uid==="original"||card.uid==="finisher")'),false);
});

test("超かぐや姫！の初めての世界は対応CXを1枚使い、3枚選んだ時は1枚をストックの下に置く",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const kaguya=cpk("23","kaguya");
    opponent.front0.push(kaguya);
    opponent.front1.push(cpk("61","iroha"));
    opponent.cx.push(cpk("31PRR","login",true));
    opponent.waiting.push(cpk("08","one"),cpk("14","two"),cpk("16","three"));
    opponent.stock.push(cpk("08","old-stock"));
    botDispatch(kaguya,"on_attack_end",()=>{},1);
  `);
  assert.equal(page.run("opponent.cx.length"),0);
  assert.equal(page.run("opponent.hand.length"),2);
  assert.equal(page.run('opponent.stock[1].uid'),"old-stock");
  assert.ok(page.run('opponent.waiting.some(c=>c.uid==="login")'));
  assert.equal(page.run('botTriggeredActions(1,kaguya,"on_attack_end").length'),0);
});

test("超かぐや姫！のツクヨミはレベル置場に残り、マーカーを持つVRのリバースで経験を1回使う",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const vr=cpk("25","vr"),event=cpk("67","event"),enemy=card("001","enemy");
    opponent.front0.push(vr);
    opponent.hand.push(event);
    opponent.waiting.push(cpk("08","recover"));
    opponent.stock.push(cpk("08","pay"));
    opponent.level.push(cpk("65","old-level"));
    own.front2.push(enemy);
    opponent.deck.push(cpk("64","reward"));
    match.turn.player=1;
    setTurnPhase("main");
    const def=botDefinition(event);
    autoRuleResolveEvent(1,0,def,autoRuleEventEffect(def),()=>{});
  `);
  assert.equal(page.run("opponent.level.map(c=>c.uid).join()"),"event");
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"recover");
  assert.equal(page.run("cpkExperienceReversals(1,vr).length"),0);
  page.run(`
    vr.markers=[{card:cpk("08","marker"),faceUp:true}];
    enemy.orientation=180;
    autoRuleResolveReversals([{owner:1,source:vr,target:enemy,slot:"front2",sourceSlot:"front0"}],()=>{});
  `);
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"recover,reward");
  assert.equal(page.run("cpkExperienceReversals(1,vr).length"),0);
});

for(const numbers of [["07","08","09","14","16","23","25","26","27","28","37"],["19","20","21","22","24","56","57","58","59","60","63","66"]]){
test("超かぐや姫！の"+numbers.length+"種とCXで組んだデッキを両席に読み込んで1人回しを開始できる",async()=>{
  const list=numbers.map((number,index)=>({card_number:"CPK/WE53-"+number,num:index<9?4:(numbers.length===11?3:2),cx:false}));
  list.push({card_number:"CPK/WE53-69PRRA",num:8,cx:true});
  const saved={id:"cpk-solo",deck:{title:"超かぐや姫！",list}};
  const page=launch("",new Map([[libraryKey,JSON.stringify([saved])]]),null,101,null,true);
  await page.click("openBotDeckEditor");
  for(const tab of ["editOwnBotDeck","editOpponentBotDeck"]){
    page.click(tab);
    const select=page.get("loadBuilderDeck");
    select.value=saved.id;
    select.onchange();
    page.click("applyBuilderDeck");
  }
  assert.equal(page.get("startSoloPractice").disabled,false);
  page.click("startSoloPractice");
  assert.equal(page.run("isSoloPractice()"),true);
  page.click("confirmMulligan");
  page.click("confirmMulligan");
  assert.equal(page.run("match.phase"),"active");
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

}

test("超かぐや姫！のレベル0はPR込みで全28種を自動処理し、集中は空振りで公開したCXでもスタンドする",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const zeroCards=botCatalog.cards.filter(c=>c.cardNumber.startsWith("CPK/")&&c.stats.level===0);
    const avatar=cpk("41","avatar");
    opponent.back0.push(avatar);
    opponent.stock.push(cpk("08","cost"));
    opponent.deck.push(cpk("69","cx",true),...Array.from({length:4},(_,i)=>cpk("11","miss"+i)));
    const focus=botDefinition(avatar).effects.find(e=>e.brainstorm).brainstorm;
    resolveBrainstorm(1,avatar,focus,()=>{});
  `);
  assert.equal(page.run("zeroCards.length"),28);
  assert.ok(page.run("zeroCards.every(c=>!c.catalogOnly&&c.effects.length)"));
  assert.equal(page.run("avatar.orientation"),0);
  assert.equal(page.run("opponent.deck.at(-1).uid"),"cx");
  assert.equal(page.run("opponent.waiting.length"),5);
});

test("超かぐや姫！のちびヤチヨは42枚採用でき、他の同名だけ数え相手に2ストックアンコールを与える",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const chibi=cpk("11","first");
    own.front0.push(chibi);
    own.back1.push(cpk("11PRR","second"));
    opponent.front2.push(cpk("46","enemy"));
  `);
  assert.equal(page.run("botStats(0,chibi).power-botDefinition(chibi).stats.power"),1500);
  assert.equal(page.run("autoRuleStockEncoreCost(1,opponent.front2[0])"),2);
  assert.equal(page.run("autoRuleStockEncoreCost(0,chibi)"),3);
  page.get("deckText").value="CPK/WE53-11 × 42\nCPK/WE53-69 × 8";
  await page.click("parseDeckText");
  assert.equal(page.get("applyDeck").disabled,false);
});

test("超かぐや姫！の遊びの誘いはPR彩葉でも相方を呼び、山札からの登場では再誘発しない",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const iroha=cpk("P02S","iroha");
    opponent.front0.push(iroha);
    opponent.deck.push(cpk("03","kaguya"));
    opponent.hand.push(cpk("11","cost"),cpk("08","keep"));
    opponent.stock.push(cpk("11","stock"));
    botStageEntry(1,iroha,"hand",()=>{});
    let checks=1;
    botDispatch(iroha,"on_attack",()=>{},1,{setTriggerChecks:n=>{checks=n}});
    botDispatch(opponent.front1[0],"on_attack",()=>{},1);
  `);
  assert.equal(page.run("opponent.hand.length"),1);
  assert.equal(page.run("checks"),2);
  assert.equal(page.run("iroha.turnPowerBonus"),4000);
  assert.equal(page.run("opponent.front1[0].turnSoulBonus"),1);
});

test("超かぐや姫！の第1ターン回収は先攻と後攻の各初ターンだけ",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    match.turn.player=1;
    for(const n of [1,2,3]){
      match.firstPlayer=n===2?0:1;
      match.turn.number=n;
      opponent.waiting.push(cpk("10","first"+n));
      cpkFirstTurn();
    }
  `);
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"first1,first2");
  assert.equal(page.run("opponent.waiting[0].uid"),"first3");
});

test("超かぐや姫！の通じ合う想いは移動・思い出・手札戻しを当該ターンだけ禁止する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const target=cpk("08","target");
    own.front0.push(target);
    cpkActions["cpk-44-lock"](1,cpk("44","lock"),()=>{});
  `);
  for(const zone of ["back0","hand","memory"])assert.equal(page.run('stellaMove(own,"front0",target,"'+zone+'")'),null);
  assert.equal(page.run('own.front0.length'),1);
  page.run('match.turn.number++;stellaMove(own,"front0",target,"hand")');
  assert.equal(page.run('own.hand[0].uid'),"target");
});

test("超かぐや姫！の芦花は自分のバトル中に受けたダメージがキャンセルされた時だけストックへ移動する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const roka=cpk("42","roka"),attacker=cpk("01","attacker");
    own.front0.push(attacker);
    opponent.front2.push(roka);
    autoRuleFrontBattle={0:{slot:"front0",uid:"attacker"},1:{slot:"front2",uid:"roka"}};
    oshiRrDamageCancel(1,attacker,{cancelled:false},()=>{});
  `);
  assert.equal(page.run("opponent.stock.length"),0);
  page.run('oshiRrDamageCancel(1,attacker,{cancelled:true},()=>{})');
  assert.equal(page.run("opponent.stock[0].uid"),"roka");
});

test("超かぐや姫！の破天荒なお姫様は起動で手札から同じ枠へ登場させ、その登場時能力まで処理する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const princess=cpk("01","princess"),partner=cpk("03","partner");
    opponent.front2.push(princess);
    opponent.stock.push(cpk("08","stock"));
    opponent.hand.push(partner,cpk("11","discard"));
    opponent.deck.push(cpk("40","iroha"));
    match.turn.player=1;
    match.turn.phase="main";
    cpkActions["cpk-01-replace"](1,princess,()=>{});
  `);
  assert.equal(page.run("opponent.front2[0].uid"),"partner");
  assert.equal(page.run("opponent.front0[0].uid"),"iroha");
  assert.equal(page.run("opponent.stock.length+opponent.hand.length"),0);
});

test("超かぐや姫！の雷はドローCXの時だけ青のキャラに2回トリガーを付与する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const rai=cpk("47","rai"),blue=cpk("50","blue");
    opponent.front0.push(blue);
    opponent.back0.push(rai);
    opponent.stock.push(cpk("11","cost"));
    let checks=1;
    botDispatch(rai,"own_cx_placed",()=>{},1,{placedCx:cpk("68","gate",true)});
  `);
  assert.equal(page.run("blue.turnPowerBonus"),undefined);
  page.run(`
    botDispatch(rai,"own_cx_placed",()=>{},1,{placedCx:cpk("69PRRA","draw",true)});
    botDispatch(blue,"on_attack",()=>{},1,{setTriggerChecks:n=>{checks=n}});
  `);
  assert.equal(page.run("blue.turnPowerBonus"),1000);
  assert.equal(page.run("checks"),2);
  assert.equal(page.run("opponent.stock.length"),0);
});

test("超かぐや姫！のレベル1全16種が使用可能で、アクシデントから送別の言葉へつながる",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const levelOne=botCatalog.cards.filter(c=>c.cardNumber.startsWith("CPK/")&&c.stats.level===1);
    const accident=cpk("06","accident"),farewell=cpk("18","farewell"),singer=cpk("13","singer");
    opponent.back0.push(accident);
    opponent.front0.push(singer);
    opponent.level.push(cpk("11","lv"));
    opponent.waiting.push(farewell);
    opponent.stock.push(cpk("11","cost"));
    cpkActions["cpk-06-replace"](1,accident,()=>{});
  `);
  assert.equal(page.run("levelOne.length"),16);
  assert.ok(page.run("levelOne.every(c=>!c.catalogOnly&&!c.manualDeckOnly&&c.effects.length)"));
  assert.ok(page.run("opponent.back0[0]===farewell&&autoRuleBuff(1,singer).power===500"));
  page.run(`
    match.turn.player=1;
    const blocker=cpk("11","blocker");
    own.front1.push(blocker);
    opponent.waiting.unshift(cpk("08","recover"));
    botDispatch(farewell,"at_encore_start",()=>{},1);
  `);
  assert.equal(page.run("opponent.hand.length"),0);
  page.run('blocker.orientation=180;botDispatch(farewell,"at_encore_start",()=>{},1)');
  assert.equal(page.run("opponent.hand.length"),1);
  page.run(`
    opponent.hand.push(cpk("24","next"));
    opponent.level.push(cpk("11","lv2"));
    opponent.stock.push(cpk("11","cost2"));
    cpkActions["cpk-18-replace"](1,farewell,()=>{});
  `);
  assert.equal(page.run("opponent.back0[0].uid"),"next");
});

test("超かぐや姫！の天才歌姫と夏休みの予定は他2枚で手札アンコールを得て前列のマーカーだけを数える",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const singer=cpk("13","singer"),summer=cpk("55","summer"),rear=cpk("18","rear");
    opponent.front0.push(singer);
    opponent.front1.push(summer);
    opponent.hand.push(cpk("08","cost"));
  `);
  assert.equal(page.run("autoRuleHandEncoreCards(1,singer).length"),0);
  page.run(`
    opponent.back1.push(rear);
    singer.markers=[{card:cpk("11","m")}];
    rear.markers=[{card:cpk("11","m2")}];
    botDispatch(singer,"on_attack",()=>{},1);
    botDispatch(summer,"own_cx_placed",()=>{},1,{placedCx:cpk("68","cx",true)});
  `);
  assert.equal(page.run("autoRuleHandEncoreCards(1,summer).length"),1);
  assert.equal(page.run("cpkPower(1,singer)"),5500);
  assert.equal(page.run("cpkPower(1,summer)"),3500);
  assert.equal(page.run("summer.turnPowerBonus"),7000);
  assert.equal(page.run("summer.turnSoulBonus"),1);
});

test("超かぐや姫！のパンケーキは相手前列を弱体化しフロントされた仲間を手札に戻す",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const cake=cpk("12","cake"),defender=cpk("55","defender"),attacker=cpk("13","attacker");
    own.front0.push(attacker);
    own.back0.push(cpk("11","support1"));own.back1.push(cpk("11","support2"));
    opponent.back1.push(cake);
    opponent.front2.push(defender);
    opponent.stock.push(cpk("11","stock"));
    opponent.deck.push(cpk("67","event"));
    botStageEntry(1,cake,"hand",()=>{});
    botDispatch(cake,"palette_other_front",()=>{},1,{defender,defending:()=>opponent.front2[0]});
  `);
  assert.equal(page.run("attacker.turnPowerBonus"),-4500);
  assert.ok(page.run("own.front0.includes(attacker)"));
  page.run('botMove(own,"back1",0,"waiting");autoRuleResolveWaiting(()=>{})');
  assert.ok(page.run("own.waiting.includes(attacker)"));
  assert.equal(page.run("opponent.deck.at(-1).uid"),"event");
  assert.ok(page.run("opponent.hand.includes(defender)&&opponent.waiting.includes(cake)&&!opponent.stock.length"));
});

test("超かぐや姫！のお助けヤチヨは助太刀2000の使用後に3枚削る",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const defender=cpk("13","defender"),attacker=cpk("55","attacker");
    own.front1.push(attacker);
    opponent.front1.push(defender);
    opponent.level.push(cpk("11","level"));
    opponent.hand.push(cpk("17","backup"));
    opponent.stock.push(cpk("11","stock"));
    opponent.deck.push(...[1,2,3].map(n=>cpk("11","mill"+n)));
    autoRuleCounter(1,attacker,defender,()=>{});
  `);
  assert.equal(page.run("defender.turnPowerBonus"),2000);
  assert.equal(page.run("opponent.deck.length"),1);
  assert.equal(page.run("opponent.waiting.length"),5);
});

test("超かぐや姫！の苦労人はコスト0を山札下に送り、起動で相手2人をスタンドして入れ替える",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const iroha=cpk("48","iroha"),first=cpk("13","first"),second=cpk("55","second");
    own.front0.push(cpk("11","zero"));
    opponent.front2.push(iroha);
    botDispatch(iroha,"on_self_reverse",()=>{},1,{opposingUid:"zero"});
    first.orientation=180;second.orientation=90;
    own.front0.push(first);own.front1.push(second);
    opponent.hand.push(cpk("11","cost"));
    cpkActions["cpk-48-move"](1,iroha,()=>{});
  `);
  assert.equal(page.run("own.deck[0].uid"),"zero");
  assert.ok(page.run("own.front0[0]===second&&own.front1[0]===first&&!first.orientation&&!second.orientation"));
  assert.ok(page.run("opponent.deck[0]===iroha&&opponent.waiting[0].uid==='cost'"));
});

test("超かぐや姫！の真実はCXトリガー能力を重複付与し、コストを払うたびにストックを補充する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const mami=cpk("49","mami"),ally=cpk("53","ally");
    opponent.front0.push(mami);opponent.front1.push(ally);
    opponent.stock.push(cpk("11","cost"));
    opponent.deck.push(cpk("11","second"),cpk("11","first"));
    botDispatch(mami,"on_attack",()=>{},1);
    cpkActions["cpk-49-grant"](1,cpk("49","another"),()=>{});
    botResolveAttackTrigger(1,cpk("68","cx",true),()=>ally,()=>{},[]);
  `);
  assert.equal(page.run("mami.turnPowerBonus"),7000);
  assert.equal(page.run("opponent.stock.map(c=>c.uid).join()"),"cost,second");
  assert.equal(page.run("opponent.waiting.map(c=>c.uid).join()"),"cx,first");
});

test("超かぐや姫！のインフルエンサーは3枚まで帝を回収し、選択耐性はターン終了で切れる",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const influencer=cpk("51","source"),mikado=cpk("65","target");
    opponent.front0.push(mikado);opponent.back0.push(influencer);
    for(let i=0;i<4;i++){
      opponent.hand.push(cpk("11","cost"+i));
      opponent.waiting.push(cpk("65","mikado"+i));
    }
    botStageEntry(1,influencer,"hand",()=>{});
    cpkActions["cpk-51-protect"](1,influencer,()=>{});
  `);
  assert.equal(page.run('opponent.hand.filter(card=>cpkIs(card,"65")).length'),3);
  assert.equal(page.run("mikado.turnPowerBonus"),3500);
  assert.equal(page.run("stellaCanTarget(mikado)"),false);
  page.run("match.turn.number++");
  assert.equal(page.run("stellaCanTarget(mikado)"),true);
});

test("超かぐや姫！のライバー活動は相手の後列も数え、登場時と退場時にレベル3を捨てて回収する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const live=cpk("15","live");
    own.front1.push(cpk("13","first"));own.back1.push(cpk("18","second"));
    opponent.front1.push(live);
    opponent.hand.push(cpk("11","low"),cpk("25","high1"),cpk("25","high2"));
    opponent.waiting.push(cpk("11","recover"));
    botStageEntry(1,live,"hand",()=>{});
  `);
  assert.equal(page.run("live.turnPowerBonus"),2000);
  assert.ok(page.run("opponent.hand.some(c=>c.uid==='low')&&!opponent.hand.some(c=>c.uid==='high1')"));
  page.run('stellaMove(opponent,"front1",live,"waiting");autoRuleResolveWaiting(()=>{})');
  assert.ok(page.run("opponent.hand.some(c=>c.uid==='low')&&!opponent.hand.some(c=>c.uid==='high2')"));
});

test("超かぐや姫！のライバーとしての矜持はドローCXでのみ他のキャラをレストして5枚見る",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    match.turn.player=1;
    const emperor=cpk("53","source"),other=cpk("11","other");
    opponent.front0.push(emperor);opponent.back0.push(other);
    opponent.cx.push(cpk("68","gate",true));
    opponent.deck.push(...[1,2,3,4,5].map(n=>cpk("11","look"+n)));
    botDispatch(emperor,"on_battle_opponent_reverse",()=>{},1);
  `);
  assert.equal(page.run("other.orientation"),0);
  assert.equal(page.run("cpkPower(1,emperor)"),3000);
  page.run('opponent.cx[0]=cpk("69","draw",true);botDispatch(emperor,"on_battle_opponent_reverse",()=>{},1)');
  assert.equal(page.run("other.orientation"),90);
  assert.equal(page.run("opponent.deck.length"),1);
  assert.equal(page.run("opponent.hand.length"),1);
  assert.equal(page.run("opponent.waiting.length"),4);
});

test("超かぐや姫！全73種・全168番号が使用可能で、専用タイミングの3件以外は共通の自動能力処理に登録される",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const allCpk=botCatalog.cards.filter(c=>c.cardNumber.startsWith("CPK/"));
    const allPrints=allCpk.flatMap(c=>c.variants??[c.cardNumber]);
  `);
  assert.equal(page.run("allCpk.length"),73);
  assert.equal(page.run("allPrints.length"),168);
  assert.ok(page.run("allPrints.every(id=>{const c=botDefinition({id});return c&&!c.catalogOnly&&!c.manualDeckOnly&&c.effects?.length})"));
  assert.equal(page.run('allCpk.flatMap(c=>c.effects).filter(e=>e.type==="auto"&&!cpkActions[e.id]&&!e.steps).map(e=>e.id).sort().join()'),"cpk-10-first,cpk-42-cancel,cpk-67-experience");
});

test("超かぐや姫！のチェンジ3組は控え室とマーカーから登場でき、終了時にスタンドで戻る",async()=>{
  const page=await launchCpkEffects();
  for(const [from,to] of [["22","20"],["57","56"],["52","50"]]){
    page.run(`
      opponent.front0=[cpk("${from}","base")];
      opponent.waiting=[cpk("${to}","next")];
      match.turn.player=1;
    `);
    for(let cycle=0;cycle<2;cycle++){
      page.run('autoRuleDispatchBoard(1,"at_climax_start",()=>{})');
      assert.equal(page.run("opponent.front0[0].uid"),"next");
      assert.equal(page.run("opponent.front0[0].orientation"),0);
      assert.ok(page.run("opponent.front0[0].markers[0].faceUp&&opponent.front0[0].markers[0].card.uid==='base'"));
      page.run('opponent.front0[0].orientation=90;autoRuleDispatchBoard(1,"at_turn_end",()=>{});match.turn.number+=2');
      assert.equal(page.run("opponent.front0[0].uid"),"base");
      assert.equal(page.run("opponent.front0[0].orientation"),0);
      assert.equal(page.run("opponent.front0[0].markers[0].card.uid"),"next");
      assert.equal(page.run("opponent.waiting.length"),0);
    }
  }
});

test("超かぐや姫！の新たな人生は経験8000で助太刀使用後にレベルを下げ自身をストック下へ置く",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const defender=cpk("56","def"),attacker=cpk("20","atk");
    opponent.front0.push(defender);own.front2.push(attacker);
    opponent.level.push(cpk("37","level"),cpk("08","level2"));
    opponent.memory.push(cpk("08","memory"));
    opponent.hand.push(cpk("19","backup"));
    opponent.stock.push(cpk("11","kept"),cpk("11","cost"));
    autoRuleCounter(1,attacker,defender,()=>{});
  `);
  assert.equal(page.run("defender.turnPowerBonus"),2500);
  assert.equal(page.run("stellaLevel(defender)"),1);
  assert.equal(page.run("opponent.stock.map(c=>c.uid).join()"),"backup,kept");
  assert.equal(page.run("opponent.stock[0].faceUp"),false);
});

test("超かぐや姫！の本格料理は相手ストックを同枚数に戻し、打倒黒鬼はCXがある時だけ山札上へ送る",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const cook=cpk("22","cook"),attack=cpk("20","attack"),target=cpk("11","target");
    opponent.stock.push(cpk("11","pay"));opponent.hand.push(cpk("11","discard"));
    own.stock.push(cpk("11","s1"),cpk("11","s2"));
    own.front1.push(target);own.back0.push(cpk("11","rear"));
    botStageEntry(1,cook,"hand",()=>{});
    botDispatch(attack,"on_attack",()=>{},1);
    botDispatch(attack,"on_battle_opponent_reverse",()=>{},1,{opposingUid:"target"});
  `);
  assert.equal(page.run("own.stock.length"),2);
  assert.equal(page.run("own.deck.length"),1);
  assert.equal(page.run("opponent.waiting.length"),2);
  assert.equal(page.run("attack.turnPowerBonus"),4000);
  assert.ok(page.run("own.front1.includes(target)"));
  page.run('opponent.cx.push(cpk("69","cx",true));botDispatch(attack,"on_battle_opponent_reverse",()=>{},1,{opposingUid:"target"})');
  assert.equal(page.run("own.deck.at(-1).uid"),"target");
});

test("超かぐや姫！の触れられない現実は対象の助太刀を封じ、相手が選んだクロックと同じ位置で交換する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const source=cpk("21","source"),target=cpk("56","target");
    own.front0.push(source);opponent.front2.push(target);
    opponent.stock.push(cpk("11","cost"));opponent.hand.push(cpk("17","backup"));
    opponent.level.push(cpk("11","level"));
    opponent.clock.push(cpk("11","low"),cpk("56","high"));
    own.stock.push(cpk("11","owncost"));
    botStageEntry(0,source,"hand",()=>{});
  `);
  ruleButton(page,"1．ライブの余興 彩葉");
  page.run('autoRuleCounter(1,source,target,()=>{});cpkActions["cpk-21-swap"](0,source,()=>{})');
  assert.equal(page.run("opponent.hand.length"),1);
  ruleButton(page,"1．ライブの余興 彩葉");
  assert.equal(page.run("opponent.clock.map(c=>c.uid).join()"),"target,high");
  assert.equal(page.run("opponent.front2[0].uid"),"low");
  assert.ok(page.run("own.waiting.includes(source)&&!own.stock.length"));
});

test("超かぐや姫！の歌で繋がるヤチヨは4枚で早出しし、下から回復してイベントを手札交換する",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    match.turn.player=1;
    const singer=cpk("24","singer");
    for(const slot of ["front0","front1","front2"])opponent[slot].push(cpk("20",slot));
    opponent.hand.push(cpk("11","discard"),singer);
  `);
  assert.equal(page.run("autoRuleHandLevel(1,singer,botDefinition(singer))"),3);
  page.run('opponent.back0.push(cpk("18","farewell"))');
  assert.equal(page.run("autoRuleHandLevel(1,singer,botDefinition(singer))"),2);
  page.run(`
    opponent.clock.push(cpk("11","bottom"),cpk("11","top"));
    opponent.deck.push(cpk("11","miss"),cpk("67","event"),cpk("11","miss2"));
    opponent.level.push(cpk("11","lv"),cpk("11","lv2"));
    opponent.stock.push(cpk("11","cost"));
    cpkActions["cpk-18-replace"](1,opponent.back0[0],()=>{});
  `);
  assert.equal(page.run("opponent.hand.map(c=>c.uid).join()"),"event");
  assert.equal(page.run("opponent.clock.map(c=>c.uid).join()"),"top");
  assert.equal(page.run("cpkPower(1,opponent.front0[0])"),2000);
  assert.equal(page.run("cpkPower(1,singer)"),0);
  page.run("match.turn.player=0");
  assert.equal(page.run("cpkPower(1,opponent.front0[0])"),0);
});

test("超かぐや姫！のライブの余興は山札下4枚のCX2枚で2ダメージ、未知との遭遇は早出しだけを山札下へ送る",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    match.turn.player=1;
    const live=cpk("56","live"),encounter=cpk("57","encounter");
    opponent.front0.push(live);opponent.front1.push(encounter);
    opponent.stock.push(cpk("11","stock"));opponent.hand.push(cpk("11","discard"));
    own.deck.unshift(cpk("69","cx1",true),cpk("11","x"),cpk("68","cx2",true),cpk("11","y"));
    own.deck.push(cpk("11","hit2"),cpk("11","hit1"));
    botDispatch(live,"on_battle_opponent_reverse",()=>{},1);
    own.level.push(cpk("11","lv"));
    own.front0.push(cpk("13","ordinary"));own.front1.push(cpk("20","early"));
    botDispatch(encounter,"on_self_reverse",()=>{},1,{opposingUid:"ordinary"});
    botDispatch(encounter,"on_self_reverse",()=>{},1,{opposingUid:"early"});
  `);
  assert.equal(page.run("cpkPower(1,live)"),5000);
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"cx1,x,cx2,y");
  assert.equal(page.run("own.clock.map(c=>c.uid).join()"),"hit1,hit2");
  assert.equal(page.run("own.front0[0].uid"),"ordinary");
  assert.equal(page.run("own.deck[0].uid"),"early");
});

test("超かぐや姫！の連射狙撃は青単で3点がキャンセルされても後列の起動だけを次の相手ターンまで封じる",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const sniper=cpk("58","sniper"),rear=cpk("41","rear"),front=cpk("41","front");
    match.turn.player=1;
    opponent.front0.push(sniper);opponent.front1.push(cpk("53","ally"));opponent.back0.push(cpk("11","red"));
    opponent.stock.push(cpk("11","s1"),cpk("11","s2"));
    opponent.hand.push(...[1,2,3].map(n=>cpk("11","cost"+n)));
    own.deck.push(cpk("69","cancel",true));
    own.back0.push(rear);own.front0.push(front);own.stock.push(cpk("11","stock"));
    botDispatch(sniper,"own_cx_placed",()=>{},1,{placedCx:cpk("69","draw",true)});
    botDispatch(sniper,"at_encore_start",()=>{},1);
  `);
  assert.equal(page.run("sniper.turnPowerBonus"),3000);
  assert.equal(page.run("opponent.front1[0].turnPowerBonus"),3000);
  assert.equal(page.run("opponent.stock.length"),2);
  page.run(`
    opponent.back0.pop();
    botDispatch(sniper,"at_encore_start",()=>{},1);
    match.turn.number++;match.turn.player=0;match.turn.phase="main";
    stellaMove(own,"back0",rear,"front1");
  `);
  assert.equal(page.run("opponent.stock.length+opponent.hand.length"),0);
  assert.equal(page.run("own.waiting.at(-1).uid"),"cancel");
  assert.equal(page.run("botDefinitionForAbilities(rear,0).length"),0);
  assert.ok(page.run("botDefinitionForAbilities(front,0).length>0"));
  page.run("match.turn.number++");
  assert.ok(page.run("botDefinitionForAbilities(rear,0).length>0"));
});

test("超かぐや姫！の感動の味は助太刀に追加コストを払い相手の早出しを山札下へ送る",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const target=cpk("24","early"),defender=cpk("56","defender");
    own.level.push(cpk("11","lv1"),cpk("11","lv2"));own.front0.push(target);
    opponent.front0.push(cpk("11","sacrifice"));opponent.front2.push(defender);
    opponent.level.push(cpk("11","l1"),cpk("11","l2"));
    opponent.stock.push(cpk("11","stock1"),cpk("11","stock2"));
    opponent.hand.push(cpk("59","backup"),cpk("11","discard"));
    autoRuleCounter(1,target,defender,()=>{});
  `);
  assert.equal(page.run("defender.turnPowerBonus"),2500);
  assert.equal(page.run("own.deck[0].uid"),"early");
  assert.equal(page.run("opponent.waiting.length"),5);
  assert.equal(page.run("opponent.front0.length+opponent.stock.length+opponent.hand.length"),0);
});

test("超かぐや姫！の日常の一コマ 真実はコストにした仲間も回収でき、起動で自身を控え室へ置く",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const mami=cpk("60","mami"),ally=cpk("11","ally");
    opponent.front0.push(mami);opponent.back1.push(ally);
    own.front0.push(cpk("11","target"));
    botStageEntry(1,mami,"hand",()=>{});
    cpkActions["cpk-60-bounce"](1,mami,()=>{});
  `);
  assert.ok(page.run("opponent.hand.includes(ally)&&opponent.waiting.includes(mami)"));
  assert.equal(page.run("own.hand[0].uid"),"target");
});

test("超かぐや姫！の日常の一コマ 芦花は山札6枚以下で疑似リフし、アラームはクロック最上段限定",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const roka=cpk("63","roka");
    opponent.deck.push(...[1,2,3,4,5,6].map(n=>cpk("11","deck"+n)));
    opponent.waiting.push(cpk("11","waiting"));
    botStageEntry(1,roka,"hand",()=>{});
    own.deck.push(cpk("11","inspected"));
    own.clock.push(cpk("63","alarm"),cpk("11","above"));
  `);
  assert.equal(page.run("opponent.waiting.length"),1);
  assert.equal(page.run('purplePhaseCards(0,"main").length'),0);
  page.run('opponent.deck.pop();botStageEntry(1,roka,"hand",()=>{});own.clock.pop()');
  assert.equal(page.run("opponent.deck.length"),7);
  assert.equal(page.run("opponent.waiting.length+opponent.clock.length"),0);
  assert.equal(page.run('purplePhaseCards(0,"main").length'),1);
  page.run('setTurnPhase("main")');
  ruleButton(page,"控え室に置く");
  assert.equal(page.run("own.waiting.at(-1).uid"),"inspected");
  assert.equal(page.run("own.deck.at(-1).uid"),"reserve");
});

test("超かぐや姫！の固めた決意はレベル0キャラをストックに置き、回復か相手が選ぶCX1枚以外を戻す",async()=>{
  const page=await launchCpkEffects();
  page.run(`
    const iroha=cpk("66","iroha");
    opponent.deck.push(cpk("11","zero"));
    opponent.clock.push(cpk("67","event"),cpk("11","heal"));
    botStageEntry(1,iroha,"hand",()=>{});
  `);
  assert.equal(page.run("opponent.stock[0].uid"),"zero");
  assert.equal(page.run("opponent.clock.map(c=>c.uid).join()"),"event");
  assert.equal(page.run("opponent.deck[0].uid"),"heal");
  page.run(`
    own.waiting.push(cpk("11","other"),cpk("69","keep",true),cpk("68","return",true));
    cpkActions["cpk-66-choice"](1,iroha,()=>{});
  `);
  ruleButton(page,"1．プロゲーマーの実力");
  assert.equal(page.run("own.waiting.map(c=>c.uid).join()"),"keep");
  assert.equal(page.run("own.deck.length"),3);
});

test("超かぐや姫！の連射狙撃による起動禁止中はBotも集中を使わない",async()=>{
  for(const locked of [true,false]){
    const page=await launchCpkEffects();
    page.run(`
      match.turn.player=1;match.turn.phase="main";
      const focus=cpk("41","focus");
      opponent.back0.push(focus);
      opponent.stock.push(cpk("11","stock"));
      opponent.deck.push(...Array.from({length:6},(_,i)=>cpk("11","deck"+i)));
      if(${locked})sfnApply(focus,"cpkActLock");
      autoRuleBotMain(1,()=>{});
    `);
    assert.equal(page.run("opponent.stock.length"),locked?1:0);
  }
});

test("アズールレーン Vol.3は新規作成から版を選択しCX8枚のデッキを手動対戦で使える",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("editNewDeck");
  const filter=page.get("builderTitleFilter"),names=page.get("builderNameFilter");
  filter.value="AZL";filter.onchange();
  const product=page.get("builderAzlProductFilter");
  product.value="S139-";product.onchange();
  const list=page.get("botDeckCardRows");
  assert.equal(list.children.length,125);
  names.value="いらすとりあす";names.oninput();
  assert.equal(list.children.length,1);
  assert.equal(list.children[0].children[0].textContent,"航空母艦 イラストリアス");
  names.value="";names.oninput();
  const rows=list.children;
  const choose=(row,id)=>{
    const edition=row.children[0].children.find(el=>el.value?.startsWith("AZL/S139-"));
    assert.ok(edition.children.some(opt=>opt.value===id),id);
    edition.value=id;edition.onchange();
  };
  const plus=row=>row.children[1].children[2];
  const add=(row,n)=>{for(let i=0;i<n;i++){assert.ok(!plus(row).disabled);plus(row).onclick()}};
  choose(rows[0],"AZL/S139-001EX");add(rows[0],2);
  choose(rows[0],"AZL/S139-001");add(rows[0],2);
  assert.equal(plus(rows[0]).disabled,true);
  for(let i=1;i<=10;i++)add(rows[i],i===10?2:4);
  for(const [name,id] of [["祝福の装い","AZL/S139-093A"],["聖夜の贈りもの","AZL/S139-125R"]]){
    const row=rows.find(el=>el.children[0].textContent===name);
    choose(row,id);add(row,4);
  }
  page.get("builtOnlineDeckName").value="アズレン Vol.3";
  page.get("builtOnlineDeckName").oninput();
  assert.equal(page.get("saveBuiltOnlineDeck").disabled,false);
  page.click("saveBuiltOnlineDeck");
  const [saved]=JSON.parse(page.storage.get(libraryKey));
  assert.equal(saved.deck.list.find(c=>c.card_number==="AZL/S139-001EX").num,2);
  assert.equal(saved.deck.list.filter(c=>c.cx).reduce((n,c)=>n+c.num,0),8);
  page.click("closeBotDeckEditor");
  assert.equal(page.get("manualTitleMatchActions").hidden,false);
  for(const id of ["manualDeck1","manualDeck2"]){
    const select=page.get(id);select.value=saved.id;select.onchange();
  }
  assert.equal(page.get("startBattle").disabled,false);
  page.click("startBattle");page.click("confirmMulligan");page.click("confirmMulligan");
  assert.equal(page.run("match.phase"),"active");
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("アズールレーンは商品を切り替えて新旧混成デッキを保存し手動対戦できる",async()=>{
  const page=launch("",new Map(),null,100,null,true);
  await page.click("openBotDeckEditor");
  page.click("editNewDeck");
  const title=page.get("builderTitleFilter"),product=page.get("builderAzlProductFilter");
  const rows=()=>page.get("botDeckCardRows").children;
  const select=(value,count)=>{
    product.value=value;product.onchange();
    assert.equal(rows().length,count,value);
    return rows();
  };
  const plus=row=>row.children[1].children[2];
  const add=(row,n=4)=>{for(let i=0;i<n;i++){assert.ok(!plus(row).disabled);plus(row).onclick()}};
  assert.ok(page.get("builderAzlProduct").hidden);
  title.value="AZL";title.onchange();
  assert.equal(rows().length,482);
  assert.equal(page.get("builderAzlProduct").hidden,false);
  select("PR",6);
  select("TD",80);
  for(const faction of ["ユニオン","ロイヤル","重桜","鉄血"])add(select(faction,20)[0]);
  add(select("ユニオン",20).find(row=>row.children[0].textContent==="グレイゴースト"));
  const second=select("S119-",131);
  assert.ok(plus(second.find(row=>row.children[0].textContent==="グレイゴースト")).disabled);
  for(const row of second.slice(0,3))add(row);
  const first=select("S102-",140);
  for(const row of first.slice(0,3))add(row);
  add(first.find(row=>row.children[0].textContent==="メイド隊のご奉仕"));
  add(select("S139-",125)[0],2);
  const only=page.get("builderIncludedOnly");
  only.checked=true;only.onchange();
  assert.ok(page.get("builderAzlProduct").hidden);
  assert.equal(rows().length,13);
  page.get("builtOnlineDeckName").value="アズレン混成";
  page.get("builtOnlineDeckName").oninput();
  assert.equal(page.get("saveBuiltOnlineDeck").disabled,false);
  page.click("saveBuiltOnlineDeck");
  const [saved]=JSON.parse(page.storage.get(libraryKey));
  assert.equal(saved.deck.list.filter(c=>c.cx).reduce((n,c)=>n+c.num,0),8);
  page.click("closeBotDeckEditor");
  for(const id of ["manualDeck1","manualDeck2"]){
    const deck=page.get(id);deck.value=saved.id;deck.onchange();
  }
  page.click("startBattle");page.click("confirmMulligan");page.click("confirmMulligan");
  assert.equal(page.run("match.phase"),"active");
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

async function regaliaPage(){
  const page=await launchStellaAbility();
  page.run(`
    let serial=0,resolved=0;
    const rr=n=>({...card("","rr"+(++serial),[22,23,24,25,47,48,49,50,72,73,74,75,97,98,99,100].includes(n)),id:"RRG/S01-"+String(n).padStart(3,"0")});
    const finish=()=>resolved++;
    const b=opponent;
    match.turn.player=1;
    b.deck.push(rr(26),rr(51),rr(76),rr(78),rr(29));
    own.deck.push(rr(26),rr(51),rr(76),rr(78),rr(29));
  `);
  return page;
}

test("残響のレガリア・全版照合・通常100種と別版131種の定義と画像、CXの補正",async()=>{
  const page=await regaliaPage();
  assert.equal(page.run('botCatalog.cards.filter(c=>c.title==="オリジナル2").length'),100);
  assert.equal(page.run('botDefinition(rr(73)).name'),"残響のレガリア");
  const catalog=JSON.parse(read("card-data/original-catalog.json")).cards.filter(c=>c.title==="オリジナル2");
  assert.equal(catalog.flatMap(c=>c.variants).length,231);
  for(const c of catalog)for(const id of c.variants){
    const url="original-card/rrg/"+"full/"+id.replace("/","-")+".png";
    assert.equal(page.run('cardImageUrl("'+id+'")'),url);
    const png=fs.readFileSync(path.join(__dirname,"..",url));
    assert.equal(png.readUInt32BE(16)>png.readUInt32BE(20),c.type==="climax"&&id!=="RRG/S01-099A");
    page.run('var print={...rr(26),id:"'+id+'",cx:'+String(c.type==="climax")+'}');
    assert.equal(page.run('botDefinition(print).cardNumber'),c.cardNumber);
    assert.equal(page.run('rrgIs(print,'+Number(c.cardNumber.slice(-3))+')'),true);
    assert.equal(page.run('botDefinition(print).color'),c.color);
    assert.equal(page.run('rrgAlly(print)'),c.type==="character");
    assert.equal(page.run('isKnownClimaxImage(print.id)'),c.type==="climax");
    assert.equal(page.run('CardCatalog.deckCopyViolation([{id:print.id,num:3},{id:botDefinition(print).cardNumber,num:2}]).max'),4);
  }
  page.run('b.front0.push(rr(54));b.cx.push(rr(73))');
  assert.equal(page.run('botStats(1,b.front0[0]).power'),13500);
  assert.equal(page.run('botStats(1,b.front0[0]).soul'),2);
});

test("残響のレガリア・陽菜は同名を1枚だけ展開してレベルを上げ、連動で回収",async()=>{
  const page=await regaliaPage();
  page.run(`
    const hina=rr(30);b.front0.push(hina);b.hand.push(rr(51),rr(76));b.waiting.push(rr(30),rr(30));
    botStageEntry(1,hina,"hand",finish);
  `);
  assert.equal(page.run('resolved===1&&b.hand.length===1&&stellaLevel(b.front1[0])===2&&stellaStage(1).length===2'),true);
  page.run('b.cx.push(rr(48));botDispatch(hina,"on_attack",finish,1)');
  assert.equal(page.run('b.hand.length===2&&b.stock.length===0'),true);
});

test("残響のレガリア・052から同枠の054へ交代し、直後に2枚回収とストック",async()=>{
  const page=await regaliaPage();
  page.run(`
    const pair=rr(52),song=rr(73),shion=rr(54);
    b.clock.push(rr(72));b.front1.push(pair);b.hand.push(shion,rr(29));b.waiting.push(rr(26),rr(51));b.cx.push(song);
    botDispatch(pair,"own_cx_placed",finish,1,{placedCx:song});
    botDispatch(shion,"on_attack",finish,1);
  `);
  assert.equal(page.run('resolved===2&&b.front1[0]===shion&&!b.clock.length&&b.stock[0]===pair&&b.stock.length===2&&b.deck.length===5&&b.hand.length===2'),true);
});

test("残響のレガリア・032は2回で＋3000、CXありの相手リバース時のみストック",async()=>{
  const page=await regaliaPage();
  page.run(`
    const duet=rr(32),support=rr(51);
    b.front0.push(duet);b.front1.push(rr(32));b.front2.push(rr(56));b.back0.push(support);b.back1.push(rr(76));
    b.stock.push(rr(29));rrgLoot(1,support,finish);
    for(let i=0;i<2;i++)botDispatch(duet,"own_other_attack",finish,1);
    botDispatch(duet,"on_attack",finish,1);
  `);
  assert.equal(page.run('duet.turnPowerBonus===3000&&b.stock.length===1&&!botDefinitionForAbilities(support,1).length'),true);
  assert.equal(page.run('botTriggeredActions(1,duet,"on_battle_opponent_reverse").length'),0);
  page.run('b.cx.push(rr(72));botDispatch(duet,"on_battle_opponent_reverse",finish,1)');
  assert.equal(page.run('b.stock.length===2&&!b.stock[1].faceUp'),true);
});

test("残響のレガリア・028は前列なしと全リバースで個別ダメージ、スタンドが残れば不可",async()=>{
  for(const state of [null,180,0]){
    const page=await regaliaPage();
    page.run(`
      const king=rr(28);b.front0.push(king);b.front1.push(rr(32));b.hand.push(rr(26));b.stock.push(rr(51),rr(76),rr(78));
      b.deck.push(rr(52),rr(56));
      if(${state}!==null)own.front0.push({...rr(29),orientation:${state}});
      const hits=[];botAbilityDamage=(target,amount,next)=>{hits.push(amount);next()};
      botDispatch(king,"at_encore_start",finish,1);
    `);
    assert.equal(page.run('hits.join(",")'),state===0?"":"1,2");
    assert.equal(page.run('resolved'),1);
  }
});

test("残響のレガリア・013の4面条件、083の色無視でもレベルとコストは必要",async()=>{
  const page=await regaliaPage();
  page.run(`
    const early=rr(13),blue=rr(83),legal=()=>autoRuleLegalPlay(1,blue,"main","character");
    b.level.push(rr(26),rr(26));b.stock.push(rr(51),rr(51));b.front0.push(rr(56));b.front1.push(rr(30));b.back0.push(rr(51));
  `);
  assert.equal(page.run('autoRuleHandLevel(1,early,botDefinition(early))'),3);
  assert.equal(page.run('b.back1.push(rr(51));autoRuleHandLevel(1,early,botDefinition(early))'),2);
  assert.match(page.run('legal()'),/レベル/);
  assert.ok(!page.run('b.level.push(rr(26));legal()'));
  assert.match(page.run('b.stock.pop();legal()'),/ストック/);
});

test("残響のレガリア・077と076は相手CXと登場で誘発、029は不足時に支払わず宝も回収できる",async()=>{
  const page=await regaliaPage();
  page.run(`
    const ritsu=rr(77),nia=rr(76),reo=rr(29),treasure=rr(48);
    own.front0.push(rr(56));b.back0.push(ritsu);b.front1.push(nia);
    autoRuleDispatchBoard(1,"opponent_cx_placed",finish);
    botStageEntry(1,nia,"hand",finish);
    b.stock.pop();b.hand.push(rr(72));b.waiting.push(treasure);
    botStageEntry(1,reo,"hand",finish);
  `);
  assert.equal(page.run('resolved===3&&b.hand[0].cx&&b.back0.length===0&&!oshiCanMove(own.front0[0])'),true);
  page.run('b.stock.push(rr(26));botStageEntry(1,reo,"hand",finish)');
  assert.equal(page.run('b.hand[0]===treasure&&b.stock.length===0'),true);
  assert.equal(page.run('match.turn.number+=2;oshiCanMove(own.front0[0])'),true);
});

test("残響のレガリア・026の残りに律があればストック下へ、056は対応CXと他3体を要求",async()=>{
  const page=await regaliaPage();
  page.run(`
    const nia=rr(26),song=rr(56);b.hand.push(rr(29));b.stock.push(rr(51));
    b.deck.push(rr(26),rr(32));botDispatch(nia,"from_stage_to_waiting",finish,1);
    b.front0.push(song);b.front1.push(rr(26));b.front2.push(rr(26));b.cx.push(rr(72));
  `);
  assert.equal(page.run('resolved===1&&rrgIs(b.stock[0],26)&&rrgIs(b.hand[0],32)'),true);
  assert.equal(page.run('botTriggeredActions(1,song,"on_attack").length'),0);
  assert.equal(page.run('b.back0.push(rr(51));botTriggeredActions(1,song,"on_attack").length'),1);
  assert.equal(page.run('botStats(1,song).power'),8500);
  assert.equal(page.run('b.cx[0]=rr(73);botTriggeredActions(1,song,"on_attack").length'),0);
});

test("残響のレガリア・029は相手のクロック上とレベル0のバトル相手を交換",async()=>{
  const page=await regaliaPage();
  page.run(`
    const source=rr(51),target=rr(29),old=rr(26);target.orientation=180;
    own.front0.push(source);b.front0.push(target);own.clock.push(old);
    autoRuleResolveReversals([{owner:0,source,target,slot:"front0",sourceSlot:"front0"}],finish);
  `);
  assert.equal(page.run('resolved===1&&own.clock[0]===source&&own.waiting[0]===old'),true);
});

test("残響のレガリア・052は山切れとレベルアップを挟んでもCXをクロックに置く",async()=>{
  const page=await regaliaPage();
  page.run(`
    const pair=rr(52);b.front0.push(pair);b.level.push(rr(26),rr(26));
    b.deck=[rr(72)];b.clock=Array.from({length:6},()=>rr(26));b.waiting.push(rr(78),rr(29),rr(29));
    botStageEntry(1,pair,"hand",finish);
  `);
  assert.equal(page.run('resolved===1&&b.level.length===3&&b.clock.length===1&&b.deck.length===2'),true);
});

test("残響のレガリア・助太刀の追加効果は070思い出、012追加コスト、044はCX時4500",async()=>{
  for(const n of [70,12,44]){
    const page=await regaliaPage();
    page.run(`
      const attacker=rr(32),target=rr(56);
      b.level.push(rr(26),rr(51));b.hand.push(rr(${n}),rr(76));b.stock=Array.from({length:5},()=>rr(51));
      own.front0.push(attacker);own.cx.push(rr(72));b.front0.push(target);
      autoRuleCounter(1,attacker,target,finish);
    `);
    assert.equal(page.run("resolved"),1);
    assert.equal(page.run('target.turnPowerBonus'),n===44?4500:2500);
    if(n===70)assert.equal(page.run('target.botBackupReverse.zone'),"memory");
    if(n===12)assert.equal(page.run('attacker.orientation===90&&!b.stock.length&&!b.hand.length'),true);
  }
});

test("残響のレガリア・013の追撃は登場ターン1回、083は相手ストックを同枚数交換",async()=>{
  const page=await regaliaPage();
  page.run(`
    const leader=rr(13),hits=[];b.front0.push(leader);botStageEntry(1,leader,"hand",finish);
    botAbilityDamage=(target,amount,next)=>{hits.push(amount);next()};
    b.deck.push(rr(54));
    for(let i=0;i<2;i++)autoRuleResolveShots(leader,{cancelled:true,cards:[rr(72)]},finish);
    own.stock.push(rr(56),rr(32));botStageEntry(1,rr(83),"hand",finish);
  `);
  assert.equal(page.run('hits.join(",")'),"4");
  assert.equal(page.run('own.stock.length===2&&own.waiting.length===2&&own.stock.every(c=>!c.faceUp)&&leader.turnPowerBonus===2000'),true);
});

test("残響のレガリア・相手CX時のストックを辞退でき、対象が空の連動も終了する",async()=>{
  const page=await regaliaPage();
  page.run('own.front0.push(rr(77));autoRuleDispatchBoard(0,"opponent_cx_placed",finish)');
  ruleButton(page,"使わない");
  page.run('b.cx.push(rr(48));botDispatch(rr(30),"on_attack",finish,1)');
  assert.equal(page.run('resolved===2&&own.front0.length===1&&!own.stock.length'),true);
});

test("残響のレガリア・保存デッキから手動対戦を開始し、初手を表示",async()=>{
  const list=Array.from({length:13},(_,i)=>({card_number:"RRG/S01-"+String([7,13,26,27,29,31,32,44,51,52,54,72,73][i]).padStart(3,"0"),num:i===10?2:4,cx:i>=11}));
  const saved={id:"rrg-game",deck:{title:"オリジナル2",rrgVersion:6,list}};
  const page=launch("",new Map([[libraryKey,JSON.stringify([saved])]]),null,101,null,true);
  await page.settle();
  assert.equal(page.get("manualTitleMatchActions").hidden,false);
  for(const id of ["manualDeck1","manualDeck2"]){
    const select=page.get(id);select.value=saved.id;select.onchange();
  }
  page.click("startBattle");
  assert.equal(page.run('match.phase'),"mulligan");
  assert.equal(page.run('players[0].hand.length'),5);
  assert.equal(page.run('players[0].hand.every(c=>cardInfo(c)?.name===botDefinition(c).name)'),true);
});

test("残響のレガリア・051の集中と手札交換がレストを共有",async()=>{
  const page=await regaliaPage();
  page.run(`
    const support=rr(51),ritsu=rr(32);
    b.back0.push(support);b.front0.push(ritsu);b.front1.push(rr(26));b.front2.push(rr(76));b.back1.push(rr(78));
    b.stock.push(rr(29));b.deck.push(rr(32),rr(56),rr(30),rr(32),rr(72));
    const abilities=botDefinitionForAbilities(support,1);
    resolveBrainstorm(1,support,abilities.find(a=>a.brainstorm).brainstorm,finish);
  `);
  assert.equal(page.run('abilities.length===2&&b.hand.length===1&&!botDefinitionForAbilities(support,1).length'),true);
});

test("残響のレガリア・030連動で回収せずストックを選べる",async()=>{
  const page=await regaliaPage();
  page.run('own.cx.push(rr(48));own.waiting.push(rr(29));botDispatch(rr(30),"on_attack",finish,0)');
  ruleButton(page,"1．“最前線の戦士”凛花");
  ruleButton(page,"ストックへ");
  assert.equal(page.run('resolved===1&&!own.hand.length&&rrgIs(own.stock[0],29)&&!own.stock[0].faceUp'),true);
});

function legacyRegalia(numbers=[1,2,3,4,5,7,9,10,11,15,16,19,20]){
  return {title:"旧レガリア",list:numbers.map((n,i)=>({
    card_number:"RRG/S01-"+String(n).padStart(3,"0"),num:i===10?2:4,cx:n>=19
  }))};
}

test("残響のレガリア・旧007と016を一括変換、曖昧な007は確認して再変換しない",async()=>{
  const page=await regaliaPage();
  page.run(`
    const old={cards:[{id:"RRG/S01-007",num:1}]};
    const current=rrgPlayable(old);
  `);
  assert.equal(page.run("current.cards[0].id"),"RRG/S01-056");
  page.confirm(false);
  assert.equal(page.run("rrgPlayable(old).cards[0].id"),"RRG/S01-007");
  page.confirm(true);
  page.run('const converted=rrgPlayable({cards:[{id:"RRG/S01-016",num:1}]})');
  assert.equal(page.run('rrgPlayable(converted).cards[0].id'),"RRG/S01-013");
  assert.equal(page.run('old.cards[0].id'),"RRG/S01-007");
  assert.throws(()=>page.run('rrgPlayable({cards:[{id:"RRG/S01-101",num:1}]})'),/未登録/);
});

test("残響のレガリア・JSON取り込みとクラウド由来の旧保存デッキを元のまま保持",async()=>{
  const deck=legacyRegalia(),raw=JSON.stringify([{id:"old",deck,cloud:{owner:"example",revision:"1"}}]);
  const storage=new Map([[libraryKey,raw]]);
  const page=launch(fragment(deck),storage,null,100,null,true);
  await page.settle();
  assert.equal(page.get("applyDeck").disabled,false);
  page.apply(0);
  const [old,saved]=JSON.parse(storage.get(libraryKey));
  assert.deepEqual(old,JSON.parse(raw)[0]);
  assert.deepEqual(saved.deck.list.map(c=>c.card_number.slice(-3)),["026","051","076","077","029","056","030","032","052","054","013","072","073"]);
  assert.equal(saved.deck.list.filter(c=>c.cx).length,2);
});

test("残響のレガリア・旧008と統合超過は新規編集で差し替え、元のデッキは保持",async()=>{
  const raw=JSON.stringify([{id:"old",deck:legacyRegalia([1,2,3,4,5,6,7,8,9,10,16,19,20])}]);
  const storage=new Map([[libraryKey,raw]]);
  const page=launch("",storage,null,100,null,true);
  await page.click("openBotDeckEditor");
  const select=page.get("loadBuilderDeck");
  select.value="old";select.onchange();page.click("applyBuilderDeck");
  page.select(0,"old");
  assert.match(page.get("savedDeckStatus").textContent,/旧008/);
  assert.match(page.get("botDeckEditorNotice").textContent,/旧008.*029.*差し替え/);
  assert.equal(page.get("saveBuiltOnlineDeck").disabled,true);
  assert.equal(storage.get(libraryKey),raw);
});

test("残響のレガリア・旧対戦を退避し005と006の個体IDを重複させず2回再開",async()=>{
  const page=await regaliaPage();
  const old=legacyRegalia();
  old.list[4].num=2;old.list.push({card_number:"RRG/S01-006",num:2,cx:false});
  const deck={title:old.title,cards:old.list.map(c=>({id:c.card_number,num:c.num,cx:c.cx}))};
  const raw=page.run(`JSON.stringify({...match,decks:[${JSON.stringify(deck)},${JSON.stringify(deck)}],
    players:[0,1].map(p=>buildMatchBoard(${JSON.stringify(deck)},p))})`);
  const storage=new Map([[matchKey,raw]]);
  for(let i=0;i<2;i++){
    const restored=launch("",storage,null,100,null,true);
    await restored.settle();
    assert.equal(restored.run('validMatch(match)'),true);
    assert.equal(restored.run('players[0].deck.filter(c=>rrgIs(c,29)).length'),4);
    assert.equal(restored.run('players[0].deck.filter(c=>rrgIs(c,13)).length'),2);
    assert.equal(storage.get(matchKey+"-before-rrg-v3"),raw);
  }
});

test("残響のレガリア・別版の早出し、同名展開と全CX連動は通常版と共通",async()=>{
  const page=await regaliaPage();
  page.run(`
    const edition=code=>({...rr(parseInt(code)),id:"RRG/S01-"+code});
    const copies=base=>Object.keys(rrgPrints).filter(id=>rrgPrints[id]===base).map(id=>edition(id.split("-")[1]));
    const h=edition("030");b.front0.push(h);b.hand.push(rr(29));b.waiting.push(edition("030S"));
    botStageEntry(1,h,"hand",finish);
    b.back0.push(rr(51));b.back1.push(rr(76));
    const combos=[[30,48],[52,73],[54,73],[56,72]];
    const results=combos.flatMap(([n,cx])=>copies(n).flatMap(c=>copies(cx).map(song=>{
      b.front2=[c];b.cx=[song];
      if(!autoRuleBotMatchesCombo(song.id,autoRuleBotComboCx(c)))return 0;
      return botTriggeredActions(1,c,n===52?"own_cx_placed":"on_attack",{placedCx:song}).length;
    })));
  `);
  assert.equal(page.run('b.front1[0].id==="RRG/S01-030S"&&stellaLevel(b.front1[0])===2'),true);
  assert.equal(page.run("results.length===20&&results.every(n=>n===1)"),true);
  assert.equal(page.run("copies(13).every(c=>autoRuleHandLevel(1,c,botDefinition(c))===2)"),true);
});

test("残響のレガリア・054は回収0枚でも控え室から選択、辞退で山上を動かさない",async()=>{
  const page=await regaliaPage();
  page.run(`
    const shion=rr(54),cost=rr(29);own.front0.push(shion);own.hand.push(cost);own.cx.push(rr(73));
    botDispatch(shion,"on_attack",finish,0);
  `);
  ruleButton(page,"1．“最前線の戦士”凛花");
  ruleButton(page,"選ばない");
  ruleButton(page,"選ばない");
  assert.equal(page.run('resolved===1&&!own.stock.length&&own.waiting[0]===cost&&own.deck.length===5'),true);
});

test("残響のレガリア・032Sの相手リバースはCXなしなら不発、CXありなら山上を裏でストック",async()=>{
  const page=await regaliaPage();
  page.run(`
    const source={...rr(32),id:"RRG/S01-032S"},target=rr(26),top=b.deck.at(-1);
    target.orientation=180;own.front0.push(target);b.front0.push(source);
    const reverse=()=>autoRuleResolveReversals([{owner:1,source,target,slot:"front0",sourceSlot:"front0"}],finish);
    reverse();
  `);
  assert.equal(page.run("b.stock.length"),0);
  page.run('b.cx.push(rr(48));reverse()');
  assert.equal(page.run('resolved===2&&b.stock[0]===top&&!top.faceUp'),true);
});

test("残響のレガリア・旧008を含む対戦の元データは消さず再開を止める",async()=>{
  const page=await regaliaPage();
  const old=legacyRegalia([1,2,3,4,5,7,8,10,11,15,16,19,20]);
  const deck={title:old.title,cards:old.list.map(c=>({id:c.card_number,num:c.num,cx:c.cx}))};
  const raw=page.run(`JSON.stringify({...match,decks:[${JSON.stringify(deck)},${JSON.stringify(deck)}],
    players:[0,1].map(p=>buildMatchBoard(${JSON.stringify(deck)},p))})`);
  const storage=new Map([[matchKey,raw]]);
  const restored=launch("",storage,null,100,null,true);
  await restored.settle();
  assert.equal(restored.run('match'),null);
  assert.match(restored.get('storageWarning').textContent,/旧008/);
  assert.equal(storage.get(matchKey),raw);
  assert.equal(storage.get(matchKey+"-before-rrg-v3"),raw);
});

async function greenPage(){
  const page=await regaliaPage();
  page.run(`
    const green=(n,s="")=>{const c=rr(n);c.id+=s;return c};
    const marker=(n,s="")=>({card:green(n,s),faceUp:true});
    const put=(slot,n,s="")=>{const c=green(n,s);b[slot].push(c);return c};
    const fire=(c,t,ctx={})=>botDispatch(c,t,finish,1,ctx);
    const power=c=>botStats(1,c).power;
    const action=(c,t)=>botTriggeredActions(1,c,t).length;
    const pay=(n)=>{for(let i=0;i<n;i++)b.stock.push(rr(42))};
  `);
  return page;
}

test("緑新版・版別内訳と旧027SPの選択、名称による識別、二重移行防止",async()=>{
  const page=await greenPage();
  page.run(`
    const rows=botCatalog.cards.filter(c=>c.title==="オリジナル2"&&c.color==="緑");
    const rarity=rows.flatMap(c=>Object.values(c.variantRarities));
    const deck=(...ids)=>({cards:ids.map(code=>({id:"RRG/S01-"+code,num:1}))});
    const oldGreen=deck("027S","031SP","047R");
    const migrated=rrgPlayable(oldGreen);
    const ids=d=>d.cards.map(c=>c.id.slice(8)).join(",");
    const special=deck("027SP");
    const ambiguousGreen=deck("027","031","047");
  `);
  assert.equal(page.run('rows.length===25&&["RR","R","U","C","CR","SR","RRR","SP"].map(r=>rarity.filter(x=>x===r).length).join()==="3,5,6,7,4,21,4,6"'),true);
  assert.equal(page.run('ids(rrgPlayable(migrated))'),"028S,030,048R");
  assert.equal(page.run('ids(oldGreen)'),"027S,031SP,047R");
  assert.equal(page.run('rrgConvert(special).rrgPending&&rrgConvert(ambiguousGreen).rrgPending'),true);
  assert.equal(page.run('ids(rrgPlayable(special))'),"028");
  assert.equal(page.run('ids(rrgPlayable(ambiguousGreen))'),"028,030,048");
  page.confirm(false);
  assert.equal(page.run('ids(rrgPlayable(special))'),"028S");
  assert.equal(page.run('ids(rrgPlayable(ambiguousGreen))'),"027,031,047");
  assert.equal(page.run('ambiguousGreen.cards[0].name="“戴冠の刻”律";ids(rrgPlayable(ambiguousGreen))'),"028,030,048");
  assert.throws(()=>page.run('rrgPlayable({...ambiguousGreen,rrgVersion:4})'),/版情報/);
  page.confirm(true);
  assert.equal(page.run('ids(rrgPlayable(deck("017","009","021")))'),"028,030,048");
});

test("緑新版・回想先行、033が4枚の展開と3面で4＋3＋3ストブ、移動後の補正",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",27),d=put("front1",27,"S"),e=put("front2",27);
    b.memory.push(rr(40),rr(33),rr(33));b.waiting.push(rr(33),green(33,"S"));
    rrgRecallActions(1,a)[0].run(finish);
    fire(a,"from_hand_to_stage");
  `);
  assert.equal(page.run('a.markers.length===5&&power(a)===12000&&power(d)===10000&&action(a,"on_attack")===1'),true);
  page.run(`
    b.hand.push(rr(42));rrgActions["green-27-2"](1,a,finish);
    b.cx.push(green(47,"R"));
    rrgActions["green-27-4"](1,a,finish);
  `);
  assert.equal(page.run("power(a)===15000&&b.back0.length===1"),true);
  page.run(`
    b.deck.push(...Array.from({length:15},()=>rr(42)));
    const stock=c=>botResolveTriggered(1,rrgAttackGifts(1,c).filter(x=>x.label.includes("ストック")),finish);
    stock(a);a.markers.push(a.markers.shift());fire(a,"on_attack_end");
  `);
  assert.equal(page.run('power(d)===12500&&rrgMarkers(a,33)===1&&b.stock.length===4'),true);
  page.run('stock(d);b.front0=[];fire(d,"on_attack_end");stock(e)');
  assert.equal(page.run('b.stock.length===10&&power(e)===12500&&rrgAttackGifts(1,d).length===0'),true);
  page.run('d.markers=[marker(33),marker(33),marker(40)];e.markers=[marker(33),marker(33)]');
  assert.equal(page.run('power(d)===10500&&action(d,"on_attack")===1&&power(e)===10500'),true);
  page.run('b.cx=[];stellaMove(b,"front1",d,"waiting")');
  assert.equal(page.run('action(e,"on_attack")===0&&b.memory.length===3'),true);
});

test("緑新版・033の軽減は手札プレイのみ、031で登場した033の思い出と同レベル回収",async()=>{
  const page=await greenPage();
  page.run(`
    b.memory.push(rr(33),green(33,"S"));b.hand.push(green(27,"S"));
    const cost=()=>autoRulePlayCost(1,botDefinition(rr(27)));
    const before=cost();autoRuleResolvePlay(1,0,"front0",finish);
    b.memory.push(rr(33),rr(33));
  `);
  assert.equal(page.run("before===0&&cost()===2"),true);
  page.run(`
    match.turn.number++;const resetCost=cost();b.memory=[];
    const h=put("back0",31);b.waiting.push(rr(33),rr(35));pay(2);
    fire(h,"from_hand_to_stage");const shion=b.front1[0];
    b.waiting.unshift(rr(42),rr(40));rrgActivate(1,shion,finish);
    botResolveTriggered(1,stellaEndActions(1),finish);
  `);
  assert.equal(page.run('resetCost===0&&power(h)===7000&&b.memory.includes(shion)&&rrgIs(b.deck[0],42)&&rrgIs(b.hand[0],40)'),true);
  assert.equal(page.run('match.turn.player=0;power(h)'),3000);
});

test("緑新版・山下公開は先に移動しCXとLv2は1点、Lv3はキャンセルでも後続を実行",async()=>{
  const page=await greenPage();
  page.run(`
    const king=put("front0",27),hits=[];
    botAbilityDamage=(p,n,next)=>{hits.push([n,players[1].deck.at(-1)?.id]);next({cancelled:true})};
    for(const n of [47,33,28]){b.deck.unshift(rr(n));rrgBottom(1,king,finish)}
  `);
  assert.equal(page.run('hits.map(([n,id])=>n+"-"+id.slice(-3)).join()'),"1-047,1-033,2-028");
  assert.equal(page.run('b.hand.length===1&&b.stock.length===1&&resolved===3'),true);
  page.run('b.deck=[rr(42)];b.waiting.push(rr(35),rr(33),rr(38),rr(40));frierenMill(1,2,false,finish)');
  assert.equal(page.run('resolved===4&&b.clock.length===1'),true);
});

test("緑新版・後列028を本来の誘発と継承2回で選び直し、毎回支払う",async()=>{
  const page=await greenPage();
  page.run(`
    const k=put("back1",28,"S");put("front0",27);put("front1",27);
    const hits=[];botAbilityDamage=(p,n,next)=>{hits.push(n);next()};
    pay(9);b.hand.push(rr(42),rr(42),rr(42));b.deck=[rr(33)];
    match.bot.uses[rrgReplayKey(1)]=2;
    const queued=autoRuleBoardActions(1,"at_encore_start");
    botResolveTriggered(1,queued,finish);
  `);
  assert.equal(page.run('queued.length===3&&hits.join()==="2,2,2,2,2,2"&&b.stock.length===0&&b.hand.length===0&&rrgReplays(1).length===0'),true);
  page.run('rrgReplay(1,finish);pay(3);b.hand.push(rr(42));own.front0.push(rr(26));rrgReplay(1,finish)');
  assert.equal(page.run('b.stock.length===3&&hits.length===6&&resolved===3'),true);
});

test("緑新版・034空振り、035自身を思い出、038の回想回収と対象耐性",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",34),h=put("back0",35),k=put("back1",38,"S");
    b.hand.push(rr(42));fire(a,"from_hand_to_stage");
  `);
  assert.equal(page.run('power(a)===4500&&b.hand.length===1&&!stellaCanTarget(k)&&power(k)===4500'),true);
  page.run('b.waiting.unshift(rr(33));rrgActivate(1,h,finish);b.waiting.unshift(rr(40));rrgActivate(1,k,finish);k.markers=[marker(35)]');
  assert.equal(page.run('b.memory.includes(h)&&power(a)===5500&&rrgIs(b.hand.at(-1),40)&&k.orientation===90&&!rrgReady(1,k,"green-38-2")'),true);
  page.run('b.front1.push(card("001","other"));b.deck.push(rr(39));fire(a,"from_hand_to_stage")');
  assert.equal(page.run('power(a)===2500&&rrgIs(b.hand.at(-1),39)'),true);
});

test("緑新版・036経験、037の強化と回収、049Rを払う検索",async()=>{
  const page=await greenPage();
  page.run(`
    const r=put("front0",36,"S"),coach=put("back0",37);
    b.level.push(rr(42),rr(39));b.hand.push(rr(42),rr(42));b.waiting.push(rr(36));
    const empty=rrgAttackGifts(1,r).length;own.front2.push(rr(33));
    botResolveTriggered(1,purplePhaseCards(1,"climax"),finish);fire(r,"on_attack");rrgActivate(1,coach,finish);
    const noCx=action(r,"on_battle_opponent_reverse");b.cx.push(green(49,"R"));fire(r,"on_battle_opponent_reverse");
  `);
  assert.equal(page.run('!empty&&!noCx&&power(r)===9500&&coach.orientation===90&&!b.cx.length&&b.hand.length===3&&b.hand.some(c=>rrgIs(c,36))'),true);
});

test("緑新版・039は041退場後にイベントを思い出へ、宝で5枚確認と記憶を解決",async()=>{
  const page=await greenPage();
  page.run(`
    autoRuleCollectWaiting();
    const nia=put("front1",41),event=rr(39);
    b.hand.push(event,rr(47),rr(49));pay(1);
    b.deck.push(...Array.from({length:12},()=>rr(42)));
    const def=botDefinition(event);
    autoRuleResolveEvent(1,0,def,autoRuleEventEffect(def),()=>autoRuleResolveWaiting(finish));
  `);
  assert.equal(page.run('b.memory.includes(event)&&b.waiting.includes(nia)&&b.stock.length===1&&b.hand.filter(a=>a.cx).length===1&&b.deck.length===8'),true);
  page.run('fire(event,"rrg_memory_trigger")');
  assert.equal(page.run('!b.hand.some(a=>a.cx)&&resolved===2'),true);
  page.run('const n=b.deck.length;fire(nia,"from_hand_to_stage");rrgEvent(1,dest=>{if(!dest)finish()})');
  assert.equal(page.run('b.deck.length===n&&resolved===4'),true);
});

test("緑新版・040の公開と回想、041の先払い3択、043の名称指定",async()=>{
  const page=await greenPage();
  page.run(`
    const sh=put("front0",40),nia=put("front1",41);
    b.deck.push(rr(47));fire(sh,"from_hand_to_stage");const miss=rrgIs(b.deck.at(-1),47);
    b.deck.push(rr(42));b.hand.push(rr(33));fire(sh,"from_hand_to_stage");
    b.memory.push(rr(35),rr(33));const blocked=action(sh,"on_self_reverse");b.memory=[];fire(sh,"on_self_reverse");
    const checks=[];const ctx={setTriggerChecks:n=>checks.push(n)};
    pay(1);fire(nia,"on_attack",ctx);fire(nia,"on_attack",ctx);
    own.front0.push(rr(41));botDispatch(own.front0[0],"on_attack",finish,0,ctx);
  `);
  ruleButton(page,"使わない");
  assert.equal(page.run('miss&&!blocked&&b.memory.includes(sh)&&rrgIs(b.hand[0],42)&&!b.stock.length&&b.clock.length===1&&checks.join()==="2,2"'),true);
  page.run('const r=put("back0",43);b.waiting=[rr(34)];fire(r,"from_hand_to_stage");b.waiting.push(green(42,"S"));fire(r,"from_hand_to_stage")');
  assert.equal(page.run('b.stock.length===1&&rrgIs(b.stock[0],42)&&!botDefinition(rr(42)).effects.length'),true);
});

test("緑新版・045前列限定、マーカーなしで回収、キャンセル時のみ1回ストック",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",45,"S"),d=put("back0",45),song=green(50,"R");
    b.waiting.push(rr(34),rr(35),rr(36),rr(37));
    const combo=(c,cx)=>fire(c,"own_cx_placed",{placedCx:cx});
    combo(d,song);combo(a,rr(49));combo(a,song);
    const cancel=cancelled=>autoRuleResolveShots(a,{cancelled,cards:[]},finish);
    cancel(true);a.markers=[marker(40)];cancel(false);
  `);
  assert.equal(page.run('power(a)===7000&&b.hand.length===1&&!b.stock.length&&rrgAttackGifts(1,a).length===1'),true);
  page.run("cancel(true);cancel(true)");
  assert.equal(page.run('b.stock.length===2&&rrgIs(b.stock[0],35)&&rrgIs(b.stock[1],36)'),true);
});

test("緑新版・046は記憶3枚で早出し、手札登場ターンのリバースだけ回収",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",46);
    const level=()=>autoRuleHandLevel(1,a,botDefinition(a));
    b.memory.push(rr(39),rr(39));const before=level();a.markers=[marker(40)];
    b.hand.push(rr(42));b.clock.push(rr(33),rr(39));
    botStageEntry(1,a,"waiting",finish);const no=action(a,"on_battle_opponent_reverse");
    botStageEntry(1,a,"hand",finish);
  `);
  assert.equal(page.run('before===3&&level()===2&&power(a)===11500&&b.clock.length===2&&!no'),true);
  page.run('fire(a,"on_battle_opponent_reverse");match.turn.number++;fire(a,"on_battle_opponent_reverse")');
  assert.equal(page.run('b.clock.length===1&&rrgIs(b.hand[0],33)&&!action(a,"on_battle_opponent_reverse")'),true);
});

test("緑新版・v3と新版の対戦を席ごとに復元しマーカーや個体参照を維持",async()=>{
  const page=await greenPage();
  page.run(`
    const oldCard={id:"RRG/S01-027SP",num:1},oldSong={id:"RRG/S01-047R",num:1};
    const snapshotGreen={decks:[{rrgVersion:3,cards:[oldCard,oldSong]},{rrgVersion:4,cards:[oldSong]}],
      players:[{front0:[{id:oldCard.id,uid:"0-"+oldCard.id+"-0",markers:[{card:{id:oldSong.id,uid:"0-"+oldSong.id+"-0"}}]}]},
        {cx:[{id:oldSong.id,uid:"1-"+oldSong.id+"-0"}]}],pending:"0-"+oldCard.id+"-0:effect"};
    const restoredGreen=rrgRestore(rrgRestore(snapshotGreen));
  `);
  assert.equal(page.run('restoredGreen.pending'),"0-RRG/S01-028-0:effect");
  assert.equal(page.run('restoredGreen.players[0].front0[0].markers[0].card.uid'),"0-RRG/S01-048R-0");
  assert.equal(page.run('restoredGreen.players[1].cx[0].id'),"RRG/S01-047R");
  assert.equal(page.run('snapshotGreen.players[0].front0[0].id'),"RRG/S01-027SP");
});

test("緑新版・山下維持と控え室への移動をダメージ前に行い、X＝0も1回だけ宣言",async()=>{
  for(const where of ["山札の下","控え室"]){
    const page=await greenPage();
    page.run(`
      const k=rr(27),bottom=rr(28);
      own.front0.push(k);own.deck.unshift(bottom);
      let atDamage="";
      botAbilityDamage=(p,n,next)=>{atDamage=n+":"+[own.deck[0]===bottom,own.waiting.includes(bottom)].join();next()};
      rrgBottom(0,k,finish);
    `);
    ruleButton(page,"確認して進む");
    ruleButton(page,where);
    assert.equal(page.run("atDamage"),where==="山札の下"?"2:true,false":"2:false,true");
    ruleButton(page,"使わない");ruleButton(page,"使わない");
    const body=page.get("dialogBody");
    const input=body.children.find(el=>el.type==="number");
    input.valueAsNumber=0;
    const declare=body.children.find(el=>el.textContent==="宣言する");
    declare.onclick();declare.onclick();
    assert.equal(page.run("resolved"),1);
  }
});

test("緑新版・対応CX4組は通常版と別版で共通、誤ったCXでは不発",async()=>{
  const page=await greenPage();
  page.run(`
    const editions=n=>Object.keys(rrgPrints).filter(id=>rrgPrints[id]===n).map(id=>({...rr(n),id}));
    const checks=[];
    b.hand.push(rr(42));
    for(const [n,cx,timing] of [[27,47,"on_attack"],[30,48,"on_attack"],[36,49,"on_battle_opponent_reverse"],[45,50,"own_cx_placed"]]){
      for(const c of editions(n))for(const song of editions(cx)){
        b.front0=[c];b.cx=[song];
        const count=()=>botTriggeredActions(1,c,timing,{placedCx:b.cx[0]}).length;
        const valid=count()===1&&autoRuleBotMatchesCombo(song.id,autoRuleBotComboCx(c));
        b.cx=[rr(72)];checks.push(valid&&!count());
      }
    }
  `);
  assert.equal(page.run("checks.length===20&&checks.every(Boolean)"),true);
});

test("赤新版・旧SPを統合して履歴保持、旧SとSSPの置換、名前判定と曖昧な番号の確認",async()=>{
  const page=await greenPage();
  page.run(`
    const sample=(...codes)=>({cards:codes.map(code=>({id:"RRG/S01-"+code,num:1}))});
    const ids=d=>d.cards.map(c=>c.id.slice(8)).join(",");
    const before=sample("051","051SP","053S","054SSP","058","058SP","069S");
    const after=rrgPlayable({...before,rrgVersion:4});
    const ambiguousRed=sample("053","058S","069");
    const known=sample("069");known.cards[0].name="“守り抜く意志”凛花";
  `);
  assert.equal(page.run("ids(after)"),"051,052S,054SEC,056,056SP,070S");
  assert.equal(page.run('after.cards[4].rrgOriginal[0].id'),"RRG/S01-058SP");
  assert.equal(page.run("after.cards[0].num===2&&after.rrgVersion===6&&rrgConvert(ambiguousRed).rrgPending"),true);
  assert.equal(page.run('ids(rrgPlayable(known))'),"070");
  assert.equal(page.run('ids(rrgPlayable(ambiguousRed))'),"052,056S,070");
  page.confirm(false);
  page.run("const fresh=rrgPlayable(ambiguousRed)");
  page.confirm(true);
  assert.equal(page.run("ids(rrgPlayable(fresh))"),"053,058S,069");
  assert.equal(page.run("ids(rrgPlayable({...ambiguousRed,rrgVersion:3}))"),"052,056S,070");
  assert.throws(()=>page.run('rrgPlayable({...known,rrgVersion:5})'),/版情報/);
  assert.throws(()=>page.run('rrgPlayable({cards:[72,74,75].map(n=>({id:rr(n).id,num:3}))})'),/8枚/);
  assert.equal(page.run('botCatalog.cards.filter(c=>c.title==="オリジナル2"&&c.color==="赤").flatMap(c=>c.variants).length'),58);
});

test("赤新版・合体はレスト素材と既存マーカーを移し、登場時回収と期限付き補正",async()=>{
  const page=await greenPage();
  page.run(`
    const base=put("front2",63),material=put("back1",55),hero=green(53,"SSP");
    material.orientation=90;base.markers=[marker(68)];b.deck.push(hero);b.waiting.push(rr(65));
    redActivate(1,base,finish);
  `);
  assert.equal(page.run("resolved===1&&b.front2[0]===hero&&hero.markers.length===3&&rrgIs(b.hand[0],65)&&power(hero)===13000"),true);
  page.run('match.turn.player=0;match.turn.number++');
  assert.equal(page.run("power(hero)"),11500);
  page.run('match.turn.number++;stellaMove(b,"front2",hero,"waiting")');
  assert.equal(page.run("rrgIs(b.memory[0],68)&&b.waiting.includes(material)&&b.waiting.includes(base)"),true);
});

test("赤新版・山に053がなければ合体しない、手札からの053には回収なし",async()=>{
  const page=await greenPage();
  page.run(`
    const base=put("front0",63);put("back0",55);b.waiting.push(rr(53),rr(53),rr(53));
    redActivate(1,base,finish);
    botStageEntry(1,put("front1",53),"hand",finish);
  `);
  assert.equal(page.run("b.front0[0]===base&&rrgMarkers(base,55)===1&&!b.hand.length&&resolved===2"),true);
  page.run('botStageEntry(1,base,"standby",finish)');
  assert.equal(page.run("b.waiting.length===1&&b.deck.slice(0,2).every(c=>rrgIs(c,53))"),true);
});

test("赤新版・手札電源とトリガー電源でレスト登場、トリガーではCX連動なし",async()=>{
  for(const trigger of [true,false]){
    const page=await greenPage();
    page.run(`
      b.level.push(rr(53),rr(55));b.waiting.push(green(53,"S"),rr(65));
      const song=green(75,"R");pay(1);put("back1",57);
      if(${trigger})botResolveTriggerIcon(1,"スタンバイ",{},finish);
      else {b.hand.push(song);autoRuleResolvePlay(1,0,"cx",finish)}
    `);
    assert.equal(page.run("resolved===1&&rrgIs(b.front0[0],53)&&b.front0[0].orientation===90&&rrgIs(b.hand[0],65)"),true);
    assert.equal(page.run("b.stock.length"),Number(trigger));
    assert.equal(page.run("b.cx.length"),Number(!trigger));
  }
});

test("赤新版・紅蓮一閃は前列2点キャンセル時だけ追加1点、後列は回復",async()=>{
  for(const cancel of [true,false]){
    const page=await greenPage();
    page.run(`
      const hero=put("front1",53);pay(3);b.hand.push(rr(55));b.clock.push(rr(58));
      b.cx.push(rr(75));if(${cancel})own.deck.push(rr(72));
      fire(hero,"at_encore_start");fire(put("back1",53),"at_encore_start");
    `);
    assert.equal(page.run("own.clock.length"),cancel?1:2);
    assert.equal(page.run("resolved===2&&b.cx.length===1&&!b.clock.length&&!b.stock.length&&!b.hand.length"),true);
  }
});

test("赤新版・057は経験なしでもスタンド、経験公開はCXを戻し、074は1回だけ消費",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("back0",57),d=put("back1",57),r=put("front1",55);r.orientation=90;
    b.stock.push(rr(72),rr(72));fire(a,"at_attack_start");b.cx.push(rr(74));
  `);
  assert.equal(page.run('r.orientation===0&&!action(a,"own_cx_placed")&&power(r)===4000'),true);
  page.run(`
    b.level.push(green(53,"SSP"));b.waiting.push(rr(65),rr(60));
    b.deck.push(rr(56),rr(72));fire(a,"own_cx_placed");
  `);
  assert.equal(page.run('rrgIs(b.hand[0],60)&&rrgIs(b.deck.at(-1),72)'),true);
  page.run('autoRuleDispatchBoard(1,"at_encore_start",finish)');
  assert.equal(page.run('!b.cx.length&&b.hand.length===2&&b.deck.length===1'),true);
});

test("赤新版・065と069の経験、ツインドライブとアンコール",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",65),d=put("front1",69);b.level.push(rr(55));pay(2);
    let checks=0;const twin={setTriggerChecks:n=>checks+=n};
    fire(a,"on_attack",twin);fire(d,"on_attack",twin);
  `);
  assert.equal(page.run("checks===2&&power(a)===6000&&power(d)===4000"),true);
  page.run('b.level.push(green(53,"S"));fire(a,"on_attack",twin);b.hand.push(rr(51),rr(71),rr(75))');
  assert.equal(page.run("checks===4&&!b.stock.length&&power(a)===10500&&power(d)===7500"),true);
  assert.equal(page.run('autoRuleHandEncoreCards(1,a).length===1&&autoRuleHandEncoreCards(1,d).length===1'),true);
});

test("赤新版・058と059の早出し、応援、回復、通常ダメージと能力ダメージ",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front1",65),s=put("back0",58),h=rr(59);put("back1",64);
    const level=c=>autoRuleHandLevel(1,c,botDefinition(c));
  `);
  assert.equal(page.run('level(h)===3&&power(a)===9500'),true);
  page.run('put("front0",55);b.clock.push(rr(61));b.front2.push(h);botStageEntry(1,h,"hand",finish)');
  assert.equal(page.run('level(h)===2&&level(s)===2&&b.stock.length===1&&!b.clock.length'),true);
  page.run('botAbilityDamage(1,2,finish,rr(53));botDamage(1,1,finish)');
  assert.equal(page.run("resolved===3&&b.clock.length===1"),true);
  page.run(`
    const enemy=rr(53);enemy.orientation=180;own.front1.push(enemy);
    autoRuleResolveReversals([{owner:1,source:a,target:enemy,slot:"front1",sourceSlot:"front1"}],finish);
  `);
  assert.equal(page.run('s.orientation===90&&!b.stock.length&&botStats(0,enemy).soul===0'),true);
  page.run('match.turn.number+=2');
  assert.equal(page.run('botStats(0,enemy).soul'),2);
});

test("赤新版・055強制落下と帰還、060後列、061登場と他キャラをコストにする4ルック",async()=>{
  const page=await greenPage();
  page.run(`
    const r=put("front0",55);b.deck.push(rr(65),rr(75));fire(r,"at_opponent_draw_start");
    const a=put("front0",60);b.deck.push(rr(55));fire(a,"on_attack");
  `);
  assert.equal(page.run('b.hand.includes(r)&&rrgIs(b.back0[0],55)&&!action(a,"on_attack")'),true);
  page.run(`
    const d=put("front1",61);b.deck.push(rr(71),rr(62));botStageEntry(1,d,"hand",finish);
    fire(d,"own_cx_placed");
  `);
  assert.equal(page.run("d.turnPowerBonus===1000&&b.waiting.includes(a)&&b.hand.length===2&&b.deck.length===1"),true);
});

test("赤新版・062自身と味方に付与、早出し相手はクロックに送らずリバース",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",62),d=put("front1",65),enemy=rr(53);own.front2.push(enemy);
    botStageEntry(1,a,"hand",finish);a.orientation=180;
    autoRuleResolveReversals([{owner:0,source:enemy,target:a,slot:"front0",sourceSlot:"front2"}],finish);
  `);
  assert.equal(page.run('sfnActive(d,"redReverse")&&enemy.orientation===180&&!own.clock.length&&own.front2.includes(enemy)'),true);
});

test("赤新版・066と068の回想競合とマーカー離脱、カウンター禁止は選んだ1体",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",65),d=put("front1",69);b.memory.push(rr(66),rr(68));
    botStageEntry(1,a,"hand",finish);rrgAttackGifts(1,a)[0].run(finish);
  `);
  assert.equal(page.run('a.markers.length===1&&b.memory.length===1&&a.stellaCounterLock===match.turn.number&&d.stellaCounterLock==null'),true);
  page.run('stellaMove(b,"front0",a,"waiting");botStageEntry(1,d,"hand",finish)');
  assert.equal(page.run("power(d)===5500&&rrgIs(b.memory[0],66)"),true);
});

test("赤新版・067は戻す2枚を先に確定、068は自身思い出で3ルック",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",67),d=put("front1",68);b.stock.push(rr(72),rr(72));
    b.memory.push(rr(55),rr(55),rr(55),rr(55),rr(71));botStageEntry(1,a,"hand",finish);
    b.waiting.push(rr(56),rr(62));redActivate(1,a,finish);redActivate(1,d,finish);
  `);
  assert.equal(page.run("b.memory.length===5&&b.memory.includes(d)&&b.hand.includes(a)&&b.hand.length===2&&!b.stock.length"),true);
});

test("赤新版・071は手札コスト1枚で4枚ずつ2回、山切れ時にも続行",async()=>{
  for(const refresh of [false,true]){
    const page=await greenPage();
    page.run(`
      b.hand.push(rr(55));b.waiting.push(...Array.from({length:10},()=>rr(56)));
      if(${refresh})b.deck.pop();else b.deck.push(rr(60),rr(61),rr(62),rr(63));
      autoRuleEventEffect(botDefinition(rr(71)))(1,finish);
    `);
    assert.equal(page.run("b.hand.length===2&&resolved===1"),true);
    assert.equal(page.run("b.clock.length"),Number(refresh));
    if(!refresh)assert.equal(page.run("b.deck.length"),1);
  }
});

test("赤新版・自然スタンドだけを禁止、055検索辞退と066上限",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",55,"S"),d=put("front1",66);a.orientation=d.orientation=90;
    match.turn.phase="stand";enterTurnPhase();
    b.memory.push(rr(55));a.markers=[marker(68)];
    botStageEntry(0,rr(55),"hand",finish);
  `);
  ruleButton(page,"使わない");
  assert.equal(page.run('a.orientation===90&&d.orientation===0&&!action(d,"on_attack_end")&&!action(d,"on_self_reverse")&&own.deck.length===5'),true);
  page.run('a.markers=[];fire(d,"on_attack_end")');
  assert.equal(page.run('b.memory.includes(d)&&resolved===2'),true);
});

test("赤新版・062の0枚選択と071のコスト辞退、053後列の辞退",async()=>{
  const page=await greenPage();
  page.run('const a=rr(62);own.front0.push(a);botStageEntry(0,a,"hand",finish)');
  ruleButton(page,"選ばない");
  page.run('own.hand.push(rr(61));redEvent(0,finish)');
  ruleButton(page,"選ばない");
  page.run('match.turn.player=0;own.cx.push(rr(75));own.stock.push(rr(55),rr(55));own.back0.push(rr(53));botDispatch(own.back0[0],"at_encore_start",finish,0)');
  assert.equal(page.get("dialogBody").children.some(e=>e.textContent.includes("2ダメージ")),false);
  ruleButton(page,"使わない");
  assert.equal(page.run('resolved===3&&!sfnActive(a,"redReverse")&&own.hand.length===1&&own.stock.length===2&&own.deck.length===5'),true);
});

test("赤新版・064集中は4枚と1ストック、059は他3体なら控え回復、電源では回復なし",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("back0",64),h=put("front0",59);pay(1);b.clock.push(rr(55),rr(55));
    botStageEntry(1,h,"standby",finish);
    botStageEntry(1,h,"hand",finish);b.deck.push(rr(75));
    resolveBrainstorm(1,a,botDefinitionForAbilities(a,1)[0].brainstorm,finish);
  `);
  assert.equal(page.run('resolved===3&&b.clock.length===1&&b.stock.length===0&&a.orientation===90&&b.deck.length===2&&b.hand.length===1'),true);
});

test("赤新版・旧SPと通常版の再接続時に個体を統合しても新版の対戦相手を変換しない",async()=>{
  const page=await greenPage();
  page.run(`
    const row=code=>({id:"RRG/S01-"+code,num:1});
    const old={rrgVersion:4,cards:["058","058SP","053","069S"].map(row)};
    const fresh={rrgVersion:5,cards:["058","053","069S"].map(row)};
    const state={decks:[old,fresh],players:[old,fresh].map((d,p)=>({hand:d.cards.map(c=>({...c,uid:p+"-"+c.id+"-0"}))})),
      pending:"0-RRG/S01-058SP-0:cost"};
    const restored=rrgRestore(rrgRestore(state));
  `);
  assert.equal(page.run('restored.pending'),"0-RRG/S01-056SP-0:cost");
  assert.equal(page.run('restored.players[0].hand.map(c=>c.id.slice(8)).join()'),"056,056SP,052,070S");
  assert.equal(page.run('restored.players[1].hand.map(c=>c.id.slice(8)).join()'),"058,053,069S");
  assert.equal(page.run('state.players[0].hand[1].id'),"RRG/S01-058SP");
});

test("赤新版・旧クラウド由来JSONは別名保存しSPを保持、v6の再読込は番号維持",async()=>{
  const deck={title:"赤旧",rrgVersion:4,list:["051SP","053S","054SSP","058SP","069","026","029","030","031","032","033","072","073"].map((n,i)=>({
    card_number:"RRG/S01-"+n,num:i===10?2:4,cx:i>=11
  }))};
  const raw=JSON.stringify([{id:"legacy",deck,cloud:{owner:"example",revision:"1"}}]);
  const storage=new Map([[libraryKey,raw]]);
  const page=launch(fragment(deck),storage,null,100,null,true);
  await page.settle();page.apply(0);
  const [old,saved]=JSON.parse(storage.get(libraryKey));
  assert.deepEqual(old,JSON.parse(raw)[0]);
  assert.equal(saved.deck.rrgVersion,6);
  assert.deepEqual(saved.deck.list.slice(0,5).map(c=>c.card_number.slice(8)),["051","052S","054SEC","056SP","070"]);
  assert.equal(saved.deck.list[3].rrgOriginal[0].id,"RRG/S01-058SP");
});

test("全版照合・全色の連番、レアリティと各トリガー、全版共有能力",async()=>{
  const page=await greenPage();
  const rows=JSON.parse(read("card-data/original-catalog.json")).cards.filter(c=>c.title==="オリジナル2");
  const ids=rows.flatMap(c=>c.variants);
  assert.equal(new Set(ids).size,231);
  const rarities=rows.flatMap(c=>Object.values(c.variantRarities));
  assert.deepEqual(["SR","RRR","SP","SSP","SEC","AGR"].map(r=>rarities.filter(v=>v===r).length),[84,16,18,8,4,1]);
  for(const [i,c] of rows.entries()){
    assert.equal(c.cardNumber,"RRG/S01-"+String(i+1).padStart(3,"0"));
    assert.equal(c.color,"黄緑赤青"[Math.floor(i/25)]);
    assert.deepEqual(c.variants,Object.keys(c.variantRarities));
    for(const id of c.variants)assert.equal(page.run('botDefinition({id:"'+id+'"})===botDefinition(rr('+(i+1)+'))'),true);
  }
  assert.deepEqual(["黄","緑","赤","青"].map(k=>rows.filter(c=>c.color===k).flatMap(c=>c.variants).length),[56,58,58,59]);
  for(const n of [74,75])assert.deepEqual(rows[n-1].triggers,["スタンバイ","ソウル"]);
  for(const n of [99,100])assert.deepEqual(rows[n-1].triggers,["ソウル","ソウル"]);
  assert.equal(rows[41].effects.length,0);
});

test("統合移行・黄と青は同時置換、旧SPと通常の情報、名称で世代を決定",async()=>{
  const page=await greenPage();
  page.run(`
    const pack=(...codes)=>({cards:codes.map(code=>({id:"RRG/S01-"+code,num:1}))});
    const ids=d=>d.cards.map(c=>c.id.slice(8)).join();
    const previous={...pack("007","007S","007SP","013","013S","030SP","038SP","076SSP","077SP","078SP"),rrgVersion:5};
    const converted=rrgPlayable(previous);
  `);
  assert.equal(page.run("ids(converted)"),"013,013S,012,012S,030,038,076SP,083SP,077");
  assert.equal(page.run('converted.cards[0].rrgOriginal[1].id'),"RRG/S01-007SP");
  assert.equal(page.run("ids(rrgPlayable(converted))===ids(converted)&&previous.cards[0].id===rr(7).id"),true);
  assert.equal(page.run('rrgConvert(pack("007","013","077","078")).rrgPending'),true);
  assert.equal(page.run('const named=pack("007","013","077","078");named.cards[0].name=fullNames[13];ids(rrgPlayable(named))'),"013,012,083,077");
  assert.equal(page.run('named.cards[0].name=fullNames[7];ids(rrgPlayable(named))'),"007,013,077,078");
  assert.equal(page.run('const special=pack("013SP");special.cards[0].name=fullNames[13];ids(rrgPlayable(special))'),"013");
  assert.equal(page.run('const mixed=pack("056");mixed.cards[0].rrgOriginal=[{id:rr(58).id+"SP",num:1}];mixed.cards[0].num=2;ids(rrgPlayable({...mixed,rrgVersion:5}))'),"056,056SP");
});

test("黄新版・001の回想ストブ、集中と004のスタンド条件",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("back0",1),k=put("back1",4);b.memory.push(rr(7));pay(2);
    botStageEntry(1,a,"hand",finish);
    b.waiting.push(rr(5));b.deck.push(rr(18),rr(6),rr(23),rr(6),rr(6),rr(6));
    fullActivate(1,a,finish);
  `);
  assert.equal(page.run("b.stock.length===2&&b.hand.length===1&&a.orientation===90&&a.markers.length===0"),true);
  page.run("k.orientation=90;fullActivate(1,k,finish)");
  assert.equal(page.run("!fullReady(1,k)&&b.back1.includes(k)"),true);
  page.run("k.orientation=0;fullActivate(1,k,finish)");
  assert.equal(page.run("b.memory.includes(k)&&rrgIs(b.hand.at(-1),5)"),true);
});

test("黄新版・002の前列除去と024、005終了時のマーカー追加処理",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",2),k=put("front1",5);put("front2",42);own.front0.push(rr(42));
    b.cx.push(rr(24));b.deck.push(rr(18));fire(a,"from_hand_to_stage");
  `);
  assert.equal(page.run('!own.front0.length&&!action(a,"on_attack")&&rrgIs(b.deck.at(-1),18)'),true);
  page.run('put("back0",42);put("back1",42);fire(a,"on_attack");b.cx=[rr(22)];b.memory.push(rr(4));b.deck.push(rr(25));k.markers=[marker(7)];fire(k,"on_attack_end")');
  assert.equal(page.run('b.hand.length>=2&&rrgIs(b.stock.at(-1),25)&&action(k,"on_attack")===1'),true);
});

test("黄新版・007と003は同じ枠で交代、回復、分割打点、回想と戻し",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",7),hero=rr(3);put("back0",42);put("back1",42);
    b.cx.push(rr(23));b.waiting.push(hero);b.clock.push(rr(17));
    fire(a,"from_hand_to_stage");
  `);
  assert.equal(page.run('!action(a,"at_attack_start")'),true);
  page.run('const chooseOrder=botResolveTriggered;botResolveTriggered=(p,actions,done,collect)=>chooseOrder(p,actions.reverse(),done,collect);b.memory.push(rr(4));fire(a,"at_attack_start")');
  assert.equal(page.run('b.front0[0]===hero&&rrgMarkers(hero,7)===1&&!b.clock.length&&rrgAttackGifts(1,hero).length===1'),true);
  page.run(`
    pay(3);b.hand.push(rr(1));own.waiting.push(rr(22),rr(23),rr(24),rr(25));
    const hits=[];botAbilityDamage=(p,n,next)=>{hits.push(n);next({cancelled:true})};
    const choice=sfnChoice;sfnChoice=(p,t,o,d,f)=>t==="運命を超えて"?o[1][1]():choice(p,t,o,d,f);
    fire(hero,"on_attack_end");autoRuleDispatchBoard(1,"at_encore_start",finish);
    autoRuleDispatchBoard(1,"at_end_start",finish);
  `);
  assert.equal(page.run('hits.join()==="1,1"&&b.memory.includes(hero)&&b.waiting.includes(a)&&!b.front0.length'),true);
});

test("黄新版・008は山下1枚を維持し支払い後のXで回収登場、記憶閾値と山下確認",async()=>{
  for(let n=1;n<=4;n++){
    const page=await greenPage();
    page.run(`
      const a=put("front0",8),h=put("front1",3),bottom=own.deck[0];
      const initial=power(h);pay(2);b.waiting.push(rr(42));
      for(let i=1;i<${n};i++)b.memory.push(rr(8));
      fire(a,"from_hand_to_stage");own.waiting.push(rr(1),rr(2));fullActivate(1,a,finish);
    `);
    assert.equal(page.run("own.deck[0]===bottom&&rrgIs(b.front0[0],42)&&power(h)===initial+500*"+n),true);
    assert.equal(page.run("own.deck.length"),n+2);
    assert.equal(page.run("b.stock.length"),Number(n>=2));
    assert.equal(page.run("!stellaCanTarget(h)"),n>=3);
    assert.equal(page.run("rrgAttackGifts(1,h).length"),n===4?4:0);
  }
});

test("黄新版・006と010は記憶から交換し相殺後に復帰、009は付与元不在でも6回",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",10),x=rr(6),ally=put("back0",42);b.waiting.push(x);b.cx.push(rr(22));
    fire(a,"from_hand_to_stage");fire(a,"at_attack_start");
    const rival=rr(3);own.front2.push(rival);own.stock.push(rr(17));fire(x,"on_self_reverse",{opposingUid:rival.uid});
    autoRuleDispatchBoard(1,"at_encore_start",finish);
  `);
  assert.equal(page.run("b.front0[0]===a&&b.memory.includes(x)&&ally.turnLevelBonus===1&&own.stock[0]===rival"),true);
  page.run(`
    put("back1",42);b.front0=[];pay(6);const hits=[];
    b.deck.push(rr(18),rr(1),rr(2),rr(3));botAbilityDamage=(p,n,next)=>{hits.push(n);next()};
    for(const slot of ["front0","front1","front2"]){const h=put(slot,9);fire(h,"own_cx_placed");stellaMove(b,slot,h,"waiting")}
    autoRuleDispatchBoard(1,"at_encore_start",finish);
  `);
  assert.equal(page.run("hits.length===6&&!b.stock.length"),true);
});

test("青新版・076サイド不可と強化、078と080が097を共有し次のドローで登場",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",76),h=put("front1",78),f=put("back0",80);
    botStageEntry(1,a,"hand",finish);h.markers=[marker(80)];b.cx.push(rr(97));
    b.deck.push(rr(42),rr(42),rr(42));fire(h,"on_attack");
  `);
  assert.equal(page.run('botDefinition(a).cannotSideAttack&&a.turnPowerBonus===3000&&b.stock.length===1&&b.hand.length===1'),true);
  page.run(`
    b.waiting.unshift(rr(42),rr(78),rr(42));fire(f,"at_encore_start");
  `);
  assert.equal(page.run('!b.cx.length&&b.memory.includes(f)&&fullCount(1,78)===1'),true);
  page.run('match.turn.number+=2;autoRuleDispatchBoard(1,"at_draw_start",finish)');
  assert.equal(page.run('!fullCount(1,78)&&stellaStage(1).filter(a=>rrgIs(a,78)).length===2'),true);
});

test("青新版・079の3分岐とキャンセル時の再スタンド1回",async()=>{
  for(const [top,want] of [[97,"1,1,1,1"],[3,"2,2"],[42,"3"]]){
    const page=await greenPage();
    page.run(`
      const a=put("front1",79),hits=[];pay(1);b.cx.push(rr(98));
      const inactive=!action(a,"on_attack");a.markers=[marker(4)];b.deck.push(rr(${top}));
      botAbilityDamage=(p,n,next)=>{hits.push(n);next()};fire(a,"on_attack");
      a.orientation=90;b.hand.push(rr(3),rr(4),rr(5),rr(6));
      autoRuleResolveShots(a,{cancelled:true,cards:["a"]},finish);
      const stood=a.orientation===0;a.orientation=90;autoRuleResolveShots(a,{cancelled:true,cards:["b"]},finish);
    `);
    assert.equal(page.run("hits.join()"),want);
    assert.equal(page.run("inactive&&stood&&a.orientation===90&&b.hand.length===2"),true);
  }
});

test("青新版・081の門集中、084の記憶軽減と5回ダメージ、次ターンの再使用",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("back0",81),ev=rr(84),def=botDefinition(ev);pay(10);
    b.deck.push(rr(97),rr(22),rr(24),rr(99),rr(75));
    fullActivate(1,a,finish);b.memory.push(rr(91));a.markers=[marker(4)];
    const discount=autoRulePlayCost(1,def),hits=[];
    botAbilityDamage=(p,n,next)=>{hits.push(n);next()};
    b.hand.push(ev);autoRuleResolveEvent(1,1,def,autoRuleEventEffect(def),finish);
  `);
  assert.equal(page.run("a.orientation===90&&b.hand.length===1&&b.stock.length===9-discount&&hits.length===5"),true);
  assert.equal(page.run('autoRulePlayCost(1,def)===Math.max(0,def.stats.cost-2)&&fullDiscounts(1).length===0'),true);
  assert.equal(page.run('match.turn.number++;fullDiscounts(1).length'),1);
});

test("青新版・082と091の記憶、イベント回収、山下5枚とCXごとのダメージ",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front1",82),d=put("back0",91);b.waiting.push(rr(87));pay(1);
    const before=power(a);b.deck.push(rr(86));fullActivate(1,d,finish);
    b.waiting.unshift(rr(84));botStageEntry(1,a,"hand",finish);
    const encore=autoRuleHandEncoreCards(1,a);b.cx.push(rr(100));own.deck.unshift(rr(99),rr(98));
    const hits=[];botAbilityDamage=(p,n,next)=>{hits.push(n);next()};fire(a,"on_attack");
  `);
  assert.equal(page.run('power(a)===before+6000&&encore.length===1&&rrgIs(b.hand.at(-1),84)&&hits.join()==="1,1"&&rrgAttackGifts(1,a).length===1'),true);
});

test("青新版・086と087は打点キャンセルと非キャンセル3点を区別",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front1",86),eden=rr(87);b.cx.push(rr(99));b.memory.push(eden);b.waiting.push(rr(84),rr(42));
    const soul=botStats(1,a).soul;
    autoRuleResolveShots(a,{cancelled:true,cards:["a"]},finish);
    fullDamageTaken(1,{cancelled:true,cards:[1,2,3]},finish);
    fullDamageTaken(1,{cancelled:false,cards:[1,2]},finish);
  `);
  assert.equal(page.run("b.stock.length===2&&b.hand.length===1&&b.memory.includes(eden)"),true);
  page.run('b.deck.push(rr(1),rr(42),rr(3));fullDamageTaken(1,{cancelled:false,cards:[1,2,3]},finish)');
  assert.equal(page.run("b.stock.length===3&&b.hand.length===2&&!b.memory.length&&botStats(1,a).soul===soul-1"),true);
});

test("青新版・095カウンターの成功時ダメージ禁止と失敗時山上戻し",async()=>{
  for(const success of [true,false]){
    const page=await greenPage();
    page.run(`
      const ev=rr(95),a=rr(3);own.front0.push(a);b.hand.push(ev);
      b.deck.push(rr(42),rr(42),rr(${success?97:42}));pay(5);
      autoRuleResolveEvent(1,0,botDefinition(ev),fullEvent,finish,{attacker:a});
    `);
    assert.equal(page.run('autoRuleOpposingDamageBlocked(1,a)'),success);
    assert.equal(page.run('b.deck.at(-1)===ev&&!ev.faceUp'),!success);
  }
});

test("青新版・085と092・093の登場、088・089・090・094・096の行き先",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",92),d=put("front1",93);
    b.deck.push(rr(97),rr(1),rr(84));fire(a,"from_hand_to_stage");fire(d,"from_hand_to_stage");
    b.deck.push(rr(3),rr(3),rr(3),rr(3));fire(rr(85),"from_stage_to_waiting");
    const dest=[];const event=n=>fullEvent(1,(z="waiting")=>dest.push(z),rr(n));
    b.clock.push(rr(42),rr(42),rr(42),rr(42));b.deck.push(rr(3),rr(42),rr(97));event(88);event(90);
    b.waiting.push(rr(87));event(89);event(94);event(96);
  `);
  assert.equal(page.run('d.orientation===90&&!b.clock.length&&dest.join()==="memory,memory,waiting,stock,waiting"'),true);
});

test("黄新版・011共鳴、014前列、015記憶、016イベント誘発の個別上限",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",11),d=put("front1",14),h=put("back0",16);put("back1",2);
    b.hand.push(rr(19),rr(42),rr(42));b.waiting.push(rr(42),rr(42));
    fire(a,"from_hand_to_stage");fire(a,"on_battle_opponent_reverse");
    const triggers=action(h,"on_own_event");fire(h,"on_own_event");
    b.memory.push(rr(15));pay(4);const hits=[];botAbilityDamage=(p,n,next)=>{hits.push(n);next()};
    autoRuleDispatchBoard(1,"at_encore_start",finish);
  `);
  assert.equal(page.run('a.turnPowerBonus===4000&&triggers===2&&!action(h,"on_own_event")&&hits.length===2&&h.markers.length===1'),true);
});

test("黄新版・017バウンス、018回収、019手札再利用、020名称条件、021枝サーチ",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front1",17),dest=[];own.front0.push(rr(42));
    const event=n=>fullEvent(1,(z="waiting")=>dest.push(z),rr(n));
    const check=()=>autoRuleLegalPlay(1,rr(20),"main","event",{ignoreColor:true,ignoreStock:true});
    const blocked=check();b.level.push(rr(42));fullActivate(1,a,finish);put("back0",2);
    b.deck.push(...Array.from({length:15},()=>rr(42)));event(18);b.waiting.push(rr(15));
    b.hand.unshift(rr(1));event(19);event(20);b.deck.push(rr(22));event(21);
  `);
  assert.equal(page.run('blocked.includes("陽菜")&&!check()&&own.hand.length===1&&fullCount(1,15)===1&&dest.join()==="waiting,hand,waiting,waiting"&&b.hand.some(a=>rrgIs(a,22))'),true);
});

test("統合移行・全色混成の別版を両席へ読み込み一人回しを開始",async()=>{
  const list=["001SP","003SP","007S","008SP","027SSP","028SEC","051SSP","054SEC","076SP","077S","078SEC","024R","100R"].map((n,i)=>({
    card_number:"RRG/S01-"+n,num:i===10?2:4,cx:i>10
  }));
  const saved={id:"rrg-solo",deck:{title:"オリジナル2",rrgVersion:6,list}};
  const page=launch("",new Map([[libraryKey,JSON.stringify([saved])]]),null,101,null,true);
  await page.click("openBotDeckEditor");
  for(const tab of ["editOwnBotDeck","editOpponentBotDeck"]){
    page.click(tab);
    const select=page.get("loadBuilderDeck");
    select.value=saved.id;select.onchange();page.click("applyBuilderDeck");
  }
  assert.equal(page.get("startSoloPractice").disabled,false);
  page.click("startSoloPractice");page.click("confirmMulligan");page.click("confirmMulligan");
  assert.equal(page.run('isSoloPractice()&&match.phase==="active"'),true);
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
  assert.equal(page.run('players.every(b=>[...b.hand,...b.deck].some(c=>c.id==="RRG/S01-078SEC"))'),true);
});

test("統合移行・復活した056SPの旧対戦個体IDと選択を二度復元",async()=>{
  const page=await greenPage();
  page.run(`
    const id=rr(56).id,sp=rr(58).id+"SP";
    const legacy={rrgVersion:5,cards:[{id,num:2,rrgOriginal:[{id:sp,num:1},{id,num:1}]}]};
    const live={decks:[legacy,{cards:[]}],pending:"0-"+id+"-0:cost",
      players:[{hand:[0,1].map(i=>({id,uid:"0-"+id+"-"+i}))},{}]};
    const resumed=rrgRestore(rrgRestore(live));
  `);
  assert.equal(page.run('resumed.pending'),"0-RRG/S01-056SP-0:cost");
  assert.equal(page.run('resumed.players[0].hand.map(c=>c.id.slice(8)).join()'),"056SP,056");
  assert.equal(page.run('resumed.players[0].hand[1].uid'),"0-RRG/S01-056-0");
});

test("黄新版・003のコスト不足、008の非選択とカウンター禁止、016フォーカス",async()=>{
  const page=await greenPage();
  page.run(`
    const h=put("front1",3),k=put("back0",16);put("back1",42);h.markers=[marker(7)];
    b.cx.push(rr(23));fire(h,"on_attack_end");
    b.memory.push(rr(8),rr(8));own.hand.push(rr(70));own.stock.push(rr(1));own.level.push(rr(42),rr(42));
    const defender=rr(42);own.front1.push(defender);autoRuleCounter(0,h,defender,finish);
    const first=stellaCanTarget(h);b.memory.push(rr(8));pay(1);b.waiting.push(rr(18));fire(k,"rrg_focus");
  `);
  assert.equal(page.run('resolved===3&&!own.clock.length&&own.hand.length===1&&first&&!stellaCanTarget(h)&&k.orientation===90&&rrgIs(b.hand[0],18)'),true);
});

test("青新版・082の4枚記憶で084を無料使用、他の記憶を消費しない",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front1",82);b.cx.push(rr(100));b.memory.push(rr(91),rr(91),rr(91),rr(91),rr(87));b.hand.push(rr(84));
    const hits=[];botAbilityDamage=(p,n,next)=>{hits.push(n);next()};
    const choose=sfnChoice;sfnChoice=(p,t,o,d,f)=>t==="神さえ知らない結末"?o[1][1]():choose(p,t,o,d,f);
    fire(a,"on_attack");
  `);
  assert.equal(page.run('resolved===1&&fullCount(1,91)===3&&fullCount(1,87)===1&&hits.join()==="1,1,1,1,1"&&!b.hand.length&&rrgIs(b.waiting.at(-1),84)'),true);
});

test("青新版・099の配置だけでイベント回収、2ソウルのトリガー時は不発",async()=>{
  const page=await greenPage();
  page.run(`
    const song=green(99,"R"),a=put("front1",86);b.waiting.push(rr(84));b.hand.push(song);
    const icons=botTriggerIcons(1,song);
    botResolveTriggerIcons(1,song,finish,{attacker:()=>a,icons});
    const before=b.waiting.length;autoRuleResolvePlay(1,0,"cx",finish);
  `);
  assert.equal(page.run('before===1&&icons.join()==="ソウル,ソウル"&&rrgIs(b.hand[0],84)&&resolved===2'),true);
});

test("黄新版・007の交代は強制、回想辞退でも003は思い出、007は控え室へ",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",7),hero=rr(3),promise=rr(4);
    b.cx.push(rr(23));b.memory.push(promise);
    stellaConfirm=(p,t,d)=>d(false);
    const choose=stellaChoose;
    stellaChoose=(p,t,c,d,o)=>o?.optional?d(null):choose(p,t,c,d,o);
    fire(a,"at_attack_start");
  `);
  assert.equal(page.run('b.front0[0]===a'),true);
  page.run('b.memory.push(hero);fire(a,"at_attack_start")');
  assert.equal(page.run('b.front0[0]===hero&&b.memory.includes(a)&&!rrgMarkers(hero,7)'),true);
  page.run('autoRuleDispatchBoard(1,"at_encore_start",finish)');
  assert.equal(page.run('b.memory.includes(hero)&&b.memory.includes(a)&&!b.front0.length'),true);
  page.run('autoRuleDispatchBoard(1,"at_end_start",finish)');
  assert.equal(page.run('b.waiting.includes(a)&&!b.memory.includes(a)&&b.memory.includes(hero)&&b.memory.includes(promise)'),true);
});

test("黄新版・006と010の再交換は舞台内移動なら強制、領域移動で失効",async()=>{
  const page=await greenPage();
  page.run(`
    b.cx.push(rr(22));
    const start=slot=>{
      const src=put(slot,10),dst=rr(6);b.memory.push(dst);fire(src,"at_attack_start");
      return [src,dst,fullPhase(1,"at_encore_start").at(-1)];
    };
    const [a,x,first]=start("front0");
    stellaMove(b,"front0",x,"back0");first.run(finish);
  `);
  assert.equal(page.run('b.back0.includes(a)&&b.memory.includes(x)'),true);
  page.run(`
    stellaMove(b,"memory",x,"waiting");
    const [c,y,second]=start("front1");
    stellaMove(b,"front1",y,"hand");second.run(finish);
  `);
  assert.equal(page.run('b.memory.includes(c)&&b.hand.includes(y)&&!b.front1.length'),true);
  page.run(`
    const [d,z,third]=start("front2");
    stellaMove(b,"memory",d,"waiting");stellaMove(b,"waiting",d,"memory");third.run(finish);
  `);
  assert.equal(page.run('b.memory.includes(d)&&b.front2.includes(z)'),true);
});

test("黄新版・003が舞台を離れると交代の戻しは失効し007だけ控え室へ",async()=>{
  for(const reenter of [false,true]){
    const page=await greenPage();
    page.run(`
      const src=put("front0",7),hero=rr(3);
      b.cx.push(rr(23));b.memory.push(rr(4),hero);
      fire(src,"at_attack_start");
      const pending=fullPhase(1,"at_encore_start").find(x=>x.label==="交代したキャラを思い出へ");
      stellaMove(b,"front0",hero,"hand");
      if(${reenter})stellaMove(b,"hand",hero,"front1");
      pending.run(finish);
      autoRuleDispatchBoard(1,"at_end_start",finish);
    `);
    assert.equal(page.run('b.waiting.includes(src)&&!b.memory.includes(hero)&&(b.hand.includes(hero)||b.front1.includes(hero))'),true);
  }
});

test("黄新版・006は自身を除く両舞台を選べ、相手のレベル上昇でストック相殺が成立",async()=>{
  const page=await greenPage();
  page.run(`
    const src=put("front0",6),ally=put("back0",42),rival=rr(42),other=rr(6),bottom=rr(17);
    b.memory.push(rr(4));own.front2.push(rival);own.back0.push(other);own.stock.push(bottom);
    const normal=stellaLevel(rival);
    for(let i=0;i<normal;i++)own.level.push(rr(17));
    const context={opposingUid:rival.uid};
    const before=botTriggeredActions(1,src,"on_self_reverse",context).length;
    let seen=[];
    const choose=stellaChoose;
    stellaChoose=(p,t,cards,d)=>{seen=cards;d(cards.find(a=>a===rival))};
    fire(src,"from_hand_to_stage");stellaChoose=choose;
  `);
  assert.equal(page.run('seen.length===3&&!seen.includes(src)&&[ally,rival,other].every(a=>seen.includes(a))'),true);
  assert.equal(page.run('before===0&&stellaLevel(rival)===normal+1&&!ally.turnLevelBonus'),true);
  page.run('fire(src,"on_self_reverse",context)');
  assert.equal(page.run('own.stock.includes(rival)&&own.waiting.includes(bottom)&&stellaLevel(rival)===normal'),true);
});

test("黄新版・001全版の登場マーカーは裏向き、回想は表向きから裏向きストック",async()=>{
  const page=await greenPage();
  page.run(`
    const a=put("front0",1),target=rr(5);
    b.waiting.push(target);
    fire(a,"from_hand_to_stage");
  `);
  assert.equal(page.run('a.markers[0].card===target&&!a.markers[0].faceUp&&!target.faceUp'),true);
  for(const suffix of ["","S","SP"]){
    const text=page.run('botDefinition(green(1,"'+suffix+'")).sourceText');
    assert.match(text,/裏向きでマーカーとして置く/);
    assert.match(text,/回想.*表向き.*ストック置場に裏向き/);
  }
  page.run(`
    const second=put("back0",1),recall=rr(7);b.memory.push(recall);
    let visible=false;
    const stock=fullStockMarker;
    fullStockMarker=(p,c,d)=>{
      visible=c.markers[0].faceUp&&recall.faceUp;
      stock(p,c,d);
    };
    rrgRecallActions(1,second)[0].run(finish);
  `);
  assert.equal(page.run("visible&&b.stock.includes(recall)&&!recall.faceUp&&!second.markers.length"),true);
});

test("青新版・099と100の通常版・RRRと099のAGRは任意回収後に異なる2体へソウル＋1",async()=>{
  for(const [n,s,count,mode] of [[99,"A",3,"take"],[99,"",0,"take"],[100,"R",1,"empty"],[99,"R",3,"decline"],[100,"",2,"take"]]){
    const page=await greenPage();
    page.run(`
      const song=green(${n},"${s}"),event=rr(84),mode="${mode}";
      const stage=["front0","back1","front1"].slice(0,${count}).map(slot=>put(slot,42));
      const base=stage.map(a=>botStats(1,a).soul);
      if(mode!=="empty")b.waiting.push(event);
      const choose=stellaChoose,seen=[];
      stellaChoose=(p,t,cards,d,o)=>{
        if(o?.optional&&mode==="decline")return d(null);
        if(t.startsWith("ソウル＋1")){
          if(o.optional||cards.some(a=>!stage.includes(a)||seen.includes(a)))throw Error("対象不正");
          seen.push(cards[0]);
        }
        choose(p,t,cards,d,o);
      };
      b.hand.push(song);autoRuleResolvePlay(1,0,"cx",finish);
    `);
    assert.equal(page.run('resolved===1&&b.hand.includes(event)===(mode==="take")&&b.waiting.includes(event)===(mode==="decline")'),true);
    assert.equal(page.run('seen.length===Math.min(2,stage.length)&&stage.every((a,i)=>botStats(1,a).soul===base[i]+Number(seen.includes(a)))'),true);
    assert.equal(page.run('botTriggerIcons(1,song).join()==="ソウル,ソウル"&&botDefinition(song).sourceText.endsWith("あなたは自分のキャラを2枚選び、そのターン中、ソウルを＋1。")'),true);
    page.run("botEndTurn(1)");
    assert.equal(page.run('stage.every((a,i)=>!a.turnSoulBonus&&autoRuleStat(a,"soul")===base[i])'),true);
  }
});

async function launchAzlEffects(){
  const page=await launchStellaAbility();
  page.run(`
    const az=(n,uid=n,cx=false)=>({...card("001",uid,cx),id:"AZL/S139-"+n});
    const reserve=(n,key="d")=>Array.from({length:n},(_,i)=>az("001",key+i));
    own.deck.push(...reserve(10,"own"));opponent.deck.push(...reserve(6));
    match.turn.player=1;
    const trigger=(source,timing="on_attack")=>botDispatch(source,timing,()=>{},1);
  `);
  return page;
}

test("アズールレーンRR イラストリアスは山上を選んで残し、登場と退場で山札を探せる",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("001EX");
    own.front1.push(c);
    own.deck.push(az("002","lower"),az("003","higher"));
    botTriggeredActions(0,c,"from_hand_to_stage")[0].run(()=>{});
  `);
  ruleButton(page,"2．駆逐艦 ル・マラン");
  ruleButton(page,"選ばない");
  assert.equal(page.run("own.deck.at(-1).uid+':'+own.waiting.at(-1).uid"),"lower:higher");
  page.run(`
    const ship=az("001S","other");
    opponent.front1.push(ship);
    opponent.hand.push(az("064","cost"));
    opponent.stock.push(...reserve(2,"pay"));
    botStageEntry(1,ship,"hand",()=>{});
    botMove(opponent,"front1",0,"waiting");
    autoRuleResolveWaiting(()=>{});
  `);
  assert.equal(page.run("opponent.stock.length"),0);
  assert.equal(page.run("opponent.hand.length"),1);
  assert.equal(page.run("opponent.deck.length"),4);
});

test("アズールレーンRR ル・マランは公開後に手札交換し、退場時は手札をクロックに置く",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("002");opponent.front0.push(c);
    opponent.deck.push(az("030","cx",true),az("064","take"));
    opponent.hand.push(az("003","drop"));
    botStageEntry(1,c,"hand",()=>{});
  `);
  assert.equal(page.run("botStats(1,c).power"),3000);
  assert.equal(page.run("opponent.hand[0].uid"),"take");
  assert.equal(page.run("opponent.waiting.map(x=>x.uid).join()"),"cx,drop");
  page.run('botMove(opponent,"front0",0,"waiting");autoRuleResolveWaiting(()=>{})');
  assert.equal(page.run("opponent.clock[0]?.uid"),"take");
  assert.equal(page.run("opponent.hand.length"),1);
});

test("アズールレーンRR フォーミダブルは対応CX時だけ山上を確認し残りを戻せる",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("003S");opponent.front0.push(c);opponent.front1.push(az("035"));
    opponent.back0.push(az("002"));opponent.level.push(...reserve(2,"level"));
    trigger(c);
  `);
  assert.equal(page.run("botStats(1,c).power"),8000);
  assert.equal(page.run("opponent.hand.length"),0);
  page.run('opponent.cx.push(az("030R","cx",true));trigger(c)');
  assert.equal(page.run("botStats(1,c).power"),10000);
  assert.equal(page.run("botStats(1,c).soul"),2);
  assert.equal(page.run("opponent.deck.length"),5);
  assert.equal(page.run("opponent.hand.length"),1);
});

test("アズールレーンRR デ・ゼーヴェンは登場で回復し山上のレベル＋1点を与える",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("004");opponent.front1.push(c);
    opponent.clock.push(az("002"));opponent.stock.push(...reserve(2,"pay"));
    opponent.hand.push(az("003"));opponent.deck.push(az("035","top"));
    botStageEntry(1,c,"hand",()=>{});trigger(c);
  `);
  assert.equal(page.run("opponent.clock.length+opponent.stock.length+opponent.hand.length"),0);
  assert.equal(page.run("opponent.deck.at(-1).uid"),"top");
  assert.equal(page.run("own.clock.length"),4);
});

test("アズールレーンRR 樫野のCX連動と後列付与はストックを消費し、12枚未満では再発しない",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("034");opponent.front0.push(c);opponent.back0.push(az("002"));
    opponent.stock.push(...reserve(11,"pay"));opponent.waiting.push(...reserve(3,"pick"),az("061","excluded",true));
    opponent.cx.push(az("061R","cx",true));trigger(c);
  `);
  assert.equal(page.run("opponent.stock.length"),14);
  assert.equal(page.run("opponent.waiting[0].uid"),"excluded");
  page.run('autoRuleDispatchBoard(1,"at_encore_start",()=>{})');
  assert.equal(page.run("own.clock.length"),1);
  page.run('own.clock.length=0;autoRuleDispatchBoard(1,"at_turn_end",()=>{})');
  assert.equal(page.run("own.clock.length"),6);
  assert.equal(page.run("opponent.stock.length"),1);
  assert.equal(page.run('azlBackActions(1,"at_turn_end").length'),0);
});

test("アズールレーンRR 大鳳の早出しは相手控え室のCXを参照し回復先はストック",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("035"),lv=()=>autoRuleHandLevel(1,c,botDefinition(c));
    own.waiting.push(az("061","a",true),az("091","b",true));
  `);
  assert.equal(page.run("lv()"),2);
  page.run('own.waiting.push(az("030","c",true))');
  assert.equal(page.run("lv()"),3);
  page.run(`
    opponent.front0.push(c);opponent.back0.push(az("001"));opponent.back1.push(az("002"));
    opponent.hand.push(az("003"));opponent.clock.push(az("004"));botStageEntry(1,c,"hand",()=>{});
    match.turn.player=0;
  `);
  assert.equal(page.run("botStats(1,c).power"),14000);
  assert.equal(page.run("opponent.stock.at(-1).uid"),"004");
});

test("アズールレーンRR ファンシーは攻撃終了時のストック3枚以下でストックに移動",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("064");opponent.front1.push(c);opponent.back0.push(az("001"));
    botStageEntry(1,c,"hand",()=>{});opponent.stock.push(...reserve(4,"pay"));trigger(c,"on_attack_end");
  `);
  assert.equal(page.run("botStats(1,c).power"),3500);
  page.run('autoRulePay(1,1);trigger(c,"on_attack_end")');
  assert.equal(page.run("opponent.stock.at(-1)===c"),true);
  assert.equal(page.run("opponent.front1.length"),0);
});

test("アズールレーンRR ビスマルクはドロー前にストックを増やし連動2回の艦船だけを回収",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("065");opponent.front1.push(c);opponent.back0.push(az("001"));
    autoRuleDispatchBoard(1,"at_draw_start",()=>{});
    opponent.cx.push(az("091","cx",true));
    opponent.deck.push(az("061","miss",true),az("096","hit"));trigger(c,"on_battle_opponent_reverse");
  `);
  assert.equal(page.run("opponent.stock.length"),1);
  assert.equal(page.run("opponent.hand[0].uid"),"hit");
  assert.equal(page.run("opponent.waiting[0].uid"),"miss");
  assert.equal(page.run("botStats(1,c).power"),7500);
});

test("アズールレーンRR プリンツ・オイゲンはレベル置場の重複を除外し経験6で3点",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("066");opponent.front0.push(c);
    opponent.level.push(az("066S","level"),az("066","copy"));
  `);
  assert.equal(page.run("azlLevelActions(1).length"),0);
  page.run(`
    opponent.level[1]=az("035");opponent.deck.push(az("064","red"));
    match.turn.number++;match.turn.player=0;setTurnPhase("main");
  `);
  assert.ok(page.run('sfnActive(c,"noReverse")'));
  page.run('match.turn.player=1;opponent.cx.push(az("093A","cx",true));opponent.stock.push(az("001"));trigger(c,"on_attack_end")');
  assert.equal(page.run("own.clock.length"),3);
});

test("アズールレーンRR アンカレッジは正面リバース時に味方をレストして空き後列へ",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("095");opponent.front0.push(c);opponent.front2.push(az("001"));
    own.front2.push(az("003"));botStageEntry(1,c,"hand",()=>{});trigger(c,"on_attack_end");
  `);
  assert.equal(page.run("botStats(1,c).power"),3500);
  assert.equal(page.run("opponent.front2.length"),1);
  page.run('own.front2[0].orientation=180;trigger(c,"on_attack_end")');
  assert.equal(page.run("opponent.back0[0].orientation"),90);
});

test("アズールレーンRR ボルチモアは非キャンセル時だけ次の相手ターンまで回避能力を付与",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("096");opponent.front0.push(c);opponent.cx.push(az("123R","cx",true));trigger(c);
    azlDamage(1,c,{cards:["x"],cancelled:true},()=>{});
  `);
  assert.equal(page.run("opponent.deck.length"),1);
  assert.equal(page.run("azlFrontActions(1,c).length"),0);
  page.run('azlDamage(1,c,{cards:["x"],cancelled:false},()=>{});match.turn.number++;match.turn.player=0;azlFrontActions(1,c)[0].run(()=>{})');
  assert.equal(page.run("opponent.hand.includes(c)"),true);
  assert.equal(page.run("azlFrontActions(1,c).length"),0);
});

test("アズールレーンRR ナヒーモフは手札からの登場ターンだけ追加打点を処理",async()=>{
  const page=await launchAzlEffects();
  page.run(`
    const c=az("097");
    botSlots.forEach((slot,i)=>opponent[slot].push(i?az("001","ally"+i):c));
    opponent.waiting.push(az("002"));opponent.hand.push(az("003"));
    botStageEntry(1,c,"hand",()=>{});
  `);
  assert.equal(page.run("botStats(1,c).power"),13500);
  assert.equal(page.run("opponent.stock.length"),1);
  page.run('trigger(c);match.turn.number++;opponent.stock.push(az("064"));opponent.hand.push(az("035"));trigger(c)');
  assert.equal(page.run("own.clock.length"),2);
  assert.equal(page.run("opponent.stock.length"),1);
});

test("アズールレーンRR 全12種と対応CX5種を両席に読み込んで1人回しを開始できる",async()=>{
  const numbers=["001EX","002","003","004","034","035","064","065","066","095","096","097"];
  const list=numbers.map((n,i)=>({card_number:"AZL/S139-"+n,num:i<6?4:3,cx:false}));
  for(const [i,n] of ["030R","061","091","093A","123"].entries()){
    list.push({card_number:"AZL/S139-"+n,num:i<3?2:1,cx:true});
  }
  const saved={id:"azl-solo",deck:{title:"アズレン RR",list}};
  const page=launch("",new Map([[libraryKey,JSON.stringify([saved])]]),null,101,null,true);
  await page.click("openBotDeckEditor");
  for(const tab of ["editOwnBotDeck","editOpponentBotDeck"]){
    page.click(tab);
    const select=page.get("loadBuilderDeck");
    select.value=saved.id;
    select.onchange();
    page.click("applyBuilderDeck");
    assert.equal(page.get("builderTitleFilter").value,"AZL");
  }
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  assert.equal(page.get("startSoloPractice").disabled,false);
  page.click("startSoloPractice");
  assert.equal(page.run("isSoloPractice()"),true);
  page.click("confirmMulligan");
  page.click("confirmMulligan");
  assert.equal(page.run("match.phase"),"active");
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

async function launchEarlierAzl(){
  const page=await launchAzlEffects();
  page.run(`
    let serial=0;
    const old=(number,uid="old"+(++serial))=>{
      const id="AZL/S"+number;
      return {...card("001",uid,findBotCard(id).type==="climax"),id};
    };
    const b=opponent,stage=(number,slot="front0")=>{
      const x=old(number);b[slot].push(x);return x;
    };
    const play=x=>botStageEntry(1,x,"hand",()=>{});
    const fire=(x,t="on_attack",ctx={})=>botDispatch(x,t,()=>{},1,ctx);
    const cx=n=>{b.cx.length=0;return stage(n,"cx")};
    const exp=n=>{b.level.length=0;for(let i=0;i<n;i++)stage("102-004","level")};
    const pay=n=>b.stock.push(...reserve(n,"pay"+serial++));
  `);
  return page;
}

test("アズールレーン旧弾RR 全29種と対応CX14種の各版が同一の実装を参照する",async()=>{
  const page=await launchEarlierAzl();
  const entries=page.run(`
    const earlier=botCatalog.cards.filter(c=>/^AZL\\/S1(02|19)-/.test(c.cardNumber)&&!c.catalogOnly&&c.effects[0].id.startsWith("azl-"));
    earlier.filter(c=>c.rarity==="RR").length
  `);
  assert.equal(entries,29);
  assert.equal(page.run("earlier.length"),43);
  assert.ok(page.run('earlier.every(c=>c.variants.every(id=>botDefinition({id})===c))'));
  assert.equal(page.run('earlier.flatMap(c=>c.effects).filter(e=>e.type==="auto"&&!azlActions[e.id]).map(e=>e.id).join()'),"");
});

test("アズールレーン旧弾RR ユニコーンの集中とアンコール開始時の1点・回復",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const u=stage("102-001");pay(4);b.deck.push(old("102-031"));
    resolveBrainstorm(1,u,botDefinition(u).effects.find(e=>e.brainstorm).brainstorm,()=>{});
  `);
  assert.equal(page.run("u.orientation+':'+b.hand.length+':'+b.stock.length"),"90:1:3");
  page.run(`
    for(const slot of botSlots.slice(1))stage("102-002",slot);
    b.clock.push(old("119-001"));fire(u,"at_encore_start");
  `);
  assert.equal(page.run("own.clock.length"),0);
  page.run('u.orientation=0;fire(u,"at_encore_start")');
  assert.equal(page.run("own.clock.length+':'+b.clock.length+':'+u.orientation"),"1:0:90");
});

test("アズールレーン旧弾RR 初弾ベルファストは箱特典CXでも回収し、被フロントで2枚戻す",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-003");stage("102-002","back0");cx("102-141");fire(c);
  `);
  assert.equal(page.run("b.hand.length"),1);
  assert.equal(page.run("botStats(1,c).power"),7500);
  page.run('pay(1);fire(c,"palette_front_defence")');
  assert.equal(page.run("b.hand.length+':'+stellaStage(1).length"),"2:0");
});

test("アズールレーン旧弾RR チェシャーは前列かつ経験6以上のCX配置時に山上のレベル＋1点",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-004"),placedCx=cx("102-142");exp(1);
    b.deck.push(old("102-037"));fire(c,"own_cx_placed",{placedCx});
  `);
  assert.equal(page.run("own.clock.length"),0);
  page.run('exp(2);fire(c,"own_cx_placed",{placedCx})');
  assert.equal(page.run("own.clock.length"),4);
});

test("アズールレーン旧弾RR 長門の早出しと重桜応援、島風の返しまでの補正",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-036"),n=old("102-037");exp(1);
    for(const slot of ["front2","back0","back1"])stage("119-035",slot);
  `);
  assert.equal(page.run("autoRuleHandLevel(1,n,botDefinition(n))"),2);
  page.run('b.front1.push(n);cx("102-147");fire(c);fire(c,"on_attack_end")');
  assert.equal(page.run("botStats(1,c).power"),11000);
  assert.equal(page.run("b.hand.length"),1);
  page.run("match.turn.player=0;match.turn.number++;botEndTurn(1)");
  assert.equal(page.run("botStats(1,c).power"),5000);
  assert.equal(page.run("match.turn.number++;botStats(1,c).power"),4000);
});

test("アズールレーン旧弾RR 信濃は9枚中のCXごとに1点を別々に処理",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-038");exp(2);cx("102-146");b.hand.push(...reserve(2,"cost"));
    b.deck.push(...reserve(2,"more"),old("102-031"),old("102-032"));
    own.deck.push(old("102-031"));fire(c);
  `);
  assert.equal(page.run("b.deck.length+':'+own.clock.length+':'+own.waiting.length"),"1:1:1");
});

test("アズールレーン旧弾RR ザラは他の艦船がフロントされた場合だけ退避できる",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-073","back0"),defender=stage("102-036");pay(1);
    fire(c,"palette_other_front",{defender,defending:()=>defender});
  `);
  assert.ok(page.run("b.hand.includes(defender)&&b.waiting.includes(c)&&!b.stock.length"));
});

test("アズールレーン旧弾RR 魔女の宴の手貼りとトリガーでスタンド・移動制限を区別",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    match.turn.phase="climax";exp(1);const c=old("102-074"),enemy=old("119-039");
    own.front1.push(enemy);b.waiting.push(c);b.hand.push(old("102-150"),old("102-001"));
    autoRuleResolvePlay(1,0,"cx",()=>{});
  `);
  assert.ok(page.run("b.front0[0]===c&&c.orientation===0&&!b.cx.length&&!oshiCanMove(enemy)"));
  assert.equal(page.run("autoRuleHandEncoreCards(1,c).length"),1);
  page.run('match.turn.number+=2;match.turn.phase="attack";b.waiting.push(old("102-074"));oshiStandby(1,()=>{})');
  assert.ok(page.run("oshiCanMove(enemy)&&b.front1[0].orientation===90"));
});

test("アズールレーン旧弾RR ブレマートンは落ちた2枚のレベル合計で回収範囲とソウルを判定",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-101");stage("102-003","back0");stage("102-003","back1");cx("102-155");
    b.deck.push(old("102-031"),old("102-074"));fire(c);
  `);
  assert.equal(page.run("azlNumber(b.hand[0])+':'+c.turnSoulBonus"),"102-074:1");
});

test("アズールレーン旧弾RR ニュージャージーはVol.2の別名を打点に数えずユニオンを強化",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-102");stage("102-102","front2");const other=stage("119-097","back0");
    exp(2);pay(1);cx("102-156");fire(c);
  `);
  assert.equal(page.run("own.clock.length"),2);
  assert.equal(page.run("botStats(1,other).power"),3500);
  assert.equal(page.run("b.cx.pop();botStats(1,other).power"),2500);
});

test("アズールレーン旧弾RR ローンはレベル置場を強化し、チェシャーの交換で補正が消える",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const r=stage("119-067","back0"),c=stage("119-002");const low=stage("102-003","level");
    fire(r,"lily_main_start");
  `);
  assert.equal(page.run("botStats(1,c).power"),6500);
  page.run('b.waiting.push(old("102-037"));play(c)');
  assert.equal(page.run("azlExp(1)+':'+stellaLevel(low)"),"3:1");
  page.run('pay(1);let checks=1;fire(c,"on_attack",{setTriggerChecks:n=>checks=n})');
  assert.equal(page.run("checks"),2);
});

test("アズールレーン旧弾RR 軽空母ユニコーンは中央3回・端2回でソウルアイコンを確認",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("119-004","front1"),d=stage("119-004");cx("119-032");
    for(let i=0;i<5;i++)b.deck.push(old("102-004"));
    fire(c);
  `);
  assert.equal(page.run("own.clock.length"),3);
  page.run("fire(d)");
  assert.equal(page.run("own.clock.length"),5);
});

test("アズールレーン旧弾RR 信濃の山札戻しと同名コスト、綾波の再スタンドは1回まで",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("119-038","back0"),a=stage("119-039");
    b.waiting.push(old("119-001"));play(c);b.hand.push(old("119-038"));
  `);
  assert.ok(page.run("b.deck.length===7&&azlShinanoReady(1)"));
  page.run('azlShinanoStock(1,()=>{});exp(3);cx("119-064");b.hand.push(...reserve(2,"cost"));fire(a,"on_attack_end")');
  assert.ok(page.run("a.orientation===0&&azlBlocksEvent(1,a)&&b.stock.length===1"));
  page.run('a.orientation=90;fire(a,"on_attack_end")');
  assert.equal(page.run("a.orientation"),90);
});

test("アズールレーン旧弾RR エンタープライズのトリガーは黄青の艦船だけ、最大2回",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("119-099");exp(2);pay(2);cx("119-128");b.hand.push(old("119-001"));
    let checks=1;fire(c,"on_attack",{setTriggerChecks:n=>checks=n});
    const check=n=>botResolveAttackTrigger(1,old(n),()=>c,()=>{});
    check("119-035");check("119-001");check("119-097");check("102-001");
  `);
  assert.equal(page.run("checks+':'+own.clock.length+':'+b.stock.length"),"2:6:4");
});

test("アズレン旧RR クリーブランドとシリアスは控え室の艦船をクロックの一番下に置きサーチ",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-100"),s=stage("119-001","back0");pay(2);
    b.clock.push(old("119-067"));b.waiting.push(old("102-037"),old("102-004"));
    play(c);play(s);b.deck.push(old("119-003"));fire(c,"azl_climax_start");
  `);
  assert.equal(page.run("b.hand.length+':'+b.stock.length+':'+azlNumber(b.clock[0])"),"2:0:102-004");
  assert.equal(page.run("botStats(1,s).power"),2500);
  assert.equal(page.run("c.turnPowerBonus"),500);
});

test("アズレン旧RR ジャン・バールはコスト支払い後のストックでパワーを再計算",async()=>{
  const page=await launchEarlierAzl();
  page.run('const c=stage("102-002");pay(3);b.hand.push(old("119-035"))');
  assert.equal(page.run("botStats(1,c).power"),2000);
  page.run("play(c)");
  assert.equal(page.run("botStats(1,c).power+':'+b.hand.length"),"3500:1");
});

test("アズレン旧RR ローンのソウル減少とフリードリヒの経験8による4点",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-075"),f=stage("102-076","front1"),enemy=old("119-003");own.front2.push(enemy);
    exp(2);pay(4);b.hand.push(old("102-099"));match.turn.player=0;
    autoRuleDispatchBoard(1,"at_opponent_attack_start",()=>{});
    match.turn.player=1;cx("102-095");fire(f);
  `);
  assert.equal(page.run("enemy.turnSoulBonus"),-2);
  assert.equal(page.run("own.clock.length"),0);
  assert.equal(page.run("exp(3);fire(f);own.clock.length"),4);
});

test("アズレン旧RR パーミャチの初弾はレベル、Vol.2の連動後は艦船判定で戻る",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const a=stage("102-099"),d=stage("119-098","front1");exp(2);
    b.deck.push(old("119-001"));fire(a,"on_self_reverse");
    b.waiting.push(old("102-002"));fire(d,"own_cx_placed",{placedCx:cx("119-127")});
    match.turn.number++;fire(d,"on_self_reverse");
  `);
  assert.ok(page.run("b.hand.includes(d)&&b.front0.includes(a)&&b.hand.length===2"));
  assert.ok(page.run('b.deck.push(old("102-036"));fire(a,"on_self_reverse");b.hand.includes(a)'));
});

test("アズレン旧RR 軽巡洋艦ベルファストは経験6でリバースした相手を山上送り",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("119-003"),enemy=old("119-035");exp(2);own.front2.push(enemy);
    b.clock.push(old("102-031"));b.hand.push(old("102-101"));play(c);
    autoRuleResolveReversals(botBattle(1,"front0",c.uid,enemy.uid,"front2"),()=>{});
  `);
  assert.equal(page.run("botStats(1,c).power"),11500);
  assert.ok(page.run("own.deck.at(-1)===enemy&&b.stock.length===1&&!b.clock.length"));
});

test("アズレン旧RR 戦艦長門は単独かつ手札4枚以上のときだけリバースしない",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("119-035"),enemy=old("119-003");own.front2.push(enemy);
    b.hand.push(...reserve(4,"hand"));play(c);
    botBattle(1,"front0",c.uid,enemy.uid,"front2");
  `);
  assert.equal(page.run("c.orientation"),0);
  assert.equal(page.run('b.hand.pop();botBattle(1,"front0",c.uid,enemy.uid,"front2");c.orientation'),180);
});

test("アズレン旧RR 駆逐艦島風は登場ターンに手札2枚を使って艦船2枚まで補充",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("119-036");b.hand.push(...reserve(2,"cost"));
    b.deck.push(old("102-031"),old("102-004"));play(c);fire(c);
  `);
  assert.equal(page.run("b.hand.length+':'+b.waiting.length+':'+c.turnPowerBonus"),"2:4:1500");
  assert.equal(page.run('match.turn.number++;fire(c);b.deck.length'),4);
});

test("アズレン旧RR 能代はイベントも回収、エーギルは残ったカードを山上に戻す",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("119-037"),d=stage("119-068","front1");stage("102-003","level");
    b.deck.push(old("102-030"),old("102-001"));cx("119-063");fire(c,"on_battle_opponent_reverse");
    cx("119-094");fire(d);
  `);
  assert.equal(page.run("b.hand.length+':'+b.deck.length+':'+b.waiting.length"),"3:5:0");
  assert.equal(page.run("botStats(1,d).power"),8000);
});

test("アズレン旧RR 戦艦ニュージャージーは山上Lv2以上で回収後に手札交換",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("119-097");b.deck.push(old("102-074"));
    b.hand.push(old("102-031"));b.waiting.push(old("102-004"),old("102-003"));play(c);
  `);
  assert.equal(page.run("b.hand.map(azlNumber).join()"),"102-074");
  assert.equal(page.run("azlNumber(b.waiting.at(-1))"),"102-003");
});

test("アズレン旧RR 新旧混成・箱特典CX入りのデッキを両席に読み込める",async()=>{
  const numbers=["102-001","102-002","102-003","102-036","102-037","119-067","119-068","119-039","119-099","139-001EX","139-002"];
  const list=numbers.map((n,i)=>({card_number:"AZL/S"+n,num:i<10?4:2,cx:false}));
  for(const n of ["102-141","119-064"])list.push({card_number:"AZL/S"+n,num:4,cx:true});
  const saved={id:"azl-all",deck:{title:"アズレン混成",list}};
  const page=launch("",new Map([[libraryKey,JSON.stringify([saved])]]),null,101,null,true);
  await page.click("openBotDeckEditor");
  for(const tab of ["editOwnBotDeck","editOpponentBotDeck"]){
    page.click(tab);
    const select=page.get("loadBuilderDeck");
    select.value=saved.id;select.onchange();page.click("applyBuilderDeck");
    assert.equal(page.get("builderTitleFilter").value,"AZL");
  }
  assert.equal(page.get("startEditedBotBattle").disabled,false);
  assert.equal(page.get("startSoloPractice").disabled,false);
  page.click("startSoloPractice");page.click("confirmMulligan");page.click("confirmMulligan");
  assert.ok(page.run('isSoloPractice()&&match.phase==="active"'));
  assert.deepEqual(ruleCounts(snapshot(page)),[50,50]);
});

test("アズレンR 初弾・共鳴と経験の持続、退場後の解除",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-110"),a=stage("102-009","front1");
    stage("102-102","hand");exp(2);fire(c,"azl_climax_start");
  `);
  assert.equal(page.run("azrPower(1,c)+':'+azrPower(1,a)"),"2000:0");
  page.run("match.turn.number++;exp(3)");
  assert.equal(page.run("azrPower(1,c)+':'+azrPower(1,a)"),"2000:1500");
  page.run('azrMove(1,c,"hand");stellaMove(b,"hand",c,"front0")');
  assert.equal(page.run("azrPower(1,c)"),0);
});

test("アズレンR 初弾・宝配置と再スタンドの回数制限",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-108"),a=stage("102-043","back0");
    fire(a,"own_cx_placed",{placedCx:cx("102-071")});
    cx("102-139");pay(4);stage("102-005","deck");c.orientation=90;fire(c,"on_attack_end");
  `);
  assert.ok(page.run('c.gainedAbilities.includes("azrClock")&&c.orientation===0&&b.stock.length===2'));
  page.run('c.orientation=90;fire(c,"on_attack_end")');
  assert.equal(page.run("c.orientation+':'+b.stock.length"),"90:2");
});

test("アズレンR 初弾・汎用型ブリの強化と起動回収",async()=>{
  const page=await launchEarlierAzl();
  page.run(`
    const c=stage("102-009"),a=stage("102-077","back0");
    autoRuleEventEffect(botDefinition(old("102-030")))(1,()=>{});
    stage("102-005","hand");azlActions["azr-102-077-main"](1,a,()=>{});
  `);
  assert.equal(page.run('stellaLevel(c)+":"+azrPower(1,c)+":"+b.back0.length+":"+b.hand.length'),"4:3000:0:1");
  page.run("match.turn.number+=2");
  assert.equal(page.run("stellaLevel(c)"),3);
});

test("アズレンR Vol.2・イベント制限と前列中央への移動",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const c=stage("119-007","back0");fire(c,"at_opponent_attack_start")`);
  assert.ok(page.run('b.front1[0]===c&&azrBlocked(1)&&!azrBlocked(0)'));
  assert.match(page.run('autoRuleLegalPlay(1,old("102-030"),"main","event")'),/助太刀/);
  page.run('azrMove(1,c,"waiting")');
  assert.equal(page.run("azrBlocked(1)"),false);
});

test("アズレンR Vol.2・登場ターン補正と正面ソウル減少",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const c=stage("119-010"),a=stage("119-075","front1"),x=old("102-010");own.front1.push(x);play(c)`);
  assert.equal(page.run('c.turnPowerBonus+":"+azrSoul(0,x)'),"10500:-1");
  page.run("match.turn.player=0");
  assert.equal(page.run("azrPower(1,c)"),10500);
  page.run('azrMove(1,a,"waiting")');
  assert.equal(page.run("azrPower(1,c)+azrSoul(0,x)"),0);
});

test("アズレンR Vol.2・早出しとクロックからの山札下回復",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const c=stage("119-104"),x=stage("102-005","clock");
    stage("119-008","front1");stage("119-009","back0");stage("119-010","back1");exp(2);play(c)`);
  assert.equal(page.run("autoRuleHandLevel(1,c,botDefinition(c))"),2);
  assert.ok(page.run("b.deck[0]===x&&c.turnPowerBonus===4500"));
});

test("アズレンR 全83種と対応CX17種の効果が各版に登録されている",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const rares=botCatalog.cards.filter(x=>x.cardNumber.startsWith("AZL/")&&x.rarity==="R");
    const addedCx=botCatalog.cards.filter(x=>x.type==="climax"&&x.effects?.some(e=>e.id.startsWith("azr-")))`);
  assert.equal(page.run('["102","119","139"].map(n=>rares.filter(x=>x.cardNumber.startsWith("AZL/S"+n)).length).join()'),"29,27,27");
  assert.equal(page.run("addedCx.length"),17);
  assert.ok(page.run('[...rares,...addedCx].every(x=>!x.catalogOnly&&!x.manualDeckOnly&&x.variants.every(id=>botDefinition({id})===x))'));
  assert.equal(page.run(`[...rares,...addedCx].flatMap(x=>x.effects).filter(e=>
    (e.type==="auto"||e.type==="activated"&&!e.brainstorm&&e.timing!=="backup")&&!azlActions[e.id]).map(e=>e.id).join()`),"");
});

test("アズレンR Vol.3・ボア・ベローは手札から起動し自身も回収できる",async()=>{
  const page=await launchEarlierAzl();
  page.run(`match.turn.phase="main";const c=stage("139-005","hand");stage("102-030","hand");
    azlActions["azr-139-005-hand_main"](1,c,()=>{})`);
  assert.ok(page.run("b.hand.length===1&&b.hand[0]===c&&b.waiting.length===1"));
  assert.equal(page.run('stellaMove(b,"hand",c,"front0");botDefinitionForAbilities(c,1).length'),0);
});

test("アズレンR Vol.3・彰武の付与とルメイの経験コスト、対応CXで回収とストック",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const a=stage("139-009"),c=stage("139-073","front1");let checks=1;
    fire(a,"azl_climax_start");azrAttackActions(1,c,{setTriggerChecks:n=>checks=n})[0].run(()=>{})`);
  assert.equal(page.run('checks+":"+autoRulePlayCost(1,botDefinition(a))+":"+autoRulePlayCost(1,botDefinition(c))'),"2:1:1");
  page.run('exp(1);pay(1);cx("139-092");stage("102-005","waiting");stage("119-005","waiting");fire(c)');
  assert.equal(page.run('autoRulePlayCost(1,botDefinition(c))+":"+b.hand.length+":"+b.stock.length+":"+azrPower(1,c)'),"0:1:1:3000");
});

test("アズレンR Vol.3・藤波の再登場と後列条件",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const a=stage("139-037","back0"),c=stage("139-010");
    autoRuleCollectWaiting();azrMove(1,c,"waiting");autoRuleResolveWaiting(()=>{})`);
  assert.ok(page.run("b.waiting.includes(a)&&stellaStage(1).includes(c)&&c.orientation===90"));
});

test("アズレンR Vol.3・扉で回収したキャラと同名だけを追加回収",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const a=stage("139-067","back0"),c=stage("139-010");exp(1);
    stage("139-005","waiting");stage("139-005","waiting");autoRuleCollectWaiting();
    botResolveAttackTrigger(1,old("139-093"),()=>c,()=>autoRuleResolveWaiting(()=>{}))`);
  assert.equal(page.run('b.hand.map(azlNumber).join()'),"139-005,139-005");
});

test("アズレンR Vol.3・オイゲンへの大活躍と応援は配置によって変化する",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const a=stage("139-070","back0"),c=stage("139-066","front1"),s=stage("139-099","back1")`);
  assert.ok(page.run("frierenExpansionGreatPerformance(0)&&azrPower(1,c)===2500"));
  page.run('azrMove(1,a,"waiting");stellaMove(b,"front1",c,"front0")');
  assert.ok(page.run("!frierenExpansionGreatPerformance(0)&&!azrPower(1,c)"));
});

test("アズレンR Vol.3・白雪は前列でCXを消費して3枚まで回収",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const a=stage("139-041","back0");cx("139-062");fire(a,"at_encore_start")`);
  assert.equal(page.run("b.cx.length"),1);
  page.run('stellaMove(b,"back0",a,"front0");fire(a,"at_encore_start")');
  assert.ok(page.run("b.hand.length===3&&!b.cx.length"));
});

test("アズレンR フッテンは相手が選んだイベントを加え、残りを控え室へ",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const c=stage("102-078"),ev=stage("102-030","deck"),x=stage("102-005","deck");
    pay(1);play(c);let finished=0;botDispatch(c,"on_battle_opponent_reverse",()=>finished++,1)`);
  assert.equal(page.run("finished"),0);
  const choice=page.get("dialogBody").children.find(el=>el.textContent.includes("汎用型ブリ"));
  assert.ok(choice);choice.onclick();
  assert.ok(page.run("finished===1&&b.hand.includes(ev)&&b.waiting.includes(x)&&!b.stock.length"));
});

test("アズレンR ヒンデンブルクは相手がクロック順を決め、CX2枚以上なら控え室へ",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const c=stage("119-075");cx("119-096");pay(4);b.hand.push(...reserve(8,"h"));
    const xs=[old("102-005"),old("102-030"),old("102-031")];own.deck.push(...xs);
    let finished=0;const attack=()=>botDispatch(c,"on_attack",()=>finished++,1);attack()`);
  ruleButton(page,"確認して進む");
  for(const name of ["汎用型ブリ","シェフィールド","メイド隊のご奉仕"]){
    const choice=page.get("dialogBody").children.find(el=>el.textContent.includes(name));
    assert.ok(choice,name);choice.onclick();
  }
  assert.ok(page.run("finished===1&&own.clock[0]===xs[1]&&own.clock[1]===xs[0]&&own.clock[2]===xs[2]"));
  page.run('own.deck.push(old("102-005"),old("139-091"),old("139-093"));attack()');
  ruleButton(page,"確認して進む");
  assert.ok(page.run("finished===2&&own.clock.length===3&&own.waiting.length===3&&!b.stock.length&&!b.hand.length"));
});

test("アズレンR 共鳴はCXフェイズ開始時に1回だけ解決する",async()=>{
  const page=await launchEarlierAzl();
  page.run('const c=stage("102-106");stage("102-102","hand");setTurnPhase("climax")');
  assert.equal(page.run("c.turnPowerBonus"),2000);
});

test("アズレンR シリアスは他の艦船がいる場合だけチョイス連動を解決する",async()=>{
  const page=await launchEarlierAzl();
  page.run('const c=stage("102-008");cx("102-033");fire(c,"on_battle_opponent_reverse")');
  assert.equal(page.run("b.stock.length+b.hand.length"),0);
  page.run('stage("139-006","back0");fire(c,"on_battle_opponent_reverse")');
  assert.equal(page.run('b.stock.length+":"+b.hand.length'),"1:1");
});

test("アズレンR 山札上1枚の操作と門配置時の3枚確認",async()=>{
  const page=await launchEarlierAzl();
  page.run('const a=stage("102-044"),c=stage("102-107","front1");fire(a)');
  assert.equal(page.run('b.deck.length+":"+b.waiting.length'),"5:1");
  page.run('cx("102-139");fire(c,"on_battle_opponent_reverse")');
  assert.equal(page.run('b.deck.length+":"+b.waiting.length+":"+b.hand.length'),"2:4:0");
});

// 各カードの固有条件と解決結果を、同じ初期盤面から独立して確認する。
async function checkAzlCards(t,set,cases){
  const page=await launchEarlierAzl();
  page.run(`
    const noop=()=>{},ship="139-005",add=(zone,id=ship)=>stage(id,zone),
      foe=(id=ship,zone="front2")=>{const x=old(id);own[zone].push(x);return x},
      ally=()=>add("front1"),hand=()=>add("hand"),wait=()=>add("waiting"),
      reverse=c=>fire(c,"on_battle_opponent_reverse"),leave=c=>{azrMove(1,c,"waiting");autoRuleResolveWaiting(noop)},
      combo=(c,n)=>fire(c,"own_cx_placed",{placedCx:cx(n)}),
      triggerCard=(c,n)=>botResolveAttackTrigger(1,old(n),()=>c,noop),
      defend=(c,x)=>fire(c,"palette_other_front",{defender:x,defending:()=>x}),
      power=c=>botStats(1,c).power,level=c=>autoRuleHandLevel(1,c,botDefinition(c)),
      main=c=>{const a=botDefinitionForAbilities(c,1).find(x=>!x.brainstorm);azlActions[a.id](1,c,noop)},
      concentrate=c=>resolveBrainstorm(1,c,botDefinition(c).effects.find(x=>x.brainstorm).brainstorm,noop),
      resetAzl=()=>{
        for(const board of players)for(const z of zones)board[z]=[];
        match.turn.player=1;match.turn.number=5;match.turn.phase="main";
        waitingAbilities.length=0;match.bot.uses={};
        for(let j=0;j<10;j++){add("deck");foe(ship,"deck")}
        autoRuleCollectWaiting();
      };
  `);
  for(const [number,script] of Object.entries(cases)){
    const id=set+"-"+number;
    await t.test(id+" "+page.run('stellaName(old("'+id+'"))'),()=>{
      const result=page.run('(()=>{resetAzl();const c=stage("'+id+'");'+script+'})()');
      assert.equal(result,true,id);
    });
  }
}
test("アズレン個別 初弾",t=>checkAzlCards(t,102,{
  "005":`pay(1);hand();play(c);return !b.stock.length&&b.deck.length===6&&b.hand.length===1&&b.waiting.length===5`,
  "006":`ally();const x=foe();pay(1);hand();play(c);match.turn.number++;return power(c)===3500&&own.hand.includes(x)&&!b.stock.length`,
  "007":`const x=foe();play(c);const before=power(c);pay(3);return before===3000&&power(c)===1500&&!oshiCanMove(x)`,
  "008":`ally();play(c);cx("102-033");reverse(c);return c.turnPowerBonus===1000&&b.stock.length===1&&b.hand.length===1`,
  "009":`add("clock");play(c);exp(2);pay(2);hand();hand();reverse(c);if(!b.stock.length)return false;
    exp(3);reverse(c);return power(c)===11500&&!b.clock.length&&!b.stock.length&&own.clock.length===4`,
  "010":`add("clock");pay(2);hand();hand();autoRuleAttackStart(noop);return c.orientation===90&&own.clock.length===4&&!b.clock.length&&!b.stock.length`,
  "011":`play(c);cx("102-034");fire(c);for(let i=0;i<2;i++)azlDamage(1,c,{cancelled:true,cards:["x"]},noop);
    return own.clock.length===2&&b.hand.length===1&&b.deck.length===7`,
  "030":`azrMove(1,c,"hand");const x=add("front1","102-009");autoRuleResolveEvent(1,0,botDefinition(c),autoRuleEventEffect(botDefinition(c)),noop);
    return b.waiting.includes(c)&&stellaLevel(x)===4&&power(x)===13000`,
  "039":`pay(1);add("deck","102-071");concentrate(c);const ok=c.orientation===90&&b.hand.length===1;
    combo(c,"102-071");return ok&&b.hand.includes(c)&&b.stock.length===1`,
  "040":`const a=ally(),x=foe(),y=foe(ship,"back0");combo(c,"102-071");return x.turnPowerBonus===-1000&&!y.turnPowerBonus&&azrPower(1,a)===500`,
  "041":`pay(1);leave(c);return b.clock[0]===c&&b.front0[0]?.orientation===90&&!b.stock.length&&b.deck.length===9`,
  "042":`azrMove(1,c,"hand");exp(1);hand();hand();const a=ally(),x=foe("119-010");foe(ship,"clock");
    autoRuleCounter(1,x,a,noop);return a.turnPowerBonus===1000&&own.clock[0]===x&&own.waiting.length===1&&!b.hand.length`,
  "043":`ally();const x=foe();foe(ship,"clock");combo(c,"102-071");fire(c);
    azrReverse(1,c,x).forEach(a=>a.run(noop));return own.clock[0]===x&&c.turnPowerBonus===1500`,
  "044":`exp(2);pay(1);hand();const n=b.stock.length;triggerCard(c,"102-071");return azrPower(1,c)===2500&&b.stock.length===n+3`,
  "045":`exp(3);hand();add("clock");play(c);pay(2);hand();fire(c);return !b.clock.length&&!b.stock.length&&own.clock.length===2&&power(c)===11000`,
  "046":`exp(3);const x=foe(),y=foe(ship,"back1");play(c);const h=hand();pay(1);const ok=autoRuleHandEncoreCards(1,c).includes(h);
    fire(c,"on_attack",{attackType:"front"});if(!b.stock.length)return false;fire(c,"on_attack",{attackType:"direct"});
    return ok&&own.hand.includes(x)&&own.hand.includes(y)&&own.clock.length===1`,
  "077":`add("deck","102-031");play(c);const ok=c.turnPowerBonus===1500;hand();main(c);return ok&&!b.front0.length&&b.hand.length===1`,
  "078":`exp(1);pay(1);reverse(c);return power(c)===6000&&b.stock.length===1`,
  "079":`ally();const x=wait();combo(c,"102-096");return power(c)===7500&&stellaStage(1).includes(x)&&x.orientation===0`,
  "080":`azrMove(1,c,"waiting");exp(2);pay(1);match.turn.phase="climax";const z=cx("102-097");fire(z,"on_cx_play");
    const x=foe();azrReverse(1,c,x).forEach(a=>a.run(noop));return c.orientation===0&&!b.cx.length&&!b.stock.length&&power(c)===12000&&own.deck.at(-1)===x`,
  "103":`const a=ally(),z=add("back0");play(c);const ok=sfnActive(c,"sbySide");add("deck","102-031");fire(c,"palette_front_defence");
    return ok&&b.hand.includes(a)&&b.hand.includes(c)&&b.back0.includes(z)`,
  "104":`add("deck","102-031");play(c);add("deck","102-031");fire(c);return c.turnPowerBonus===6000&&b.waiting.length===4`,
  "105":`const a=ally(),x=wait();pay(1);hand();play(c);return c.turnPowerBonus===2000&&a.turnPowerBonus===1000&&b.hand.includes(x)`,
  "106":`add("hand","102-102");fire(c,"azl_climax_start");cx("102-031");reverse(c);return c.turnPowerBonus===2000&&b.stock.length===1`,
  "107":`const h=hand();const ok=autoRuleHandEncoreCards(1,c).includes(h);cx("102-139");reverse(c);return ok&&b.deck.length===7&&b.hand.length===1&&azrPower(1,c)===1500`,
  "108":`add("hand","102-102");fire(c,"azl_climax_start");cx("102-139");pay(2);c.orientation=90;fire(c,"on_attack_end");
    return c.orientation===0&&c.turnPowerBonus===6000&&!b.stock.length`,
  "109":`exp(2);foe("119-104");fire(c);return power(c)===13500&&azrEncore(1,c)`,
  "110":`const early=level(c);play(c);return early===2&&b.deck.length===7&&b.waiting.length===2&&b.stock.length===1`,
  "111":`exp(2);for(const s of botSlots.slice(1))add(s);play(c);pay(2);hand();fire(c);c.orientation=90;fire(c,"on_attack_end");
    return c.turnPowerBonus===3000&&c.orientation===0&&stellaStage(1).length===4&&!b.stock.length`
}));
test("アズレン個別 Vol.2",t=>checkAzlCards(t,119,{
  "005":`const x=wait(),enemy=foe();pay(1);hand();play(c);fire(c);return b.hand.includes(x)&&!b.stock.length&&enemy.turnPowerBonus===-1000`,
  "006":`const x=add("deck","102-005");add("deck","102-030");add("hand","102-031");play(c);return b.hand.includes(x)&&b.hand.length===1&&b.waiting.length===3`,
  "007":`fire(c,"at_opponent_attack_start");return b.front1.includes(c)&&azrBlocked(1)&&!azrBlocked(0)`,
  "008":`exp(1);play(c);triggerCard(c,"102-009");return power(c)===6500&&c.turnSoulBonus===2&&b.stock.length===1`,
  "009":`ally();const x=wait();cx("119-033");reverse(c);const ok=b.hand.includes(x)&&azrPower(1,c)===3000;match.turn.number++;
    return ok&&autoRuleHandEncoreCards(1,c).includes(x)`,
  "010":`play(c);const a=power(c);clearBotTurnModifiers(c);match.turn.player=0;ally();return a===12000&&power(c)===12000`,
  "011":`foe("102-010");fire(c);return c.turnPowerBonus===6000&&c.turnSoulBonus===2`,
  "012":`for(let i=0;i<4;i++)foe(ship,"hand");add("clock");play(c);
    if(own.memory.length!==1||own.hand.length!==3||b.clock.length)return false;
    match.turn.number++;match.turn.player=0;autoRuleDispatchBoard(0,"at_turn_end",noop);return !own.memory.length&&own.hand.length===4`,
  "040":`ally();fire(c);if(b.deck.length!==10)return false;add("back0");fire(c);return b.deck.length===9&&power(c)===3500&&b.waiting.length===1`,
  "041":`const a=ally(),x=wait();hand();pay(1);play(c);fire(c);return c.turnPowerBonus===2000&&a.turnPowerBonus===1000&&b.hand.includes(x)`,
  "042":`azrMove(1,c,"hand");exp(1);pay(1);const a=ally();autoRuleCounter(1,foe(),a,noop);
    return !b.stock.length&&a.turnPowerBonus===2000&&own.waiting.length===3`,
  "043":`exp(2);cx("119-065");for(const s of botSlots.slice(1))add(s);fire(c);
    return azrPower(1,c)===6000&&own.clock.length===1&&own.waiting.length===4`,
  "044":`add("clock");play(c);cx("119-066");fire(c);azlDamage(1,c,{cancelled:true,cards:["x"]},noop);
    return !b.clock.length&&own.clock.length===1&&c.turnPowerBonus===1000`,
  "045":`const a=ally();hand();add("clock");play(c);defend(c,a);return b.stock.length===1&&b.waiting.includes(c)&&a.turnPowerBonus===4500`,
  "069":`add("clock");add("clock");ally();hand();play(c);return b.clock.length===3&&power(c)===3500&&b.hand.length===1&&b.deck.length===9`,
  "070":`const x=wait();cx("119-095");fire(c,"at_encore_start");if(!b.hand.includes(x)||b.cx.length)return false;
    const y=add("deck","102-009");leave(c);return b.hand.includes(y)&&b.deck.length===7`,
  "071":`pay(1);combo(c,"119-033");fire(c,"at_opponent_attack_start");return b.hand.length===1&&!b.stock.length&&b.front1.includes(c)&&b.deck.length===5`,
  "072":`ally();const x=add("waiting","102-009"),y=add("level");play(c);return b.level.includes(x)&&b.waiting.includes(y)&&c.turnPowerBonus===4000`,
  "073":`exp(2);for(const s of botSlots.slice(1,4))add(s);hand();add("clock");play(c);
    return level(c)===2&&power(c)===10000&&b.stock.length===1&&!b.clock.length`,
  "074":`foe(ship,"waiting");play(c);exp(3);combo(c,"119-033");return !own.waiting.length&&own.deck.length===11&&b.stock.length===1`,
  "075":`const x=foe();cx("119-096");pay(2);hand();hand();hand();fire(c);
    return azrSoul(0,x)===-1&&b.stock.length===2&&b.hand.length===3&&!own.clock.length`,
  "100":`const x=foe(),y=add("deck","102-031"),z=add("hand","119-096");pay(1);play(c);
    return own.deck[0]===x&&b.hand.includes(y)&&b.deck.includes(z)&&!b.stock.length`,
  "101":`const x=add("waiting","102-109");add("hand","102-031");triggerCard(c,"139-124");return b.hand.includes(x)&&!b.hand.some(y=>y.cx)`,
  "102":`const x=add("deck","102-009");add("deck","102-005");hand();leave(c);return b.hand.includes(x)&&b.hand.length===1&&b.deck.length===9`,
  "103":`const x=ally();wait();wait();hand();pay(1);play(c);reverse(c);
    return x.orientation===90&&power(c)===6500&&b.hand.length===2&&!b.stock.length`,
  "104":`exp(2);const x=add("clock");play(c);if(b.deck[0]!==x||c.turnPowerBonus!==4500)return false;
    fire(c,"on_self_reverse");return b.hand.includes(c)`,
  "105":`ally();const x=foe();play(c);pay(1);exp(3);cx("119-129");fire(c);
    return x.turnPowerBonus===-1000&&own.clock.length===2&&!b.stock.length&&!b.hand.length`
}));
test("アズレン個別 Vol.3",t=>checkAzlCards(t,139,{
  "005":`fire(c);const ok=c.turnPowerBonus===1500;azrMove(1,c,"hand");hand();const x=wait();
    azlActions["azr-139-005-hand_main"](1,c,noop);return ok&&b.waiting.includes(c)&&b.hand.includes(x)`,
  "006":`const x=ally();const ok=azrPower(1,x)===1000;azrAttackActions(1,x,{}).forEach(a=>a.run(noop));
    pay(1);main(c);return ok&&b.deck.length===5&&b.hand.length===1&&b.waiting.includes(c)&&!b.stock.length`,
  "007":`hand();fire(c,"on_own_event");fire(c,"on_own_event");if(b.deck.length!==9)return false;
    pay(1);add("deck","139-124");concentrate(c);return c.orientation===90&&b.hand.length===2&&!b.stock.length`,
  "008":`const x=add("waiting","102-033");hand();play(c);combo(c,"102-034");if(!b.hand.includes(x))return false;
    leave(c);return b.deck.length===6&&b.hand.length===1&&azlShip(b.hand[0])`,
  "009":`const a=ally();add("back1");fire(c,"azl_climax_start");return power(c)===5500&&[c,a].every(x=>x.gainedAbilities.includes("azrDouble"))&&!b.back1[0].gainedAbilities`,
  "010":`hand();fire(c,"on_attack",{attackNumber:2});if(!b.hand.length)return false;fire(c,"on_attack",{attackNumber:3});
    return power(c)===11500&&own.clock.length===1&&!b.hand.length`,
  "011":`play(c);pay(1);ally();cx("139-031");foe("102-033","deck");foe(ship,"deck");fire(c);
    return own.clock.length===1&&own.waiting.length===1&&!b.hand.length&&!b.stock.length`,
  "012":`add("deck","102-031");play(c);return b.hand.length===1&&azlShip(b.hand[0])&&b.waiting[0].cx&&b.deck.length===9`,
  "036":`const x=add("deck","102-009"),y=add("waiting","139-061");add("hand","102-033");play(c);
    return b.waiting.includes(x)&&b.hand.includes(y)&&!b.stock.length`,
  "037":`const a=ally();defend(c,a);return b.waiting.includes(c)&&a.turnPowerBonus===1000`,
  "038":`const a=ally();add("clock");triggerCard(a,"139-062");return azrPower(1,a)===1000&&!b.clock.length&&!b.stock.length&&b.hand.length===1`,
  "039":`pay(1);hand();ally();fire(c);if(!b.stock.length||b.deck.length!==10)return false;
    add("back0");fire(c);return power(c)===7000&&b.hand.length===1&&b.stock.length===1&&b.deck.length===7`,
  "040":`const x=ally();add("back0");const before=power(c);fire(c);return before===6500&&power(c)===4500&&b.waiting.includes(x)&&b.hand.length===1`,
  "041":`exp(1);for(const s of botSlots.slice(1,4))add(s);cx("139-062");fire(c,"at_encore_start");
    return power(c)===9500&&level(c)===1&&b.hand.length===3&&!b.cx.length`,
  "042":`stellaMove(b,"front0",c,"back0");const x=add("front0","102-009"),y=wait();hand();play(c);
    return azrPower(1,x)===2000&&b.hand.includes(y)`,
  "043":`exp(2);add("clock");pay(2);hand();cx("139-063");fire(c);if(own.clock.length!==3||b.clock.length)return false;
    foe("102-031","deck");fire(c);return own.clock.length===4&&own.waiting.length===1&&!b.stock.length&&azrPower(1,c)===4000`,
  "067":`pay(1);add("deck","139-091");add("deck","139-124");concentrate(c);
    return c.orientation===90&&b.hand.length===1&&b.deck.length===5&&!b.stock.length`,
  "068":`const x=foe();c.orientation=180;fire(c,"on_self_reverse",{opposingUid:x.uid});hand();const y=add("deck","102-009");leave(c);
    return x.orientation===180&&b.hand.includes(y)`,
  "069":`const a=ally(),x=wait();pay(1);hand();play(c);return a.turnPowerBonus===3000&&b.hand.includes(x)&&!b.stock.length`,
  "070":`const a=add("front1","139-066"),x=foe();exp(2);cx("139-093");
    if(azrReverse(1,a,x).length)return false;add("waiting","139-091");
    for(let i=0;i<2;i++)azrReverse(1,a,x).forEach(action=>action.run(noop));
    return frierenExpansionGreatPerformance(0)&&own.clock.length===1&&azrPower(1,a)===1000`,
  "071":`ally();add("back1");pay(1);let n=1;fire(c,"on_attack",{setTriggerChecks:k=>n=k});
    return n===2&&!b.stock.length&&power(c)===6000`,
  "072":`const x=ally();add("back0");wait();wait();triggerCard(x,"139-091");if(b.hand.length!==2)return false;
    defend(c,x);return b.waiting.includes(c)&&autoRuleCannotReverse(1,x)&&b.hand.length===1&&!b.stock.length`,
  "073":`exp(1);const a=wait(),s=wait();pay(1);cx("139-092");fire(c);
    return b.hand.includes(a)&&b.stock.includes(s)&&power(c)===7500&&autoRulePlayCost(1,botDefinition(c))===0`,
  "098":`const x=add("waiting","102-009"),y=add("level");play(c);hand();main(c);
    return b.level.includes(x)&&b.hand.includes(y)&&b.waiting.includes(c)`,
  "099":`stellaMove(b,"front0",c,"back0");const x=add("front0","102-009");add("hand","139-061");add("clock");triggerCard(x,"139-124");
    return azrPower(1,x)===1500&&!b.hand.length&&!b.clock.length`,
  "100":`wait();const x=add("waiting","102-009");hand();play(c);return b.hand.includes(x)&&power(c)===5000`,
  "101":`for(const s of botSlots.slice(1,4))add(s);add("clock");play(c);cx("139-124");fire(c);
    return level(c)===2&&!b.clock.length&&c.turnPowerBonus===1500&&own.clock.length===3`
}));

test("アズレン個別 対応CX",async t=>{
  const page=await launchEarlierAzl();
  const standby=["102-096","102-097","119-095","139-092"];
  const normal=["102-033","102-034","102-071","102-139","119-033","119-065","119-066","119-096","119-129",
    "139-031","139-062","139-063","139-124"];
  for(const id of [...normal,...standby])await t.test(id,()=>{
    const actual=page.run(`(()=>{
      for(const z of [...botSlots,"cx","hand","waiting"])b[z]=[];
      const a=stage("139-005"),x=stage("102-005","waiting"),z=stage("${id}","hand");
      match.turn.phase="climax";autoRuleResolvePlay(1,0,"cx",()=>{});
      const stats=botStats(1,a);
      return [b.cx[0]===z,stats.power,stats.soul,b.front1.includes(x),x.orientation].join();
    })()`);
    assert.equal(actual,standby.includes(id)?"true,1500,1,true,90":"true,2500,2,false,0");
  });
});

test("アズレンR 白鳳は3枚確認後に手札とストックを両方見送れる",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const c=stage("139-039");stage("139-005","front1");stage("139-005","back0");
    stage("139-005","hand");pay(1);match.bot.solo=true;let finished=0;
    botDispatch(c,"on_attack",()=>finished++,1)`);
  const pick=page.get("dialogBody").children.find(el=>el.textContent.includes("ボア・ベロー"));
  assert.ok(pick);pick.onclick();
  for(const text of ["1枚見る","次の1枚を見る","次の1枚を見る","選ばない","選ばない"])ruleButton(page,text);
  assert.ok(page.run('finished===1&&!b.hand.length&&!b.stock.length&&b.waiting.length===5&&c.turnPowerBonus===1000'));
});

test("アズレンR 定安は前列中央のアタック時に山上を残せる",async()=>{
  const page=await launchEarlierAzl();
  page.run(`stage("139-006","back0");const a=stage("139-005","front1"),top=b.deck.at(-1);
    match.bot.solo=true;azrAttackActions(1,a,{})[0].run(()=>{})`);
  ruleButton(page,"山札の上に戻す");
  assert.ok(page.run("b.deck.at(-1)===top&&!b.waiting.length"));
});

test("アズレンR ルメイは経験3でもストックに置かずに終えられる",async()=>{
  const page=await launchEarlierAzl();
  page.run(`const c=stage("139-073");stage("139-005","waiting");stage("102-009","waiting");
    exp(1);pay(1);cx("139-092");match.bot.solo=true;fire(c)`);
  ruleButton(page,"使う");
  const choice=page.get("dialogBody").children.find(el=>el.textContent.includes("ボア・ベロー"));
  assert.ok(choice);choice.onclick();ruleButton(page,"選ばない");
  assert.ok(page.run("b.hand.length===1&&!b.stock.length&&b.waiting.length===2"));
});
