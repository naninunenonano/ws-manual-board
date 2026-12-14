"use strict";

const form = document.querySelector("#card");
const preview = document.querySelector("#preview");
const status = document.querySelector("#status");
const artworkInput = document.querySelector("#art");
const logoInput = document.querySelector("#logo");
const importInput = document.querySelector("#import");
const exportPng = document.querySelector("button[type=submit]");
const remove = document.querySelector("#remove");
const removeLogo = document.querySelector("#removeLogo");
const save = document.querySelector("#save");
const statsByType = {
  character: {level: 9, cost: 9, power: 999999, soul: 9},
  climax: {},
  event: {level: 9, cost: 9}
};
const traitFields = ["trait1", "trait2", "trait3"];
const field = key => form.elements.namedItem(key);

const triggerFields = ["trigger", "trigger2"];
const symbolPicker = document.querySelector("#text-symbol");
const abilityField = field("sourceText");
const insertClimaxBuff = document.querySelector("#insert-cx-buff");
const climaxBuffText = "【永】あなたのキャラすべてに、パワーを＋1000し、ソウルを＋1。";
const reminder = document.querySelector("#trigger-reminder");
const reminderText = document.querySelector("#trigger-reminder-text");
const templatePicker = document.querySelector("#ability-template");
const templateButton = document.querySelector("#insert-template");
const templateInputs = {
  trait: document.querySelector("#template-trait"),
  climax: document.querySelector("#template-climax"),
  character: document.querySelector("#template-character"),
  secondCharacter: document.querySelector("#template-second-character"),
  grantedAbility: document.querySelector("#template-granted-ability")
};
const selectedTemplate = () => OriginalCardPower.templates[Number(templatePicker.value)];
const powerEstimate = document.querySelector("#power-estimate");
const applyPowerEstimate = document.querySelector("#apply-power-estimate");
for (const [index, template] of OriginalCardPower.templates.entries()) {
  templatePicker.add(new Option(template.label, String(index)));
}
for (const key of triggerFields) {
  for (const label of Object.keys(OriginalCardSymbols.triggers)) field(key).add(new Option(label));
}
for (const label of [...OriginalCardSymbols.labels, ...OriginalCardSymbols.keywords]) {
  symbolPicker.add(new Option(label));
}

let artwork = null;
let logo = null;
let pending = true;
let request = 0;
let fits = true;

function readCard() {
  const type = field("type").value;
  const card = {
    schemaVersion: 1,
    type,
    cardNumber: field("cardNumber").value.trim().toUpperCase(),
    name: field("name").value.trim(),
    color: field("color").value || "青",
    sideFrame: field("sideFrame").value,
    rarity: field("rarity").value.trim(),
    stats: Object.fromEntries(Object.keys(statsByType[type]).map(key => [key, field(key).valueAsNumber])),
    triggers: triggerFields.map(key => field(key).value).filter(Boolean),
    traits: type === "character" ? traitFields.map(key => field(key).value.trim()) : [],
    sourceText: field("sourceText").value,
    artwork: artwork?.data ?? null,
    logo: logo?.data ?? null
  };
  if (type === "climax") card.logoPosition = field("logoPosition").value;
  return card;
}

function updatePowerEstimate(card) {
  const rating = card.type === "character" ? OriginalCardPower.estimate(card) : null;
  let estimateText = rating?.reason ?? "";
  if (rating?.power != null) {
    const modifiers = rating.adjustments.map(({label, amount}) =>
      label + " " + (amount < 0 ? "−" : "＋") + Math.abs(amount));
    estimateText = "基準 " + [rating.base, ...modifiers].join(" ／ ") + " ＝ " + rating.power;
  }
  if (powerEstimate.textContent !== estimateText) powerEstimate.textContent = estimateText;
  applyPowerEstimate.disabled = pending || rating?.power == null;
}

function update(message = "") {
  const card = readCard();
  updatePowerEstimate(card);
  preview.setAttribute("aria-label", card.name || "カードプレビュー");
  const explanation = OriginalCardSymbols.triggerReminder(card);
  reminder.hidden = !explanation;
  if (reminderText.textContent !== explanation) reminderText.textContent = explanation;
  insertClimaxBuff.hidden = card.type !== "climax";
  insertClimaxBuff.disabled = pending || card.sourceText.split("\n").includes(climaxBuffText);
  fits = OriginalCardArt.draw(preview, {...card, ...card.stats}, artwork?.image, logo?.image);
  form.querySelectorAll("input, select, textarea").forEach(input => {input.disabled = pending;});
  field("sideFrame").disabled = pending || OriginalCardArt.isFullArt(card);
  form.querySelectorAll("[data-card-types]").forEach(group => {
    group.hidden = !group.dataset.cardTypes.split(" ").includes(card.type);
    group.querySelectorAll("input").forEach(input => {input.disabled = group.hidden || pending;});
  });
  updateTemplateFields();
  remove.disabled = !artwork || pending;
  removeLogo.disabled = !logo || pending;
  exportPng.disabled = pending || !fits;
  save.disabled = pending;
  form.querySelectorAll("input[type=file]").forEach(input => {input.disabled = false;});
  status.textContent = message || (fits ? "" : "能力テキストがカードに収まりません。PNGを保存するには文章を短くしてください。");
}

function validate(card) {
  const shortText = (value, limit) => typeof value === "string" && value.length <= limit;
  const validType = Object.hasOwn(statsByType, card?.type);
  const validStats = validType && Object.entries(statsByType[card.type]).every(([key, max]) =>
    Number.isInteger(card?.stats?.[key]) && card.stats[key] >= 0 && card.stats[key] <= max);
  if (card?.schemaVersion !== 1 || !validType ||
      !shortText(card.cardNumber, 32) || !/^[A-Z0-9]+\/[A-Z0-9]+-[A-Z0-9]+$/i.test(card.cardNumber) ||
      !shortText(card.name, 100) || !card.name.trim() ||
      !shortText(card.rarity, 12) || !card.rarity.trim() ||
      !Object.hasOwn(OriginalCardArt.colors, card.color) || !validStats ||
      !["auto", "white", "black"].includes(card.sideFrame ?? "auto") ||
      (card.type === "climax" && card.logoPosition != null &&
        (typeof card.logoPosition !== "string" || !Object.hasOwn(OriginalCardArt.climaxLogoPositions, card.logoPosition))) ||
      !Array.isArray(card.triggers) || card.triggers.length > triggerFields.length ||
      !card.triggers.every(trigger => Object.hasOwn(OriginalCardSymbols.triggers, trigger)) ||
      !Array.isArray(card.traits) || card.traits.length > 3 ||
      !card.traits.every(trait => shortText(trait, 36)) ||
      !shortText(card.sourceText, 1200) ||
      (card.artwork !== null && (!shortText(card.artwork, 2_000_000) ||
        !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(card.artwork))) ||
      (card.logo != null && (!shortText(card.logo, 650_000) ||
        !/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(card.logo)))) {
    throw new Error("このカードの編集用JSONを読み込めません。");
  }
}

async function decode(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

async function loadCard(card, current) {
  validate(card);
  const [image, logoImage] = await Promise.all([card.artwork && decode(card.artwork), card.logo && decode(card.logo)]);
  if (current !== request) return;
  artwork = image ? {image, data: card.artwork} : null;
  logo = logoImage ? {image: logoImage, data: card.logo} : null;
  field("sideFrame").value = card.sideFrame ?? "auto";
  field("logoPosition").value = card.type === "climax" ? card.logoPosition ?? "top-right" : "top-right";
  for (const key of ["type", "name", "cardNumber", "color", "rarity", "sourceText"]) field(key).value = card[key];
  for (const key of Object.keys(statsByType[card.type])) field(key).value = card.stats[key];
  triggerFields.forEach((key, i) => {field(key).value = card.triggers[i] ?? "";});
  traitFields.forEach((key, i) => {field(key).value = card.traits[i] ?? "";});
  artworkInput.value = "";
  logoInput.value = "";
}

async function change(work, errorMessage) {
  const current = ++request;
  pending = true;
  update("読み込み中…");
  let message = "";
  try {
    await work(current);
  } catch {
    message = errorMessage;
  } finally {
    if (current === request) {
      pending = false;
      update(message);
    }
  }
}

async function readImageFile(file, maxSize, format) {
  const url = URL.createObjectURL(file);
  try {
    const source = await decode(url);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, maxSize / Math.max(source.naturalWidth, source.naturalHeight));
    canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (format === "image/jpeg") {
      ctx.fillStyle = "#253544";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL(format, .92);
    return {image: await decode(data), data};
  } finally {
    URL.revokeObjectURL(url);
  }
}

artworkInput.addEventListener("change", () => {
  const file = artworkInput.files[0];
  if (!file) return;
  artworkInput.value = "";
  change(async current => {
    const picture = await readImageFile(file, 1118, "image/jpeg");
    if (current === request) artwork = picture;
  }, "イラストを読み込めませんでした。ブラウザで開けるPNGまたはJPEGを選んでください。");
});

logoInput.addEventListener("change", () => {
  const file = logoInput.files[0];
  if (!file) return;
  logoInput.value = "";
  change(async current => {
    const picture = await readImageFile(file, 320, file.type === "image/jpeg" ? "image/jpeg" : "image/png");
    if (current === request) logo = picture;
  }, "タイトルロゴを読み込めませんでした。PNG、JPEG、WebP画像を選んでください。");
});

removeLogo.addEventListener("click", () => {
  logo = null;
  update();
});

remove.addEventListener("click", () => {
  ++request;
  pending = false;
  artwork = null;
  update();
});

importInput.addEventListener("change", () => {
  const file = importInput.files[0];
  if (!file) return;
  importInput.value = "";
  change(async current => {
    if (file.size > 2_660_000) throw new Error("JSONが大きすぎます");
    await loadCard(JSON.parse(await file.text()), current);
  }, "編集用JSONを読み込めませんでした。");
});

function download(blob, extension, card) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = card.cardNumber.replace("/", "-") + "." + extension;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function insertAbilityText(text, start, end) {
  if (pending) return;
  const {value, maxLength} = abilityField;
  if (value.length - (end - start) + text.length > maxLength) {
    status.textContent = "能力テキストの文字数上限に達しました。";
    return;
  }
  abilityField.setRangeText(text, start, end, "end");
  abilityField.focus();
  update();
}

document.querySelector("#insert-symbol").addEventListener("click", () => {
  insertAbilityText("【" + symbolPicker.value + "】", abilityField.selectionStart, abilityField.selectionEnd);
});
function appendAbilityText(text) {
  const value = abilityField.value;
  const separator = value && !value.endsWith("\n") ? "\n" : "";
  insertAbilityText(separator + text, value.length, value.length);
}
insertClimaxBuff.addEventListener("click", () => appendAbilityText(climaxBuffText));

function selectedAbilityText() {
  const values = Object.fromEntries(Object.entries(templateInputs).map(([key, input]) => [key, input.value]));
  return OriginalCardPower.abilityText(selectedTemplate(), values);
}

function updateTemplateFields() {
  for (const [key, input] of Object.entries(templateInputs)) {
    const visible = field("type").value === "character" && selectedTemplate().fields.includes(key);
    input.parentElement.hidden = !visible;
    input.disabled = pending || !visible;
  }
  templateButton.disabled = pending || field("type").value !== "character" || !selectedAbilityText();
}

templateButton.addEventListener("click", () => {
  const text = selectedAbilityText();
  if (text) appendAbilityText(text);
});

applyPowerEstimate.addEventListener("click", () => {
  if (applyPowerEstimate.disabled) return;
  const {power} = OriginalCardPower.estimate(readCard());
  if (power == null) return;
  field("power").value = power;
  update();
});

form.addEventListener("input", event => {
  if (event.target === templatePicker || Object.values(templateInputs).includes(event.target)) {
    updateTemplateFields();
  } else if (event.target.type !== "file" && event.target !== symbolPicker) update();
});
form.addEventListener("submit", event => {
  event.preventDefault();
  const card = readCard();
  if (exportPng.disabled) return;
  try {
    validate(card);
    preview.toBlob(blob => {
      if (blob) download(blob, "png", card);
      else status.textContent = "PNGの生成に失敗しました。";
    }, "image/png");
  } catch (error) {
    status.textContent = error.message;
  }
});
save.addEventListener("click", () => {
  if (!form.reportValidity()) return;
  const card = readCard();
  try {
    validate(card);
    download(new Blob([JSON.stringify(card, null, 2) + "\n"], {type: "application/json"}), "json", card);
  } catch (error) {
    status.textContent = error.message;
  }
});

change(async current => {
  const response = await fetch("ORG-S01-001.json", {cache: "no-cache"});
  if (!response.ok) throw new Error("試作カードを読み込めません");
  await loadCard(await response.json(), current);
}, "試作カードを読み込めませんでした。");
