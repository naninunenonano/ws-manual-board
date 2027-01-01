"use strict";

const rrgPrints=Object.freeze({
  "RRG/S01-001": 1,
  "RRG/S01-001S": 1,
  "RRG/S01-001SP": 1,
  "RRG/S01-002": 2,
  "RRG/S01-002S": 2,
  "RRG/S01-002SSP": 2,
  "RRG/S01-003": 3,
  "RRG/S01-003S": 3,
  "RRG/S01-003SP": 3,
  "RRG/S01-004": 4,
  "RRG/S01-004S": 4,
  "RRG/S01-005": 5,
  "RRG/S01-005S": 5,
  "RRG/S01-006": 6,
  "RRG/S01-006S": 6,
  "RRG/S01-007": 7,
  "RRG/S01-007S": 7,
  "RRG/S01-008": 8,
  "RRG/S01-008S": 8,
  "RRG/S01-008SP": 8,
  "RRG/S01-009": 9,
  "RRG/S01-009S": 9,
  "RRG/S01-009SP": 9,
  "RRG/S01-010": 10,
  "RRG/S01-010S": 10,
  "RRG/S01-011": 11,
  "RRG/S01-011S": 11,
  "RRG/S01-012": 12,
  "RRG/S01-012S": 12,
  "RRG/S01-013": 13,
  "RRG/S01-013S": 13,
  "RRG/S01-014": 14,
  "RRG/S01-014S": 14,
  "RRG/S01-015": 15,
  "RRG/S01-015S": 15,
  "RRG/S01-015SP": 15,
  "RRG/S01-016": 16,
  "RRG/S01-016S": 16,
  "RRG/S01-017": 17,
  "RRG/S01-017S": 17,
  "RRG/S01-018": 18,
  "RRG/S01-018S": 18,
  "RRG/S01-019": 19,
  "RRG/S01-019S": 19,
  "RRG/S01-020": 20,
  "RRG/S01-020S": 20,
  "RRG/S01-021": 21,
  "RRG/S01-021S": 21,
  "RRG/S01-022": 22,
  "RRG/S01-022R": 22,
  "RRG/S01-023": 23,
  "RRG/S01-023R": 23,
  "RRG/S01-024": 24,
  "RRG/S01-024R": 24,
  "RRG/S01-025": 25,
  "RRG/S01-025R": 25,
  "RRG/S01-026": 26,
  "RRG/S01-026S": 26,
  "RRG/S01-026SP": 26,
  "RRG/S01-027": 27,
  "RRG/S01-027S": 27,
  "RRG/S01-027SSP": 27,
  "RRG/S01-028": 28,
  "RRG/S01-028S": 28,
  "RRG/S01-028SEC": 28,
  "RRG/S01-029": 29,
  "RRG/S01-029S": 29,
  "RRG/S01-029SP": 29,
  "RRG/S01-030": 30,
  "RRG/S01-030S": 30,
  "RRG/S01-031": 31,
  "RRG/S01-031S": 31,
  "RRG/S01-031SP": 31,
  "RRG/S01-032": 32,
  "RRG/S01-032S": 32,
  "RRG/S01-033": 33,
  "RRG/S01-033S": 33,
  "RRG/S01-033SP": 33,
  "RRG/S01-034": 34,
  "RRG/S01-034S": 34,
  "RRG/S01-034SP": 34,
  "RRG/S01-035": 35,
  "RRG/S01-035S": 35,
  "RRG/S01-036": 36,
  "RRG/S01-036S": 36,
  "RRG/S01-036SP": 36,
  "RRG/S01-037": 37,
  "RRG/S01-037S": 37,
  "RRG/S01-038": 38,
  "RRG/S01-038S": 38,
  "RRG/S01-039": 39,
  "RRG/S01-039S": 39,
  "RRG/S01-040": 40,
  "RRG/S01-040S": 40,
  "RRG/S01-041": 41,
  "RRG/S01-041S": 41,
  "RRG/S01-042": 42,
  "RRG/S01-042S": 42,
  "RRG/S01-043": 43,
  "RRG/S01-043S": 43,
  "RRG/S01-044": 44,
  "RRG/S01-044S": 44,
  "RRG/S01-045": 45,
  "RRG/S01-045S": 45,
  "RRG/S01-046": 46,
  "RRG/S01-046S": 46,
  "RRG/S01-047": 47,
  "RRG/S01-047R": 47,
  "RRG/S01-048": 48,
  "RRG/S01-048R": 48,
  "RRG/S01-049": 49,
  "RRG/S01-049R": 49,
  "RRG/S01-050": 50,
  "RRG/S01-050R": 50,
  "RRG/S01-051": 51,
  "RRG/S01-051S": 51,
  "RRG/S01-051SSP": 51,
  "RRG/S01-052": 52,
  "RRG/S01-052S": 52,
  "RRG/S01-053": 53,
  "RRG/S01-053S": 53,
  "RRG/S01-053SSP": 53,
  "RRG/S01-054": 54,
  "RRG/S01-054S": 54,
  "RRG/S01-054SEC": 54,
  "RRG/S01-055": 55,
  "RRG/S01-055S": 55,
  "RRG/S01-055SP": 55,
  "RRG/S01-056": 56,
  "RRG/S01-056S": 56,
  "RRG/S01-056SP": 56,
  "RRG/S01-057": 57,
  "RRG/S01-057S": 57,
  "RRG/S01-057SP": 57,
  "RRG/S01-058": 58,
  "RRG/S01-058S": 58,
  "RRG/S01-058SSP": 58,
  "RRG/S01-059": 59,
  "RRG/S01-059S": 59,
  "RRG/S01-060": 60,
  "RRG/S01-060S": 60,
  "RRG/S01-061": 61,
  "RRG/S01-061S": 61,
  "RRG/S01-061SSP": 61,
  "RRG/S01-062": 62,
  "RRG/S01-062S": 62,
  "RRG/S01-063": 63,
  "RRG/S01-063S": 63,
  "RRG/S01-064": 64,
  "RRG/S01-064S": 64,
  "RRG/S01-065": 65,
  "RRG/S01-065S": 65,
  "RRG/S01-066": 66,
  "RRG/S01-066S": 66,
  "RRG/S01-067": 67,
  "RRG/S01-067S": 67,
  "RRG/S01-068": 68,
  "RRG/S01-068S": 68,
  "RRG/S01-069": 69,
  "RRG/S01-069S": 69,
  "RRG/S01-070": 70,
  "RRG/S01-070S": 70,
  "RRG/S01-071": 71,
  "RRG/S01-071S": 71,
  "RRG/S01-072": 72,
  "RRG/S01-072R": 72,
  "RRG/S01-073": 73,
  "RRG/S01-073R": 73,
  "RRG/S01-074": 74,
  "RRG/S01-074R": 74,
  "RRG/S01-075": 75,
  "RRG/S01-075R": 75,
  "RRG/S01-076": 76,
  "RRG/S01-076S": 76,
  "RRG/S01-076SP": 76,
  "RRG/S01-077": 77,
  "RRG/S01-077S": 77,
  "RRG/S01-078": 78,
  "RRG/S01-078S": 78,
  "RRG/S01-078SEC": 78,
  "RRG/S01-079": 79,
  "RRG/S01-079S": 79,
  "RRG/S01-079SP": 79,
  "RRG/S01-080": 80,
  "RRG/S01-080S": 80,
  "RRG/S01-081": 81,
  "RRG/S01-081S": 81,
  "RRG/S01-082": 82,
  "RRG/S01-082S": 82,
  "RRG/S01-082SSP": 82,
  "RRG/S01-083": 83,
  "RRG/S01-083S": 83,
  "RRG/S01-083SP": 83,
  "RRG/S01-084": 84,
  "RRG/S01-084S": 84,
  "RRG/S01-084SP": 84,
  "RRG/S01-085": 85,
  "RRG/S01-085S": 85,
  "RRG/S01-086": 86,
  "RRG/S01-086S": 86,
  "RRG/S01-086SSP": 86,
  "RRG/S01-087": 87,
  "RRG/S01-087S": 87,
  "RRG/S01-087SEC": 87,
  "RRG/S01-088": 88,
  "RRG/S01-088S": 88,
  "RRG/S01-089": 89,
  "RRG/S01-089S": 89,
  "RRG/S01-090": 90,
  "RRG/S01-090S": 90,
  "RRG/S01-091": 91,
  "RRG/S01-091S": 91,
  "RRG/S01-092": 92,
  "RRG/S01-092S": 92,
  "RRG/S01-093": 93,
  "RRG/S01-093S": 93,
  "RRG/S01-094": 94,
  "RRG/S01-094S": 94,
  "RRG/S01-095": 95,
  "RRG/S01-095S": 95,
  "RRG/S01-096": 96,
  "RRG/S01-096S": 96,
  "RRG/S01-097": 97,
  "RRG/S01-097R": 97,
  "RRG/S01-098": 98,
  "RRG/S01-098R": 98,
  "RRG/S01-099": 99,
  "RRG/S01-099R": 99,
  "RRG/S01-099A": 99,
  "RRG/S01-100": 100,
  "RRG/S01-100R": 100
});
const fullNames={
  "1": "“未来を奏でる者”奏",
  "2": "“憧れの舞台へ”陽菜",
  "3": "“運命を切り拓く者”怜央",
  "4": "“交わした約束”奏",
  "5": "“希望を奏でる少女”奏",
  "6": "“記憶の欠片”奏",
  "7": "“決戦を前に”怜央",
  "8": "“終局への布石”怜央",
  "9": "“夢を叶える瞬間”陽菜",
  "10": "“幼き日の記憶”奏",
  "11": "“譲れない夢”陽菜",
  "12": "“神算鬼謀”怜央",
  "13": "“孤高の指導者”怜央",
  "14": "“人々を導く光”怜央",
  "15": "“忘れられない時間”陽菜",
  "16": "“舞台裏の努力”陽菜",
  "17": "“冷静な判断”奏",
  "18": "反撃の旋律",
  "19": "選ばれし者たち",
  "20": "聖夜の約束",
  "21": "黄金に染まる空",
  "22": "明日へ繋ぐ旋律",
  "23": "運命を超えて",
  "24": "夢への第一歩",
  "25": "世界が私を見つけた日",
  "26": "“目覚める王の器”律",
  "27": "“記憶の果てに”律",
  "28": "“戴冠の刻”律",
  "29": "“最前線の戦士”凛花",
  "30": "“女神の微笑み”陽菜",
  "31": "“もう一度、君と”陽菜",
  "32": "“重なり合う心”律＆詩音",
  "33": "“色褪せない想い”詩音",
  "34": "“思い出探し”奏",
  "35": "“あの日の約束”陽菜",
  "36": "“未熟な剣技”凛花",
  "37": "“戦場の指南役”怜央",
  "38": "“記憶を紡ぐ者”奏",
  "39": "記憶の残響",
  "40": "“遠い日の旋律”詩音",
  "41": "“情報収集”奏",
  "42": "“無邪気な笑顔”奏",
  "43": "“優しい眼差し”律",
  "44": "“小さな奇跡”陽菜",
  "45": "“反撃の狼煙”怜央",
  "46": "“守り抜く意志”凛花",
  "47": "君の声が響く限り",
  "48": "いつか花開く未来",
  "49": "この剣に誓って",
  "50": "逆転への一手",
  "51": "“歌に込めた願い”詩音",
  "52": "“共鳴する二人”律＆詩音",
  "53": "“紅蓮の剣姫”凛花",
  "54": "“終焉を歌う少女”詩音",
  "55": "“剣を取る理由”凛花",
  "56": "“あなたに届けたい歌”詩音",
  "57": "“戦場に響く旋律”奏",
  "58": "“すべてを見通す者”怜央",
  "59": "“癒やしの歌声”陽菜",
  "60": "“慌ただしい日常”陽菜",
  "61": "“気まぐれな歌姫”奏",
  "62": "“突破口を開く者”律",
  "63": "“覚醒の兆し”凛花",
  "64": "“背中を押す言葉”陽菜",
  "65": "“燃え盛る闘志”凛花",
  "66": "“秘めた決意”律",
  "67": "“記録の整理”律",
  "68": "“懐かしい歌”詩音",
  "69": "“鍛錬の日々”凛花",
  "70": "“譲れない誓い”凛花",
  "71": "三人の帰り道",
  "72": "君に捧ぐ旋律",
  "73": "残響のレガリア",
  "74": "その旋律を力に",
  "75": "紅蓮一閃",
  "76": "“電脳の観測者”ニア",
  "77": "“情報収集”ニア",
  "78": "“未来を読み解く者”ニア",
  "79": "“終焉の演算者”ニア",
  "80": "“未来への布石”ニア",
  "81": "“情報解析”ニア",
  "82": "“楽園の管理者”ニア",
  "83": "“世界を書き換える者”ニア",
  "84": "終末演算《ラグナロク》",
  "85": "“未知への好奇心”ニア",
  "86": "“楽園への案内人”ニア",
  "87": "仮想楽園《エデン》",
  "88": "感情干渉プログラム",
  "89": "記録の復元",
  "90": "生命再生プログラム",
  "91": "“楽園の設計者”ニア",
  "92": "“膨大な知識”ニア",
  "93": "“予測不能の行動”ニア",
  "94": "記憶の再配列",
  "95": "未来予測《オラクル》",
  "96": "運命への干渉",
  "97": "観測された未来",
  "98": "世界の終わりを見届けて",
  "99": "ようこそ、私の楽園へ",
  "100": "神さえ知らない結末"
};
const fullHistory={
  "3": {
    "007": "013",
    "007S": "013S",
    "007SP": "013",
    "013": "012",
    "013S": "012S",
    "026": "026",
    "026S": "026S",
    "026SP": "026SP",
    "027": "028",
    "027S": "028S",
    "029": "029",
    "029S": "029S",
    "029SP": "029SP",
    "031": "030",
    "031S": "030S",
    "032": "032",
    "032S": "032S",
    "044": "044",
    "044S": "044S",
    "047": "048",
    "047R": "048R",
    "051": "051",
    "051S": "051S",
    "053": "052",
    "053S": "052S",
    "054": "054",
    "054S": "054S",
    "058": "056",
    "058S": "056S",
    "069": "070",
    "069S": "070S",
    "072": "072",
    "072R": "072R",
    "073": "073",
    "073R": "073R",
    "076": "076",
    "076S": "076S",
    "076SSP": "076SP",
    "077": "083",
    "077S": "083S",
    "077SP": "083SP",
    "078": "077",
    "078S": "077S",
    "078SP": "077",
    "013SP": "013",
    "051SP": "051",
    "058SP": "056SP",
    "054SSP": "054SEC",
    "031SP": "030",
    "027SP": null
  },
  "4": {
    "007": "013",
    "007S": "013S",
    "007SP": "013",
    "013": "012",
    "013S": "012S",
    "026": "026",
    "026S": "026S",
    "026SP": "026SP",
    "027": "027",
    "027S": "027S",
    "028": "028",
    "028S": "028S",
    "029": "029",
    "029S": "029S",
    "029SP": "029SP",
    "030": "030",
    "030S": "030S",
    "030SP": "030",
    "031": "031",
    "031S": "031S",
    "032": "032",
    "032S": "032S",
    "033": "033",
    "033S": "033S",
    "034": "034",
    "034S": "034S",
    "035": "035",
    "035S": "035S",
    "036": "036",
    "036S": "036S",
    "037": "037",
    "037S": "037S",
    "038": "038",
    "038S": "038S",
    "038SP": "038",
    "039": "039",
    "039S": "039S",
    "040": "040",
    "040S": "040S",
    "041": "041",
    "041S": "041S",
    "042": "042",
    "042S": "042S",
    "043": "043",
    "043S": "043S",
    "044": "044",
    "044S": "044S",
    "045": "045",
    "045S": "045S",
    "046": "046",
    "046S": "046S",
    "047": "047",
    "047R": "047R",
    "048": "048",
    "048R": "048R",
    "049": "049",
    "049R": "049R",
    "050": "050",
    "050R": "050R",
    "051": "051",
    "051S": "051S",
    "053": "052",
    "053S": "052S",
    "054": "054",
    "054S": "054S",
    "058": "056",
    "058S": "056S",
    "069": "070",
    "069S": "070S",
    "072": "072",
    "072R": "072R",
    "073": "073",
    "073R": "073R",
    "076": "076",
    "076S": "076S",
    "076SSP": "076SP",
    "077": "083",
    "077S": "083S",
    "077SP": "083SP",
    "078": "077",
    "078S": "077S",
    "078SP": "077",
    "013SP": "013",
    "051SP": "051",
    "058SP": "056SP",
    "054SSP": "054SEC"
  },
  "5": {
    "007": "013",
    "007S": "013S",
    "007SP": "013",
    "013": "012",
    "013S": "012S",
    "026": "026",
    "026S": "026S",
    "026SP": "026SP",
    "027": "027",
    "027S": "027S",
    "028": "028",
    "028S": "028S",
    "029": "029",
    "029S": "029S",
    "029SP": "029SP",
    "030": "030",
    "030S": "030S",
    "030SP": "030",
    "031": "031",
    "031S": "031S",
    "032": "032",
    "032S": "032S",
    "033": "033",
    "033S": "033S",
    "034": "034",
    "034S": "034S",
    "035": "035",
    "035S": "035S",
    "036": "036",
    "036S": "036S",
    "037": "037",
    "037S": "037S",
    "038": "038",
    "038S": "038S",
    "038SP": "038",
    "039": "039",
    "039S": "039S",
    "040": "040",
    "040S": "040S",
    "041": "041",
    "041S": "041S",
    "042": "042",
    "042S": "042S",
    "043": "043",
    "043S": "043S",
    "044": "044",
    "044S": "044S",
    "045": "045",
    "045S": "045S",
    "046": "046",
    "046S": "046S",
    "047": "047",
    "047R": "047R",
    "048": "048",
    "048R": "048R",
    "049": "049",
    "049R": "049R",
    "050": "050",
    "050R": "050R",
    "051": "051",
    "051S": "051S",
    "052": "052",
    "052S": "052S",
    "053": "053",
    "053S": "053S",
    "053SSP": "053SSP",
    "054": "054",
    "054S": "054S",
    "054SEC": "054SEC",
    "055": "055",
    "055S": "055S",
    "056": "056",
    "056S": "056S",
    "057": "057",
    "057S": "057S",
    "058": "058",
    "058S": "058S",
    "059": "059",
    "059S": "059S",
    "060": "060",
    "060S": "060S",
    "061": "061",
    "061S": "061S",
    "062": "062",
    "062S": "062S",
    "063": "063",
    "063S": "063S",
    "064": "064",
    "064S": "064S",
    "065": "065",
    "065S": "065S",
    "066": "066",
    "066S": "066S",
    "067": "067",
    "067S": "067S",
    "068": "068",
    "068S": "068S",
    "069": "069",
    "069S": "069S",
    "070": "070",
    "070S": "070S",
    "071": "071",
    "071S": "071S",
    "072": "072",
    "072R": "072R",
    "073": "073",
    "073R": "073R",
    "074": "074",
    "074R": "074R",
    "075": "075",
    "075R": "075R",
    "076": "076",
    "076S": "076S",
    "076SSP": "076SP",
    "077": "083",
    "077S": "083S",
    "077SP": "083SP",
    "078": "077",
    "078S": "077S",
    "078SP": "077",
    "013SP": "013"
  }
};
const rrgMigration=Object.freeze({
  "RRG/S01-006": "RRG/S01-029",
  "RRG/S01-008": null,
  "RRG/S01-016": "RRG/S01-007",
  "RRG/S01-013": "RRG/S01-013",
  "RRG/S01-001": "RRG/S01-026",
  "RRG/S01-017": "RRG/S01-027",
  "RRG/S01-005": "RRG/S01-029",
  "RRG/S01-009": "RRG/S01-031",
  "RRG/S01-010": "RRG/S01-032",
  "RRG/S01-014": "RRG/S01-044",
  "RRG/S01-021": "RRG/S01-047",
  "RRG/S01-002": "RRG/S01-051",
  "RRG/S01-011": "RRG/S01-053",
  "RRG/S01-015": "RRG/S01-054",
  "RRG/S01-007": "RRG/S01-058",
  "RRG/S01-012": "RRG/S01-069",
  "RRG/S01-019": "RRG/S01-072",
  "RRG/S01-020": "RRG/S01-073",
  "RRG/S01-003": "RRG/S01-076",
  "RRG/S01-018": "RRG/S01-077",
  "RRG/S01-004": "RRG/S01-078"
});

// Resolve a whole deck against one generation. Each table maps directly to v6.
function rrgConvert(deck,{ask=false,legacy=false}={}){
  if(deck.rrgIssue)return deck;
  const entries=deck.cards.filter(c=>c.id.startsWith("RRG/"));
  if(!entries.length)return deck;
  function lookup(v,id){
    if(v===6)return rrgPrints[id]?id:undefined;
    if(v===1){
      if(!Object.hasOwn(rrgMigration,id))return;
      const prior=rrgMigration[id];
      return prior&&lookup(3,prior);
    }
    const table=fullHistory[v],code=id.slice(8);
    if(!table||!id.startsWith("RRG/S01-")||!Object.hasOwn(table,code))return;
    return table[code]&&"RRG/S01-"+table[code];
  }
  function name(v,c){
    if(v<=4&&/\-069S?$/.test(c.id))return "“守り抜く意志”凛花";
    const id=lookup(v,c.id);
    return id===null?(v===1?"“王の資質”律":fullNames[28]):fullNames[rrgPrints[id]];
  }
  const candidates=deck.rrgVersion?[deck.rrgVersion]:legacy?[1]:[1,3,4,5,6];
  const options=new Map();
  for(const v of candidates){
    // The original 019–021 were climaxes. In v6 they are events.
    if(!deck.rrgVersion&&entries.some(c=>/-(019|020|021)$/.test(c.id)&&typeof c.cx==="boolean"&&c.cx!==(v===1)))continue;
    if(entries.some(c=>lookup(v,c.id)===undefined||c.name&&c.name!==name(v,c)))continue;
    options.set(JSON.stringify(entries.map(c=>lookup(v,c.id))),v);
  }
  if(!options.size)return {...deck,rrgIssue:"未登録のカード、または版情報とカード名が一致しません。元の番号を確認してください。"};
  const choices=[...options.values()];
  if(choices.length>1&&!ask)return {...deck,rrgPending:true};
  let version=choices.at(-1);
  for(const v of choices.slice(0,-1)){
    const changed=entries.filter(c=>lookup(v,c.id)!==lookup(version,c.id));
    const names=changed.map(c=>c.id+"："+name(v,c)+" / "+name(version,c)).join("\n");
    if(confirm("残響のレガリアの版を確認してください。\nOK＝旧版（左）／キャンセル＝新版（右）または次の候補\n"+names)){
      version=v;break;
    }
  }
  let replacement;
  if(version===3&&entries.some(c=>c.id==="RRG/S01-027SP")){
    if(!ask)return {...deck,rrgPending:true};
    replacement=confirm("旧027SP “戴冠の刻”律の差し替え先を選択してください。元の保存データは保持されます。\nOK＝028（RR） / キャンセル＝028S（SR）")?"RRG/S01-028":"RRG/S01-028S";
  }
  const migrated=version!==6;
  const mapping={},cards=[],seen=new Map(),issues=[];
  const originals=deck.cards.flatMap(card=>{
    if(version!==5||card.id!=="RRG/S01-056"||!Array.isArray(card.rrgOriginal))return [card];
    const sp=card.rrgOriginal.filter(a=>a?.id==="RRG/S01-058SP"&&Number.isInteger(a.num)&&a.num>0).reduce((n,a)=>n+a.num,0);
    if(!sp||sp>card.num)return [card];
    return [...(sp<card.num?[{...card,num:card.num-sp,rrgOriginal:card.rrgOriginal.filter(a=>a.id!=="RRG/S01-058SP")}]:[]),
      {id:"RRG/S01-056SP",num:sp,rrgOriginal:[{id:"RRG/S01-058SP",num:sp}]}];
  });
  for(const card of originals){
    if(!card.id.startsWith("RRG/")){cards.push(card);continue}
    const id=version===5&&card.id==="RRG/S01-056SP"?card.id:lookup(version,card.id)??replacement;
    mapping[card.id]=id;
    if(!rrgPrints[id]){
      issues.push("旧008「“王の資質”律」"+card.num+"枚は採用見送り");
      continue;
    }
    const cx=[22,23,24,25,47,48,49,50,72,73,74,75,97,98,99,100].includes(rrgPrints[id]);
    const name=fullNames[rrgPrints[id]];
    const origin=card.rrgOriginal?.length?[...card.rrgOriginal]:migrated?[{id:card.id,num:card.num}]:null;
    if(seen.has(id)){
      const prev=seen.get(id);
      prev.num+=card.num;
      if(origin)(prev.rrgOriginal??=[]).push(...origin);
    }
    else {const row={...card,id,cx,...(name?{name}:{}),...(origin?{rrgOriginal:origin}:{})};seen.set(id,row);cards.push(row)}
  }
  const over=CardCatalog.deckCopyViolation(cards);
  if(cards.reduce((sum,c)=>sum+(c.cx?c.num:0),0)>8)issues.push("CXは合計8枚までです");
  if(over)issues.push(over.key+"は通常版と別版を合わせて4枚までです");
  return {...deck,cards,rrgVersion:6,rrgPending:false,rrgLegacy:migrated,...(migrated?{rrgMapping:mapping}:{}),
    rrgIssue:issues.length?issues.join("。")+"。デッキ作成・管理で差し替えてください。":""};
}

function rrgPlayable(deck){
  const result=rrgConvert(deck,{ask:true});
  if(result.rrgIssue)throw Error(result.rrgIssue);
  return result;
}

// Rebuild physical copy IDs, including marker and pending-action references.
// Two old stacks (005/006) share a single sequence of copy indices in v3.
function rrgRestore(snapshot){
  if(!snapshot.decks?.some(d=>d.cards?.some(c=>c.id?.startsWith("RRG/"))))return snapshot;
  const uids=new Map(),ids=new Map(),bySeat=[],printByUid=new Map();
  const decks=snapshot.decks.map((deck,p)=>{
    const next=rrgPlayable(deck);
    bySeat[p]=new Map();
    if(!next.rrgLegacy)return next;
    const offsets=new Map();
    for(const {id,num} of deck.cards){
      if(deck.rrgVersion===5&&id==="RRG/S01-056"){
        const source=deck.cards.find(c=>c.id===id);
        const sp=next.cards.find(c=>c.id==="RRG/S01-056SP");
        if(sp){
          const order=source.rrgOriginal.flatMap(row=>Array.from({length:Math.min(num,row.num)},()=>row.id==="RRG/S01-058SP"?sp.id:id));
          if(order.length!==num)throw Error("旧056の版情報と枚数が一致しません");
          for(const [i,to] of order.entries()){
            const uid=p+"-"+id+"-"+i,offset=offsets.get(to)||0;
            printByUid.set(uid,to);uids.set(uid,p+"-"+to+"-"+offset);offsets.set(to,offset+1);
          }
          continue;
        }
      }
      if(!Object.hasOwn(next.rrgMapping,id))continue;
      const to=next.rrgMapping[id],offset=offsets.get(to)||0;
      bySeat[p].set(id,to);
      ids.set(id,to);
      for(let i=0;i<num;i++)uids.set(p+"-"+id+"-"+i,p+"-"+to+"-"+(offset+i));
      offsets.set(to,offset+num);
    }
    return next;
  });
  function rewrite(value,lookup=ids){
    if(typeof value==="string"){
      if(lookup.has(value))return lookup.get(value);
      const [uid,...suffix]=value.split(":");
      return uids.has(uid)?[uids.get(uid),...suffix].join(":"):value;
    }
    if(Array.isArray(value))return value.map(entry=>rewrite(entry,lookup));
    if(value&&typeof value==="object"){
      const result=Object.fromEntries(Object.entries(value).map(([k,v])=>[rewrite(k,lookup),rewrite(v,lookup)]));
      if(value.id&&printByUid.has(value.uid))result.id=printByUid.get(value.uid);
      return result;
    }
    return value;
  }
  const result={...snapshot,decks};
  if(uids.size){
    for(const key of Object.keys(snapshot))if(key!=="decks"&&key!=="players")result[key]=rewrite(snapshot[key]);
    result.players=snapshot.players.map((board,p)=>decks[p].rrgLegacy?rewrite(board,bySeat[p]):board);
  }
  return result;
}

// Effect IDs remain stable across print renumbering. Compare only registered editions.
const rrgIs=(card,n)=>card?.id?.startsWith("RRG/")&&rrgPrints[card.id]===n;
const rrgAlly=card=>matchesPracticeTrait(card,"共鳴者");
const rrgOthers=(p,source)=>stellaStage(p).filter(c=>c!==source&&rrgAlly(c)).length;
const rrgCx=(p,n)=>players[p].cx.some(c=>rrgIs(c,n));
const rrgConditions={
  "rrg-10-2":p=>players[p].cx.length>0,
  "rrg-7-2":(p,c)=>rrgCx(p,72)&&rrgOthers(p,c)>=3,
  "rrg-9-3":p=>rrgCx(p,48),
  "rrg-11-1":p=>players[p].level.length===2,
  "rrg-11-3":(p,c,{placedCx})=>rrgIs(placedCx,73)&&sfnFront(p,c),
  "rrg-14-1":p=>players[1-p].cx.length>0,
  "rrg-15-1":p=>rrgCx(p,73),
  "rrg-17-3":p=>match.turn.player===p&&stellaStage(1-p).every(c=>!sfnFront(1-p,c)||c.orientation===180)
};

function rrgPower(p,c){
  if(!c.id.startsWith("RRG/")&&!c.markers?.length&&!botDefinition(c)?.traits?.includes("共鳴者"))return 0;
  if(!stellaStage(p).includes(c))return 0;
  const green=rrgGreenPower(p,c)+redPower(p,c)+fullPower(p,c);
  if(!c.id.startsWith("RRG/"))return green;
  const own=match.turn.player===p,others=rrgOthers(p,c);
  let power=500*stellaStage(p).filter(a=>a!==c&&rrgIs(a,51)).length;
  if(own&&rrgIs(c,56)&&others>=3)power+=2500;
  if(own&&rrgIs(c,30)&&others>=2)power+=4000;
  if(rrgIs(c,13)&&others>=2)power+=2000;
  if(rrgIs(c,28))power+=500*others;
  return power+green;
}

function rrgLoot(p,c,done){
  if(c.orientation!==0||rrgOthers(p,c)<4){done(false);return}
  c.orientation=90;
  stellaDraw(p,1,()=>stellaDiscard(p,()=>done()));
}

function rrgClockLook(p,c,done){
  const board=players[p];
  sfnPay(p,"① 山札を3枚まで見てクロックへ",1,0,()=>true,()=>{
    botLookUpTo(p,3,viewed=>stellaChoose(p,"クロックに置くカード",viewed,pick=>{
      if(!pick){done();return}
      stellaMove(board,"deck",pick,"clock");
      for(const other of viewed)if(other!==pick)stellaMove(board,"deck",other,"waiting");
      resolveBoardRules(p,()=>stellaSalvage(p,rrgAlly,done));
    }));
  },done);
}

function rrgLookFour(p,source,done){
  const board=players[p];
  botLookUpTo(p,4,viewed=>stellaChoose(p,"手札に加える共鳴者",viewed.filter(rrgAlly),pick=>{
    const rest=viewed.filter(c=>c!==pick);
    const reorder=rrgIs(source,56)&&pick&&stellaLevel(pick)>=2;
    const ritsu=rrgIs(source,26)&&rest.some(c=>rrgIs(c,26));
    stellaShow(p,"手札に加えるカードを公開",pick?[pick]:[],()=>{
      if(pick)stellaMove(board,"deck",pick,"hand");
      for(const c of rest)stellaMove(board,"deck",c,"waiting");
      resolveBoardRules(p,()=>{
        if(reorder){autoRuleReorderTop(p,done,true);return}
        if(!ritsu){done();return}
        stellaChoose(p,"ストックの下に置く律",board.waiting.filter(c=>rrgIs(c,26)),c=>{
          if(c)stellaMove(board,"waiting",c,"stock","bottom");
          done();
        },{optional:true});
      });
    });
  },{optional:true,shown:viewed}));
}

function rrgDeploy(p,c,done){
  const board=players[p];
  sfnPay(p,"手札を1枚捨てて同名の陽菜を登場",0,1,()=>true,()=>{
    stellaChoose(p,"舞台に置く陽菜",board.waiting.filter(a=>rrgIs(a,30)),pick=>{
      if(!pick){done();return}
      frierenChooseSlot(p,pick,"陽菜を置く枠",slot=>{
        if(board[slot].length)botMove(board,slot,0,"waiting");
        const placed=stellaMove(board,"waiting",pick,slot);
        oshiChangeLevel(placed,1);
        botStageEntry(p,placed,"waiting",done);
      },done,{optional:false});
    });
  },done);
}

function rrgChange(p,c,done){
  const board=players[p],slot=stellaStageSlot(board,c);
  if(!slot?.startsWith("front")){done();return}
  stellaConfirm(p,"このカードをストックに置き、同じ枠に詩音を登場？",use=>{
    if(!use){done();return}
    stellaMove(board,slot,c,"stock");
    stellaChoose(p,"手札から登場させる詩音",board.hand.filter(a=>rrgIs(a,54)),pick=>{
      if(!pick){done();return}
      botStageEntry(p,stellaMove(board,"hand",pick,slot),"hand",done);
    },{optional:true});
  });
}

function rrgBurn(p,c,done){
  let amount=0;
  botRevealTop(p,top=>{
    amount=1+(top.cx?0:stellaLevel(top));
    top.faceUp=true;
    players[p].waiting.push(top);
    autoRuleLog(stellaName(c)+"・"+stellaName(top)+"を控え室へ");
  },()=>sfnDamage(p,[amount],done,c));
}

function rrgEncore(p,c,done){
  const board=players[p];
  sfnPay(p,"③と共鳴者1枚で前列の共鳴者の枚数分公開",3,1,rrgAlly,()=>{
    function reveal(left){
      if(!left||players.some(b=>b.level.length>=4)){shuffle(board.deck);done();return}
      stellaRevealTop(p,top=>{
        if(!top){shuffle(board.deck);done();return}
        const amount=top.cx?0:stellaLevel(top);
        stellaMove(board,"deck",top,"deck","bottom");
        if(amount>0)botAbilityDamage(1-p,amount,()=>reveal(left-1),c);
        else reveal(left-1);
      });
    }
    reveal(stellaStage(p).filter(a=>sfnFront(p,a)&&rrgAlly(a)).length);
  },done);
}

const rrgActions={
  "rrg-shion-heal":stellaHealOnPlay,
  "rrg-10-2":(p,c,done)=>stellaConfirm(p,"山札の上の1枚をストックに置く？",use=>{
    if(use)sfnStockTop(p,1,done);else done();
  }),
  "rrg-1-1":rrgClockLook,
  "rrg-1-2":(p,c,done)=>stellaConfirm(p,"ニアをストックへ？",use=>{
    const slot=stellaStageSlot(players[p],c);
    if(use&&slot)stellaMove(players[p],slot,c,"stock");
    done();
  }),
  "rrg-3-1":(p,c,done)=>stellaChoose(p,"移動を禁止するキャラ",stellaStage(1-p).filter(stellaCanTarget),target=>{
    autoRuleAddTurnStat(c,"power",3000);
    if(target)target.oshiLockedUntil=match.turn.number+1;
    done();
  }),
  "rrg-3-2":(p,c,done)=>stellaChoose(p,"控え室に置く共鳴者",stellaStage(p).filter(a=>a!==c&&rrgAlly(a)),ally=>{
    if(!ally){done();return}
    const board=players[p];
    stellaMove(board,stellaStageSlot(board,ally),ally,"waiting");
    stellaRevealTop(p,top=>{
      if(top&&fullEligible(top))stellaMove(board,"deck",top,"hand");
      resolveBoardRules(p,done);
    });
  },{optional:true}),
  "rrg-4-1":(p,c,done)=>sfnPay(p,"手札1枚で山札を4枚まで確認",0,1,()=>true,()=>rrgLookFour(p,c,done),done),
  "rrg-6-1":(p,c,done)=>sfnPay(p,"①と手札のCXでCX交換",1,1,a=>a.cx,()=>stellaSalvage(p,a=>a.cx,done),done),
  "rrg-7-2":rrgLookFour,
  "rrg-9-2":rrgDeploy,
  "rrg-9-3":(p,c,done)=>sfnTakeWaiting(p,rrgAlly,done),
  "rrg-10-1":(p,c,done)=>{if(stellaStageSlot(players[p],c))autoRuleAddTurnStat(c,"power",1500);done()},
  "rrg-11-1":(p,c,done)=>botRevealTop(p,top=>{top.faceUp=true;players[p].clock.push(top)},()=>done()),
  "rrg-11-2":(p,c,done)=>sfnPay(p,"①で詩音を回収",1,0,()=>true,()=>{
    stellaChoose(p,"回収する詩音",players[p].waiting.filter(a=>rrgIs(a,54)),pick=>{
      if(pick)stellaMove(players[p],"waiting",pick,"hand");
      done();
    },{optional:true});
  },done),
  "rrg-11-3":rrgChange,
  "rrg-12-1":(p,c,done,{defender})=>{
    defender.botBackupReverse={zone:"memory",optional:true,turn:match.turn.number};
    done();
  },
  "rrg-13-1":(p,c,done)=>sfnPay(p,"④と共鳴者1枚で相手をレスト",4,1,rrgAlly,()=>{
    stellaChoose(p,"レストする相手のキャラ",stellaStage(1-p).filter(stellaCanTarget),target=>{
      if(target)target.orientation=90;
      done();
    });
  },done),
  "rrg-14-1":(p,c,done,{defender})=>{autoRuleAddTurnStat(defender,"power",2000);done()},
  "rrg-15-1":(p,c,done)=>sfnPay(p,"手札1枚で2枚まで回収してストック",0,1,()=>true,()=>{
    sfnChooseMany(p,"回収する共鳴者",players[p].waiting.filter(rrgAlly),2,picks=>{
      for(const pick of picks)stellaMove(players[p],"waiting",pick,"hand");
      stellaChoose(p,"控え室からストックに置く共鳴者",players[p].waiting.filter(rrgAlly),pick=>{
        if(pick)stellaMove(players[p],"waiting",pick,"stock");
        done();
      },{optional:true});
    });
  },done),
  "rrg-17-2":stellaHealOnPlay,
  "rrg-17-3":rrgEncore,
  "rrg-18-2":(p,c,done)=>stellaConfirm(p,"相手のストックを入れ替える？",use=>use?resolveKoukei(p,done):done()),
  "rrg-18-3":(p,c,done)=>sfnBuffOne(p,rrgAlly,2000,done)
};

// Green edition. Marker bonuses and grants are derived from the current host.
const rrgMarkers=(c,n)=>(c.markers??[]).filter(m=>m.faceUp&&rrgIs(m.card,n)).length;
const rrgMarkerLabel=c=>!rrgIs(c,27)?"":"（"+(c.markers?.map(m=>m.faceUp?m.card.id.split("-").at(-1):"裏").join("・")||"なし")+"）";
const rrgResonator=c=>sfnCharacter(c)&&rrgAlly(c);
const rrgDiscountKey=p=>"rrg-first:"+p+":"+match.turn.number;
const rrgReplayKey=p=>"rrg-replay:"+p+":"+match.turn.number;

function rrgGreenPower(p,c){
  const own=match.turn.player===p,stage=stellaStage(p);
  let bonus=500*rrgMarkers(c,33);
  if(rrgResonator(c)){
    for(const source of stage){
      if(rrgIs(source,27)&&rrgMarkers(source,33)>=3)bonus+=1500;
      if(own&&source!==c&&rrgIs(source,38))bonus+=source.markers?.length?2000:1000;
    }
    if(own)bonus+=1000*rrgMarkers(c,35);
  }
  if(own&&rrgIs(c,31)&&c.markers?.length)bonus+=3000;
  if(rrgIs(c,34)&&stage.every(rrgResonator))bonus+=3000;
  if(rrgIs(c,36))bonus+=2500*players[p].level.filter(rrgResonator).length;
  if(rrgIs(c,45))bonus+=1000*rrgOthers(p,c);
  if(rrgIs(c,46)&&c.markers?.length)bonus+=5000;
  return bonus;
}
function rrgAttach(p,host,card){
  const board=players[p];
  if(!stellaStage(p).includes(host))return;
  const zone=board.memory.includes(card)?board.memory:board.waiting;
  if(!zone.includes(card))return;
  zone.splice(zone.indexOf(card),1);
  card.faceUp=true;
  (host.markers??=[]).push({card,faceUp:true});
}
function rrgRecallActions(p,host){
  return players[p].memory.filter(c=>c.faceUp&&stellaRecallCard(c)).map(c=>({
    label:"回想・"+stellaName(c),location:botActionLocation(p,c),
    run:next=>{
      if(host.markers?.length||!stellaStage(p).includes(host)||!players[p].memory.includes(c)){next();return}
      stellaChoose(p,stellaName(host)+"のマーカーにする？"+(rrgIs(host,1)?"（表向き）":""),[c],pick=>{
        if(pick){rrgAttach(p,host,c);if(rrgIs(host,1))return fullStockMarker(p,host,next)}
        next();
      },{optional:true});
    }
  }));
}
function rrgAttackGifts(p,c,context={}){
  const actions=fullAttackGifts(p,c,context);
  for(const m of c.markers??[]){
    if(!m.faceUp)continue;
    const location=botActionLocation(p,m.card);
    if(rrgIs(m.card,66)&&rrgResonator(c))actions.push({location,label:"律・助太刀とイベントを禁止",run:next=>
      stellaChoose(p,"カウンターを禁止する自キャラ",stellaStage(p),a=>{
        if(a)a.stellaCounterLock=match.turn.number;
        next();
      })});
    if(rrgIs(m.card,33))actions.push({location,label:"詩音・山上をストック",run:next=>rrgStock(p,next)});
    if(rrgIs(m.card,40)&&rrgResonator(c))actions.push({location,label:"詩音・山上を確認",run:next=>sfnSortTopToWaiting(p,next)});
  }
  if(rrgIs(c,36))for(const source of stellaStage(p).filter(a=>rrgIs(a,37))){
    const slot=stellaStageSlot(players[p],c);
    const opponent=slot&&players[1-p][autoRuleOpposite(slot)]?.at(-1);
    if(opponent&&stellaLevel(opponent)>=2)actions.push({location:botActionLocation(p,source),label:"未熟な剣技・＋3000",
      run:next=>{autoRuleAddTurnStat(c,"power",3000);next()}});
  }
  return actions;
}
function rrgStock(p,done){
  stellaConfirm(p,"山札の上をストックに置く？",yes=>yes?sfnStockTop(p,1,done):done());
}
function rrgPlace(p,c,done){
  const b=players[p];
  stellaDraw(p,1,()=>{
    const slots=botSlots.filter(s=>!b[s].length);
    if(!slots.length){done();return}
    stellaChoose(p,"空き枠に登場させるキャラ",b.hand.filter(a=>sfnCharacter(a)&&stellaLevel(a)<=b.level.length),pick=>{
      if(!pick){done();return}
      sfnChoice(p,"登場させる枠",slots.map(slot=>[labels[slot],()=>{
        stellaMove(b,"hand",pick,slot);
        botStageEntry(p,pick,"hand",done);
      }]),done,{optional:true});
    },{optional:true});
  });
}
function rrgTransfer(p,c,done){
  const targets=stellaStage(p).filter(a=>a!==c&&rrgIs(a,27));
  if(!targets.length||!c.markers?.length){done();return}
  sfnChooseMany(p,"移動するマーカー（3枚まで）",c.markers.map(m=>m.card),3,picks=>{
    if(!picks.length){done();return}
    stellaChoose(p,"移動先の律",targets,target=>{
      if(target)for(const card of picks){
        const i=c.markers.findIndex(m=>m.card===card);
        if(i<0)continue;
        c.markers.splice(i,1);
        card.faceUp=true;
        (target.markers??=[]).push({card,faceUp:true});
      }
      done();
    },{optional:true});
  });
}
function rrgMillDeclaration(p,done){
  if(isBotControlled(p)){done();return}
  const body=showResolution("控え室に置く枚数を宣言",[]);
  const input=document.createElement("input");
  input.type="number";input.min="0";input.value="0";input.inputMode="numeric";
  body.append(input);
  let declared=false;
  deckButton(body,"宣言する",()=>{
    const count=input.valueAsNumber;
    if(declared||!Number.isSafeInteger(count)||count<0)return;
    declared=true;closeResolution();
    autoRuleLog("残響のレガリア・"+count+"枚を宣言");
    frierenMill(p,count,false,()=>done());
  });
}
function rrgBottom(p,c,done){
  const board=players[p];
  resolveBoardRules(p,()=>{
    const card=board.deck[0];
    if(!card||board.level.length>=4){done();return}
    const level=card.cx?0:stellaLevel(card);
    function move(to,position){
      stellaMove(board,"deck",card,to,position);
      resolveBoardRules(p,()=>botAbilityDamage(1-p,level===3?2:1,()=>{
        if(level!==3||players.some(b=>b.level.length>=4)){done();return}
        const stock=()=>rrgStock(p,()=>rrgMillDeclaration(p,done));
        stellaConfirm(p,"山札の上を手札に加える？",yes=>yes?stellaDraw(p,1,stock):stock());
      },c));
    }
    stellaShow(p,"山札の下を公開",[card],()=>sfnChoice(p,"公開したカードの移動先",[
      ["山札の上",()=>move("deck","top")],["山札の下",()=>move("deck","bottom")],["控え室",()=>move("waiting")]
    ],done));
  });
}
function rrgCombo(p,c,done){
  autoRuleAddTurnStat(c,"power",2000);
  sfnChoice(p,"君の声が響く限り",[
    ["②と手札1枚で山札の下を公開",()=>sfnPay(p,"捨てる手札",2,1,()=>true,()=>rrgBottom(p,c,done),done)],
    ["残響の継承を予約",()=>{
      const uses=match.bot.uses,key=rrgReplayKey(p);
      uses[key]=(uses[key]??0)+1;
      done();
    }]
  ],done);
}
function rrgReplay(p,done){
  const choices=[];
  for(const source of stellaStage(p)){
    const def=botDefinition(source);
    if(def?.color!=="緑"||!sfnCharacter(source))continue;
    const texts=(def.sourceText??"").normalize("NFKC").replace(/\s/g,"").split("【自】").slice(1);
    if(!texts.some(t=>/^(?:\[[^\]]*\])?(?:あなた|自分)のアンコールステップの(?:始め|はじめ)に/.test(t)))continue;
    for(const action of botTriggeredActions(p,source,"at_encore_start")){
      choices.push([action.location+" "+action.label,()=>action.run(done)]);
    }
  }
  sfnChoice(p,"残響の継承・元のキャラの能力を選択",choices,done);
}
function rrgReplays(p){
  const key=rrgReplayKey(p),uses=match.bot.uses;
  return Array.from({length:uses[key]??0},()=>({label:"残響の継承",run:next=>{
    uses[key]--;rrgReplay(p,next);
  }}));
}

function rrgHina(p,c,done){
  const b=players[p];
  sfnPay(p,"①で控え室から登場",1,0,()=>true,()=>{
    function attach(){
      if(!stellaStage(p).includes(c)){done();return}
      stellaChoose(p,"陽菜をマーカーに",b.waiting.filter(a=>rrgIs(a,35)),a=>{
        if(a)rrgAttach(p,c,a);
        done();
      },{optional:true});
    }
    stellaChoose(p,"コスト0以下の共鳴者",b.waiting.filter(a=>rrgResonator(a)&&botDefinition(a).stats.cost<=0),a=>{
      if(!a){attach();return}
      stellaPlace(p,"waiting",a,attach,{placed:entrant=>{entrant.stellaTemporaryTurn=match.turn.number}});
    },{optional:true});
  },done);
}
function rrgTake(p,zone,filter,to,title,done,optional=true){
  const b=players[p];
  stellaChoose(p,title,b[zone].filter(filter),a=>{
    if(a)stellaMove(b,zone,a,to);
    done();
  },{optional});
}
function rrgReady(p,c,id){
  if(id?.startsWith("full-"))return fullReady(p,c);
  if(id==="red-63-2")return stellaStage(p).some(a=>rrgIs(a,55));
  if(id==="red-67-1")return players[p].stock.length>0&&players[p].waiting.filter(sfnCharacter).length>=2;
  if(id==="red-68-0")return players[p].stock.length>0&&!sfnActive(c,"cpkLock");
  if(id==="rrg-64-focus")return c.orientation===0&&players[p].stock.length>0;
  if(id==="green-33-3")return players[p].stock.length>0&&!sfnActive(c,"cpkLock");
  if(["green-35-2","green-37-2","green-38-2"].includes(id))return c.orientation===0&&players[p].hand.length>0;
  return true;
}
function rrgActivate(p,c,done){
  const b=players[p],slot=stellaStageSlot(b,c);
  if(!slot){done();return}
  if(rrgIs(c,33)){
    if(!rrgReady(p,c,"green-33-3")){done();return}
    autoRulePay(p,1);
    stellaMove(b,slot,c,"memory");
    stellaChoose(p,"山札の下に置く共鳴者",b.waiting.filter(rrgResonator),a=>{
      if(!a){done();return}
      const level=stellaLevel(a);
      stellaMove(b,"waiting",a,"deck","bottom");
      rrgTake(p,"waiting",v=>rrgResonator(v)&&stellaLevel(v)===level,"hand","同レベルの共鳴者",done);
    });
    return;
  }
  if(c.orientation!==0||!b.hand.length){done();return}
  sfnPay(p,"手札を1枚捨てる",0,1,()=>true,()=>{
    if(rrgIs(c,35)){
      stellaMove(b,slot,c,"waiting");
      stellaSalvage(p,a=>sfnCharacter(a)&&stellaLevel(a)>=1,()=>{
        if(stellaMemoryTotal(p)>2){done();return}
        rrgTake(p,"waiting",a=>rrgIs(a,35),"memory","思い出にする陽菜",done);
      });
    }else{
      c.orientation=90;
      stellaSalvage(p,rrgIs(c,37)?a=>rrgIs(a,36):stellaRecallCard,done);
    }
  },done);
}
function rrgSearch(p,c,done){
  const b=players[p],cx=b.cx.find(a=>rrgIs(a,49));
  if(!cx){done();return}
  sfnPay(p,"手札と「この剣に誓って」を控え室へ",0,1,()=>true,()=>{
    stellaMove(b,"cx",cx,"waiting");
    sfnChooseMany(p,"山札から共鳴者を2枚まで",b.deck.filter(rrgResonator),2,picks=>{
      stellaShow(p,"山札から公開",picks,()=>{
        for(const a of picks)stellaMove(b,"deck",a,"hand");
        shuffle(b.deck);resolveBoardRules(p,done);
      });
    });
  },done);
}
function rrgEvent(p,done){
  stellaChoose(p,"控え室に置くキャラ",stellaStage(p),a=>{
    if(!a){done();return}
    const b=players[p];
    stellaMove(b,stellaStageSlot(b,a),a,"waiting");
    stellaLookAndTake(p,4,v=>rrgResonator(v)||sfnEvent(v),true,()=>done("memory"));
  },{optional:true});
}
function rrgTreasure(p,c,done){
  sfnPay(p,"宝を捨てて山札を5枚まで確認",0,1,a=>a.cx&&botDefinition(a)?.triggers?.includes("トレジャー"),
    ()=>stellaLookAndTake(p,5,rrgResonator,false,()=>done()),done);
}
function rrgDouble(p,c,done,{setTriggerChecks}){
  const b=players[p],choices=[];
  if(b.stock.length)choices.push(["ストック1枚",()=>{autoRulePay(p,1);setTriggerChecks(2);done()}]);
  choices.push(["山上をクロックへ",()=>botRevealTop(p,a=>{a.faceUp=true;b.clock.push(a)},ok=>{
    if(ok)setTriggerChecks(2);
    done();
  })]);
  sfnChoice(p,"トリガーチェックを2回にする",choices,done,{optional:true});
}
function rrgCanceled(p,c,done){
  sfnApply(c,"greenSpent");
  sfnChooseMany(p,"ストックに置く順に選択",players[p].waiting.filter(rrgResonator),2,picks=>{
    for(const a of picks)stellaMove(players[p],"waiting",a,"stock");
    done();
  });
}

Object.assign(rrgConditions,{
  "green-27-2":(p,c)=>rrgMarkers(c,33)===4,
  "green-27-3":(p,c)=>c.markers?.length&&stellaStage(p).some(a=>a!==c&&rrgIs(a,27)),
  "green-27-4":p=>rrgCx(p,47),
  "green-36-1":p=>rrgCx(p,49)&&players[p].hand.length>0,
  "green-40-3":p=>stellaMemoryTotal(p)<=1,
  "green-45-1":(p,c,{placedCx})=>rrgIs(placedCx,50)&&sfnFront(p,c),
  "green-46-2":(p,c)=>c.stellaEntryTurn===match.turn.number
});
Object.assign(rrgActions,{
  "green-27-1":(p,c,done)=>{
    const b=players[p];
    sfnChooseMany(p,"色褪せない想い・詩音を4枚まで", [...b.waiting,...b.memory].filter(a=>rrgIs(a,33)),4,picks=>{
      for(const a of picks)rrgAttach(p,c,a);
      done();
    });
  },
  "green-27-2":rrgPlace,
  "green-27-3":rrgTransfer,
  "green-27-4":rrgCombo,
  "green-31-1":rrgHina,
  "green-34-1":(p,c,done)=>stellaLookAndTake(p,3,a=>stellaRecallCard(a)||sfnEvent(a),false,
    took=>took?stellaDiscard(p,done):done()),
  "green-36-1":rrgSearch,
  "green-37-1":(p,c,done)=>sfnBuffOne(p,rrgResonator,2000,done),
  "green-39-1":(p,c,done)=>sfnPay(p,"手札のCXを捨てて回収",0,1,a=>a.cx,()=>stellaSalvage(p,rrgResonator,done),done),
  "green-40-2":(p,c,done)=>stellaRevealTop(p,a=>{
    if(!a||!rrgResonator(a)){done();return}
    stellaMove(players[p],"deck",a,"hand");
    resolveBoardRules(p,()=>stellaDiscard(p,done));
  }),
  "green-40-3":(p,c,done)=>stellaConfirm(p,"思い出にする？",yes=>{
    const slot=stellaStageSlot(players[p],c);
    if(yes&&slot&&stellaMemoryTotal(p)<=1)stellaMove(players[p],slot,c,"memory");
    done();
  }),
  "green-41-0":rrgTreasure,
  "green-41-1":rrgTreasure,
  "green-41-2":rrgDouble,
  "green-43-0":(p,c,done)=>rrgTake(p,"waiting",a=>rrgIs(a,42),"stock","無邪気な笑顔をストックへ",done),
  "green-45-1":(p,c,done)=>{
    sfnApply(c,"greenCancel");
    rrgTake(p,"waiting",rrgResonator,"hand","共鳴者を回収",done);
  },
  "green-46-2":(p,c,done)=>sfnPay(p,"手札を捨ててクロックから回収",0,1,()=>true,
    ()=>rrgTake(p,"clock",sfnCharacter,"hand","クロックのキャラ",done,false),done)
});

// Red edition. Experience checks the exact print family, not the character's name.
const redExperience=p=>players[p].level.some(c=>rrgIs(c,53));
const redLook=(p,count,done)=>stellaLookAndTake(p,count,rrgResonator,false,()=>done());
function redPower(p,c){
  const own=match.turn.player===p,b=players[p],slot=stellaStageSlot(b,c);
  let bonus=sfnActive(c,"redCombine")?1500:0;
  if(rrgIs(c,65)&&redExperience(p))bonus+=4500;
  if(rrgIs(c,69)&&redExperience(p))bonus+=3500;
  if(own&&rrgResonator(c)){
    bonus+=1500*rrgMarkers(c,68);
    bonus+=1000*stellaStage(p).filter(a=>a!==c&&rrgIs(a,57)).length;
  }
  if(slot?.startsWith("front"))for(const i of [0,1]){
    if(slot!=="front"+i&&slot!=="front"+(i+1))continue;
    const support=b["back"+i].at(-1);
    if(rrgIs(support,64))bonus+=1500;
    if(rrgIs(support,58)&&rrgResonator(c))bonus+=1000*stellaLevel(c);
  }
  return bonus;
}
function redReversals(owner,source,target){
  const actions=[];
  if(owner===match.turn.player)for(const c of stellaStage(owner)){
    if(c!==source&&rrgIs(c,58)&&c.orientation===0)
      actions.push(...botTriggeredActions(owner,c,"on_battle_opponent_reverse",{ally:source}).map(a=>({owner,...a})));
  }
  if(sfnActive(target,"redReverse")&&stellaLevel(source)>players[owner].level.length)
    actions.push({owner:1-owner,source:target,label:"早出ししたバトル相手をリバース",run:next=>{
      const slot=stellaStageSlot(players[owner],source);
      if(!slot||source.orientation===180||sfnActive(source,"noReverse")){next();return}
      stellaConfirm(1-owner,"バトル相手をリバースする？",yes=>{
        if(!yes){next();return}
        source.orientation=180;
        autoRuleResolveReversals([{owner:1-owner,source:target,target:source,slot,
          sourceSlot:stellaStageSlot(players[1-owner],target)}],next);
      });
    }});
  return actions;
}
function redCombine(p,c,done){
  const b=players[p],slot=stellaStageSlot(b,c);
  stellaChoose(p,"合体・表向きに重ねる凛花",stellaStage(p).filter(a=>rrgIs(a,55)),a=>{
    if(!a||!slot){done();return}
    stellaMove(b,stellaStageSlot(b,a),a,"waiting");
    rrgAttach(p,c,a);
    stellaChoose(p,"紅蓮の剣姫を同じ枠に登場",b.deck.filter(x=>rrgIs(x,53)),pick=>{
      if(!pick){shuffle(b.deck);done();return}
      const stack=(c.markers??[]).map(m=>m.card).concat(c);
      sfnChooseMany(p,"マーカーを重ねる順（下から）",stack,stack.length,order=>{
        delete c.markers;
        stellaMove(b,slot,c,"waiting");
        b.waiting.splice(b.waiting.indexOf(c),1);
        const host=stellaMove(b,"deck",pick,slot);
        host.markers=order.map(card=>{card.faceUp=true;return {card,faceUp:true}});
        sfnApply(host,"redCombine",1);
        shuffle(b.deck);
        botStageEntry(p,host,"combine",()=>resolveBoardRules(p,done));
      },{optional:false});
    },{optional:true});
  },{optional:true});
}
function redActivate(p,c,done){
  const b=players[p],slot=stellaStageSlot(b,c);
  if(!slot){done();return}
  if(rrgIs(c,63))return redCombine(p,c,done);
  if(rrgIs(c,68)&&rrgReady(p,c,"red-68-0")){
    autoRulePay(p,1);
    stellaMove(b,slot,c,"memory");
    redLook(p,3,done);return;
  }
  if(!rrgIs(c,67)||!rrgReady(p,c,"red-67-1")){done();return}
  sfnChooseMany(p,"山札に戻すキャラ2枚",b.waiting.filter(sfnCharacter),2,picks=>{
    if(picks.length!==2){done();return}
    autoRulePay(p,1);
    for(const a of picks)stellaMove(b,"waiting",a,"deck");
    stellaMove(b,slot,c,"waiting");
    shuffle(b.deck);
    rrgTake(p,"waiting",rrgResonator,"hand","共鳴者を回収",done,false);
  });
}
function redBottom(p,c,done){
  const b=players[p];
  sfnChooseMany(p,"山札の下に置く紅蓮の剣姫（2枚まで）",b.waiting.filter(a=>rrgIs(a,53)),2,picks=>{
    for(const a of picks)stellaMove(b,"waiting",a,"deck","bottom");
    done();
  });
}
function redEvent(p,done){
  sfnPay(p,"手札1枚で4ルックを2回",0,1,()=>true,()=>redLook(p,4,()=>
    resolveBoardRules(p,()=>players[p].level.length>=4?done():redLook(p,4,done))),done);
}
function redTrim(p,done){
  const b=players[p];
  if(b.memory.length<=4){done();return}
  sfnChooseMany(p,"思い出に残す4枚",b.memory,4,keep=>{
    for(const a of [...b.memory])if(!keep.includes(a))stellaMove(b,"memory",a,"waiting");
    done();
  },{optional:false});
}
function redEncore(p,c,done){
  const b=players[p],options=[];
  if(sfnFront(p,c)&&b.stock.length>=2&&b.hand.length)options.push(["②＋手札1枚で2ダメージ",()=>
    sfnPay(p,"控え室に置く手札",2,1,()=>true,()=>botAbilityDamage(1-p,2,result=>{
      if(!result?.cancelled){done();return}
      stellaConfirm(p,"キャンセル・追加1ダメージ？",yes=>yes?botAbilityDamage(1-p,1,done,c):done());
    },c),done)]);
  if(b.stock.length)options.push(["①で回復",()=>{
    autoRulePay(p,1);
    if(b.clock.length)stellaMove(b,"clock",b.clock.at(-1),"waiting");
    done();
  }]);
  sfnChoice(p,"紅蓮一閃",options,done,{optional:true});
}
function redHeal(p,c,done){
  const b=players[p],top=b.clock.at(-1);
  if(!top){done();return}
  const move=zone=>()=>{stellaMove(b,"clock",top,zone);done()};
  const options=[["控え室へ",move("waiting")]];
  if(rrgOthers(p,c)>=4)options.unshift(["ストックへ",move("stock")]);
  sfnChoice(p,"クロックの上を1枚回復",options,done,{optional:true});
}
function redBack(p,c,done){
  const b=players[p];
  stellaConfirm(p,"山札の上を控え室に置く？",yes=>{
    if(!yes){done();return}
    frierenMill(p,1,false,([a])=>{
      if(!a||!b.waiting.includes(a)||!sfnCharacter(a)||stellaLevel(a)>0){done();return}
      oshiSlotOptions(p,"登場する後列",["back0","back1"],slot=>{
        if(!slot){done();return}
        if(b[slot].length)botMove(b,slot,0,"waiting");
        botStageEntry(p,stellaMove(b,"waiting",a,slot),"waiting",done);
      });
    });
  });
}
Object.assign(rrgConditions,{
  "red-53-1":p=>sfnOwnEncore(p)&&rrgCx(p,75),
  "red-57-2":redExperience,
  "red-57-3":p=>sfnOwnEncore(p)&&rrgCx(p,74),
  "red-58-3":(p,c,{ally})=>Boolean(ally&&ally!==c&&match.turn.player===p),
  "red-60-1":p=>!players[p].back0.length&&!players[p].back1.length,
  "red-65-2":redExperience,
  "red-66-0":p=>stellaMemoryTotal(p)<=1,
  "red-66-1":p=>stellaMemoryTotal(p)<=1
});
Object.assign(rrgActions,{
  "red-53-0":(p,c,done)=>rrgTake(p,"waiting",sfnCharacter,"hand","控え室のキャラを回収",done),
  "red-53-1":redEncore,
  "red-55-1":(p,c,done)=>stellaConfirm(p,"山札から共鳴者を控え室へ？",yes=>{
    if(!yes){done();return}
    rrgTake(p,"deck",rrgResonator,"waiting","控え室に置く共鳴者",()=>{
      shuffle(players[p].deck);resolveBoardRules(p,done);
    });
  }),
  "red-55-2":(p,c,done)=>frierenMill(p,2,false,cards=>{
    if(!cards.some(a=>!a.cx&&stellaLevel(a)>=2)){done();return}
    stellaConfirm(p,"凛花を手札に戻す？",yes=>{
      const slot=stellaStageSlot(players[p],c);
      if(yes&&slot)stellaMove(players[p],slot,c,"hand");
      done();
    });
  }),
  "red-57-1":(p,c,done)=>sfnPay(p,"①で山上操作とスタンド",1,0,()=>true,()=>
    sfnSortTop(p,p,2,()=>stellaChoose(p,"スタンドする凛花",stellaStage(p).filter(a=>sfnNamed(a,"凛花")),a=>{
      if(a)a.orientation=0;
      done();
    }),{mill:false}),done),
  "red-57-2":(p,c,done)=>sfnPay(p,"①で山上公開と回収",1,0,()=>true,()=>stellaRevealTop(p,a=>{
    if(!a){done();return}
    rrgTake(p,"waiting",x=>rrgResonator(x)&&stellaLevel(x)<=(a.cx?0:stellaLevel(a)),"hand","経験・共鳴者を回収",done);
  }),done),
  "red-57-3":(p,c,done)=>{
    const b=players[p],cx=b.cx.find(a=>rrgIs(a,74));
    if(!cx){done();return}
    stellaConfirm(p,"その旋律を力にを控え室に置き6ルック？",yes=>{
      if(yes&&stellaMove(b,"cx",cx,"waiting"))redLook(p,6,done);
      else done();
    });
  },
  "red-58-3":(p,c,done,{ally})=>{
    if(c.orientation!==0||!stellaStage(p).includes(c)||!stellaStage(p).includes(ally)){done();return}
    sfnPay(p,"①と怜央レストで正面ソウル−2",1,0,()=>true,()=>{
      c.orientation=90;sfnApply(ally,"oppositeSoul",1);done();
    },done);
  },
  "red-59-2":redHeal,
  "red-60-0":(p,c,done)=>sfnSortTop(p,p,2,done),
  "red-60-1":redBack,
  "red-61-0":(p,c,done)=>frierenMill(p,2,false,cards=>{
    autoRuleAddTurnStat(c,"power",1000*cards.filter(rrgResonator).length);done();
  }),
  "red-61-1":(p,c,done)=>stellaChoose(p,"4ルック・控え室に置く他のキャラ",stellaStage(p).filter(a=>a!==c),a=>{
    if(!a){done();return}
    stellaMove(players[p],stellaStageSlot(players[p],a),a,"waiting");
    fullHighLook(p,done);
  },{optional:true}),
  "red-62-0":(p,c,done)=>sfnChooseMany(p,"早出し相殺を付与",stellaStage(p),2,picks=>{
    for(const a of picks)sfnApply(a,"redReverse");
    done();
  }),
  "red-63-0":redBottom,
  "red-63-1":redBottom,
  "red-65-2":navelDouble,
  "red-66-0":rrgActions["green-40-3"],
  "red-66-1":rrgActions["green-40-3"],
  "red-67-0":(p,c,done)=>redTrim(p,()=>redTrim(1-p,done)),
  "red-69-1":navelDouble
});

// Full edition. Zone references are resolved again when each queued action runs.
const fullCount=(p,n)=>players[p].memory.filter(c=>c.faceUp&&rrgIs(c,n)).length;
const fullSalvage=(p,filter,done)=>rrgTake(p,"waiting",filter,"hand","控え室から手札へ",done);
const fullEligible=c=>rrgResonator(c)||sfnEvent(c);
const fullYellow=c=>botDefinition(c)?.color==="黄";
const fullProtected=c=>rrgIs(c,3)&&players.some((b,p)=>stellaStage(p).includes(c)&&fullCount(p,8)>=3);
const fullHighLook=(p,done)=>stellaLookAndTake(p,4,a=>stellaLevel(a)>=1,false,()=>done());
const fullLoot=(p,done)=>stellaDraw(p,1,()=>stellaDiscard(p,()=>done()));
const fullAnyLook=(p,done)=>stellaLookAndTake(p,3,()=>true,false,()=>done(),null,{reveal:false});
const fullMemory6=p=>fullCount(p,4)+fullCount(p,10)>0;
const fullGate=c=>c.cx&&botDefinition(c)?.triggers.includes("ゲート");
function fullPower(p,c){
  const own=match.turn.player===p;
  let bonus=0;
  if(rrgResonator(c))for(const a of stellaStage(p)){
    bonus+=500*rrgMarkers(a,4);
    if(c!==a&&own&&rrgIs(a,4))bonus+=500;
    if(c!==a&&rrgIs(a,14))bonus+=1500;
  }
  if(rrgIs(c,3))bonus+=500*fullCount(p,8);
  if(own&&rrgIs(c,5)||rrgIs(c,6)&&fullMemory6(p))bonus+=2000;
  if(own&&rrgIs(c,78)&&rrgOthers(p,c)>=2)bonus+=3000;
  if(rrgIs(c,79)&&c.markers?.length)bonus+=10000;
  if(rrgIs(c,82)&&fullCount(p,91))bonus+=4000;
  return bonus;
}
function fullRepeat(n,action,done){
  function next(){
    if(n--<=0||players.some(b=>b.level.length>=4)){done();return}
    action(next);
  }
  next();
}
const fullBurn=(p,c,n,amount,done)=>fullRepeat(n,next=>botAbilityDamage(1-p,amount,next,c),done);
function fullNumber(p,title,max,fn,min=0){
  if(max<=min){fn(max);return}
  sfnChoice(p,title,Array.from({length:max-min+1},(_,i)=>[max-i+"枚",()=>fn(max-i)]),()=>fn(min));
}
function fullStockMarker(p,c,done){
  stellaChoose(p,"ストックに裏向きで置くマーカー",(c.markers??[]).map(m=>m.card),a=>{
    if(a){
      c.markers.splice(c.markers.findIndex(m=>m.card===a),1);
      a.faceUp=false;players[p].stock.push(a);
    }
    done();
  });
}
function fullSearch(p,filter,max,done){
  const b=players[p];
  sfnChooseMany(p,"山札から選ぶ",b.deck.filter(filter),max,picks=>stellaShow(p,"選んだカードを公開",picks,()=>{
    for(const a of picks)stellaMove(b,"deck",a,"hand");
    shuffle(b.deck);resolveBoardRules(p,done);
  }));
}
function fullPlace(p,zone,a,done){
  if(!a){done();return}
  const b=players[p];
  frierenChooseSlot(p,a,"登場する枠",slot=>{
    if(b[slot].length)botMove(b,slot,0,"waiting");
    stellaMove(b,zone,a,slot);
    botStageEntry(p,a,zone,done);
  },done, {optional:false});
}
function fullReady(p,c){
  const b=players[p];
  if(rrgIs(c,17))return true;
  if(!b.stock.length)return false;
  if(rrgIs(c,1)||rrgIs(c,81))return c.orientation===0;
  if(sfnActive(c,"cpkLock"))return false;
  if(rrgIs(c,4))return c.orientation===0;
  if(rrgIs(c,8))return b.stock.length>=2;
  return rrgIs(c,91)&&b.waiting.some(a=>rrgIs(a,87));
}
function fullActivate(p,c,done){
  const b=players[p],slot=stellaStageSlot(b,c);
  if(!slot||!fullReady(p,c)){done();return}
  if(rrgIs(c,17)){
    stellaMove(b,slot,c,"waiting");
    stellaChoose(p,"相手の手札に戻すキャラ",stellaStage(1-p).filter(stellaCanTarget),a=>{
      if(a)stellaMove(players[1-p],stellaStageSlot(players[1-p],a),a,"hand");
      done();
    });return;
  }
  if(rrgIs(c,91)){
    stellaChoose(p,"思い出にする仮想楽園",b.waiting.filter(a=>rrgIs(a,87)),a=>{
      if(!a){done();return}
      autoRulePay(p,1);stellaMove(b,"waiting",a,"memory");stellaMove(b,slot,c,"memory");
      const find=x=>rrgIs(x,86);
      sfnChoice(p,"楽園への案内人を探す",[
        ["山札",()=>fullSearch(p,find,1,done)],
        ["控え室",()=>rrgTake(p,"waiting",find,"hand","案内人を回収",done)]
      ],done,{optional:true});
    });return;
  }
  autoRulePay(p,rrgIs(c,8)?2:1);
  if(rrgIs(c,1)||rrgIs(c,81)){
    c.orientation=90;
    const gate=rrgIs(c,81);
    frierenMill(p,gate?5:4,false,cards=>stellaShow(p,"集中",cards,()=>{
      fullRepeat(cards.filter(a=>gate?fullGate(a):a.cx).length,next=>{
        if(!gate){fullAnyLook(p,next);return}
        fullNumber(p,"引く枚数",3,n=>stellaDraw(p,n,()=>fullRepeat(2,f=>stellaDiscard(p,()=>f()),next)));
      },done);
    }));return;
  }
  stellaMove(b,slot,c,"memory");
  if(rrgIs(c,4))return rrgTake(p,"waiting",a=>[3,5,7].includes(rrgPrints[a.id]),"hand","奏か怜央を回収",done,false);
  const x=fullCount(p,8)+1,r=players[1-p];
  sfnChooseMany(p,"相手山札の上から順に選択（最大"+x+"枚）",r.waiting,x,picks=>{
    for(const a of picks.reverse())stellaMove(r,"waiting",a,"deck");
    rrgTake(p,"waiting",rrgResonator,"hand","共鳴者を回収",()=>{
      stellaChoose(p,"レベル"+x+"以下を登場",b.hand.filter(a=>sfnCharacter(a)&&stellaLevel(a)<=x),a=>
        fullPlace(p,"hand",a,()=>x>=3?sfnStockTop(p,1,done):done()),{optional:true});
    });
  });
}
function fullSwap(p,c,done){
  const b=players[p],slot=stellaStageSlot(b,c),reo=rrgIs(c,7);
  if(!slot?.startsWith("front")||(!reo&&c.orientation!==0)||sfnActive(c,"cpkLock")){done();return}
  const exchange=yes=>{
    if(!yes){done();return}
    if(!reo)c.orientation=90;
    const targets=b.memory.filter(a=>rrgIs(a,reo?3:6));
    if(!targets.length){done();return}
    stellaChoose(p,"同じ枠に登場",targets,a=>{
      if(!a||!b.memory.includes(a)||!stellaMove(b,slot,c,"memory")){done();return}
      if(!reo)c.rrgSwapPartner=a.uid;
      stellaMove(b,"memory",a,slot);
      a.rrgSwap={turn:match.turn.number,uid:c.uid,reo};
      botStageEntry(p,a,"memory",done);
    });
  };
  if(reo)return exchange(true);
  stellaConfirm(p,"レストして記憶の欠片と交換？",exchange);
}
function fullAttackGifts(p,c,context){
  const actions=[],add=(label,run)=>actions.push({label,location:botActionLocation(p,c),run});
  for(let i=0;i<rrgMarkers(c,7);i++)add("怜央・山上2枚を並べ替え",next=>{
    const deck=players[p].deck,top=deck.slice(-2).reverse();
    sfnChooseMany(p,"山札の上から順に選択",top,top.length,order=>{
      deck.splice(deck.length-top.length,top.length,...order.reverse());next();
    },{optional:false});
  });
  if(rrgResonator(c))for(let i=0;i<rrgMarkers(c,80);i++)add("ニア・ツインドライブ",next=>navelDouble(p,c,next,context));
  const count=rrgIs(c,82)?fullCount(p,91):rrgIs(c,3)&&fullCount(p,8)>=4?fullCount(p,8):0;
  for(let i=0;i<count;i++)add("相手の山札の下を確認",next=>{
    const r=players[1-p],card=r.deck[0];
    if(!card){next();return}
    stellaChoose(p,"相手の山札の下を控え室へ？",[card],pick=>{
      if(pick)stellaMove(r,"deck",card,"waiting");
      resolveBoardRules(1-p,next);
    },{optional:true});
  });
  return actions;
}
function fullPhase(p,timing){
  const b=players[p],actions=[];
  const add=(c,label,run)=>actions.push({label,location:botActionLocation(p,c),run});
  if(timing==="at_draw_start")for(const c of b.memory){
    if(c.rrgReturn!=null&&match.turn.number>c.rrgReturn)add(c,"未来を読み解く者を登場",next=>{
      delete c.rrgReturn;fullPlace(p,"memory",b.memory.includes(c)?c:null,next);
    });
  }
  if(!sfnOwnEncore(p))return actions;
  if(timing==="at_encore_start"){
    for(const a of b.memory)actions.push(...botTriggeredActions(p,a,"rrg_memory_encore"));
    for(const a of stellaStage(p)){
      const swap=a.rrgSwap;
      if(swap?.turn===match.turn.number)add(a,"交代したキャラを思い出へ",next=>{
        const slot=stellaStageSlot(b,a),old=b.memory.find(x=>x.uid===swap.uid);
        // A queued return expires on leaving the stage, even if the same UID re-enters.
        if(!slot||a.rrgSwap!==swap||(!swap.reo&&old?.rrgSwapPartner!==a.uid)){next();return}
        if(!stellaMove(b,slot,a,"memory")){next();return}
        if(!swap.reo){
          stellaMove(b,"memory",old,slot);botStageEntry(p,old,"memory",next);
        }else next();
      });
      if(a.rrgGiftTurn===match.turn.number)for(let i=0;i<a.rrgGifts;i++)add(a,"陽菜・①で山上を控え室へ",next=>
        sfnPay(p,"①で山上を控え室へ",1,0,()=>true,()=>frierenMill(p,1,false,([x])=>
          x&&(sfnCharacter(x)||sfnEvent(x))?fullBurn(p,a,1,1,next):next()),next));
    }
  }
  if(timing==="at_end_start"){
    for(const c of b.memory.filter(a=>rrgIs(a,7)))add(c,"決戦を前に・控え室へ",next=>{if(b.memory.includes(c))stellaMove(b,"memory",c,"waiting");next()});
    for(const a of stellaStage(p))for(const m of a.markers??[])if(m.faceUp&&rrgIs(m.card,4))
      add(a,"交わした約束・思い出へ",next=>{
        if(a.markers?.includes(m)){a.markers.splice(a.markers.indexOf(m),1);b.memory.push(m.card)}
        next();
      });
  }
  return actions;
}
function fullCancel(p,c,done){
  if(!c||sfnActive(c,"fullCancel"))return false;
  if(rrgIs(c,79)&&c.markers?.length){
    sfnApply(c,"fullCancel");
    sfnPay(p,"手札2枚で再スタンド",0,2,()=>true,()=>{c.orientation=0;done()},done);
    return true;
  }
  if(rrgIs(c,86)&&rrgCx(p,99)&&fullCount(p,87)){
    sfnApply(c,"fullCancel");
    const b=players[p];
    sfnChooseMany(p,"ストックに置く順番",b.waiting.filter(fullEligible),2,picks=>{
      for(const a of picks)stellaMove(b,"waiting",a,"stock");
      stellaLookAndTake(p,4,fullEligible,false,()=>done());
    });return true;
  }
  return false;
}
function fullDamageTaken(p,result,done){
  if(result.cancelled||result.cards.length<3||!isAutoRules()){done();return}
  const b=players[p];
  botResolveTriggered(p,b.memory.filter(a=>rrgIs(a,87)).map(c=>({
    label:"仮想楽園・共鳴者を2枚まで探す",location:labels.memory,
    run:next=>stellaConfirm(p,"エデンを控え室に置く？",yes=>{
      if(!yes||!stellaMove(b,"memory",c,"waiting")){next();return}
      sfnChooseMany(p,"山札から共鳴者を選択",b.deck.filter(rrgResonator),2,picks=>stellaShow(p,"選んだカードを公開",picks,()=>{
        for(const a of picks)stellaMove(b,"deck",a,"hand");
        rrgTake(p,"hand",()=>true,"stock","ストックに置く手札",()=>{
          shuffle(b.deck);resolveBoardRules(p,next);
        },false);
      }));
    })
  })),done);
}
const fullDiscounts=p=>stellaStage(p).filter(a=>rrgIs(a,81)&&!sfnActive(a,"blueDiscount"));
const fullBaseCost=(p,d)=>Math.max(0,d.stats.cost-(d.cardNumber==="RRG/S01-084"?stellaMemoryTotal(p):0));
const fullEventCost=(p,d)=>Math.max(0,fullBaseCost(p,d)-fullDiscounts(p).length);
function fullPayEvent(p,d,done){
  const base=fullBaseCost(p,d),sources=fullDiscounts(p);
  fullNumber(p,"軽減に使うニアの枚数",Math.min(base,sources.length),n=>{
    sfnChooseMany(p,"軽減するニア",sources,n,chosen=>{
      for(const a of chosen)sfnApply(a,"blueDiscount");
      autoRulePay(p,base-chosen.length);done();
    },{optional:false});
  },Math.max(0,base-players[p].stock.length));
}
function fullEvent(p,done,c,{attacker}={}){
  const b=players[p],r=players[1-p],finish=()=>done();
  switch(rrgPrints[c.id]){
    case 18:return frierenMill(p,3,false,milled=>rrgTake(p,"waiting",a=>rrgResonator(a)&&stellaLevel(a)<=milled.filter(rrgResonator).length,"hand","集中・回収",finish,false));
    case 19:{
      const memory=()=>rrgTake(p,"waiting",a=>rrgIs(a,15),"memory","忘れられない時間を思い出に",()=>
        sfnPay(p,"黄色の手札を捨てて再利用",0,1,fullYellow,()=>done("hand"),finish));
      return stellaStage(p).every(rrgResonator)?fullAnyLook(p,memory):memory();
    }
    case 20:return stellaLookAndTake(p,4,fullEligible,false,finish);
    case 21:return fullSearch(p,a=>a.cx&&botDefinition(a)?.triggers.includes("チョイス"),1,()=>
      botLookUpTo(p,2,cards=>stellaChoose(p,"山上に残すカード",cards,a=>{
        for(const x of cards)if(x!==a)stellaMove(b,"deck",x,"waiting");
        resolveBoardRules(p,finish);
      })));
    case 84:return fullBurn(p,c,5,1,finish);
    case 87:return stellaDraw(p,1,()=>done("memory"));
    case 88:return frierenMill(p,3,false,cards=>{
      if(!cards.some(a=>a.cx)){done("memory");return}
      sfnChooseMany(p,"回復するクロック",b.clock,2,picks=>{
        for(const a of picks)stellaMove(b,"clock",a,"waiting");
        done("memory");
      });
    });
    case 89:return fullRepeat(2,next=>sfnPay(p,"手札を捨てイベント回収",0,1,()=>true,()=>
      rrgTake(p,"waiting",sfnEvent,"hand","回収するイベント",next,false),next),finish);
    case 90:
      for(let i=0;i<2&&b.clock.length;i++)stellaMove(b,"clock",b.clock.at(-1),"waiting");
      return done("memory");
    case 94:return fullNumber(p,"引く枚数",2,n=>stellaDraw(p,n,()=>
      sfnChooseMany(p,"山札の上から順に選択",b.hand,2,order=>{
        for(const a of order.reverse())stellaMove(b,"hand",a,"deck");
        done("stock");
      },{optional:false})));
    case 95:return frierenMill(p,3,false,cards=>{
      if(!cards.some(a=>a.cx)){done("deck");return}
      if(attacker&&stellaCanTarget(attacker))sfnApply(attacker,"noDamage");
      done();
    });
    case 96:return botLookUpTo(p,3,cards=>{
      sfnChooseMany(p,"相手山札の上に残す順番",cards,cards.length,order=>{
        const cut=cards.filter(a=>!order.includes(a));
        for(const a of cut)stellaMove(r,"deck",a,"waiting");
        r.deck.splice(r.deck.length-order.length,order.length,...order.reverse());
        resolveBoardRules(1-p,()=>cut.some(a=>a.cx)?stellaDraw(p,1,()=>done("stock")):finish());
      });
    },{owner:1-p});
  }
}
function fullLevel(p,c,done){
  const targets=[...stellaStage(p).filter(a=>a.uid!==c.uid),...stellaStage(1-p)];
  stellaChoose(p,"他のキャラを1枚選択（相手も可）・レベル＋1",targets,a=>{
    if(a){a.botLevel=(a.botLevel??botDefinition(a).stats.level)+1;a.turnLevelBonus=(a.turnLevelBonus??0)+1}
    done();
  });
}
function fullThree(p,c,done){
  const b=players[p],options=[];
  if(b.stock.length&&b.hand.length)options.push(["①と手札で3点",()=>sfnPay(p,"捨てる手札",1,1,()=>true,()=>fullBurn(p,c,1,3,done),done)]);
  if(b.stock.length>=3&&b.hand.some(fullYellow))options.push(["③と黄色の手札で1点を繰り返す",()=>sfnPay(p,"黄色の手札",3,1,fullYellow,
    ()=>fullBurn(p,c,players[1-p].waiting.filter(a=>a.cx).length-2,1,done),done)]);
  sfnChoice(p,"運命を超えて",options,done,{optional:true});
}
function fullResonate(p,c,done){
  const b=players[p];
  stellaChoose(p,"公開する選ばれし者たち",b.hand.filter(a=>rrgIs(a,19)),show=>{
    if(!show){done();return}
    sfnPay(p,"捨てる手札",0,1,a=>a!==show,()=>stellaShow(p,"共鳴",[show],()=>{
      sfnChooseMany(p,"1枚目を手札、2枚目をストックへ",b.waiting.filter(rrgResonator),2,picks=>{
        picks.forEach((a,i)=>stellaMove(b,"waiting",a,i?"stock":"hand"));done();
      });
    }),done);
  },{optional:true});
}
function fullGrant(p,c,done){
  for(const a of stellaStage(p).filter(x=>!sfnFront(p,x))){
    a.rrgGifts=a.rrgGiftTurn===match.turn.number?a.rrgGifts+1:1;
    a.rrgGiftTurn=match.turn.number;
  }
  done();
}
const fullBackClear=p=>stellaStage(1-p).every(a=>!sfnFront(1-p,a)||a.orientation===180);
Object.assign(rrgConditions,{
  "full-2-0":(p,c)=>rrgOthers(p,c)>=2,
  "full-2-1":(p,c)=>rrgCx(p,24)&&rrgOthers(p,c)>=4,
  "full-3-2":(p,c)=>rrgCx(p,23)&&c.markers?.length&&rrgOthers(p,c)>=2,
  "full-5-2":(p,c)=>rrgCx(p,22)&&rrgOthers(p,c)>=2,
  "full-6-1":fullMemory6,"full-6-2":fullMemory6,
  "full-6-3":(p,c,{opposingUid})=>stellaStage(1-p).some(a=>a.uid===opposingUid&&stellaLevel(a)>players[1-p].level.length),
  "full-7-1":(p,c)=>rrgCx(p,23)&&sfnFront(p,c)&&fullCount(p,4)>0,
  "full-9-1":sfnFront,"full-9-2":p=>rrgCx(p,25),
  "full-10-0":p=>players[p].memory.length<=2,
  "full-10-1":(p,c)=>sfnFront(p,c)&&players[p].cx.length&&fullCount(p,6)&&c.orientation===0,
  "full-14-1":(p,c)=>sfnOwnEncore(p)&&sfnFront(p,c)&&fullBackClear(p),
  "full-15-0":(p,c,{opposingUid})=>!!opposingUid,
  "full-15-1":p=>stellaStage(p).filter(a=>sfnNamed(a,"陽菜")).length>=2,
  "full-16-1":(p,c)=>!sfnActive(c,"fullDraw"),
  "full-16-2":(p,c)=>!sfnActive(c,"fullMarker"),
  "full-16-3":(p,c)=>c.orientation===0,
  "full-78-1":p=>rrgCx(p,97),
  "full-79-2":(p,c)=>rrgCx(p,98)&&c.markers?.length,
  "full-80-2":(p,c)=>sfnOwnEncore(p)&&rrgCx(p,97)&&rrgOthers(p,c)>0,
  "full-82-2":p=>rrgCx(p,100),
  "full-92-1":(p,c)=>rrgOthers(p,c)>=2
});
Object.assign(rrgActions,{
  "full-1-0":(p,c,done)=>stellaChoose(p,"共鳴者を裏向きでマーカーに",players[p].waiting.filter(rrgResonator),a=>{
    if(a&&stellaStage(p).includes(c)){
      const b=players[p];b.waiting.splice(b.waiting.indexOf(a),1);
      a.faceUp=false;(c.markers??=[]).push({card:a,faceUp:false});
    }
    done();
  }),
  "full-2-0":(p,c,done)=>stellaConfirm(p,"山上を公開？",yes=>yes?stellaRevealTop(p,a=>{
    if(!a||!fullEligible(a)){done();return}
    const r=players[1-p];
    stellaChoose(p,"相手前列を控え室へ",stellaStage(1-p).filter(x=>sfnFront(1-p,x)&&stellaCanTarget(x)&&botStats(1-p,x).power<=8000),x=>{
      if(x)stellaMove(r,stellaStageSlot(r,x),x,"waiting");done();
    });
  }):done()),
  "full-2-1":(p,c,done)=>botLookUpTo(p,3,cards=>sfnChooseMany(p,"共鳴者かイベントを2枚まで",cards.filter(fullEligible),2,picks=>
    stellaShow(p,"選んだカードを公開",picks,()=>{
      for(const a of cards)stellaMove(players[p],"deck",a,picks.includes(a)?"hand":"waiting");
      resolveBoardRules(p,done);
    }),{shown:cards})),
  "full-3-0":stellaHealOnPlay,"full-3-1":stellaHealOnPlay,"full-3-2":fullThree,
  "full-5-1":navelDouble,
  "full-5-2":(p,c,done)=>{
    const b=players[p],x=b.memory.length;
    rrgTake(p,"waiting",a=>sfnCharacter(a)&&stellaLevel(a)<=x,"hand","記憶回収",()=>{
      if(!c.markers?.length){done();return}
      stellaRevealTop(p,a=>{
        if(!a||!a.cx&&stellaLevel(a)>x){done();return}
        stellaConfirm(p,"公開カードをストックへ？",yes=>{
          if(yes)stellaMove(b,"deck",a,"stock");resolveBoardRules(p,done);
        });
      });
    });
  },
  "full-6-1":fullLevel,"full-6-2":fullLevel,
  "full-6-3":(p,c,done,{opposingUid})=>{
    const r=players[1-p],a=stellaStage(1-p).find(x=>x.uid===opposingUid);
    if(!a){done();return}
    stellaConfirm(p,"バトル相手をストックへ？",yes=>{
      if(yes&&stellaMove(r,stellaStageSlot(r,a),a,"stock"))botMove(r,"stock",0,"waiting");
      done();
    });
  },
  "full-7-0":(p,c,done)=>rrgTake(p,"waiting",a=>rrgIs(a,3),"memory","怜央を思い出へ",done),
  "full-7-1":fullSwap,
  "full-8-0":(p,c,done)=>{
    const r=players[1-p];while(r.deck.length>1)botMove(r,"deck",r.deck.length-1,"waiting");done();
  },
  "full-9-0":stellaHealOnPlay,"full-9-1":fullGrant,
  "full-9-2":(p,c,done)=>fullNumber(p,"ストックに置く枚数",2,n=>sfnStockTop(p,n,()=>fullSalvage(p,rrgResonator,done))),
  "full-10-0":(p,c,done)=>rrgTake(p,"waiting",a=>rrgIs(a,6),"memory","記憶の欠片を思い出へ",done),
  "full-10-1":fullSwap,
  "full-11-0":(p,c,done)=>{autoRuleAddTurnStat(c,"power",1000*stellaStage(p).filter(rrgResonator).length);done()},
  "full-11-1":fullResonate,
  "full-14-1":(p,c,done)=>sfnPay(p,"①と手札1枚で山上を控え室へ",1,1,()=>true,()=>frierenMill(p,1,false,([a])=>
    a?fullBurn(p,c,1,1+(a.cx?0:stellaLevel(a)),done):done()),done),
  "full-15-0":(p,c,done)=>sfnPay(p,"①と手札1枚で思い出へ",1,1,()=>true,()=>{
    const slot=stellaStageSlot(players[p],c);
    if(slot&&stellaMove(players[p],slot,c,"memory"))fullSearch(p,rrgResonator,1,done);else done();
  },done),
  "full-15-1":(p,c,done)=>sfnPay(p,"③と手札で1点と回収",3,1,()=>true,()=>fullBurn(p,c,1,1,()=>fullSalvage(p,sfnCharacter,done)),done),
  "full-16-0":(p,c,done)=>sfnPay(p,"手札で聖夜の約束を回収",0,1,()=>true,()=>rrgTake(p,"waiting",a=>rrgIs(a,20),"hand","聖夜の約束",done,false),done),
  "full-16-1":(p,c,done)=>{sfnApply(c,"fullDraw");fullLoot(p,done)},
  "full-16-2":(p,c,done)=>{
    sfnApply(c,"fullMarker");
    sfnChoice(p,"マーカー操作",[
      ["山上をマーカーに",()=>c.markers?.length?done():botRevealTop(p,a=>{
        a.faceUp=true;(c.markers??=[]).push({card:a,faceUp:true});
      },()=>done())],
      ["マーカーをストックに",()=>fullStockMarker(p,c,done)]
    ],done);
  },
  "full-16-3":(p,c,done)=>sfnPay(p,"①レストでストックとイベント回収",1,0,()=>true,()=>{
    c.orientation=90;sfnStockTop(p,1,()=>fullSalvage(p,sfnEvent,done));
  },done),
  "full-17-0":(p,c,done)=>sfnPay(p,"手札1枚で4ルック",0,1,()=>true,()=>redLook(p,4,done),done)
});
function fullParadise(p,c,done){
  const b=players[p],cx=b.cx.find(a=>rrgIs(a,97)),slot=stellaStageSlot(b,c);
  if(!cx||!slot||sfnActive(c,"cpkLock")){done();return}
  stellaConfirm(p,"観測された未来とこのカードを支払う？",yes=>{
    if(!yes){done();return}
    stellaMove(b,"cx",cx,"waiting");stellaMove(b,slot,c,"memory");
    fullSalvage(p,rrgResonator,()=>stellaChoose(p,"次のドロー時に登場させるニア",b.waiting.filter(a=>rrgIs(a,78)),a=>{
      if(a){stellaMove(b,"waiting",a,"memory");a.rrgReturn=match.turn.number}
      rrgTake(p,"waiting",rrgResonator,"stock","ストックに置く共鳴者",done);
    },{optional:true}));
  });
}
function fullRagnarok(p,c,done){
  const b=players[p];
  autoRuleAddTurnStat(c,"power",2000);
  const options=[["相手の山下5枚を控え室へ",()=>frierenMill(1-p,5,true,cards=>fullBurn(p,c,cards.filter(a=>a.cx).length,1,done))]];
  if(fullCount(p,91)>=4)options.push(["設計者を控え室に置いてラグナロク",()=>
    stellaChoose(p,"控え室に置く設計者",b.memory.filter(a=>rrgIs(a,91)),a=>{
      if(!a){done();return}
      stellaMove(b,"memory",a,"waiting");
      stellaChoose(p,"無料でプレイするラグナロク",b.hand.filter(x=>rrgIs(x,84)),x=>x?sfnFreeEvent(p,x,done):done(),{optional:true});
    },{optional:true})]);
  sfnChoice(p,"神さえ知らない結末",options,done);
}
function fullEventRecovery(p,c,done){
  fullSalvage(p,sfnEvent,()=>{
    const targets=stellaStage(p);
    sfnChooseMany(p,"ソウル＋1・異なるキャラを2枚選択",targets,Math.min(2,targets.length),picks=>{
      for(const ally of picks)autoRuleAddTurnStat(ally,"soul",1);
      done();
    },{optional:false});
  });
}
Object.assign(rrgActions,{
  "full-78-1":(p,c,done)=>fullNumber(p,"控え室に置く枚数",3,n=>frierenMill(p,n,false,cards=>{
    const limit=cards.filter(rrgResonator).length;
    fullSalvage(p,a=>rrgResonator(a)&&stellaLevel(a)<=limit,()=>
      c.markers?.length?rrgTake(p,"waiting",rrgResonator,"stock","ストックに置く共鳴者",done):done());
  })),
  "full-79-1":stellaHealOnPlay,
  "full-79-2":(p,c,done)=>sfnPay(p,"①で山上を控え室へ",1,0,()=>true,()=>frierenMill(p,1,false,([a])=>{
    if(!a){done();return}
    const [count,amount]=a.cx?[4,1]:stellaLevel(a)>=2?[2,2]:[1,3];
    fullBurn(p,c,count,amount,done);
  }),done),
  "full-80-2":fullParadise,
  "full-82-1":(p,c,done)=>fullSalvage(p,fullEligible,done),
  "full-82-2":fullRagnarok,
  "full-84-0":(p,c,done)=>sfnPay(p,"アラーム・手札を1枚捨てる",0,1,()=>true,()=>stellaLookAndTake(p,3,fullEligible,false,()=>done()),done),
  "full-85-0":(p,c,done)=>sfnPay(p,"手札1枚でレベル1以上を探す",0,1,()=>true,()=>fullHighLook(p,done),done),
  "full-92-0":(p,c,done)=>stellaRevealTop(p,a=>{
    if(!a||!fullEligible(a)){done();return}
    stellaMove(players[p],"deck",a,"hand");resolveBoardRules(p,()=>stellaDiscard(p,()=>done()));
  }),
  "full-92-1":(p,c,done)=>stellaConfirm(p,"1枚引いて手札を1枚捨てる？",yes=>yes?fullLoot(p,done):done()),
  "full-93-0":(p,c,done)=>frierenMill(p,2,false,cards=>{if(cards.some(a=>a.cx))c.orientation=90;done()}),
  "full-93-1":(p,c,done)=>stellaConfirm(p,"山上を控え室へ？",yes=>{
    if(!yes){done();return}
    frierenMill(p,1,false,([a])=>{
      const b=players[p],slot=stellaStageSlot(b,c);
      if(!a||!fullEligible(a)||!slot){done();return}
      sfnChoice(p,"移動する枠",botSlots.slice(0,3).filter(z=>!b[z].length).map(z=>[labels[z],()=>{
        stellaMove(b,slot,c,z);done();
      }]),done,{optional:true});
    });
  }),
  "full-99-0":fullEventRecovery,"full-100-0":fullEventRecovery
});
