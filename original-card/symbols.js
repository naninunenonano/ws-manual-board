"use strict";

const OriginalCardSymbols = (() => {
  // Trigger motifs use a 24 × 24 grid. Each layer has its own fill color.
  const triggers = {
    ソウル: null,
    リターン: [
      ["#55946e", "M2 6C2 0 22 0 22 6c0 3-5 5-10 5 10 0 8 5 2 6 4 1 1 4-3 5l1-4-4-2 6-3C6 13 2 10 2 6z"],
      ["#dcf4db", "M6 6c1-3 11-3 13 0-2 2-10 3-13 0z"]
    ],
    プール: [["#f5d250", "M7 3l4 2 5-2 2 2-4 5c4 2 7 5 7 8 0 5-18 5-18 0 0-3 3-6 7-8L6 5z"]],
    カムバック: [
      ["#aa7849", "M4 21V10c0-5 3-8 8-8s8 3 8 8v11z"],
      ["#deb484", "M8 21V10c0-3 1-5 4-5v16z"]
    ],
    ドロー: [
      ["#f1e8b5", "M12 6c-3-3-6-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2z"],
      ["#ab936b", "M11.5 6h1v14h-1z"]
    ],
    ショット: [
      ["#d74c25", "M2 18l7-4-5-5 6 1 1-8 4 6 7-5-3 8 3 5-7 1-4 5-2-3z"],
      ["#ffd65a", "M8 17l4-3-1-3 3 1 4-4-1 6 2 1-5 1-2 3z"]
    ],
    トレジャー: [
      ["#dc9819", "M7 5h10l2 6H5zM3 12h8l2 6H1zM13 12h8l2 6H11z"],
      ["#ffdc62", "M7 5h10l1 2H6zM3 12h8l1 2H2zM13 12h8l1 2H12z"]
    ],
    ゲート: [
      ["#8a6135", "M2 3h20v4h-3v14h-4V7H9v14H5V7H2z"],
      ["#e7b975", "M4 4h16v2H4zM6 7h2v13H6zM16 7h2v13h-2z"]
    ],
    スタンバイ: [
      ["#cf392c", "M10 2h4v9h-4zM7 5l2 3a6 6 0 1 0 6 0l2-3a9.5 9.5 0 1 1-10 0z"]
    ],
    チョイス: [["#f7ca30", "M2 4h5l5 7 5-7h5l-8 11v7h-4v-7z"]],
    チャンス: [
      ["#efba20", "M5 9c0-9 14-9 14 0 0 4-4 5-4 9H9C9 14 5 13 5 9z"],
      ["#877542", "M9 18h6v3l-3 1-3-1z"]
    ],
    ディスカバリー: [
      ["#2e99d4", "M2 16 16 3l5 1 2 5-17 12-4-1z"],
      ["#a6dffd", "m13 6 3-3 5 1 2 5-4 3z"]
    ],
    フォーカス: [
      ["#db801f", "M12 1l3 4 5-1-1 5 4 3-4 3 1 5-5-1-3 4-3-4-5 1 1-5-4-3 4-3-1-5 5 1z"],
      ["#ffdb67", "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"]
    ],
    リカバリー: [
      ["#3a9b64", "M12 2c2 4 8 10 8 13a8 8 0 1 1-16 0c0-3 6-9 8-13z"],
      ["#a2e5c4", "M9 10c-3 3-4 6-1 8l2-1c-2-1-2-3-1-7z"]
    ]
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
      if (size > 24) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3 - Math.PI / 2;
          ctx.lineTo(Math.cos(angle) * 11.3, Math.sin(angle) * 11.3);
        }
        ctx.closePath();
        ctx.fillStyle = "#fcfaf3";
        ctx.fill();
        ctx.strokeStyle = "#464049";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.scale(.78, .78);
      }
      ctx.translate(-12, -12);
      ctx.strokeStyle = "#322a25";
      ctx.lineWidth = 1.15;
      ctx.lineJoin = "round";
      for (const [color, outline] of triggers[label]) {
        const shape = new Path2D(outline);
        ctx.fillStyle = color;
        ctx.fill(shape);
        ctx.stroke(shape);
      }
    } else if (Object.hasOwn(states, label)) {
      ctx.rotate(states[label]);
      ctx.fillStyle = "#211e24";
      ctx.beginPath();
      ctx.roundRect(-7, -10, 14, 20, 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(-4.5, -7.5, 9, 12.5);
      ctx.fillStyle = label === "リバース" ? "#211e24" : "#79727a";
      ctx.fillRect(-3, -6, 6, 3);
      ctx.fillStyle = "#fff";
      ctx.fillRect(-2.5, 7, 5, 1);
    } else if (combo) {
      const paint = ctx.createLinearGradient(0, -10, 0, 10);
      paint.addColorStop(0, "#fa9a12");
      paint.addColorStop(.55, "#e95012");
      paint.addColorStop(1, "#b72419");
      ctx.fillStyle = paint;
      ctx.beginPath();
      ctx.roundRect(-32, -10, 64, 20, 3);
      ctx.fill();
      ctx.fillStyle = "#ffe26c";
      ctx.fillRect(-30, -8, 18, 16);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 11px sans-serif";
      ctx.fillStyle = "#a32e18";
      ctx.fillText("CX", -21, 0, 16);
      ctx.fillStyle = "#fff8df";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText("コンボ", 10, 0, 38);
    } else {
      ctx.fillStyle = "#211e24";
      ctx.beginPath();
      ctx.roundRect(-9, -9, 18, 18, 3);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, 0, 16);
    }
    ctx.restore();
  }

  return {triggers, labels, keywords, tokenize, width, draw};
})();
