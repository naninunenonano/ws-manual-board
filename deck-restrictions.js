"use strict";

const WSDeckRestrictions = (() => {
  // 2027年度第1期 ネオスタンダード構築（2026年12月19日適用）
  // https://ws-tcg.com/rules/deck_rule/
  const limits = [
    [0, "情報連結解除", "SY/W08-T16", "SY/W08-097"],
    [0, "神木 秋成", "P3/S01-014", "P3/SC01-014"],
    [0, "ミッシェルシール", "BD/W54-021"],
    [0, "“囚われのお姫様”松原花音", "BD/W54-013"],
    [2, "キラキラを求めて 香澄", "BD/W47-P28", "BD/W47-P28S"],
    [1, "見守る者 学園長", "HLL/WE29-11"],
    [2, "“最悪の精霊”狂三", "DAL/W79-053", "DAL/W79-053SEC", "DAL/W131-P04S"],
    [0, "真っ直ぐな道 アリス", "SAO/S100-011", "SAO/S100-011S"],
    [0, "ギャラクシー すみれ", "LSP/W92-062"],
    [2, "走り出す恋心 中野 二乃", "5HY/W90-052", "5HY/W90-052SSP"],
    [0, "アニキ 百鬼あやめ", "HOL/W104-099", "HOL/W104-099S"],
    [3, "未来へと踏み出す一歩 がうる・ぐら", "HOL/W104-113", "HOL/W104-113S", "HOL/W104-113SP"],
    [3, "夢見る高校生 蘭堂", "DCT/S86-079", "DCT/S86-079SP"],
    [0, "豊穣の母神からの返礼 アインズ", "OVL/S99-032", "OVL/S99-032S"],
    [2, "公安対魔特異4課 早川アキ", "CSM/S96-029", "CSM/S96-029S"],
    [1, "甘美の零龍喚士・ネイ", "PAD/S105-003", "PAD/S105-003SP"],
    [2, "君と過ごした一年間 桜島 麻衣", "SBY/W114-049", "SBY/W114-049ABR", "SBY/W114-049OFR"],
    [1, "伸ばす手に乗せるのは 風野灯織", "ISC/S110-009", "ISC/S110-009SP"],
    [1, "“おわり”のない映画", "CS/S114-047", "CS/S114-047S"],
    [2, "アイヴイ 月村手毬", "GIM/W124-071a", "GIM/W124-071b", "GIM/W124-071EX", "GIM/W124-071S", "GIM/W124-071SP"],
    [1, "旅の日常 アイゼン", "SFN/S136-006", "SFN/S136-006S", "SFN/S136-006SP"],
  ];
  const selections = [
    [
      ["水着の杏", "DC/W01-091", "DC/WC01-091", "DC/W81-P02S", "DC/W128-P09", "DC/W128-P09S"],
      ["木琴占い", "DC/W01-095", "DC/WC01-095", "DC/W81-P01S"],
      ["選挙ポスター撮影", "DC/W128-096", "DC/W128-096S", "DC/W128-096SP"],
    ],
    [
      ["市ヶ谷有咲", "BD/W47-082", "BD/W47-082SP"],
      ["がんばれパン", "BD/W54-065", "BD/WE42-P36", "BD/W125-063", "BD/W125-063S"],
      ["拒絶の言葉 豊川祥子", "BD/W125-010", "BD/W125-010S"],
    ],
    [
      ["ソングフォーオール!!", "LSP/W92-038"],
      ["Liella! 可可", "LSP/W92-083", "LSP/W92-083S"],
    ],
    [
      ["“アイアンサイド”来夢", "ALL/S127-005", "ALL/S127-005S"],
      ["圧倒的な実力 藤乃", "ALL/S127-011", "ALL/S127-011S"],
      ["“守護天使の契り”鶴紗＆梅", "ALL/S127-037", "ALL/S127-037S"],
      ["突き進むリリィ 梨璃", "ALL/S127-055", "ALL/S127-055S"],
    ],
    [
      ["微睡の中 中野 一花", "5HY/W90-061", "5HY/W90-061S"],
      ["ありがとうの花 中野 二乃", "5HY/W101-081", "5HY/W101-081HYR"],
      ["めいっぱいのアプローチ 中野 二乃", "5HY/WE43-23", "5HY/WE43-23IGP"],
    ],
    [
      ["姫森ルーナ", "HOL/W91-057", "HOL/W91-057S"],
      ["はあちゃまビーム 赤井はあと", "HOL/W91-105", "HOL/W91-105S"],
      ["プールでまったり 大神ミオ", "HOL/W104-040", "HOL/W104-040S", "HOL/W104-040SSP"],
      ["二人きりのアンコール 尾丸ポルカ", "HOL/W104-069", "HOL/W104-069S", "HOL/W104-069SSP"],
    ],
    [
      ["気付いた感情 える", "DCT/S86-076", "DCT/S86-076SP"],
      ["不思議な転校生 える", "DCT/S86-088"],
    ],
    [
      ["精神操作の吐息 アウラ", "OVL/S62-106", "OVL/SE54-31OLR"],
      ["自信満々 アウラ", "OVL/S99-104"],
      ["骸骨の魔法使い アインズ", "OVL/SE54-57", "OVL/SE54-57OLR", "OVL/SE54-57EX"],
      ["慈悲深き純白の悪魔 アルベド", "OVL/SE54-61", "OVL/SE54-61OLR", "OVL/SE54-61SP"],
    ],
    [
      ["思い出とたい焼き あゆ", "Kka/W102-003", "Kka/W102-003SP"],
      ["宝物になった日", "Kdb/W102-068", "Kdb/W102-068S"],
      ["最後の夏やすみ 観鈴", "Kai/W102-077", "Kai/W102-077SP"],
      ["ひげ猫団 鴎", "Ksm/W102-037", "Ksm/W102-037S"],
    ],
    [
      ["“爆炎の支配者”シズ", "TSK/S70-065", "TSK/S70-065SP"],
      ["静かなる怒り シュナ", "TSK/S101-052", "TSK/S101-052S"],
      ["強者の元へ ベニマル", "TSK/S101-054", "TSK/S101-054S"],
      ["自由を告げる鼓動 ミュウラン", "TSK/S101-077", "TSK/S101-077SP"],
    ],
    [
      ["同盟結成 姫野", "CSM/S96-085"],
      ["休憩中 姫野", "CSM/S96-086", "CSM/S96-086S"],
    ],
    [
      ["たそかれスワッグ 八宮めぐる", "ISC/S110-004", "ISC/S110-004OFR", "ISC/S110-004SSP"],
      ["アンシーン・ダブルキャスト 黛 冬優子", "ISC/S110-038", "ISC/S110-038SP"],
      ["interStellar-Stella 櫻木真乃", "ISC/S110-061", "ISC/S110-061OFR", "ISC/S110-061SSP"],
      ["Beautiful Sunset 白瀬咲耶", "ISC/S110-093", "ISC/S110-093WIR"],
    ],
    [
      ["その心意気を買って 神代類", "PJS/S109-001", "PJS/S109-001SSP"],
      ["アウトドアクッキング！ 青柳冬弥", "PJS/S109-060", "PJS/S109-060SSP"],
    ],
    [
      ["“ツナギをまとった天使”リタ", "AGS/W108-005", "AGS/W108-005SP"],
      ["相河 愛花", "AGS/W108-009", "AGS/W108-009S"],
      ["“ワイルド・ワイルド・ムードメーカー”リン", "AGS/W108-032", "AGS/W108-032SP"],
      ["私に出来ること 夜露", "AGS/W108-034", "AGS/W108-034S"],
      ["暴走 のどか", "AGS/W108-038", "AGS/W108-038S"],
    ],
    [
      ["シニカルガール ナイスネイチャ", "UMA/W106-T11", "UMA/W106-T11R"],
      ["学園理事長 秋川やよい", "UMA/W106-035", "UMA/W106-035S"],
      ["ブリュニサージュ・ライン メジロブライト", "UMA/W106-131", "UMA/W106-131SP"],
    ],
    [
      ["パジャマパーティー レム", "RZ/S116-P09S", "RZ/S116-P09EX"],
      ["無防備なあくび レム", "RZ/S116-078", "RZ/S116-078S", "RZ/S116-078SP"],
      ["ギンガムチェックの案内人 レム", "RZ/S116-083", "RZ/S116-083S"],
    ],
    [
      ["Dream Believers 百生 吟子", "LHS/W122-002", "LHS/W122-002S", "LHS/W122-002EX"],
      ["みんなで叶える物語 藤島 慈", "LHS/W122-009", "LHS/W122-009S", "LHS/W122-009SP"],
      ["PASSION!!!!!! 藤島 慈", "LHS/W122-012", "LHS/W122-012S"],
      ["ハクチューアラモード 大沢 瑠璃乃", "LHS/W122-050", "LHS/W122-050S"],
    ],
    [
      ["君と出会い、夢に翔ける 花海咲季", "GIM/W124-045", "GIM/W124-045S"],
      ["世界一可愛い私 藤田ことね", "GIM/W124-007", "GIM/W124-007S", "GIM/W124-007SP", "GIM/W124-P09"],
    ],
    [
      ["ホラー大好き 小梅", "IMC/W43-086", "IMC/W43-086PR"],
      ["ホワイトスノードール 白坂小梅", "IMC/W115-T31", "IMC/W115-T31Co"],
      ["私とあなたの楽園 緒方智絵里", "IMC/W115-059", "IMC/W115-059SP"],
      ["フォーリン・パラダイス 島村卯月", "IMC/WE51-42", "IMC/WE51-42M@P", "IMC/WE51-42SSP"],
    ],
    [
      ["ひげ猫団 鴎", "Ksm/W102-037", "Ksm/W102-037S"],
      ["“夏休みをもう一度”うみ", "SMP/W137-040", "SMP/W137-040S", "SMP/W137-040SP", "SMP/W137-120S"],
    ],
  ];
  const normalize = id => id.trim().toUpperCase();
  const restrictedIds = new Set(
    [...limits.flatMap(([, , ...ids])=>ids),...selections.flatMap(group=>group.flatMap(([, ...ids])=>ids))].map(normalize)
  );

  function counts(cards){
    const totals=new Map();
    for(const {id,num} of cards){
      const key=normalize(id);
      totals.set(key,(totals.get(key)??0)+num);
    }
    return totals;
  }

  function michelleSealException(totals,findCard){
    return [...totals.keys()].every(id=>{
      if(id==="BD/W54-021")return true;
      const card=findCard(id);
      return card?.type==="event"||card?.type==="climax"||
        card?.type==="character"&&card.traits?.includes("ハロー、ハッピーワールド！");
    });
  }

  function violations(cards,findCard=()=>null){
    const totals=counts(cards), issues=[];
    const num=ids=>ids.reduce((sum,id)=>sum+(totals.get(normalize(id))??0),0);
    for(const [max,name,...ids] of limits){
      const copies=num(ids);
      if(copies<=max||ids[0]==="BD/W54-021"&&michelleSealException(totals,findCard))continue;
      issues.push({ids,message:max===0?name+"は使用不可":name+"は"+max+"枚まで"});
    }
    for(const group of selections){
      const adopted=group.filter(([, ...ids])=>num(ids)>0);
      if(adopted.length<=1)continue;
      issues.push({
        ids:adopted.flatMap(([, ...ids])=>ids),
        message:group.length+"種選抜のため「"+adopted.map(([name])=>name).join("」「")+"」は併用不可"
      });
    }
    return issues;
  }

  function additionError(cards,id,findCard){
    const key=normalize(id);
    if(!restrictedIds.has(key))return "";
    return violations([...cards,{id,num:1}],findCard).find(issue=>
      issue.ids.some(number=>normalize(number)===key))?.message??"";
  }

  return {violations,additionError};
})();

if(typeof module==="object")module.exports=WSDeckRestrictions;
