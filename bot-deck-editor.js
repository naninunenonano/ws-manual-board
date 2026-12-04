"use strict";

let botDeckEditorOpen=false;

const connectDeckBuilder=(()=>{
  const get=id=>document.getElementById(id);
  const key="ws-stella-bot-decks-v1";
  const sendaiDeck={
    cards:[
      ["004",4],["003",3],["076",1],["024",4],["023",1],["022",1],["002",4],
      ["019",1],["008",4],["001",4],["T03",4],["025",2],["035",2],["071",4],
      ["030",3],["031",4],["032",4]
    ].map(([number,num])=>({id:"STS/W140-"+number,num}))
  };
  const recipeDeck=(titleCode,entries)=>({
    cards:entries.map(([number,num])=>({id:titleCode+"/"+number,num}))
  });
  const presets={
    daqbe:{deck:stellaDeck,url:"https://ws-tcg.com/deckrecipe/5855/"},
    sendai:{deck:sendaiDeck,url:"https://ws-tcg.com/deckrecipe/5856/"},
    trial:{deck:stellaTrialDeck},
    frierenGreen:{deck:frierenGreenDeck},
    frieren:{deck:frierenDeck,url:"https://ws-tcg.com/deckrecipe/5856/"},
    sakurarium:{url:"https://ws-tcg.com/deckrecipe/5625/",deck:recipeDeck("OSK",[
      ["S121-030",1],["S107-044",4],["S133-037",3],["S133-063",2],["S133-005",1],
      ["S133-046",1],["S107-041",1],["S133-082",3],["S133-081",1],["S107-093",1],
      ["S133-043",4],["S133-001",1],["S133-003",3],["S133-P01",1],["S121-027",4],
      ["S107-035",3],["S133-061",4],["S121-065",2],["S133-095",2],["S133-059",4],
      ["S133-060",4]
    ])},
    r6d3n:{url:"https://ws-tcg.com/deckrecipe/5652/",deck:recipeDeck("OSK",[
      ["S107-044",4],["S133-037",3],["S133-063",4],["S133-005",1],["S133-013",4],
      ["S107-014",1],["S133-046",1],["S107-041",1],["S121-073",1],["S133-043",4],
      ["S133-079",1],["S133-001",4],["S133-003",4],["S121-033",2],["S121-034",2],
      ["S121-069",1],["S133-061",4],["S133-059",4],["S133-060",4]
    ])},
    vhl0:{url:"https://ws-tcg.com/deckrecipe/5651/",deck:recipeDeck("OSK",[
      ["S107-044",4],["S133-037",2],["S133-063",3],["S133-005",1],["S107-014",1],
      ["S121-047",1],["S107-041",1],["S107-095",2],["S121-045",2],["S133-043",4],
      ["S133-078",2],["S133-079",1],["S107-001",1],["S133-003",4],["S133-P01",2],
      ["S107-034",2],["S121-027",4],["S121-034",1],["S133-061",4],["S133-059",4],
      ["S133-060",4]
    ])},
    aogiri:{url:"https://ws-tcg.com/deckrecipe/5855/",deck:recipeDeck("AOH",[
      ["W127-003",2],["W127-008",4],["W127-065",2],["W127-108",1],["W127-032",4],
      ["W127-033",4],["W127-070",1],["W127-014",4],["W127-005",1],["W127-028",3],
      ["W127-038",2],["W127-084",4],["W127-063",4],["W127-T09",3],["W127-102",2],
      ["W127-109",1],["W127-025",4],["W127-058",4]
    ])},
    lilyChoice:{deck:recipeDeck("ALL",[
      ["S76-003",1],["S127-037",1],["S127-052",4],["S127-055",2],["S127-007",4],
      ["S127-043",2],["S127-002",4],["S127-005",4],["S127-001",4],["S76-001",4],
      ["S127-051",4],["S90-068",1],["S127-090",4],["S76-071",1],["S127-083",2],
      ["S127-024",4],["S127-026",3],["S127-069",1]
    ])},
    sbyUzuki:{url:"https://decklog.bushiroad.com/view/18M8K6",deck:recipeDeck("SBY",[
      ["W136-003",4],["W114-002",1],["W136-008",2],["W64-052",2],["W114-063",1],
      ["W136-018",1],["W136-005",3],["W136-014",1],["W136-002",4],["W136-P03S",1],
      ["W136-004",1],["W136-009",4],["W114-001",4],["W136-001",4],["W114-047",4],
      ["W114-064",1],["W136-054",1],["W136-082",1],["W136-021",2],["W136-022",4],["W136-023",4]
    ])},
    personaWonder:{url:"https://www.ws-cardlist.com/?p=28426",deck:recipeDeck("PRS",[
      ["S138-059",4],["S138-062",3],["S138-063",3],["S138-064",4],["S138-069",3],["S138-072",2],
      ["S138-073",4],["S138-083",3],["S138-084",3],["S138-075",1],["S138-087",1],
      ["S138-060",3],["S138-061",4],["S138-092",4],["S138-094",4],["S138-096",4]
    ])},
    gbfChoice:{deck:recipeDeck("GBF",[
      ["S134-001",4],["S134-002",4],["S134-003",3],["S134-004",4],["S134-005",3],
      ["S134-006",2],["S134-008",2],["S134-014",4],["S134-015",2],["S134-016",4],
      ["S134-020",2],["S134-025",1],["S134-055",3],["S134-093",4],
      ["S134-021",2],["S134-022",3],["S134-023",3]
    ])},
    gbfTreasure:{deck:recipeDeck("GBF",[
      ["S134-001",3],["S134-003",3],["S134-005",2],["S134-013",3],["S134-025",4],
      ["S134-027",4],["S134-035",4],["S134-055",4],["S134-056",4],["S134-058",3],
      ["S134-059",2],["S134-093",3],["S134-097",3],["S134-051",4],["S134-052",4]
    ])},
    thpReimu:{deck:recipeDeck("THP",[
      ["S130-001",4],["S130-002",2],["S130-059",2],["S130-061",4],["S130-063",4],
      ["S130-064",4],["S130-068",2],["S130-070",2],["S130-074",3],["S130-T03",2],
      ["S130-T04",2],["S130-T12",2],["S130-T14",2],["S130-T15",4],["S130-T21",3],
      ["S130-083",4],["S130-085",4]
    ])},
    thpChoice:{deck:recipeDeck("THP",[
      ["S130-001",4],["S130-002",4],["S130-003",4],["S130-004",4],["S130-007",4],
      ["S130-T03",4],["S130-T04",2],["S130-T07",4],["S130-059",3],["S130-070",2],
      ["S130-068",2],["S130-T12",2],["S130-T14",3],["S130-025",4],["S130-026",4]
    ])},
    prdSeasonTwo:{deck:recipeDeck("PRD",[
      ["W100-001",4],["W100-E04S",4],["W100-E08S",3],["W100-080",2],["W100-043",3],
      ["W84-028",3],["W100-082",4],["W100-081",2],["W100-002",4],["W100-027",3],
      ["W100-083",2],["W100-E10S",2],["W100-E05S",3],["W100-085",3],["W100-022",4],["W100-107",4]
    ])},
    prdLegacy:{deck:recipeDeck("PRD",[
      ["W100-001",4],["W100-003",4],["W100-E04S",4],["W84-028",4],["W84-031",3],
      ["W84-029",4],["W100-E02S",3],["W84-002",4],["W100-027",3],["W100-E10S",3],
      ["W100-043",2],["W100-E05S",2],["W100-004",2],["W84-025",4],["W84-051",4]
    ])},
    sakuraChoice:{deck:recipeDeck("CCS",[
      ["W113-041",4],["W113-050",4],["W113-051",4],["W113-053",2],["W113-059",2],
      ["W113-074",3],["W113-076",2],["W113-001",4],["W113-018",1],["W113-P01",2],
      ["W113-003",4],["W113-002",2],["W113-021",3],["W113-022",1],["W113-069",2],
      ["W113-097",2],["W113-023",4],["W113-024",4]
    ])},
    empty:{deck:{cards:[]}}
  };
  const tabs=[get("editOwnBotDeck"),get("editOpponentBotDeck"),get("editNewDeck")];
  const list=get("botDeckCardRows"), totals=get("botDeckTotals"), notice=get("botDeckEditorNotice");
  const start=get("startEditedBotBattle"), apply=get("applyBotDeckPreset");
  const save=get("saveBuiltOnlineDeck"), deckName=get("builtOnlineDeckName");
  const presetSelect=get("botDeckPreset"), savedSelect=get("loadBuilderDeck");
  const load=get("applyBuilderDeck"), titleFilter=get("builderTitleFilter");
  const includedOnly=get("builderIncludedOnly"), remove=get("deleteBuilderDeck");
  const colorFilter=get("builderColorFilter"), levelFilter=get("builderLevelFilter"), nameFilter=get("builderNameFilter");
  const normalizeName=value=>String(value??"").normalize("NFKC").toLowerCase().replace(/\s/g,"")
    .replace(/[ぁ-ゖ]/g,char=>String.fromCharCode(char.charCodeAt(0)+96));
  let counts,cards=[],editing=0,newDraft={},readSavedDecks;
  const copyLimitGroups=new Map();
  const newDeck=()=>editing===2;
  const currentDeck=()=>newDeck()?newDraft:counts[editing];
  function setCurrentDeck(deck){
    if(newDeck())newDraft=deck;
    else{
      counts[editing]=deck;
      saveCounts();
    }
  }
  function refreshPresetSource(){
    const preset=presets[presetSelect.value];
    get("botDeckPresetSource").hidden=!preset?.url;
    if(preset?.url)get("botDeckPresetLink").href=preset.url;
  }
  const rowUpdates=[];
  const variants=card=>CardCatalog.cardNumbers(card);
  const totalCopies=(deck,ids)=>ids.reduce((sum,id)=>sum+(deck[id]??0),0);
  const limitIds=card=>copyLimitGroups.get(card.copyLimitGroup)??variants(card);
  const exceedsCopyLimit=deck=>cards.some(card=>totalCopies(deck,limitIds(card))>4);
  const fromPreset=deck=>Object.fromEntries(deck.cards.map(({id,num})=>[id,num]));

  function loadCounts(){
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(saved)&&saved.length===2&&saved.every(item=>item&&typeof item==="object")){
        return saved.map(item=>Object.fromEntries(cards.flatMap(card=>{
          let left=4;
          return variants(card).flatMap(id=>{
            const savedCount=item[id];
            if(!Number.isInteger(savedCount)||savedCount<1||savedCount>4||left===0)return [];
            const num=Math.min(savedCount,left);
            left-=num;
            return [[id,num]];
          });
        })));
      }
    }catch{}
    return [fromPreset(stellaDeck),fromPreset(stellaDeck)];
  }
  function saveCounts(){
    try{
      localStorage.setItem(key,JSON.stringify(counts));
      notice.textContent="";
    }catch{
      notice.textContent="端末に保存できません。この画面では編集を続けられます。";
    }
  }
  const titleCode=id=>id.startsWith("P5/")?"PRS":id.split("/")[0];
  const groups=deck=>new Set(Object.keys(deck).map(titleCode));
  const titles={STS:"ステラソラ",SFN:"葬送のフリーレン",OSK:"【推しの子】",AOH:"あおぎり高校",PRS:"ペルソナ",SBY:"「青春ブタ野郎」シリーズ",ALL:"アサルトリリィ",OS10:"Navel",OS11:"Purple software",CCS:"カードキャプターさくら",PRD:"アニメ プリンセスコネクト！Re:Dive",THP:"東方Project",GBF:"グランブルーファンタジー"};
  const deckTitleCode=deck=>[...groups(deck)][0]??"STS";
  const gameTitle=deck=>titles[deckTitleCode(deck)];
  function showDeckTitle(deck){
    titleFilter.value=deckTitleCode(deck);
  }
  function buildDeck(countsForDeck,title){
    return {
      title,
      cards:cards.flatMap(card=>variants(card).flatMap(id=>{
        const num=countsForDeck[id];
        return num?[{id,num,cx:card.type==="climax"}]:[];
      }))
    };
  }
  function summarize(deck){
    return buildDeck(deck).cards.reduce((sum,card)=>({
      ...sum,total:sum.total+card.num,cx:sum.cx+(card.cx?card.num:0)
    }),{total:0,cx:0,mixed:groups(deck).size>1,overLimit:exceedsCopyLimit(deck)});
  }
  function catalogOnlyCount(deck){
    return cards.reduce((total,card)=>total+(card.catalogOnly?totalCopies(deck,variants(card)):0),0);
  }
  const complete=({total,cx,mixed,overLimit})=>total===50&&cx===8&&!mixed&&!overLimit;
  const describe=({total,cx,mixed,overLimit})=>total+"/50枚（CX "+cx+"/8枚）"+
    (mixed?" ／ タイトルを1つにそろえてください":"")+(overLimit?" ／ 同じ枚数制限を共有するカードは合計4枚までです":"");
  function refreshCounts(){
    const summaries=counts.map(summarize);
    const pending=counts.map(catalogOnlyCount);
    const currentPending=newDeck()?catalogOnlyCount(newDraft):pending[editing];
    totals.textContent=newDeck()?describe(summarize(newDraft))+(currentPending?"（Bot未対応 "+currentPending+"枚）":""):
      summaries.map((summary,p)=>(p===0?"自分":"Bot")+" "+describe(summary)+
        (pending[p]?"（Bot未対応 "+pending[p]+"枚）":"")).join(" ／ ");
    save.disabled=!deckName.value.trim()||!complete(summarize(currentDeck()))||currentPending>0;
    start.disabled=!summaries.every(complete)||pending.some(Boolean);
    start.hidden=newDeck();
    tabs.forEach((tab,p)=>tab.setAttribute("aria-pressed",String(p===editing)));
    rowUpdates.forEach(update=>update());
  }
  function renderRows(){
    list.replaceChildren();
    rowUpdates.length=0;
    const deck=currentDeck(),adopted=includedOnly.checked;
    const query=normalizeName(nameFilter.value);
    const visible=cards.filter(card=>
      (adopted?totalCopies(deck,variants(card))>0:card.cardNumber.startsWith((titleFilter.value||"STS")+"/"))&&
      (!colorFilter.value||card.color===colorFilter.value)&&
      (!levelFilter.value||String(card.stats.level)===levelFilter.value)&&
      (!query||[card.name,card.reading].some(name=>normalizeName(name).includes(query))));
    if(!visible.length){
      const empty=document.createElement("li");
      empty.textContent=adopted&&!Object.keys(deck).length?"採用カードがありません":"条件に一致するカードがありません";
      list.append(empty);
    }
    for(const card of visible){
      const allIds=variants(card);
      const ids=adopted?allIds.filter(id=>deck[id]>0):allIds;
      const row=document.createElement("li");
      let selectedId=ids.find(id=>currentDeck()[id])??card.cardNumber;
      let previewId;
      row.className="bot-deck-card-row";
      const label=document.createElement("div");
      label.className="bot-deck-card-info";
      label.textContent=card.name;
      const preview=document.createElement("button");
      preview.type="button";
      preview.onclick=()=>showCardDetail({id:selectedId,cx:card.type==="climax"},card.name);
      preview.className="bot-deck-card-preview carddetail";
      const info=document.createElement("small");
      label.append(info);
      const editions=document.createElement("select");
      const isPromo=card.cardNumber.split("-").at(-1).startsWith("P");
      const editionNames=ids.map(id=>{
        const suffix=id===card.cardNumber?"":id.split("-").at(-1).replace(/^[A-Z]*\d+/,"");
        const rarity=card.variantRarities?.[id];
        if(rarity){
          const sameRarity=Object.values(card.variantRarities).filter(value=>value===rarity).length;
          return sameRarity>1?rarity+" "+id.split("-").at(-1):rarity;
        }
        if(/^SFN\/S(?:108|128)-065[AB]$/.test(id))return "通常 "+id.at(-1);
        if(/^OSK\/S133-10[5-8]S?$/.test(id))return suffix==="S"?"PR（箔押し）":"PR";
        if(/^SBY\/W136-P03(?:S|EX)$/.test(id))return suffix==="S"?"PR（箔押し）":"PR+（サイン）";
        if(isPromo)return {S:"PR（箔押し）",EX:"PR+（サイン）"}[suffix]??(suffix||"通常");
        return {S:"SR",R:"RRR"}[suffix]??(suffix||"通常");
      });
      if(ids.length>1){
        editions.className="bot-deck-edition";
        editions.setAttribute("aria-label",card.name+"のバージョン");
        for(const id of ids){
          const option=document.createElement("option");
          option.value=id;
          editions.append(option);
        }
        editions.value=selectedId;
        editions.onchange=()=>{
          if(!ids.includes(editions.value))return;
          selectedId=editions.value;
          updateRow();
        };
        label.append(editions);
      }
      const controls=document.createElement("div");
      controls.className="bot-deck-count";
      const amount=document.createElement("span");
      const minus=document.createElement("button"), plus=document.createElement("button");
      minus.textContent="−";
      plus.textContent="＋";
      function change(delta){
        const deck=currentDeck(),num=(deck[selectedId]??0)+delta;
        if(num<0||(delta>0&&(card.catalogOnly||totalCopies(deck,limitIds(card))>=4)))return;
        if(num)deck[selectedId]=num;
        else delete deck[selectedId];
        if(!newDeck())saveCounts();
        if(adopted&&num===0)renderRows();
        refreshCounts();
      }
      minus.onclick=()=>change(-1);
      plus.onclick=()=>change(1);
      function updateRow(){
        const deck=currentDeck(),num=deck[selectedId]??0;
        const kind=card.type==="climax"?"CX":card.type?(card.type==="event"?"イベント ":"")+"Lv"+(card.stats.level??"不明"):null;
        info.textContent=[selectedId,card.color,kind,card.catalogOnly?"Bot未対応":null].filter(Boolean).join(" ／ ");
        const edition=selectedId===card.cardNumber?"":"（"+editionNames[ids.indexOf(selectedId)]+"）";
        if(previewId!==selectedId){
          previewId=selectedId;
          preview.replaceChildren();
          preview.setAttribute("aria-label",card.name+edition+"を拡大");
          addCardImage(preview,{id:selectedId},card.name+edition,effectChoiceImageUrl);
        }
        amount.textContent=String(num);
        minus.setAttribute("aria-label",card.name+edition+"を1枚減らす");
        plus.setAttribute("aria-label",card.name+edition+"を1枚増やす");
        minus.disabled=num===0;
        plus.disabled=Boolean(card.catalogOnly)||totalCopies(deck,limitIds(card))>=4;
        for(const [index,id] of ids.entries()){
          if(ids.length>1)editions.children[index].textContent=editionNames[index]+" · "+(deck[id]??0)+"枚";
        }
      }
      rowUpdates.push(updateRow);
      controls.append(minus,amount,plus);
      row.append(label,controls,preview);
      list.append(row);
    }
  }

  function supportedDecks(options=readSavedDecks()){
    const cardNumbers=new Set(cards.flatMap(variants));
    return options.filter(({deck})=>{
      if(!deck.cards.every(({id})=>cardNumbers.has(id)))return false;
      const deckCounts=fromPreset(deck);
      return complete(summarize(deckCounts));
    });
  }
  function refreshSavedActions(){
    const id=savedSelect.value,options=readSavedDecks();
    remove.disabled=!options.some(deck=>deck.id===id);
    load.disabled=!id||!supportedDecks(options.filter(deck=>deck.id===id)).length;
  }
  function refreshSavedDecks(){
    const selected=savedSelect.value;
    const options=readSavedDecks();
    savedSelect.replaceChildren();
    const empty=document.createElement("option");
    empty.value="";
    empty.textContent=options.length?"デッキを選択":"保存済みデッキなし";
    savedSelect.append(empty);
    for(const {id,deck} of options){
      const option=document.createElement("option");
      option.value=id;
      option.textContent=deck.title;
      savedSelect.append(option);
    }
    savedSelect.value=options.some(({id})=>id===selected)?selected:"";
    refreshSavedActions();
  }
  function selectTab(index){
    editing=index;
    if(!counts)return;
    notice.textContent="";
    deckName.value="";
    showDeckTitle(currentDeck());
    renderRows();
    refreshCounts();
  }
  async function openEditor(){
    if(!isDeckSetup())return;
    botDeckEditorOpen=true;
    selectTab(0);
    showMatchScreen();
    if(!counts){
      notice.textContent="カードデータを読み込んでいます";
      apply.disabled=true;
      save.disabled=true;
      await botCatalogReady;
      if(!botDeckEditorOpen)return;
      if(!botCatalog){
        notice.textContent="カードデータを読み込めませんでした。ページを再読み込みしてください。";
        return;
      }
      if(!counts){
        cards=botCatalog.cards.filter(card=>Object.hasOwn(titles,card.cardNumber.split("/")[0])).sort((a,b)=>
          Number(a.type==="climax")-Number(b.type==="climax")||a.cardNumber.localeCompare(b.cardNumber));
        copyLimitGroups.clear();
        for(const card of cards){
          if(!card.copyLimitGroup)continue;
          const ids=copyLimitGroups.get(card.copyLimitGroup)??[];
          copyLimitGroups.set(card.copyLimitGroup,ids.concat(variants(card)));
        }
        counts=loadCounts();
      }
      selectTab(editing);
    }
    refreshSavedDecks();
    refreshPresetSource();
    apply.disabled=false;
  }
  function closeEditor(){
    botDeckEditorOpen=false;
    showMatchScreen();
  }
  get("openBotDeckEditor").onclick=openEditor;
  get("closeBotDeckEditor").onclick=closeEditor;
  deckName.oninput=()=>{if(counts)refreshCounts()};
  tabs.forEach((tab,p)=>{tab.onclick=()=>selectTab(p)});
  savedSelect.onchange=refreshSavedActions;
  load.onclick=()=>{
    const saved=supportedDecks().find(({id})=>id===savedSelect.value);
    if(!saved){refreshSavedDecks();return}
    setCurrentDeck(fromPreset(saved.deck));
    showDeckTitle(currentDeck());
    deckName.value=saved.deck.title;
    renderRows();
    refreshCounts();
  };
  function refreshRows(){
    if(!counts)return;
    renderRows();
    refreshCounts();
  }
  titleFilter.onchange=colorFilter.onchange=levelFilter.onchange=nameFilter.oninput=refreshRows;
  includedOnly.onchange=()=>{titleFilter.disabled=includedOnly.checked;renderRows();refreshCounts()};
  presetSelect.onchange=refreshPresetSource;
  apply.onclick=()=>{
    const preset=presets[presetSelect.value];
    if(!counts||!preset)return;
    const deck=fromPreset(preset.deck);
    if(catalogOnlyCount(deck)){
      notice.textContent="Bot未対応カードを含むプリセットは適用できません。";
      return;
    }
    notice.textContent="";
    setCurrentDeck(deck);
    showDeckTitle(currentDeck());
    renderRows();
    refreshCounts();
  };
  start.onclick=()=>{
    if(start.disabled||!counts||newDeck())return;
    if(onlineMatch?.active()){
      notice.textContent="オンラインルームを退出してから開始してください";
      return;
    }
    startBotMatch(buildDeck(counts[0],gameTitle(counts[0])),stellaCustomScenario,buildDeck(counts[1],gameTitle(counts[1])));
    if(isDeckSetup())notice.textContent="対戦を開始できません。端末の保存設定を確認してください。";
  };
  return (getDecks,storeDeck,deleteDeck)=>{
    readSavedDecks=getDecks;
    remove.onclick=()=>{
      if(!botDeckEditorOpen||remove.disabled)return;
      const saved=readSavedDecks().find(deck=>deck.id===savedSelect.value);
      if(!saved){refreshSavedDecks();return}
      try{
        if(deleteDeck(saved.id))notice.textContent="「"+saved.title+"」を削除しました。";
      }catch(error){notice.textContent=error.message}
    };
    save.onclick=()=>{
      if(!botDeckEditorOpen||!counts||save.disabled)return;
      try{
        const title=deckName.value.trim();
        if(!title||!complete(summarize(currentDeck()))||catalogOnlyCount(currentDeck()))return;
        storeDeck(buildDeck(currentDeck(),title));
        refreshSavedDecks();
        notice.textContent="「"+title+"」を共通のデッキ一覧に保存しました。";
      }catch(error){
        notice.textContent=error.message;
      }
    };
    return ()=>{if(botDeckEditorOpen&&counts)refreshSavedDecks()};
  };
})();
