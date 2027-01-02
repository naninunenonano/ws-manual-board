"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../card-catalog.js");
const {officialImageUrl,cardImageUrl,effectChoiceImageUrl,cardLaboImageUrl,isKnownClimaxImage,setCardImage,zoomCardImageUrl} = require("../card-images.js");

const card = (number="TEST/S001-001",attrs={}) => ({cardNumber:number,type:"character",
  color:"青",title:"テストタイトル",product:"試験商品",stats:{level:0,cost:0,power:1000,soul:1},effects:[],...attrs});
const catalog = (...cards) => ({schemaVersion:1,cards});

test("card numbers normalize and use the existing image URL convention",()=>{
  const number=C.normalizeNumber(" test/s001-001 ");
  assert.equal(number,"TEST/S001-001");
  assert.equal(officialImageUrl(number),"https://ws-tcg.com/wordpress/wp-content/images/cardlist/t/test_s001/test_s001_001.png");
  assert.equal(C.validNumber("TEST/S001-001A*"),true);
  assert.equal(officialImageUrl("TEST/S001-001A*"),null);
});

test("ぱれっとの美桜SRは公式カード詳細が返す画像ファイル名を使う",()=>{
  assert.match(officialImageUrl("OS14/R14-004SR"),/os14_r14_004s\.png$/);
});

test("implemented normal cards prefer Card Labo when an exact scan is registered",()=>{
  for(const {cardNumber,catalogOnly} of require("../card-data/catalog.json").cards){
    if(catalogOnly||cardNumber==="OSK/S133-P01"||/^(PRS|P5)\//.test(cardNumber))continue;
    if(cardNumber.startsWith("CPK/")||cardNumber.startsWith("AZL/")){
      assert.equal(effectChoiceImageUrl(cardNumber),officialImageUrl(cardNumber));
      continue;
    }
    if(cardNumber.startsWith("OS14/")&&!cardLaboImageUrl(cardNumber)){
      const url=effectChoiceImageUrl(cardNumber);
      assert.ok(url===officialImageUrl(cardNumber)||url.startsWith("https://livedoor.blogimg.jp/"),cardNumber);
      continue;
    }
    if(/^(?:OS1[01]|CCS|PRD|THP|GBF|MJS)\//.test(cardNumber)&&!cardLaboImageUrl(cardNumber)){
      const url=effectChoiceImageUrl(cardNumber);
      if(cardNumber.startsWith("THP/")&&url===officialImageUrl(cardNumber))continue;
      assert.match(url,/^https:\/\/(?:www\.c-labo-online\.jp|tcgrepublic\.com|img\.colekana\.com|cdn\.suruga-ya\.jp|weis\.fukufukutoreka\.com)\//);
      continue;
    }
    if(/^(SFN|OSK|ALL)\//.test(cardNumber)&&!cardLaboImageUrl(cardNumber)){
      const url=effectChoiceImageUrl(cardNumber);
      if(cardNumber==="ALL/SE37-08"){
        assert.equal(url,"https://img.colekana.com/w5hp6kk7x4.jpg?v=1793836971");
        continue;
      }
      assert.ok(url===officialImageUrl(cardNumber)||url.startsWith("https://cdn.suruga-ya.jp/")||
        cardNumber.startsWith("ALL/")&&url.startsWith("https://www.c-labo-online.jp/data/c-labo/product/"),cardNumber);
      continue;
    }
    assert.ok(cardLaboImageUrl(cardNumber),cardNumber);
    assert.equal(effectChoiceImageUrl(cardNumber),cardLaboImageUrl(cardNumber));
  }
  assert.equal(effectChoiceImageUrl("STS/W140-002"),"https://www.c-labo-online.jp/data/c-labo/product/wsstsw140_120.jpg");
  assert.equal(effectChoiceImageUrl("STS/W140-002SP"),"https://www.c-labo-online.jp/data/c-labo/product/wsstsw140_007.jpg");
  assert.equal(effectChoiceImageUrl("SFN/S128-003SP"),officialImageUrl("SFN/S128-003SP"));
  assert.match(officialImageUrl("SFN/S128-003SP"),/sfn_s128_003sp\.png$/);
  assert.equal(isKnownClimaxImage("STS/W140-031R"),true);
  assert.equal(isKnownClimaxImage("SFN/S108-T04"),false);
});

test("tournament recipe cards use their Card Labo prints when available",()=>{
  const cards=require("../card-data/catalog.json").cards.filter(card=>card.cardNumber.startsWith("AOH/")||card.cardNumber.startsWith("OSK/")&&(!card.catalogOnly&&(cardLaboImageUrl(card.cardNumber)||card.cardNumber==="OSK/S133-P01")));
  assert.ok(cards.length>=52);
  for(const {cardNumber,type} of cards){
    if(cardNumber==="OSK/S133-P01"){
      assert.match(cardImageUrl(cardNumber),/toreque02.*0115262_LEh2t7r\.jpg$/);
      continue;
    }
    assert.ok(cardLaboImageUrl(cardNumber),cardNumber);
    assert.equal(isKnownClimaxImage(cardNumber),type==="climax",cardNumber);
  }
});

test("Oshi no Ko printings use the same card definition and distinct images",()=>{
  const catalog=require("../card-data/catalog.json");
  const cards=catalog.cards.filter(card=>card.cardNumber.startsWith("OSK/"));
  assert.equal(cards.length,343);
  const imageUrls=new Set();
  for(const card of cards){

    for(const number of C.cardNumbers(card)){
      assert.equal(C.findCard(cards,number),card,number);
      const url=cardImageUrl(number);
      assert.ok(url&&!imageUrls.has(url),number);
      imageUrls.add(url);
      assert.equal(isKnownClimaxImage(number),card.type==="climax",number);
    }
  }
  assert.equal(imageUrls.size,715);
  assert.match(cardImageUrl("OSK/S133-P01S"),/822221\.png$/);
  assert.match(cardImageUrl("OSK/S133-P01EX"),/822224\.png$/);
});

test("retail scans use the matching regular, foil, trial deck and promo card numbers",()=>{
  for(const [number,file] of [
    ["OSK/S107-081","wsosks107_170.jpg"],["OSK/S107-081S","wsosks107_085.jpg"],
    ["OSK/S107-016A","wsosks107_147.jpg"],["OSK/S107-016E","wsosks107_151.jpg"],
    ["OSK/S107-T04","wsosks107t_024.jpg"],["OSK/S107-P11","gn476156.jpg.webp"],
    ["OSK/S133-105","wsosks133_236.jpg"],["OSK/S133-105S","wsosks133_224.jpg"],
    ["OSK/S133-106","wsosks133_237.jpg"],["OSK/S133-106S","wsosks133_225.jpg"],
    ["OSK/S133-107","wsosks133_238.jpg"],["OSK/S133-107S","wsosks133_226.jpg"],
    ["OSK/S133-108","wsosks133_239.jpg"],["OSK/S133-108S","wsosks133_227.jpg"]
  ]){
    const url=cardImageUrl(number);
    assert.ok(url.endsWith("/"+file),number);
    assert.equal(effectChoiceImageUrl(number),url);
    assert.equal(zoomCardImageUrl(number),url);
  }
});

test("image load failures first try the official printing",()=>{
  const img={};
  let missing=0;
  assert.equal(setCardImage(img,"SFN/S108-T09R",()=>missing++),true);
  assert.match(img.src,/wssfns108t_012\.jpg$/);
  img.onerror();
  assert.equal(img.src,officialImageUrl("SFN/S108-T09R"));
  assert.equal(missing,0);
  img.onerror();
  assert.equal(missing,1);
});

test("Persona uses official images in the board, choices and zoom, with same-print fallbacks",()=>{
  for(const id of ["PRS/S138-059","PRS/S138-061SSP","PRS/S138-127S","P5/S45-001SP"]){
    assert.equal(cardImageUrl(id),officialImageUrl(id));
    assert.equal(effectChoiceImageUrl(id),officialImageUrl(id));
    assert.equal(zoomCardImageUrl(id),officialImageUrl(id));
  }
  const digital={};
  assert.equal(setCardImage(digital,"PRS/S138-061",()=>{},zoomCardImageUrl),true);
  assert.equal(digital.src,officialImageUrl("PRS/S138-061"));
  digital.onerror();
  assert.match(digital.src,/tcg-dayya\.com.*prs_s138_061\.png$/);
  digital.onerror();
  assert.equal(digital.src,cardLaboImageUrl("PRS/S138-061"));

  const promo={};
  setCardImage(promo,"PRS/S138-061PS",()=>{});
  promo.onerror();
  assert.equal(promo.src,cardLaboImageUrl("PRS/S138-061PS"));
});

test("Stella Sora and Frieren regular releases are present with playable stats",()=>{
  const cards=require("../card-data/catalog.json").cards;
  const expected=[["STS/W140",100,3],["STS/W140-T",20,2],["SFN/S108",111,3],
    ["SFN/S108-T",20,2],["SFN/S128",111,3],["SFN/S136",100,3]];
  for(const [set,count,width] of expected){
    for(let number=1;number<=count;number++){
      const prefix=set+(set.endsWith("-T")?"":"-")+String(number).padStart(width,"0");
      const card=cards.find(entry=>entry.cardNumber===prefix||entry.cardNumber===prefix+"A");
      assert.ok(card,prefix);
      if(card.type==="character")assert.ok(Number.isInteger(card.stats.power),prefix);
    }
  }
});

test("type-dependent stats keep zero distinct from null and reject invalid numbers",()=>{
  assert.deepEqual(C.validateCard(card()),[]);
  assert.deepEqual(C.validateCard(card(undefined,{type:"event",stats:{level:0,cost:0,power:null,soul:null}})),[]);
  assert.deepEqual(C.validateCard(card(undefined,{type:"climax",stats:{level:null,cost:null}})),[]);
  const issues=C.validateCard(card(undefined,{type:"event",color:"",stats:{level:undefined,cost:-1,power:0,soul:0.1}}));
  assert.equal(issues.length,5);
  assert.equal(C.validateCard(card(undefined,{type:"constructor"}))[0].path,"カード.type");
  assert.ok(C.validateCard(card(undefined,{stats:{level:1,cost:1,power:2**53,soul:1}})).length);
});

test("effect IDs must be unique; unimplemented handlers warn and remain exportable",()=>{
  const effect=C.template("skill-1");
  const valid=card(undefined,{effects:[effect,{...C.template("skill-2"),extra:{x:1}}]});
  assert.ok(C.validateCard(valid).every(issue=>issue.code==="unsupported-handler" && issue.severity==="warning"));
  assert.deepEqual(C.checked(JSON.parse(JSON.stringify(catalog(valid)))),catalog(valid));
  const issues=C.validateCard(card(undefined,{effects:[effect,{...effect,steps:[{handler:"!",params:[]}]},{...effect,id:"other",steps:[]}]}));
  assert.ok(issues.some(issue=>issue.code==="duplicate-effect"));
  assert.ok(issues.some(issue=>issue.path.endsWith(".handler") && issue.severity==="error"));
  assert.ok(issues.some(issue=>issue.path.endsWith(".params") && issue.severity==="error"));
  assert.ok(issues.some(issue=>issue.path.endsWith(".steps") && issue.severity==="error"));
});

test("bad JSON reports line/column and cannot silently round unsafe integers",()=>{
  assert.throws(()=>C.parseJson('{\n  "steps": [1,]\n}'),/2行 15列/);
  assert.throws(()=>C.parseJson('{"bad":"\\u0"}'),/1行/);
  assert.throws(()=>C.parseJson('{"param":9007199254740993}'),/数値/);
  assert.deepEqual(C.parseJson('{"value":false}'),{value:false});
});

test("merge is atomic, detects normalized duplicate keys, and offers overwrite or keep",()=>{
  const base=catalog(card());
  const tweaked=card("test/s001-001",{title:"変更後"});
  const added=card("TEST/S001-002");
  const [skip,replace]=[false,true].map(mode=>C.mergeCatalog(base,catalog(tweaked,added),mode));
  assert.deepEqual([skip.added,skip.updated,skip.skipped],[1,0,1]);
  assert.equal(skip.catalog.cards[0].title,"テストタイトル");
  assert.equal(replace.catalog.cards[0].title,"変更後");
  assert.equal(replace.catalog.cards[0].cardNumber,"TEST/S001-001");
  assert.throws(()=>C.mergeCatalog(base,catalog(tweaked,added,card()),true),e=>e.issues.some(i=>i.code==="duplicate-card"));
  assert.throws(()=>C.mergeCatalog(base,{schemaVersion:2,cards:[]},true),e=>e.issues[0].code==="version");
  assert.deepEqual(base,catalog(card()));
});

test("number, title and product filters are independent and group JSON preserves data",()=>{
  const a=card("TEST/S001-001");
  const b=card("TEST/S001-002",{product:"別商品"});
  const c=card("TEST/S001-003",{title:"",product:"別商品"});
  assert.deepEqual(C.selectCards([a,b,c],{number:"s001-00",title:"テストタイトル",product:"別商品"}),[b]);
  assert.deepEqual(C.selectCards([a,b,c],{title:""}),[c]);
  assert.deepEqual(C.checked(C.parseJson(JSON.stringify(catalog(a,b,c)))),catalog(a,b,c));
});

test("rarity suffixes share definitions and search results while image URLs keep the printing",()=>{
  const {officialImageUrl}=require("../card-images.js");
  const basic={cardNumber:"STS/W140-T03"}, other={cardNumber:"STS/W140-T04"};
  for(const suffix of ["R","S","SP","SSP","RRR","OFR","SEC","A"]){
    const print=basic.cardNumber+suffix;
    assert.equal(C.findCard([basic,other],print.toLowerCase()),basic);
    assert.deepEqual(C.selectCards([basic,other],{number:print}),[basic]);
    assert.match(officialImageUrl(print),new RegExp("_t03"+suffix.toLowerCase()+"\\.png$"));
  }
  const internal={cardNumber:"TEST/S001-1A02"};
  assert.equal(C.findCard([internal],"TEST/S001-1A02SEC"),internal);
  assert.equal(C.findCard([basic,other],basic.cardNumber+"A1"),undefined);
  assert.equal(C.findCard([other],basic.cardNumber+"R"),undefined);
  const explicit={cardNumber:basic.cardNumber+"SP"};
  const alias={...other,variants:[basic.cardNumber+"SSP"]};
  const find=number=>C.findCard([basic,explicit,alias],number);
  assert.equal(find(explicit.cardNumber),explicit);
  assert.equal(find(basic.cardNumber+"SSP"),alias);
  assert.equal(C.sameCardNumber(basic.cardNumber,explicit.cardNumber,find),false);
  assert.equal(C.sameCardNumber(other.cardNumber,basic.cardNumber+"SSP",find),true);
});

test("Frieren foil printings resolve to their own edition, rules and image",()=>{
  const cards=require("../card-data/catalog.json").cards.filter(card=>card.cardNumber.startsWith("SFN/"));
  const examples=[
    ["SFN/S108-005S","SFN/S108-005"],
    ["SFN/S128-008SP","SFN/S128-008"],
    ["SFN/S136-080S","SFN/S136-080"],
    ["SFN/S108-T20OFR","SFN/S108-T20"],
    ["SFN/S128-065S","SFN/S128-065A"],
    ["SFN/S128-065B","SFN/S128-065A"]
  ];
  for(const [foil,base] of examples){
    const card=C.findCard(cards,base);
    assert.ok(C.cardNumbers(card).includes(foil),foil);
    assert.equal(C.findCard(cards,foil),card);
    assert.ok(!card.catalogOnly,foil);
    assert.notEqual(cardImageUrl(foil),cardImageUrl(base),foil);
    assert.equal(isKnownClimaxImage(foil),card.type==="climax",foil);
  }
  for(const [number,file] of [
    ["SFN/S108-005S","wssfns108_028"],
    ["SFN/S128-005S","wssfns128_033"],
    ["SFN/S128-066S","wssfns128-066s"],
    ["SFN/S136-080S","wssfns136_099"],
    ["SFN/S108-T20OFR","wssfns108t_004"]
  ]){
    assert.equal(cardImageUrl(number),"https://www.c-labo-online.jp/data/c-labo/product/"+file+".jpg");
  }
  const printings=cards.flatMap(C.cardNumbers);
  assert.equal(new Set(printings).size,printings.length);
});

test("Oshi no Ko additions are catalog-only across boosters, TD and promos",()=>{
  const {cards}=require("../card-data/catalog.json");
  const osk=cards.filter(card=>card.cardNumber.startsWith("OSK/"));
  assert.equal(osk.filter(card=>card.catalogOnly).length,182);
  for(const id of ["OSK/S107-016E","OSK/S107-T04SP","OSK/S133-P02S"]){
    const card=C.findCard(osk,id);
    assert.ok(C.cardNumbers(card).includes(id),id);
    assert.equal(card.catalogOnly,true,id);
    assert.equal(card.effects,null,id);
  }
  assert.ok(C.findCard(osk,"OSK/S133-001SSP").effects.length);
});

test("Assault Lily includes each release and shares rules across normal and foil printings",()=>{
  const catalog=C.checked(require("../card-data/catalog.json"),{formal:true});
  const cards=catalog.cards.filter(card=>card.cardNumber.startsWith("ALL/"));
  const numbers=new Set(cards.flatMap(C.cardNumbers));
  assert.equal(cards.length,469);
  assert.equal(numbers.size,777);
  assert.equal(cards.filter(card=>card.type==="climax"&&!card.catalogOnly).length,43);
  for(const id of ["ALL/S76-T01","ALL/S76-T23","ALL/S76-P11","ALL/S90-001","ALL/SE37-01SP","ALL/S127-P02EX"]){
    assert.ok(numbers.has(id),id);
  }
  const kanae=C.findCard(cards,"ALL/S127-001");
  assert.equal(C.findCard(cards,"ALL/S127-001SSP"),kanae);
  assert.equal(kanae.variantRarities["ALL/S127-001SSP"],"SSP");
  assert.notEqual(cardImageUrl(kanae.cardNumber),cardImageUrl("ALL/S127-001SSP"));
  assert.match(cardImageUrl("ALL/S127-001SSP"),/wsalls127_003\.jpg$/);
  assert.match(cardImageUrl("ALL/S127-024R"),/wsalls127_033\.jpg$/);
  assert.match(cardImageUrl("ALL/S127-069A"),/8ewbeb9k6b\.jpg/);
  assert.equal(C.findCard(cards,"ALL/S76-T29SPB"),C.findCard(cards,"ALL/S76-T29"));
  for(const card of cards)for(const id of card.relatedClimaxes??[]){
    assert.equal(C.findCard(cards,id)?.type,"climax",id);
  }
});

test("Navel and Purple software keep all Rose printings browsable",()=>{
  const catalog=C.checked(require("../card-data/catalog.json"),{formal:true});
  for(const [title,code,entries,printings] of [
    ["Navel","OS10",114,237],
    ["Purple software","OS11",107,225]
  ]){
    const cards=catalog.cards.filter(card=>card.title===title);
    assert.equal(cards.length,entries,title);
    const numbers=cards.flatMap(C.cardNumbers);
    assert.equal(new Set(numbers).size,printings,title);
    assert.ok(cards.every(card=>card.cardNumber.startsWith(code+"/")));
    if(code==="OS11")assert.ok(cards.filter(card=>card.catalogOnly).every(card=>card.effects===null));
    for(const number of numbers)assert.ok(cardImageUrl(number),number);
  }
  const ordinary=C.findCard(catalog.cards,"OS10/R10-001");
  assert.equal(C.findCard(catalog.cards,"OS10/R10-001S"),ordinary);
  assert.notEqual(cardImageUrl("OS10/R10-001"),cardImageUrl("OS10/R10-001S"));
  assert.match(cardLaboImageUrl("OS11/R11-003SEC"),/wsros11r11_\d+\.jpg$/);
});

test("カードキャプターさくらの両弾、TD、PRと箔押しを識別できる",()=>{
  const catalog=C.checked(require("../card-data/catalog.json"),{formal:true});
  const cards=catalog.cards.filter(card=>card.title==="カードキャプターさくら");
  assert.equal(cards.length,231);
  assert.equal(cards.filter(card=>card.type==="climax"&&!card.catalogOnly).length,27);
  const printings=cards.flatMap(C.cardNumbers);
  assert.equal(new Set(printings).size,372);
  assert.equal(new Set(printings.map(cardImageUrl)).size,372);
  for(const card of cards){
    for(const number of C.cardNumbers(card)){
      assert.ok(cardImageUrl(number),number);
      assert.equal(isKnownClimaxImage(number),card.type==="climax",number);
    }
    for(const number of card.relatedClimaxes??[])assert.equal(C.findCard(cards,number)?.type,"climax",number);
  }
  assert.equal(C.findCard(cards,"CCS/W113-003SSP"),C.findCard(cards,"CCS/W113-003"));
  assert.equal(C.findCard(cards,"CCS/W66-T10S"),C.findCard(cards,"CCS/W66-T10"));
  assert.notEqual(cardImageUrl("CCS/W113-P01"),cardImageUrl("CCS/W113-P01S"));
  const sealCards=cards.filter(card=>card.name==="固着");
  assert.equal(sealCards.length,6);
  assert.ok(sealCards.every(card=>card.copyLimitGroup==="CCS:固着"));
});

test("プリコネの初弾、Season 2、TD、PR、2026セットを版ごとの画像で表示する",()=>{
  const catalog=C.checked(require("../card-data/catalog.json"),{formal:true});
  const cards=catalog.cards.filter(card=>card.cardNumber.startsWith("PRD/"));
  assert.equal(cards.length,265);
  assert.equal(cards.filter(card=>!card.catalogOnly).length,80);
  assert.equal(cards.filter(card=>card.type==="climax"&&!card.catalogOnly).length,28);
  const printings=cards.flatMap(C.cardNumbers);
  assert.equal(new Set(printings).size,410);
  assert.equal(new Set(printings.map(cardImageUrl)).size,410);
  for(const card of cards){
    for(const number of C.cardNumbers(card)){
      assert.ok(cardImageUrl(number),number);
      assert.equal(isKnownClimaxImage(number),card.type==="climax",number);
    }
    for(const id of card.relatedClimaxes??[])assert.equal(C.findCard(cards,id)?.type,"climax",id);
  }
  assert.equal(C.findCard(cards,"PRD/W84-024E"),C.findCard(cards,"PRD/W84-024A"));
  const pecorine=C.findCard(cards,"PRD/W100-002");
  assert.equal(C.findCard(cards,"PRD/W100-002SSP"),pecorine);
  assert.equal(pecorine.variantRarities["PRD/W100-002SSP"],"SSP");
  assert.notEqual(cardImageUrl("PRD/W100-002SSP"),cardImageUrl("PRD/W100-002"));
  assert.equal(C.findCard(cards,"PRD/W100-E08S").product,"プリコネフェス2026 スペシャルカードセット");
  assert.equal(C.findCard(cards,"PRD/W84-109").copyLimitGroup,C.findCard(cards,"PRD/W84-T20").copyLimitGroup);
});

test("東方Projectはブースター・TD・PRと再録版を同じカード定義に結びつける",()=>{
  const catalog=C.checked(require("../card-data/catalog.json"),{formal:true});
  const cards=catalog.cards.filter(card=>card.title==="東方Project");
  assert.equal(cards.length,168);
  assert.equal(cards.filter(card=>!card.catalogOnly).length,56);
  assert.equal(cards.filter(card=>card.type==="climax"&&!card.catalogOnly).length,25);
  const numbers=cards.flatMap(C.cardNumbers);
  assert.equal(new Set(numbers).size,394);
  assert.equal(new Set(numbers.map(cardImageUrl)).size,394);
  for(const card of cards){
    for(const id of C.cardNumbers(card))assert.equal(isKnownClimaxImage(id),card.type==="climax",id);
  }
  assert.equal(C.findCard(cards,"THP/S130-128S"),C.findCard(cards,"THP/S130-001"));
  assert.equal(C.findCard(cards,"THP/S130-138S"),C.findCard(cards,"THP/S130-089"));
  assert.equal(C.findCard(cards,"THP/S130-112S"),C.findCard(cards,"THP/S130-025"));
});

test("グラブルの通常版、TD、大会PR、箔押しを識別できる",()=>{
  const catalog=C.checked(require("../card-data/catalog.json"),{formal:true});
  const cards=catalog.cards.filter(card=>card.cardNumber.startsWith("GBF/"));
  assert.equal(cards.length,134);
  const cx=cards.filter(card=>card.type==="climax");
  assert.equal(cx.length,18);
  assert.ok(cx.every(card=>!card.catalogOnly&&card.effects.every(effect=>effect.optional===false)));
  const numbers=cards.flatMap(C.cardNumbers);
  assert.equal(numbers.length,362);
  assert.equal(new Set(numbers).size,numbers.length);
  assert.equal(new Set(numbers.map(cardImageUrl)).size,numbers.length);
  for(const card of cards){
    for(const number of C.cardNumbers(card))assert.equal(isKnownClimaxImage(number),card.type==="climax",number);
    for(const related of card.relatedClimaxes??[])assert.equal(C.findCard(cards,related)?.type,"climax",related);
  }
  assert.equal(C.findCard(cards,"GBF/S134-119S"),C.findCard(cards,"GBF/S134-023"));
  assert.equal(C.findCard(cards,"GBF/S134-134S"),C.findCard(cards,"GBF/S134-002"));
  assert.equal(C.findCard(cards,"GBF/S134-P02EX"),C.findCard(cards,"GBF/S134-P02S"));
  assert.equal(C.findCard(cards,"GBF/S134-P03S").copyLimitGroup,C.findCard(cards,"GBF/S134-001").copyLimitGroup);
  assert.equal(C.findCard(cards,"GBF/S134-P02S").copyLimitGroup,C.findCard(cards,"GBF/S134-026").copyLimitGroup);
});

test("魔法少女ノ魔女裁判はTD19種とPR、パラレル版を区別する",()=>{
  const catalog=C.checked(require("../card-data/catalog.json"),{formal:true});
  const cards=catalog.cards.filter(card=>card.title==="魔法少女ノ魔女裁判");
  assert.equal(cards.length,20);
  assert.equal(cards.filter(card=>card.type==="climax").length,3);
  assert.ok(cards.every(card=>!card.catalogOnly));
  const numbers=cards.flatMap(C.cardNumbers);
  assert.equal(new Set(numbers.map(cardImageUrl)).size,41);
  for(const card of cards){
    for(const number of C.cardNumbers(card))assert.equal(isKnownClimaxImage(number),card.type==="climax",number);
  }
  assert.equal(C.findCard(cards,"MJS/S137-T06SP"),C.findCard(cards,"MJS/S137-T06"));
});

test("超かぐや姫！は通常70種・パラレル94種とPRの全カード番号を公式画像へ対応付ける",()=>{
  const cards=require("../card-data/catalog.json").cards.filter(entry=>entry.title==="超かぐや姫！");
  const product=cards.filter(card=>card.rarity==="N");
  assert.equal(product.length,70);
  assert.equal(product.flatMap(C.cardNumbers).length,164);
  assert.equal(cards.length,73);
  const images=new Set();
  for(const card of cards)for(const number of C.cardNumbers(card)){
    assert.equal(C.findCard(cards,number),card);
    const url=cardImageUrl(number);
    assert.match(url,/^https:\/\/ws-tcg\.com\/wordpress\/wp-content\/images\/cardlist\/c\/cpk_we53\//);
    assert.ok(!images.has(url),number);
    images.add(url);
    assert.equal(isKnownClimaxImage(number),card.type==="climax",number);
  }
  assert.equal(images.size,168);
  assert.match(cardImageUrl("CPK/WE53-01PRR+"),/cpk_we53_01prrp\.png$/);
  assert.equal(C.findCard(cards,"CPK/WE53-40").copyLimitGroup,C.findCard(cards,"CPK/WE53-P02S").copyLimitGroup);
});

test("超かぐや姫！の枚数制限はプロゲーマーの実力を8枚、同名異版をまとめて数える",()=>{
  assert.equal(C.deckCopyViolation([{id:"CPK/WE53-69PRRa",num:8}]),null);
  assert.deepEqual(C.deckCopyViolation([{id:"CPK/WE53-69PRRa",num:5},{id:"CPK/WE53-69PRRb",num:4}]),{key:"CPK/WE53-69",max:8});
  assert.deepEqual(C.deckCopyViolation([{id:"CPK/WE53-40",num:3},{id:"CPK/WE53-P02S",num:2}]),{key:"CPK/WE53-40",max:4});
});

test("アズールレーン Vol.3の通常125種と各版は同じカードを参照し、CXは絵柄によらず判定できる",()=>{
  const cards=require("../card-data/catalog.json").cards.filter(c=>c.cardNumber.startsWith("AZL/S139-"));
  assert.equal(cards.length,125);
  assert.deepEqual(["character","event","climax"].map(type=>cards.filter(c=>c.type===type).length),[107,4,14]);
  assert.deepEqual(cards.filter(c=>c.type==="climax").map(c=>c.cardNumber.slice(-3)),
    ["030","031","032","033","061","062","063","091","092","093","094","123","124","125"]);
  const urls=new Set(),backups=new Set();
  for(const [index,card] of cards.entries()){
    assert.equal(card.cardNumber,"AZL/S139-"+String(index+1).padStart(3,"0"));
    const supported=["RR","R"].includes(card.rarity)||["030","031","061","062","063","091","092","093","123","124"].includes(card.cardNumber.slice(-3));
    assert.equal(Boolean(card.manualDeckOnly||card.catalogOnly),!supported);
    if(supported)assert.ok(card.effects.length&&card.effects.every(e=>e.implementationStatus==="implemented"));
    for(const id of C.cardNumbers(card)){
      assert.equal(C.findCard(cards,id),card);
      assert.equal(isKnownClimaxImage(id),card.type==="climax",id);
      assert.equal(C.deckCopyRule(id).key,card.cardNumber);
      const img={};
      assert.ok(setCardImage(img,id));
      assert.match(img.src,/^https:\/\/ws-tcg\.com\/wordpress\/wp-content\/images\/cardlist\/a\/azl_s139\/azl_s139_\w+\.png$/);
      urls.add(img.src);
      if(!/[0-9]PS?$/.test(id)){
        img.onerror();
        assert.match(img.src,/^https:\/\/img\.colekana\.com\//);
        backups.add(img.src);
      }
    }
  }
  assert.equal(urls.size,341);
  assert.equal(backups.size,301);
  assert.deepEqual(C.findCard(cards,"AZL/S139-084S").stats,{level:0,cost:0,power:1500,soul:2});
  assert.deepEqual(C.findCard(cards,"AZL/S139-062R").triggers,["リカバリー"]);
  assert.deepEqual(C.deckCopyViolation([{id:"AZL/S139-093A",num:2},{id:"AZL/S139-093",num:3}]),{key:"AZL/S139-093",max:4});
});

test("アズールレーン初弾・Vol.2・TD・PRの全版で画像とCXを判定し、再録を合算する",()=>{
  const cards=require("../card-data/catalog.json").cards.filter(c=>/^AZL\/S(102|119)-/.test(c.cardNumber));
  assert.equal(cards.length,357);
  assert.equal(cards.filter(c=>c.type==="climax").length,45);
  const ids=new Set();
  for(const card of cards){
    const supported=["RR","R"].includes(card.rarity)||/^(?:AZL\/S102-(031|032|033|034|069|070|071|094|095|096|097|137|138|139)|AZL\/S119-(032|033|063|064|065|066|094|095|096|127|128|129))$/.test(card.cardNumber);
    assert.equal(Boolean(card.manualDeckOnly||card.catalogOnly),!supported);
    if(supported)assert.ok(card.effects.length&&card.effects.every(e=>e.implementationStatus==="implemented"));
    for(const id of C.cardNumbers(card)){
      assert.equal(C.findCard(cards,id),card,id);
      assert.equal(isKnownClimaxImage(id),card.type==="climax",id);
      assert.equal(C.deckCopyRule(id).key,card.copyLimitGroup??C.deckCopyRule(card.cardNumber).key,id);
      const img={};
      assert.ok(setCardImage(img,id));
      assert.match(img.src,/azl_s(102|119)_\w+\.png$/);
      img.onerror();
      assert.match(img.src,/^https:\/\/img\.colekana\.com\//,id);
      ids.add(id);
    }
  }
  assert.equal(ids.size,783);
  for(const [a,b] of [["S102-031","S102-141"],["S102-T19","S119-131A"]]){
    assert.deepEqual(C.deckCopyViolation([{id:"AZL/"+a,num:2},{id:"AZL/"+b,num:3}]),{key:"AZL/"+a,max:4});
  }
});
