"use strict";

const OriginalCardArt = (() => {
  const colors = {
    青: ["#092b51", "#197fad", "#b4e8ff"],
    黄: ["#594015", "#aa7d22", "#ffe4a0"],
    緑: ["#103b32", "#33815e", "#c0efce"],
    赤: ["#54182e", "#96394a", "#ffb8c1"]
  };
  const sans = 'system-ui, "Hiragino Sans", "Noto Sans CJK JP", sans-serif';
  const serif = '"Hiragino Mincho ProN", "Noto Serif CJK JP", Georgia, serif';

  function path(ctx, points, fill, stroke, width = 1) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  function gradient(ctx, top, bottom, stops) {
    const paint = ctx.createLinearGradient(0, top, 0, bottom);
    stops.forEach(([position, color]) => paint.addColorStop(position, color));
    return paint;
  }

  function text(ctx, value, x, y, width, font, fill, align = "left") {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(String(value ?? "").replace(/^NaN$/, ""), x, y, width);
  }

  function soul(ctx, x, y, radius) {
    const polygon = scale => Array.from({length: 6}, (_, i) => {
      const angle = i * Math.PI / 3 - Math.PI / 2;
      return [x + Math.cos(angle) * radius * scale, y + Math.sin(angle) * radius * scale];
    });
    path(ctx, polygon(1), "#fff", "#48444a", radius * .045);
    path(ctx, polygon(.86), "#211d23");
    path(ctx, polygon(.73), "#fff");

    // Draw the fleur-de-lis at both sizes without relying on platform fonts.
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.fillStyle = "#211d23";
    ctx.beginPath();
    ctx.moveTo(0, -.65);
    ctx.bezierCurveTo(.06, -.45, .26, -.34, .15, -.08);
    ctx.quadraticCurveTo(.10, .05, .075, .21);
    ctx.lineTo(-.075, .21);
    ctx.quadraticCurveTo(-.10, .05, -.15, -.08);
    ctx.bezierCurveTo(-.26, -.34, -.06, -.45, 0, -.65);
    ctx.fill();

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(.06, .23);
      ctx.bezierCurveTo(.13, .04, .26, -.14, .44, -.12);
      ctx.bezierCurveTo(.66, -.10, .64, .22, .39, .34);
      ctx.bezierCurveTo(.47, .18, .39, .08, .29, .18);
      ctx.quadraticCurveTo(.24, .24, .24, .33);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillRect(-.19, .20, .38, .085);
    ctx.beginPath();
    ctx.moveTo(0, .63);
    ctx.quadraticCurveTo(-.16, .49, -.08, .29);
    ctx.lineTo(.08, .29);
    ctx.quadraticCurveTo(.16, .49, 0, .63);
    ctx.fill();
    ctx.restore();
  }

  function badge(ctx, label, value, y, radius, color, labelY) {
    ctx.beginPath();
    ctx.arc(37, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e5f3ff";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(37, y, radius - 4, 0, 2 * Math.PI);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#9cbad0";
    ctx.stroke();
    text(ctx, value, 37, y + 1, radius * 1.5, 'bold 25px Georgia', "#fff", "center");
    text(ctx, label, 37, labelY, 49, 'bold 9px Georgia', "#fff", "center");
  }

  const abilityFamily = '"Hiragino Sans", "Noto Sans CJK JP", "Yu Gothic", Meiryo, sans-serif';

  function abilityFont(size, bold) {
    return (bold ? "600 " : "400 ") + size + "px " + abilityFamily;
  }

  function wrap(ctx, content, width, size) {
    const lines = [];
    for (const paragraph of content.split("\n")) {
      let line = [];
      let used = 0;
      for (const part of OriginalCardSymbols.tokenize(paragraph)) {
        const units = part.symbol ? [part] : Array.from(part.text, text => ({text, bold: part.bold}));
        ctx.font = abilityFont(size, part.bold);
        for (const unit of units) {
          const last = line.at(-1);
          const join = last && !last.symbol && !unit.symbol && last.bold === unit.bold;
          const next = join ? {...unit, text: last.text + unit.text} : unit;
          const measure = item => item.symbol
            ? OriginalCardSymbols.width(item.symbol, size)
            : ctx.measureText(item.text).width;
          const nextWidth = measure(next);
          const added = join ? nextWidth - last.width : nextWidth;
          if (line.length && used + added > width) {
            lines.push(line);
            used = measure(unit);
            line = [{...unit, width: used}];
          } else {
            if (join) line.pop();
            line.push({...next, width: nextWidth});
            used += added;
          }
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function ability(ctx, content) {
    if (!content.trim()) return true;
    let lines;
    let size = 12;
    for (; size >= 10; size--) {
      lines = wrap(ctx, content, 350, size);
      if (lines.length * (size + 1.5) <= 171) break;
    }
    size = Math.max(10, size);
    const fits = lines.length * (size + 1.5) <= 171;
    if (!fits) lines = [...lines.slice(0, 13), [{text: "…", width: size}]];
    const height = Math.max(34, lines.length * (size + 1.5) + 12);
    const top = 488 - height;
    path(ctx, [[18, top+5], [23, top], [376, top], [382, top+6], [382, 488], [18, 488]],
      "#f8f6efeb", "#a7bfd1");
    lines.forEach((line, i) => {
      let x = 25;
      const y = top + 7 + (i + .5) * (size + 1.5);
      for (const part of line) {
        if (part.symbol) OriginalCardSymbols.draw(ctx, part.symbol, x + part.width/2, y, size * .96, soul);
        else if (part.text.trim()) text(ctx, part.text, x, y, part.width, abilityFont(size, part.bold), "#211e1d");
        x += part.width;
      }
    });
    return fits;
  }

  function footer(ctx, card, palette) {
    const [dark, mid, light] = palette;
    const metal = gradient(ctx, 492, 554, [[0, "#f8fdff"], [.3, "#93b6cf"], [.55, "#f9fbff"], [1, mid]]);
    const enamel = gradient(ctx, 496, 525, [[0, mid], [.48, dark], [1, mid]]);
    path(ctx, [[0, 474], [19, 494], [381, 494], [400, 474], [400, 545], [379, 559], [21, 559], [0, 545]], metal);
    path(ctx, [[15, 511], [24, 492], [120, 492], [382, 492], [392, 504], [392, 532],
      [381, 542], [24, 542], [13, 533]], dark, "#fff", 2);
    path(ctx, [[117, 499], [125, 495], [378, 495], [388, 504], [388, 516],
      [380, 523], [117, 523]], enamel, light);
    path(ctx, [[22, 510], [31, 505], [106, 505], [112, 511], [112, 531], [105, 538],
      [29, 538], [22, 531]], "#111b30", light);
    text(ctx, card.power, 67, 523, 83, 'bold 31px Georgia', "#fff", "center");
    text(ctx, card.cardNumber + " " + card.rarity, 26, 499, 84, 'bold 9px ' + sans, "#fff");
    text(ctx, card.name, 127, 510, 253, 'bold 21px ' + serif, "#fff");

    const icons = card.soul > 3 ? 1 : card.soul;
    for (let i = 0; i < icons; i++) soul(ctx, 123 + 12*i, 532, 7);
    if (card.soul > 3) text(ctx, "×" + card.soul, 134, 532, 50, 'bold 12px ' + sans, "#fff");
    const traitWidth = 215 / Math.max(card.traits.length, 1);
    card.traits.forEach((trait, i) => {
      const x = 172 + i * traitWidth;
      path(ctx, [[x, 532], [x+4, 526], [x+traitWidth-5, 526], [x+traitWidth-1, 532],
        [x+traitWidth-5, 538], [x+4, 538]], "#f5d473", "#674d21");
      text(ctx, trait, x+(traitWidth-1)/2, 532, traitWidth-11, 'bold 10px ' + sans, "#212038", "center");
    });
    text(ctx, "ORIGINAL CHARACTER", 200, 550, 150, 'bold 8px ' + sans, dark, "center");
  }

  function draw(canvas, card, art) {
    const ctx = canvas.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    const palette = colors[card.color];
    ctx.fillStyle = gradient(ctx, 0, 559, [[0, "#354b60"], [.5, "#253544"], [1, "#111d2a"]]);
    ctx.fillRect(0, 0, 400, 559);
    if (art) {
      const scale = Math.max(400 / art.width, 559 / art.height);
      const width = art.width * scale;
      const height = art.height * scale;
      ctx.drawImage(art, (400-width)/2, (559-height)/2, width, height);
    }
    badge(ctx, "LEVEL", card.level, 42, 19, palette[0], 16);
    badge(ctx, "COST", card.cost, 79, 15, "#384657", 101);
    card.triggers.forEach((label, i) => {
      OriginalCardSymbols.draw(ctx, label, 368 - 44 * (card.triggers.length - 1 - i), 38, 46, soul);
    });
    const fits = ability(ctx, card.sourceText);
    footer(ctx, card, palette);
    return fits;
  }

  return {draw, colors};
})();
