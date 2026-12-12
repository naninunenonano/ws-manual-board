"use strict";

const OriginalCardSymbols = (() => {
  // Each symbol uses a 24 × 24 coordinate space, including the inline versions.
  const triggers = {
    ソウル: null,
    リターン: "M18 6a8 8 0 1 0 2 9M18 2v5h-5",
    プール: "M9 5h6l-2 4c8 5 9 12-1 12S3 14 11 9zM9 9h6m-5 6h4m-2-2v5",
    カムバック: "M4 7h16v14H4zM7 7V3h10v4M10 14h4",
    ドロー: "M12 6c-3-3-6-3-9-2v14c3-1 6-1 9 2 3-3 6-3 9-2V4c-3-1-6-1-9 2zm0 0v14",
    ショット: "M12 2l2 6 6-3-2 6 4 2-6 2 2 6-6-4-6 4 1-6-5-2 6-2-3-6 5 3z",
    トレジャー: "M3 9l2-4h14l2 4v10H3zm0 0h18M10 9v5h4V9",
    ゲート: "M5 21V4h14v17M8 21V7l8-3v17l-8 2zm5-8v2",
    スタンバイ: "M12 4a8 8 0 1 0 .01 0M12 8v5h4m-6-11h4",
    チョイス: "M12 3v18m0-12L5 6m7 7 7-4M5 6l2 5m12-2-2 5",
    チャンス: "M12 12C3 14 2 8 6 6c2-1 5 1 6 6zm0 0C8 4 12 1 15 4c2 2 0 5-3 8zm0 0c5-7 10-3 8 1-1 3-5 3-8-1zm0 0c2 4 1 7-3 9",
    ディスカバリー: "M10 4a6 6 0 1 0 .01 0m5 11 6 6M10 7v6m-3-3h6",
    フォーカス: "M12 5a7 7 0 1 0 .01 0M12 2v7m0 6v7M2 12h7m6 0h7",
    リカバリー: "M12 20 4 12c-5-6 3-10 8-4 5-6 13-2 8 4zm0-11v7m-3-3h6"
  };
  const aliases = {
    風: "リターン", 袋: "プール", 扉: "カムバック", 本: "ドロー", 炎: "ショット",
    宝: "トレジャー", 門: "ゲート", 電源: "スタンバイ", 枝: "チョイス", 連動: "CXコンボ"
  };
  const states = {スタンド: 0, レスト: Math.PI / 2, リバース: Math.PI};
  const labels = ["CXコンボ", ...Object.keys(states), "永", "自", "起", ...Object.keys(triggers)];
  const keywords = ["集中", "応援", "経験", "記憶", "回想", "継承", "アンコール", "助太刀", "アラーム", "チェンジ", "加速", "共鳴", "絆", "合体", "大活躍", "シフト", "リプレイ", "連動"];
  const tokenPattern = new RegExp(
    "【([^】\\n]+)】|〖([^〗\\n]+)〗|\\*\\*([^*\\n]+)\\*\\*|「[^」\\n]*」|(" +
    keywords.join("|") + ")", "g");
  const resolve = label => {
    const name = label.replace(/アイコン$/, "").replace(/^ＣＸ/, "CX");
    return Object.hasOwn(aliases, name) ? aliases[name] : name;
  };

  function tokenize(line) {
    const parts = [];
    let end = 0;
    for (const match of line.matchAll(tokenPattern)) {
      if (match.index > end) parts.push({text: line.slice(end, match.index)});
      const name = resolve(match[1] ?? match[2] ?? "");
      if (labels.includes(name)) parts.push({symbol: name});
      else if (match[3] || match[4] || keywords.includes(name)) {
        parts.push({text: match[3] ?? match[4] ?? name, bold: true});
      } else parts.push({text: match[0]});
      end = match.index + match[0].length;
    }
    if (end < line.length) parts.push({text: line.slice(end)});
    return parts;
  }

  function width(label, size) {
    return label === "CXコンボ" ? size * 2.85 : size * 1.08;
  }

  function draw(ctx, label, x, y, size, drawSoul) {
    if (label === "ソウル") {
      drawSoul(ctx, x, y, size / 2);
      return;
    }
    const combo = label === "CXコンボ";
    const trigger = Object.hasOwn(triggers, label);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    if (trigger) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3 - Math.PI / 2;
        ctx.lineTo(Math.cos(angle) * 12, Math.sin(angle) * 12);
      }
      ctx.closePath();
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.strokeStyle = "#23222a";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.translate(-8, -8);
      ctx.scale(2/3, 2/3);
      ctx.lineWidth = 2.2;
      ctx.lineJoin = ctx.lineCap = "round";
      ctx.strokeStyle = {ディスカバリー:"#0867a9", フォーカス:"#a34705", リカバリー:"#187342"}[label] ?? "#23222a";
      ctx.stroke(new Path2D(triggers[label]));
    } else if (Object.hasOwn(states, label)) {
      ctx.fillStyle = "#22202a";
      ctx.fillRect(-11, -11, 22, 22);
      ctx.rotate(states[label]);
      ctx.fillStyle = "#fff";
      ctx.fill(new Path2D("M0 -8l7 7H3v8h-6v-8h-4z"));
    } else {
      const half = combo ? 31 : 11;
      ctx.fillStyle = combo ? "#ad2523" : "#22202a";
      ctx.fillRect(-half, -10, half * 2, 20);
      ctx.fillStyle = combo ? "#fff1ab" : "#fff";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, 1, half * 2 - 3);
    }
    ctx.restore();
  }

  return {triggers, labels, keywords, tokenize, width, draw};
})();
