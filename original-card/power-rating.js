"use strict";

const OriginalCardPower = (() => {
  // Reference values for a vanilla character with one soul and no trigger.
  const basePower = [
    [3000, 4500],
    [5500, 7000, 8500],
    [8000, 9500, 11000, 12000],
    [null, null, 13500, 14500]
  ];
  const brainstorm = "【起】集中 ［(1) このカードを【レスト】する］ あなたは自分の山札の上から4枚をめくり、控え室に置く。それらのカードのCX1枚につき、";
  const onPlayDiscard = "【自】［手札を1枚控え室に置く］ このカードが手札から舞台に置かれた時、あなたはコストを払ってよい。そうしたら、";
  const traitLook = "あなたは自分の山札を上から4枚まで見て、《{trait}》のキャラを1枚まで選んで相手に見せ、手札に加え、残りのカードを控え室に置く。";
  const definitions = [
    {label:"自ターン中の自身＋1000", text:"【永】あなたのターン中、このカードのパワーを＋1000。", adjustment:-500},
    {label:"手札からの登場時に自身＋1500", text:"【自】このカードが手札から舞台に置かれた時、そのターン中、このカードのパワーを＋1500。", adjustment:-500},
    {label:"応援＋500", text:"【永】応援 このカードの前のあなたのキャラすべてに、パワーを＋500。", adjustment:-2000},
    {label:"サイドアタック不可", text:"【永】このカードはサイドアタックできない。", adjustment:500},
    {label:"手札アンコール（キャラ）", text:"【自】アンコール［手札のキャラを1枚控え室に置く］", adjustment: level => -500 * Math.max(1, level)},
    {label:"登場時にクロック上を1枚回復（Lv3）", text:"【自】このカードが手札から舞台に置かれた時、あなたは自分のクロックの上から1枚を、控え室に置いてよい。", adjustment:-1000, level:3},
    {label:"レベル応援（レベル×500）", text:"【永】応援 このカードの前のあなたのキャラすべてに、パワーを＋X。Xはそのキャラのレベル×500に等しい。", adjustment:-3000},
    ...[[500, -1000], [1000, -2000], [1500, -3000], [2000, -3000]].map(([power, adjustment]) => ({
      label: "特徴限定応援＋" + power,
      text: "【永】応援 このカードの前のあなたの《{trait}》のキャラすべてに、パワーを＋" + power + "。",
      adjustment
    })),
    {label:"体数比例（永続・他のキャラ×500）", text:"【永】他のあなたの《{trait}》のキャラ1枚につき、このカードのパワーを＋500。", adjustment:-1000},
    {label:"体数比例（登場時・キャラ×500）", text:"【自】このカードが手札から舞台に置かれた時、そのターン中、このカードのパワーを＋X。Xはあなたの《{trait}》のキャラの枚数×500に等しい。", adjustment:-500},
    {
      label: "CXコンボ（リバース時に控え室回収）",
      text: "【自】【CXコンボ】このカードのバトル相手が【リバース】した時、あなたのCX置場に「{climax}」があるなら、あなたは自分の控え室のキャラを1枚まで選び、手札に戻す。",
      adjustment: -500
    },
    {
      label: "CXコンボ（アタック時に特徴サーチ）",
      text: "【自】【CXコンボ】このカードがアタックした時、あなたのCX置場に「{climax}」があるなら、あなたは自分の山札を見て《{trait}》のキャラを1枚まで選んで相手に見せ、手札に加える。その山札をシャッフルする。",
      adjustment: -500
    },
    {
      label: "CXコンボ（島風／リバース時に特徴サーチ）",
      text: "【自】【CXコンボ】このカードのバトル相手が【リバース】した時、あなたのCX置場に「{climax}」があるなら、あなたは自分の山札を見て《{trait}》のキャラを1枚まで選んで相手に見せ、手札に加える。その山札をシャッフルする。",
      adjustment: -500
    },
    {
      label: "CXコンボ（アタック時に特徴回収）",
      text: "【自】【CXコンボ】このカードがアタックした時、あなたのCX置場に「{climax}」があるなら、あなたは自分の控え室の《{trait}》のキャラを1枚まで選び、手札に戻す。",
      adjustment: -500
    },
    {
      label: "CXコンボ（アタック時に4ルック）",
      text: "【自】【CXコンボ】このカードがアタックした時、あなたのCX置場に「{climax}」があり、他のあなたのキャラがいるなら、" + traitLook,
      adjustment: -500
    },
    {
      label: "CXコンボ（アタック終了時に2点バーン／Lv3）",
      text: "【自】【CXコンボ】［(2) 手札を1枚控え室に置く］ このカードのアタックの終わりに、あなたのCX置場に「{climax}」があるなら、あなたはコストを払ってよい。そうしたら、相手に2ダメージを与える。（ダメージキャンセルは発生する）",
      adjustment: -500,
      level: 3
    },
    {
      label: "集中（1コスト・自身レスト／控え室回収）",
      text: brainstorm + "あなたは自分の控え室のキャラを1枚まで選び、手札に戻す。",
      adjustment: -1000
    },
    {
      label: "集中（1コスト・自身レスト／特徴サーチ）",
      text: brainstorm + "あなたは自分の山札を見て《{trait}》のキャラを1枚まで選んで相手に見せ、手札に加える。その山札をシャッフルする。",
      adjustment: -1000
    },
    {
      label: "オカケン（1コスト・1クロック／Lv1以下サーチ）",
      text: "【自】［(1) あなたの山札の上から1枚をクロック置場に置く］ このカードが手札から舞台に置かれた時、あなたはコストを払ってよい。そうしたら、あなたは自分の山札を見てレベル1以下のキャラを1枚まで選んで相手に見せ、手札に加える。その山札をシャッフルする。",
      adjustment: -1000
    },
    {
      label: "フカ次郎（舞台から控え室／Lv1以上4ルック）",
      text: "【自】［手札を1枚控え室に置く］ このカードが舞台から控え室に置かれた時、あなたはコストを払ってよい。そうしたら、あなたは自分の山札を上から4枚まで見て、レベル1以上のカードを1枚まで選んで相手に見せ、手札に加え、残りのカードを控え室に置く。（CXのレベルは0として扱う）",
      adjustment: -1000
    },
    {
      label: "暁（登場時／特徴4ルック）",
      text: onPlayDiscard + traitLook,
      adjustment: -1000
    },
    {
      label: "ドキテマ（登場時／山札の上のレベル以下を回収）",
      text: onPlayDiscard + "あなたは自分の山札の上から1枚を公開し、自分の控え室のレベルX以下のキャラを1枚選び、手札に戻す。Xは公開されたカードのレベルに等しい。（CXのレベルは0として扱う。公開したカードは元に戻す）",
      adjustment: -2000
    }
  ];
  const normalize = line => line.normalize("NFKC").replaceAll("〖", "【").replaceAll("〗", "】")
    .replace(/\s+/gu, "").replace(/。$/u, "");
  const placeholder = /\{(trait|climax)\}/gu;
  const patterns = {trait: "[^《》\\r\\n]+", climax: "[^「」\\r\\n]+"};
  const validValue = Object.fromEntries(Object.entries(patterns).map(([field, pattern]) =>
    [field, new RegExp("^" + pattern + "$", "u")]));
  const templates = definitions.map(template => {
    const text = normalize(template.text);
    const fields = Array.from(text.matchAll(placeholder), match => match[1]);
    const pattern = text.split(placeholder).map((part, index) =>
      index % 2 ? patterns[part] : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("");
    return {...template, fields, matcher: new RegExp("^" + pattern + "$", "u")};
  });

  function abilityText(template, values) {
    const names = Object.fromEntries(template.fields.map(field => [field, values[field]?.trim() ?? ""]));
    const valid = template.fields.every(field => validValue[field].test(names[field]));
    return valid ? template.text.replace(placeholder, (_, field) => names[field]) : "";
  }

  function estimate({stats, triggers, sourceText}) {
    const {level, cost, soul} = stats;
    const base = basePower[level]?.[cost];
    if (base == null) return {reason:"このレベルとコストの組み合わせは査定対象外です。"};
    if (soul !== 1 && soul !== 2) return {reason:"ソウル1・2のキャラを自動査定できます。"};
    if (triggers.some(trigger => trigger !== "ソウル") ||
        (level === 0 && cost === 0 && triggers.length)) {
      return {reason:"このトリガー設定は査定対象外です。"};
    }

    const adjustments = [];
    if (soul === 2) adjustments.push({label:"ソウル2", amount:-1000});
    if (triggers.length) {
      adjustments.push({label:"ソウルトリガー×" + triggers.length, amount:-1000 * triggers.length});
    }
    for (const line of sourceText.split("\n")) {
      if (!line.trim()) continue;
      const normalized = normalize(line);
      const template = templates.find(({matcher}) => matcher.test(normalized));
      if (!template || (template.level != null && template.level !== level)) {
        return {reason:"査定対象外の能力文があるため、推奨パワーを表示できません。"};
      }
      const amount = typeof template.adjustment === "function" ? template.adjustment(level) : template.adjustment;
      adjustments.push({label:template.label, amount});
    }
    const power = base + adjustments.reduce((total, entry) => total + entry.amount, 0);
    if (power < 0) return {reason:"査定結果が0未満のため、推奨パワーを表示できません。"};
    return {power, base, adjustments};
  }

  return {templates, abilityText, estimate};
})();
