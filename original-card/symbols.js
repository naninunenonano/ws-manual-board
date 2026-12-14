"use strict";

const OriginalCardSymbols = (() => {
  const japaneseSans = '"Hiragino Sans", "Noto Sans CJK JP", "Yu Gothic", Meiryo, sans-serif';
  // Trigger motifs use a 24 × 24 grid. Each layer has its own fill color.
  const triggers = {
    ソウル: null,
    リターン: [
      ["#55946e", "M2 6C2 0 22 0 22 6c0 3-5 5-10 5 10 0 8 5 2 6 4 1 1 4-3 5l1-4-4-2 6-3C6 13 2 10 2 6z"],
      ["#dcf4db", "M6 6c1-3 11-3 13 0-2 2-10 3-13 0z"]
    ],
    プール: [["#f5d250", "M7 3l4 2 5-2 2 2-4 5c4 2 7 5 7 8 0 5-18 5-18 0 0-3 3-6 7-8L6 5z"]],
    カムバック: [
      ["#654833", "M3 21V8l2-3 7-3 7 3 2 3v13z"],
      ["#dda85d", "M5 20V8l6-3v15zM13 20V5l6 3v12z"],
      ["#f4d696", "M7 9l2-1v9H7zM15 8l2 1v8h-2z"]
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
      ["#d98711", "M7 5h10l3 7-2 2H6l-2-2z"],
      ["#ffbc26", "M3 12h9l2 7-2 2H2l-1-2zM13 12h8l2 7-1 2H12l-1-2z"],
      ["#ffe360", "M7 5h10l1.5 4h-13zM3 12h8l1 4H2zM13 12h8l1 4H12z"]
    ],
    ゲート: [
      ["#ab6d37", "M2 3h20v6h-3v12h-4V9H9v12H5V9H2z"],
      ["#f1c88a", "M4 4h16v2H4zM6 9h1.5v11H6zM16 9h1.5v11H16z"],
      ["#975238", "M4 7h16v2H4z"]
    ],
    スタンバイ: [
      ["#e68533", "M7 4l2 4a6 6 0 1 0 6 0l2-4a10 10 0 1 1-10 0z"],
      ["#cc3134", "M7 5l1 2a8 8 0 1 0 8 0l1-2a10 10 0 1 1-10 0z"],
      ["#db3e42", "M10 1h4v11l-2 2-2-2z"]
    ],
    チョイス: [
      ["#ed9b13", "M2 2l8 4-3 2 5 5 5-5-3-2 8-4-2 10-2-2-4 6v6h-4v-6l-4-6-2 2z"],
      ["#ffe45a", "M2 2l8 4-3 2 5 5-1 3-5-6-2 2z"]
    ],
    チャンス: [
      ["#efba20", "M5 9c0-9 14-9 14 0 0 4-4 5-4 9H9C9 14 5 13 5 9z"],
      ["#877542", "M9 18h6v3l-3 1-3-1z"]
    ],
    ディスカバリー: [
      ["#2e99d4", "M2 16 16 3l5 1 2 5-17 12-4-1z"],
      ["#a6dffd", "m13 6 3-3 5 1 2 5-4 3z"]
    ],
    フォーカス: [
      ["#f99b18", "M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22z"],
      ["#ffd54c", "M12 12V2a10 10 0 0 1 7.07 2.93zM12 12H2a10 10 0 0 1 2.93-7.07zM12 12l-7.07 7.07A10 10 0 0 1 2 12z", false],
      ["#ed7416", "M12 12h10A10 10 0 0 1 12 22z", false],
      ["#fff3c9", "M11.5 2h1v20h-1zM2 11.5h20v1H2zM4.6 5.3l.7-.7 14.1 14.1-.7.7zM4.6 18.7 18.7 4.6l.7.7L5.3 19.4z", false],
      ["#e8e3cb", "M12 10.35a1.65 1.65 0 1 1 0 3.3 1.65 1.65 0 0 1 0-3.3z", false]
    ],
    リカバリー: [
      ["#3a9b64", "M12 2c2 4 8 10 8 13a8 8 0 1 1-16 0c0-3 6-9 8-13z"],
      ["#a2e5c4", "M9 10c-3 3-4 6-1 8l2-1c-2-1-2-3-1-7z"]
    ]
  };
  const triggerExplanations = {
    リターン: "相手のキャラ1枚を選び、持ち主の手札に戻してよい。",
    プール: "自分の山札の上から1枚をストックに置いてよい。",
    カムバック: "自分の控え室のキャラ1枚を手札に戻してよい。",
    ドロー: "カードを1枚引いてよい。",
    ショット: "このターン中、攻撃キャラが次に与えるダメージがキャンセルされたら、相手に1ダメージを与える。",
    トレジャー: "このカードを持ち主の手札に戻す。その後、自分の山札の上から1枚をストックに置いてよい。",
    ゲート: "自分の控え室のCX1枚を手札に戻してよい。",
    スタンバイ: "自分の控え室から、自分のレベル＋1以下のキャラ1枚を舞台の好きな枠に【レスト】して置いてよい。",
    チョイス: "自分の控え室から、トリガーに【ソウル】を持つキャラ1枚を選び、手札かストックに置いてよい。",
    チャンス: "このカードを控え室に置く。自分の山札の上から2枚まで公開し、公開したうち1枚をストック、残りを手札に加える。",
    ディスカバリー: "自分の山札の上から3枚まで公開する。その中からキャラ1枚までを手札に加え、残りを控え室に置く。",
    フォーカス: "自分の控え室からイベントかコスト0以下のキャラ1枚を手札に戻してよい。",
    リカバリー: "自分のクロックの一番下の1枚を控え室に置くか、控え室のコスト0以下のキャラ1枚を手札に戻してよい。"
  };

  function triggerReminder(card) {
    if (card.type !== "climax") return "";
    return [...new Set(card.triggers)].filter(label => Object.hasOwn(triggerExplanations, label))
      .map(label => "（【" + label + "】：" + triggerExplanations[label] + "）").join("\n");
  }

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

  function drawTriggerFrame(ctx) {
    const silver = ctx.createLinearGradient(-9, -9, 9, 9);
    silver.addColorStop(0, "#fbfcff");
    silver.addColorStop(.28, "#a5a9ad");
    silver.addColorStop(.48, "#fff");
    silver.addColorStop(.76, "#d6d7d9");
    silver.addColorStop(1, "#f8f9fb");

    const enamel = ctx.createLinearGradient(0, -10, 0, 10);
    enamel.addColorStop(0, "#fff");
    enamel.addColorStop(.7, "#f5f4f2");
    enamel.addColorStop(1, "#d8d9dc");

    // Use layered edges like the badge on the printed card.
    const layers = [
      [11.9, "#302d34"], [11.35, silver], [9.7, "#47424a"],
      [9.05, "#fbfcfd"], [8.45, "#97939b"], [8.05, enamel]
    ];
    for (const [radius, fill] of layers) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3 - Math.PI / 2;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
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
        drawTriggerFrame(ctx);
        ctx.scale(.65, .65);
      }
      ctx.translate(-12, -12);
      ctx.strokeStyle = "#322a25";
      ctx.lineWidth = 1.15;
      ctx.lineJoin = "round";
      for (const [color, outline, stroke = true] of triggers[label]) {
        const shape = new Path2D(outline);
        ctx.fillStyle = color;
        ctx.fill(shape);
        if (stroke) ctx.stroke(shape);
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
      ctx.font = "bold 13px " + japaneseSans;
      ctx.fillText("コンボ", 10, 0, 38);
    } else {
      ctx.fillStyle = "#211e24";
      ctx.beginPath();
      ctx.roundRect(-9, -9, 18, 18, 3);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 15px " + japaneseSans;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, 0, 16);
    }
    ctx.restore();
  }

  return {triggers, labels, keywords, triggerReminder, tokenize, width, draw};
})();
