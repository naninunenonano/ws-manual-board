"use strict";

const OriginalCardPower = (() => {
  // Reference values for a vanilla character with one soul and no trigger.
  const basePower = [
    [3000, 4500],
    [5500, 7000, 8500],
    [8000, 9500, 11000, 12000],
    [null, null, 13500, 14500]
  ];
  const templates = [
    {label:"自ターン中の自身＋1000", text:"【永】あなたのターン中、このカードのパワーを＋1000。", adjustment:-500},
    {label:"手札からの登場時に自身＋1500", text:"【自】このカードが手札から舞台に置かれた時、そのターン中、このカードのパワーを＋1500。", adjustment:-500},
    {label:"応援＋500", text:"【永】応援 このカードの前のあなたのキャラすべてに、パワーを＋500。", adjustment:-2000},
    {label:"サイドアタック不可", text:"【永】このカードはサイドアタックできない。", adjustment:500},
    {label:"手札アンコール（キャラ）", text:"【自】アンコール［手札のキャラを1枚控え室に置く］", adjustment: level => -500 * Math.max(1, level)},
    {label:"登場時にクロック上を1枚回復（Lv3）", text:"【自】このカードが手札から舞台に置かれた時、あなたは自分のクロックの上から1枚を、控え室に置いてよい。", adjustment:-1000, level:3},
    {label:"レベル応援（レベル×500）", text:"【永】応援 このカードの前のあなたのキャラすべてに、パワーを＋X。Xはそのキャラのレベル×500に等しい。", adjustment:-3000}
  ];
  const normalize = line => line.normalize("NFKC").replaceAll("〖", "【").replaceAll("〗", "】")
    .replace(/\s+/gu, "").replace(/。$/u, "");
  const byText = new Map(templates.map(template => [normalize(template.text), template]));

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
      const template = byText.get(normalize(line));
      if (!template || (template.level != null && template.level !== level)) {
        return {reason:"査定対象外の能力文があります。パワーを手入力するか、対応テンプレートを使ってください。"};
      }
      const amount = typeof template.adjustment === "function" ? template.adjustment(level) : template.adjustment;
      adjustments.push({label:template.label, amount});
    }
    const power = base + adjustments.reduce((total, entry) => total + entry.amount, 0);
    if (power < 0) return {reason:"査定結果が0未満です。能力を調整するか、パワーを手入力してください。"};
    return {power, base, adjustments};
  }

  return {templates, estimate};
})();
