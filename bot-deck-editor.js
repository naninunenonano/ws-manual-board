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
    "QNS68":{url:"https://ws-rose.com/deckrecipe/wgp2026-nsc_nagoya",deck:recipeDeck("OS10",[
      ["R10-080SSP",3],["R10-P08S",2],["R10-086S",4],["R10-097S",1],["R10-096S",1],
      ["R10-063S",1],["R10-095S",1],["R10-079SSP",4],["R10-001S",2],["R10-003S",1],
      ["R10-028SSP",2],["R10-057S",4],["R10-077OFR",4],["R10-078EX",3],["R10-083S",2],
      ["R10-P09EX",1],["R10-082SP",3],["R10-023S",3],["R10-P05S",4],["R10-P06S",2],
      ["R10-P07S",2]
    ])},
    "293CWU":{url:"https://ws-rose.com/deckrecipe/wgp2026-tc_sapporo",deck:recipeDeck("OS11",[
      ["R11-059",3],["R11-083",3],["R11-067",4],["R11-056",4],["R11-066",1],
      ["R11-013",3],["R11-028",4],["R11-052",2],["R11-053",4],["R11-064",4],
      ["R11-061",2],["R11-081",3],["R11-078",4],["R11-085",1],["R11-075",4],
      ["R11-076",1],["R11-098",3]
    ])},
    "2L6EL4":{preview:true,url:"https://ws-tcg.com/deckrecipe/5998/",deck:recipeDeck("GBF",[
      ["S134-027",4],["S134-082",1],["S134-081",2],["S134-058",1],["S134-088",2],
      ["S134-057",4],["S134-056",4],["S134-100",1],["S134-T06",2],["S134-001",3],
      ["S134-008",1],["S134-028",4],["S134-038",1],["S134-059",1],["S134-072",4],
      ["S134-073",2],["S134-097",4],["S134-093",1],["S134-051",4],["S134-086",4]
    ])},
    "5Z6JW":{url:"https://ws-tcg.com/deckrecipe/2114/",deck:recipeDeck("CCS",[
      ["W113-009",1],["W113-003",4],["W113-002",2],["W113-086",2],["W113-P01",2],
      ["W113-001",4],["W113-084",2],["W113-004",1],["W113-058",4],["W113-051",3],
      ["W113-074",4],["W113-090",2],["W113-091",2],["W113-022",3],["W113-021",3],
      ["W113-097",3],["W113-023",4],["W113-024",4]
    ])},
    "1BKPNQ":{preview:true,url:"https://ws-tcg.com/deckrecipe/5701/",deck:recipeDeck("THP",[
      ["S130-002S",2],["S130-068S",2],["S130-063",1],["S130-063S",3],["S130-P20S",1],
      ["S130-067S",1],["S130-P27S",1],["S130-075S",1],["S130-074S",2],["S130-014S",1],
      ["S130-P21S",1],["S130-061S",3],["S130-061SP",1],["S130-P23S",2],["S130-P19S",1],
      ["S130-005S",1],["S130-T04S",2],["S130-001S",3],["S130-064LNR",1],["S130-064S",3],
      ["S130-059S",2],["S130-060",2],["S130-060S",2],["S130-089S",1],["S130-108S",2],
      ["S130-119S",2],["S130-121S",3],["S130-083R",2],["S130-085R",1]
    ])},
    "73D1C":{preview:true,url:"https://ws-tcg.com/deckrecipe/2194/",deck:recipeDeck("PRD",[
      ["W100-028",4],["W100-029",4],["W84-T18",1],["W100-051",2],["W84-036",1],
      ["W100-048",2],["W100-046",4],["W100-P02",1],["W84-046",1],["W100-026",4],
      ["W100-031",2],["W84-057",4],["W100-058",4],["W84-084",4],["W100-052",4],
      ["W100-053",4],["W100-055",4]
    ])},
    sbyUzuki:{url:"https://ws-tcg.com/deckrecipe/5995/",deck:recipeDeck("SBY",[
      ["W136-003",4],["W114-002",1],["W136-008",2],["W64-052",2],["W114-063",1],
      ["W136-018",1],["W136-005",3],["W136-014",1],["W136-002",4],["W136-P03S",1],
      ["W136-004",1],["W136-009",4],["W114-001",4],["W136-001",4],["W114-047",4],
      ["W114-064",1],["W136-054",1],["W136-082",1],["W136-021",2],["W136-022",4],["W136-023",4]
    ])},
  };
  const tabs=[get("editOwnBotDeck"),get("editOpponentBotDeck"),get("editNewDeck")];
  const list=get("botDeckCardRows"), totals=get("botDeckTotals"), notice=get("botDeckEditorNotice");
  const start=get("startEditedBotBattle"), solo=get("startSoloPractice"), apply=get("applyBotDeckPreset");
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
  const copyLimit=card=>CardCatalog.deckCopyRule(card.cardNumber).max;
  const exceedsCopyLimit=deck=>cards.some(card=>totalCopies(deck,limitIds(card))>copyLimit(card));
  const canAdd=card=>!card.catalogOnly||newDeck()&&card.manualDeckOnly;
  const origins=new WeakMap();
  function fromPreset(deck){
    const result=Object.fromEntries(deck.cards.map(({id,num})=>[id,num]));
    origins.set(result,new Map(deck.cards.filter(c=>c.rrgOriginal).map(c=>[c.id,c.rrgOriginal])));
    return result;
  }

  const v6Key=key+"-rrg-v6";
  let migrationNotice="";
  function convertCounts(item,current){
    const deck=rrgConvert({cards:Object.entries(item).map(([id,num])=>({id,num})),rrgVersion:current},{ask:true});
    if(deck.rrgIssue)migrationNotice=deck.rrgIssue;
    if(deck.rrgIssue&&!deck.rrgVersion)return {};
    return fromPreset(deck);
  }
  function loadCounts(){
    try{
      const current=localStorage.getItem(v6Key);
      const fifth=localStorage.getItem(key+"-rrg-v5");
      const fourth=localStorage.getItem(key+"-rrg-v4");
      const prior=localStorage.getItem(key+"-rrg-v3");
      const saved=JSON.parse(current??fifth??fourth??prior??localStorage.getItem(key));
      if(Array.isArray(saved)&&saved.length===2&&saved.every(item=>item&&typeof item==="object")){
        return saved.map(raw=>{
          const item=convertCounts(raw,current!==null?6:fifth!==null?5:fourth!==null?4:prior!==null?3:undefined);
          if(Object.keys(item).some(id=>id.startsWith("RRG/")))return item;
          return Object.fromEntries(cards.flatMap(card=>{
            let left=copyLimit(card);
            return variants(card).flatMap(id=>{
              const savedCount=item[id];
              if(!Number.isInteger(savedCount)||savedCount<1||savedCount>copyLimit(card)||left===0)return [];
              const num=Math.min(savedCount,left);
              left-=num;
              return [[id,num]];
            });
          }));
        });
      }
    }catch{}
    return [fromPreset(stellaDeck),fromPreset(stellaDeck)];
  }
  function saveCounts(){
    try{
      const legacy=localStorage.getItem(key)?.includes("RRG/");
      const target=legacy||localStorage.getItem(key+"-rrg-v5")||localStorage.getItem(key+"-rrg-v4")||localStorage.getItem(key+"-rrg-v3")||localStorage.getItem(v6Key)||counts.some(d=>Object.keys(d).some(id=>id.startsWith("RRG/")))?v6Key:key;
      localStorage.setItem(target,JSON.stringify(counts));
      notice.textContent="";
    }catch{
      notice.textContent="端末に保存できません。この画面では編集を続けられます。";
    }
  }
  const titleCode=id=>id.startsWith("P5/")?"PRS":id.split("/")[0];
  const groups=deck=>new Set(Object.keys(deck).map(titleCode));
  const titles={RRG:"オリジナル2",ORG:"オリジナル1",STS:"ステラソラ",SFN:"葬送のフリーレン",OSK:"【推しの子】",AOH:"あおぎり高校",PRS:"ペルソナ",SBY:"「青春ブタ野郎」シリーズ",ALL:"アサルトリリィ",OS10:"Navel",OS11:"Purple software",OS14:"ぱれっと",CCS:"カードキャプターさくら",PRD:"アニメ プリンセスコネクト！Re:Dive",THP:"東方Project",GBF:"グランブルーファンタジー",MJS:"魔法少女ノ魔女裁判",CPK:"超かぐや姫！",AZL:"アズールレーン"};
  const deckTitleCode=deck=>[...groups(deck)][0]??"STS";
  const gameTitle=deck=>titles[deckTitleCode(deck)];
  const azlProduct=get("builderAzlProductFilter");
  function matchesAzlProduct(card,product){
    if(product==="PR")return card.cardNumber.includes("-P");
    if(product==="TD")return card.cardNumber.includes("-T");
    if(product.startsWith("S"))return card.cardNumber.startsWith("AZL/"+product)&&!/-[PT]/.test(card.cardNumber);
    return card.product.endsWith("ver."+product);
  }
  function showDeckTitle(deck){
    azlProduct.value="";
    titleFilter.value=deckTitleCode(deck);
  }
  function buildDeck(countsForDeck,title){
    return {
      title,...(groups(countsForDeck).has("RRG")?{rrgVersion:6}:{}),
      cards:cards.flatMap(card=>variants(card).flatMap(id=>{
        const num=countsForDeck[id];
        const original=origins.get(countsForDeck)?.get(id);
        return num?[{id,num,cx:card.type==="climax",...(original?{rrgOriginal:original}:{})}]:[];
      }))
    };
  }
  function summarize(deck){
    const entries=buildDeck(deck).cards;
    return entries.reduce((sum,card)=>{
      sum.total+=card.num;
      if(card.cx)sum.cx+=card.num;
      return sum;
    },{total:0,cx:0,mixed:groups(deck).size>1,overLimit:exceedsCopyLimit(deck),
      restrictions:WSDeckRestrictions.violations(entries,findBotCard)});
  }
  function restrictionError(deck,id){
    return WSDeckRestrictions.additionError(Object.entries(deck).map(([id,num])=>({id,num})),id,findBotCard);
  }
  function catalogOnlyCount(deck,{manual=false}={}){
    return cards.reduce((total,card)=>total+(card.catalogOnly&&!(manual&&card.manualDeckOnly)?totalCopies(deck,variants(card)):0),0);
  }
  const complete=({total,cx,mixed,overLimit})=>total===50&&cx===8&&!mixed&&!overLimit;
  const playable=summary=>complete(summary)&&!summary.restrictions.length;
  const describe=({total,cx,mixed,overLimit,restrictions})=>total+"/50枚（CX "+cx+"/8枚）"+
    (mixed?" ／ タイトルを1つにそろえてください":"")+(overLimit?" ／ 同じ枚数制限を共有するカードの合計が上限を超えています":"")+
    restrictions.map(issue=>" ／ "+issue.message).join("");
  function refreshCounts(){
    const summaries=counts.map(summarize);
    const pending=counts.map(catalogOnlyCount);
    const currentPending=newDeck()?catalogOnlyCount(newDraft):pending[editing];
    const currentSummary=newDeck()?summarize(newDraft):summaries[editing];
    totals.textContent=newDeck()?describe(currentSummary)+(currentPending?"（Bot未対応 "+currentPending+"枚）":""):
      summaries.map((summary,p)=>(p===0?"自分":"相手")+" "+describe(summary)+
        (pending[p]?"（Bot未対応 "+pending[p]+"枚）":"")).join(" ／ ");
    save.disabled=!deckName.value.trim()||!playable(currentSummary)||catalogOnlyCount(currentDeck(),{manual:true})>0;
    start.disabled=!summaries.every(playable)||pending.some(Boolean);
    start.hidden=newDeck();
    solo.disabled=start.disabled;
    solo.hidden=start.hidden;
    tabs.forEach((tab,p)=>tab.setAttribute("aria-pressed",String(p===editing)));
    rowUpdates.forEach(update=>update());
  }
  function renderRows(){
    list.replaceChildren();
    rowUpdates.length=0;
    const deck=currentDeck(),adopted=includedOnly.checked;
    const showProducts=!adopted&&titleFilter.value==="AZL";
    get("builderAzlProduct").hidden=!showProducts;
    const query=normalizeName(nameFilter.value);
    const visible=cards.filter(card=>
      (adopted?totalCopies(deck,variants(card))>0:card.cardNumber.startsWith((titleFilter.value||"STS")+"/"))&&
      (!showProducts||!azlProduct.value||matchesAzlProduct(card,azlProduct.value))&&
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
      const palettePreview=titleCode(card.cardNumber)==="OS14"&&ids.find(id=>retailImageUrl(id));
      let selectedId=ids.find(id=>deck[id])||(palettePreview||card.cardNumber);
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
      if(card.cardNumber.startsWith("RRG/")){
        const details=document.createElement("details"),summary=document.createElement("summary"),text=document.createElement("div");
        summary.textContent="能力全文";
        text.textContent=card.sourceText;
        text.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;line-height:1.5";
        details.append(summary,text);label.append(details);
      }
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
        if(num<0||(delta>0&&(!canAdd(card)||totalCopies(deck,limitIds(card))>=copyLimit(card)||restrictionError(deck,selectedId))))return;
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
        const limitError=restrictionError(deck,selectedId);
        info.textContent=[selectedId,card.color,kind,card.manualDeckOnly?"手動対戦用":card.catalogOnly?"Bot未対応":null,limitError].filter(Boolean).join(" ／ ");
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
        plus.disabled=!canAdd(card)||Boolean(limitError)||totalCopies(deck,limitIds(card))>=copyLimit(card);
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
      if(deck.rrgIssue||deck.rrgPending)return true;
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
      option.textContent=deck.title+(deck.rrgIssue?"（要差し替え）":deck.rrgLegacy?"（旧版）":deck.rrgPending?"（番号確認）":"");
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
      if(migrationNotice)notice.textContent=migrationNotice;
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
    const converted=rrgConvert(saved.deck,{ask:true});
    const issue=saved.deck.rrgIssue||converted.rrgIssue;
    if(issue&&!converted.rrgVersion){notice.textContent=issue;return}
    if(issue)selectTab(2);
    setCurrentDeck(fromPreset(converted));
    notice.textContent=issue||(saved.deck.rrgLegacy?"旧デッキを新版に変換しました。元のデッキは保持されます。":"");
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
  titleFilter.onchange=()=>{azlProduct.value="";refreshRows()};
  azlProduct.onchange=colorFilter.onchange=levelFilter.onchange=nameFilter.oninput=refreshRows;
  includedOnly.onchange=()=>{titleFilter.disabled=includedOnly.checked;renderRows();refreshCounts()};
  presetSelect.onchange=refreshPresetSource;
  function applyDeck(deck){
    if(!counts)return;

    notice.textContent="";
    setCurrentDeck(deck);
    showDeckTitle(currentDeck());
    renderRows();
    refreshCounts();
  }
  apply.onclick=()=>{
    const preset=presets[presetSelect.value];
    if(!counts||!preset)return;
    const deck=fromPreset(preset.deck);
    if(WSDeckRestrictions.violations(preset.deck.cards,findBotCard).length)return;
    const pending=catalogOnlyCount(deck);
    if(pending&&!preset.preview){
      notice.textContent="Bot未対応カードを含むプリセットは適用できません。";
      return;
    }
    if(pending&&!newDeck())selectTab(2);
    applyDeck(deck);
    if(pending)notice.textContent="入賞時の構成を表示しています。対戦や保存にはBot未対応カードの差し替えが必要です。";
  };
  get("clearBotDeck").onclick=()=>applyDeck({});
  function beginMatch(button,soloMode){
    if(button.disabled||!counts||newDeck())return;
    if(onlineMatch?.active()){
      notice.textContent="オンラインルームを退出してから開始してください";
      return;
    }
    startBotMatch(buildDeck(counts[0],gameTitle(counts[0])),stellaCustomScenario,
      buildDeck(counts[1],gameTitle(counts[1])),{solo:soloMode});
    if(isDeckSetup())notice.textContent="対戦を開始できません。端末の保存設定を確認してください。";
  }
  start.onclick=()=>beginMatch(start,false);
  solo.onclick=()=>beginMatch(solo,true);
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
        if(!title||!playable(summarize(currentDeck()))||catalogOnlyCount(currentDeck(),{manual:true}))return;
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
