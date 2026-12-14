"use strict";

const OriginalCardArt = (() => {
  const colors = {
    青: ["#092b51", "#197fad", "#b4e8ff"],
    黄: ["#594015", "#aa7d22", "#ffe4a0"],
    緑: ["#103b32", "#33815e", "#c0efce"],
    赤: ["#54182e", "#96394a", "#ffb8c1"]
  };
  const climaxLogoPositions = {
    "top-right": [423, 11],
    "bottom-left": [14, 347],
    "bottom-right": [423, 347]
  };
  const sans = 'system-ui, "Hiragino Sans", "Noto Sans CJK JP", sans-serif';
  const serif = '"Hiragino Mincho ProN", "Noto Serif CJK JP", Georgia, serif';
  const isFullArt = card => card.type === "character" && card.rarity.trim().toUpperCase() === "SP";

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

  function text(ctx, value, x, y, width, font, fill, align = "left", outlineWidth = 0) {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    const label = String(value ?? "").replace(/^NaN$/, "");
    if (outlineWidth) {
      ctx.save();
      ctx.strokeStyle = "#101525";
      ctx.lineWidth = outlineWidth;
      ctx.lineJoin = "round";
      ctx.strokeText(label, x, y, width);
      ctx.restore();
    }
    ctx.fillText(label, x, y, width);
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

  const noLineStart = /^[\s、。！？‼⁇⁈⁉，．：；,.!?…‥）〕］｝〉》」』】〗〙〛)\]}]/u;
  const noLineEnd = /[（〔［｛〈《「『【〖〘〚(\[{]$/u;

  function wrap(ctx, content, width, size) {
    const lines = [];
    for (const paragraph of content.split("\n")) {
      const units = OriginalCardSymbols.tokenize(paragraph).flatMap(part =>
        part.symbol ? [part] : Array.from(part.text, text => ({text, bold: part.bold})));
      if (!units.length) {
        lines.push([]);
        continue;
      }

      let start = 0;
      while (start < units.length) {
        const line = [];
        let used = 0;
        let end = start;
        let lastBreak;
        for (; end < units.length; end++) {
          const unit = units[end];
          const last = line.at(-1);
          const join = last && !last.symbol && !unit.symbol && last.bold === unit.bold;
          const run = join ? {...unit, text: last.text + unit.text} : unit;
          ctx.font = abilityFont(size, unit.bold);
          const runWidth = run.symbol
            ? OriginalCardSymbols.width(run.symbol, size)
            : ctx.measureText(run.text).width;
          const added = runWidth - (join ? last.width : 0);
          if (line.length && used + added > width) break;
          if (join) line.pop();
          line.push({...run, width: runWidth});
          used += added;

          const next = units[end+1]?.text ?? "";
          if (!noLineStart.test(next) && !noLineEnd.test(unit.text ?? "")) {
            lastBreak = {end: end + 1, runs: line.length, last: line.at(-1)};
          }
        }
        if (end < units.length && lastBreak) {
          // Restore the last legal break, including its text run before later characters were appended.
          line.length = lastBreak.runs;
          line[lastBreak.runs-1] = lastBreak.last;
          end = lastBreak.end;
        }
        lines.push(line);
        start = end;
      }
    }
    return lines;
  }

  function ability(ctx, content, {left = 18, right = 382, bottom = 488, maxHeight = 171, fullArt = false} = {}) {
    if (!content.trim()) return true;
    let lines;
    let size = 12;
    for (; size >= 10; size--) {
      lines = wrap(ctx, content, right - left - 14, size);
      if (lines.length * (size + 1.5) <= maxHeight) break;
    }
    size = Math.max(10, size);
    const fits = lines.length * (size + 1.5) <= maxHeight;
    if (!fits) lines = [...lines.slice(0, Math.floor(maxHeight / (size + 1.5)) - 1), [{text: "…", width: size}]];
    const height = Math.max(34, lines.length * (size + 1.5) + 12);
    const top = bottom - height;
    if (fullArt) {
      const shade = gradient(ctx, top - 8, bottom + 8, [[0, "#11182a00"], [.11, "#11182a38"],
        [.89, "#11182a38"], [1, "#11182a00"]]);
      ctx.fillStyle = shade;
      ctx.fillRect(0, top - 8, 400, height + 16);
    } else {
      path(ctx, [[left, top+5], [left+5, top], [right-6, top], [right, top+6], [right, bottom], [left, bottom]],
        "#f8f6efeb", "#a7bfd1");
    }
    lines.forEach((line, i) => {
      let x = left + 7;
      const y = top + 7 + (i + .5) * (size + 1.5);
      for (const part of line) {
        if (part.symbol) OriginalCardSymbols.draw(ctx, part.symbol, x + part.width/2, y, size * .96, soul);
        else if (part.text.trim()) {
          text(ctx, part.text, x, y, part.width, abilityFont(size, part.bold),
            fullArt ? "#fff" : "#211e1d", "left", fullArt ? 2.1 : 0);
        }
        x += part.width;
      }
    });
    return fits;
  }

  function sideFrame(card) {
    const setting = card.sideFrame ?? "auto";
    const black = setting === "black" || (setting === "auto" && /\/S/i.test(card.cardNumber));
    return black ? {fill:"#17171b", ink:"#f3f3f4"} : {fill:"#f8f8fa", ink:"#232327"};
  }

  function titleLogo(ctx, logo, x, y, width, height) {
    const scale = Math.min(width / logo.naturalWidth, height / logo.naturalHeight);
    const imageWidth = logo.naturalWidth * scale;
    const imageHeight = logo.naturalHeight * scale;
    const left = x + (width - imageWidth) / 2;
    const top = y + (height - imageHeight) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left, top, imageWidth, imageHeight, Math.min(3, imageWidth / 2, imageHeight / 2));
    ctx.clip();
    ctx.drawImage(logo, left, top, imageWidth, imageHeight);
    ctx.restore();
  }

  function footer(ctx, card, palette, logo, fullArt) {
    const [dark, mid, light] = palette;
    const nameX = 127;
    const nameFont = 'bold 19px ' + serif;
    ctx.font = nameFont;
    const nameRight = Math.min(logo ? 304 : 388, nameX + Math.ceil(ctx.measureText(card.name).width) + 13);
    if (!fullArt) {
      const metal = gradient(ctx, 492, 554, [[0, "#f8fdff"], [.3, "#93b6cf"], [.55, "#f9fbff"], [1, mid]]);
      const enamel = gradient(ctx, 498, 520, [[0, mid], [.48, dark], [1, mid]]);
      path(ctx, [[0, 474], [19, 494], [381, 494], [400, 474], [400, 545], [379, 559], [21, 559], [0, 545]], metal);
      path(ctx, [[15, 511], [24, 492], [120, 492], [382, 492], [392, 504], [392, 532],
        [381, 542], [24, 542], [13, 533]], dark, "#fff", 1.25);
      path(ctx, [[118, 503], [124, 498], [nameRight-6, 498], [nameRight, 503], [nameRight, 515],
        [nameRight-6, 520], [118, 520]], enamel, light, .8);
      path(ctx, [[22, 510], [31, 505], [106, 505], [112, 511], [112, 531], [105, 538],
        [29, 538], [22, 531]], "#111b30", light);
    }
    text(ctx, card.power, 67, 523, 83, 'bold 31px "Times New Roman", "Liberation Serif", "Noto Serif", serif',
      "#fff", "center", fullArt ? 3.5 : 0);
    text(ctx, card.cardNumber + " " + card.rarity, 26, 499, 84, 'bold 9px ' + sans, "#fff", "left", fullArt ? 2 : 0);
    text(ctx, card.name, nameX, 510, nameRight-nameX-9, nameFont, "#fff", "left", fullArt ? 3 : 0);
    if (logo) titleLogo(ctx, logo, nameRight + 6, 495, 76, 28);

    const icons = card.soul > 3 ? 1 : card.soul;
    for (let i = 0; i < icons; i++) soul(ctx, 123 + 12*i, 532, 7);
    if (card.soul > 3) text(ctx, "×" + card.soul, 134, 532, 50, 'bold 12px ' + sans, "#fff", "left", fullArt ? 2 : 0);
    const traitWidth = 215 / 3;
    for (let i = 0; i < 3; i++) {
      const trait = card.traits[i] ?? "";
      const x = 172 + i * traitWidth;
      if (!fullArt) path(ctx, [[x, 532], [x+4, 526], [x+traitWidth-5, 526], [x+traitWidth-1, 532],
        [x+traitWidth-5, 538], [x+4, 538]], "#f5d473", "#674d21");
      text(ctx, trait, x+(traitWidth-1)/2, 532, traitWidth-11, 'bold 10px ' + sans,
        fullArt ? "#fff" : "#212038", "center", fullArt ? 2 : 0);
    }
    if (!fullArt) {
      const side = sideFrame(card);
      path(ctx, [[6, 544], [394, 544], [379, 559], [21, 559]], side.fill);
      if (!logo) text(ctx, "ORIGINAL CHARACTER", 200, 550, 150, 'bold 8px ' + sans, side.ink, "center");
    }
  }

  function eventFooter(ctx, card, palette, logo) {
    const [dark, mid, light] = palette;
    const enamel = gradient(ctx, 508, 540, [[0, mid], [.47, dark], [1, mid]]);
    path(ctx, [[0, 508], [400, 508], [400, 545], [386, 559], [14, 559], [0, 545]], mid);
    path(ctx, [[14, 519], [25, 510], [375, 510], [386, 519], [386, 530],
      [376, 539], [24, 539], [14, 530]], enamel, light, 1.5);
    path(ctx, [[20, 521], [25, 518], [108, 518], [112, 522], [112, 527],
      [108, 531], [25, 531], [20, 528]], "#f5f6f7");
    text(ctx, "EV", 26, 525, 13, 'bold 9px ' + sans, "#1d1d24");
    text(ctx, card.cardNumber + " " + card.rarity, 45, 525, 64, 'bold 8px ' + sans, "#1d1d24");
    const nameFont = 'bold 20px ' + serif;
    ctx.font = nameFont;
    const nameWidth = logo ? Math.min(169, Math.ceil(ctx.measureText(card.name).width)) : 252;
    text(ctx, card.name, 121, 525, nameWidth, nameFont, "#fff");
    if (logo) titleLogo(ctx, logo, 127 + nameWidth, 511, 76, 28);

    const side = sideFrame(card);
    path(ctx, [[32, 548], [40, 543], [360, 543], [368, 548], [368, 559], [32, 559]], side.fill);
    if (!logo) text(ctx, "ORIGINAL EVENT", 200, 550, 150, 'bold 8px ' + sans, side.ink, "center");
  }

  function climaxFace(ctx, card, palette, logo) {
    const [dark, middle, light] = palette;
    const position = Object.hasOwn(climaxLogoPositions, card.logoPosition) ? card.logoPosition : "top-right";
    const [logoX, logoY] = climaxLogoPositions[position];
    const nameLimit = logo && position === "bottom-right" ? logoX - 12 : 545;
    const abilityBottom = logo && position === "bottom-left" ? logoY - 6 : 383;
    const number = card.cardNumber + " " + card.rarity;
    const numberFont = 'bold 9px ' + sans;
    const numberX = 230;
    ctx.font = numberFont;
    const numberWidth = Math.min(102, Math.ceil(ctx.measureText(number).width));
    const nameX = numberX + numberWidth + 12;
    const nameFont = 'bold 19px ' + serif;
    ctx.font = nameFont;
    const nameRight = Math.min(nameLimit, Math.max(350, nameX + Math.ceil(ctx.measureText(card.name).width) + 14));
    const paint = gradient(ctx, 357, 383, [[0, middle], [.65, dark], [1, middle]]);
    path(ctx, [[217, 368], [228, 357], [nameRight-9, 357], [nameRight, 364],
      [nameRight, 382], [217, 382]], paint, light, 1);
    text(ctx, number, numberX, 370, numberWidth, numberFont, "#fff");
    text(ctx, card.name, nameX, 370, nameRight-nameX-9, nameFont, "#fff");
    const side = sideFrame(card);
    path(ctx, [[214, 392], [224, 384], [nameRight-6, 384], [nameRight+4, 392],
      [nameRight+4, 400], [214, 400]], side.fill);
    if (logo) titleLogo(ctx, logo, logoX, logoY, 122, 42);
    else text(ctx, "ORIGINAL CLIMAX", (218+nameRight)/2, 392, nameRight-234, 'bold 8px ' + sans, side.ink, "center");
    card.triggers.forEach((label, i) => {
      ctx.save();
      ctx.translate(38, 34 + 44 * i);
      // On a landscape CX the mark is rotated from its portrait orientation.
      ctx.rotate(-Math.PI / 2);
      OriginalCardSymbols.draw(ctx, label, 0, 0, 46, soul);
      ctx.restore();
    });
    const printedText = [card.sourceText.trimEnd(), OriginalCardSymbols.triggerReminder(card)]
      .filter(Boolean).join("\n");
    return ability(ctx, printedText, {left: 13, right: 207, bottom: abilityBottom, maxHeight: 210});
  }

  function draw(canvas, card, art, logo) {
    const climax = card.type === "climax";
    const width = climax ? 559 : 400;
    const height = climax ? 400 : 559;
    if (canvas.width !== width * 2) canvas.width = width * 2;
    if (canvas.height !== height * 2) canvas.height = height * 2;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    const palette = colors[card.color];
    ctx.fillStyle = gradient(ctx, 0, height, [[0, "#354b60"], [.5, "#253544"], [1, "#111d2a"]]);
    ctx.fillRect(0, 0, width, height);
    if (art) {
      const scale = Math.max(width / art.width, height / art.height);
      const artWidth = art.width * scale;
      const artHeight = art.height * scale;
      ctx.drawImage(art, (width-artWidth)/2, (height-artHeight)/2, artWidth, artHeight);
    }
    if (climax) return climaxFace(ctx, card, palette, logo);
    badge(ctx, "LEVEL", card.level, 42, 19, palette[0], 16);
    badge(ctx, "COST", card.cost, 79, 15, "#384657", 101);
    card.triggers.forEach((label, i) => {
      OriginalCardSymbols.draw(ctx, label, 368 - 44 * (card.triggers.length - 1 - i), 38, 46, soul);
    });
    if (card.type === "event") {
      if (!card.triggers.length) {
        path(ctx, [[368, 15], [388, 26], [388, 49], [368, 61], [348, 49], [348, 26]],
          "#ffffff33", "#d5dce388", 2);
      }
      const fits = ability(ctx, card.sourceText, {bottom: 503});
      eventFooter(ctx, card, palette, logo);
      return fits;
    }
    const fullArt = isFullArt(card);
    const fits = ability(ctx, card.sourceText, {fullArt});
    footer(ctx, card, palette, logo, fullArt);
    return fits;
  }

  return {draw, colors, climaxLogoPositions, isFullArt};
})();
