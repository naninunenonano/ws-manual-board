"use strict";

const WSFormalCards = (() => {
  const find = (catalog,number) => CardCatalog.findCard(catalog.cards,number);
  async function readCatalog(path) {
    const response = await fetch(path,{cache:"no-cache"});
    if (!response.ok) throw Error("カードデータを読み込めません（HTTP "+response.status+"）");
    return CardCatalog.checked(CardCatalog.parseJson(await response.text()),{formal:true});
  }
  async function load({includeOriginal=false}={}) {
    if (!includeOriginal) return readCatalog("card-data/catalog.json");
    const [official,original]=await Promise.all([
      readCatalog("card-data/catalog.json"),
      readCatalog("card-data/original-catalog.json")
    ]);
    const seen=new Set(official.cards.flatMap(CardCatalog.cardNumbers));
    if (original.cards.some(card=>CardCatalog.cardNumbers(card).some(number=>seen.has(number)))) {
      throw Error("オリジナルカード番号が正式カードと重複しています");
    }
    return {...official,cards:[...official.cards,...original.cards]};
  }
  function review(effect) {
    if (effect.implementationStatus!=="unimplemented" && (!effect.type || !effect.timing || effect.optional==null || effect.steps==null || ["conditions","costs","choices"].some(key=>effect[key]===null))) {
      return {status:"unconfirmed",issues:[{status:"unconfirmed",message:"能力種別・タイミング・任意／強制・条件や処理の未確認項目を確認してください"}],entries:[]};
    }
    const result=WSEffects.inspect(effect);
    const status=result.issues.some(issue=>issue.status==="invalid")?"invalid":result.issues.length?"unsupported":"ready";
    return {...result,status};
  }
  const labels={unconfirmed:"未確認",invalid:"定義エラー",unsupported:"未実装あり",ready:"テスト実行可能"};
  return {load,find,review,labels};
})();
