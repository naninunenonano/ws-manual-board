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
  const onClimax = "【自】あなたのCXがCX置場に置かれた時、";
  const twice = "そのアタック中、あなたはトリガーステップにトリガーチェックを2回行う。";
  const onPlay = "このカードが手札から舞台に置かれた時、";
  const pay = "あなたはコストを払ってよい。そうしたら、";
  const reverseOpponent = "【自】このカードが【リバース】した時、このカードのバトル相手のレベルが";
  const climaxPlaced = "【自】【CXコンボ】あなたのCX置場に「{climax}」が置かれた時、";
  const afterBattleReverse = "【自】このカードのバトル相手が【リバース】した時、";
  const moveToBackRested = "あなたは他の自分のキャラを1枚選び、【レスト】し、後列のキャラのいない枠に動かす。";
  const replaceFallenAlly = "が舞台から控え室に置かれた時、後列にこのカードがいるなら、" + pay + "そのキャラをそのキャラがいた枠に【レスト】して置く。";
  const firstTurnAttackLook = "このカードが手札から舞台に置かれたターン中、このカードがアタックした時、" + pay + "あなたは自分の山札を上から4枚まで見て、《{trait}》のキャラを2枚まで選んで相手に見せ、手札に加え、残りのカードを控え室に置く。";
  const definitions = [
    {label:"自ターン中の自身＋1000", text:"【永】あなたのターン中、このカードのパワーを＋1000。", adjustment:-500},
    {label:"手札からの登場時に自身＋1500", text:"【自】このカードが手札から舞台に置かれた時、そのターン中、このカードのパワーを＋1500。", adjustment:-500},
    {label:"応援＋500", text:"【永】応援 このカードの前のあなたのキャラすべてに、パワーを＋500。", adjustment:-2000},
    {label:"サイドアタック不可", text:"【永】このカードはサイドアタックできない。", adjustment:500},
    {label:"手札アンコール（キャラ）", text:"【自】アンコール［手札のキャラを1枚控え室に置く］", adjustment: level => -500 * Math.max(1, level)},
    {label:"登場時にクロック上を1枚回復（Lv3）", text:"【自】このカードが手札から舞台に置かれた時、あなたは自分のクロックの上から1枚を、控え室に置いてよい。", adjustment:-1000, level:3},
    {label:"レベル応援（レベル×500）", text:"【永】応援 このカードの前のあなたのキャラすべてに、パワーを＋X。Xはそのキャラのレベル×500に等しい。", adjustment:-3000},
    {
      label: "全体パンプ＋500（他の自分のキャラすべて）",
      text: "【永】他のあなたのキャラすべてに、パワーを＋500。",
      adjustment: -3000
    },
    {
      label: "特徴限定全体パンプ＋500（他の指定特徴すべて）",
      text: "【永】他のあなたの《{trait}》のキャラすべてに、パワーを＋500。",
      adjustment: -1000
    },
    {
      label: "マルチスキル木山（特徴限定全体パンプ／レベル×500）",
      text: "【永】他のあなたの《{trait}》のキャラすべてに、パワーを＋X。Xはそのキャラのレベル×500に等しい。",
      adjustment: -1500
    },
    {
      label: "CXコンボ（CX配置時に控え室の指定特徴をストックへ）",
      text: climaxPlaced + "あなたは自分の控え室の《{trait}》のキャラを1枚選び、ストック置場に置いてよい。",
      adjustment: -500
    },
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
      label: "ダムシチュー（アタック時／手札1枚で特徴4ルック）",
      text: "【自】［手札を1枚控え室に置く］ このカードがアタックした時、" + pay + traitLook,
      adjustment: -1000
    },
    {
      label: "ダムシチュー・叶星型（登場ターンのアタック時／特徴4ルックで2枚まで）",
      text: "【自】［手札を1枚控え室に置く］ " + firstTurnAttackLook + "2枚手札に加えたなら、あなたは自分の手札を1枚選び、控え室に置く。",
      adjustment: -1000
    },
    {
      label: "ダムシチュー・駆逐艦 島風型（登場ターンのアタック時／手札2枚で特徴4ルック）",
      text: "【自】［手札を2枚控え室に置く］ " + firstTurnAttackLook,
      adjustment: -500
    },
    {
      label: "ドキテマ（登場時／山札の上のレベル以下を回収）",
      text: onPlayDiscard + "あなたは自分の山札の上から1枚を公開し、自分の控え室のレベルX以下のキャラを1枚選び、手札に戻す。Xは公開されたカードのレベルに等しい。（CXのレベルは0として扱う。公開したカードは元に戻す）",
      adjustment: -2000
    },
    {
      label: "星杏（CXを置いた時／山札上2枚を並べ替え）",
      text: onClimax + "あなたは自分の山札を上から2枚まで見て、山札の上に好きな順番で置く。",
      adjustment: -500
    },
    {
      label: "ツインドライブ付与（CXを置いた時）",
      text: onClimax + "あなたは自分のキャラを1枚選び、そのターン中、次の能力を与える。『【自】この能力は1ターンにつき1回まで発動する。このカードがアタックした時、" + twice + "2回行ったら、あなたは自分のストックの上から1枚を控え室に置く。』",
      adjustment: -1000
    },
    {
      label: "ツインドライブ（1ストック先払い）",
      text: "【自】［(1)］ このカードがアタックした時、あなたはコストを払ってよい。そうしたら、" + twice,
      adjustment: -500
    },
    {
      label: "ツインドライブ（1ストック後払い）",
      text: "【自】このカードがアタックした時、" + twice + "2回行ったら、あなたは自分のストックの上から1枚を控え室に置く。",
      adjustment: -1000
    },
    {
      label: "ゼロツー（舞台のキャラを控え室／山札上の特徴を手札へ）",
      text: "【自】［他のあなたの舞台の《{trait}》のキャラを1枚控え室に置く］ このカードがアタックした時、あなたはコストを払ってよい。そうしたら、あなたは自分の山札の上から1枚を公開する。そのカードが《{trait}》のキャラなら手札に加える。（そうでないなら元に戻す）",
      adjustment: -500
    },
    {
      label: "移動メタ（登場時／相手キャラ1枚）",
      text: "【自】このカードが手札から舞台に置かれた時、あなたは相手のキャラを1枚選び、次の相手のターンの終わりまで、次の能力を与える。『【永】このカードは他の枠に動かせない。』",
      adjustment: -500
    },
    {
      label: "移動メタ（永続／正面のキャラ）",
      text: "【永】このカードの正面のキャラは他の枠に動かせない。",
      adjustment: -500
    },
    {
      label: "グレイブ型（全員が指定特徴／自身＋3000・アタック時の山札上操作）",
      text: "【永】あなたのキャラすべてが《{trait}》なら、このカードのパワーを＋3000し、このカードは次の能力を得る。『【自】このカードがアタックした時、あなたは自分の山札を上から1枚見て、山札の上か下か控え室に置く。』",
      adjustment: -2000
    },
    {
      label: "グレイブ型（全員が指定特徴／リバース時の自己バウンス）",
      text: "【自】このカードが【リバース】した時、あなたのキャラすべてが《{trait}》なら、あなたは自分の山札の上から1枚を公開する。そのカードのレベルが1以上なら、あなたはこのカードを手札に戻してよい。（CXのレベルは0として扱う。公開したカードは元に戻す）",
      adjustment: -500
    },
    {
      label: "棺グレイブ型（登場時に指定キャラをマーカーへ）",
      text: "【自】［(1)］ このカードが手札から舞台に置かれた時、あなたはコストを払ってよい。そうしたら、あなたは自分の控え室の「{character}」を1枚選び、このカードの下にマーカーとして表向きに置く。",
      adjustment: -500
    },
    {
      label: "棺グレイブ型（CXコンボ／手札かマーカーから交代）",
      text: "【自】【CXコンボ】あなたのCXフェイズ中、CX置場に「{climax}」が置かれた時、このカードが【スタンド】しているなら、あなたは次の行動を行ってよい。『あなたは自分の、手札かこのカードの下のマーカーの「{character}」を1枚選び、舞台の好きな枠に置き、このカードを控え室に置く。』",
      adjustment: -1500
    },
    {
      label: "CX入れ替え（登場時／1ストック＋手札のCX）",
      text: "【自】［(1) 手札のCXを1枚控え室に置く］ " + onPlay + pay + "あなたは自分の控え室のCXを1枚選び、手札に戻す。",
      adjustment: -500
    },
    {
      label: "コンソール（登場時／山札上の指定特徴で手札交換）",
      text: "【自】" + onPlay + "あなたは自分の山札の上から1枚を公開する。そのカードが《{trait}》のキャラなら手札に加え、自分の手札を1枚選び、控え室に置く。（そうでないなら元に戻す）",
      adjustment: -1000
    },
    {
      label: "収録中（登場時／手札のCXを切って特徴回収）",
      text: "【自】［手札のCXを1枚控え室に置く］ " + onPlay + pay + "あなたは自分の控え室の《{trait}》のキャラを1枚選び、手札に戻す。",
      adjustment: -1000
    },
    {
      label: "朝礼／フィレス（登場時／1ストック＋手札1枚で特徴サーチ）",
      text: "【自】［(1) 手札を1枚控え室に置く］ " + onPlay + pay + "あなたは自分の山札を見て《{trait}》のキャラを1枚まで選んで相手に見せ、手札に加える。その山札をシャッフルする。",
      adjustment: -500
    },
    {
      label: "山融合（起動／手札1枚＋自身を山札の下に置いて特徴サーチ）",
      text: "【起】［手札を1枚控え室に置き、このカードを山札の下に置く］ あなたは自分の山札を見て《{trait}》のキャラを1枚まで選んで相手に見せ、手札に加える。その山札をシャッフルする。",
      adjustment: -500
    },
    ...[
      ["リバース", "あなたはそのキャラを【リバース】してよい。", -1500],
      ["山札下送り", "あなたはそのキャラを相手の山札の下に置いてよい。", -2000],
      ["ストック送り", "あなたはそのキャラを相手のストック置場に置いてよい。そうしたら、相手のストックの下から1枚を控え室に置く。", -2000]
    ].map(([label, result, adjustment]) => ({
      label: "相打ち（相手がLv0以下／" + label + "）",
      text: reverseOpponent + "0以下なら、" + result,
      adjustment
    })),
    {
      label: "移動（相手のアタックフェイズ開始時／前列の空き枠）",
      text: "【自】相手のアタックフェイズの始めに、あなたはこのカードを自分の前列のキャラのいない枠に動かしてよい。",
      adjustment: -1000
    },
    {
      label: "後列移動（バトル相手のリバース時／レストなしで任意移動）",
      text: "【自】このカードのバトル相手が【リバース】した時、あなたは他の自分のキャラを1枚選び、自分の後列のキャラのいない枠に動かしてよい。",
      adjustment: -1000
    },
    {
      label: "霞／両断（リバース時／味方をレストして後列へ）",
      text: afterBattleReverse + moveToBackRested,
      adjustment: -1000
    },
    {
      label: "両断（ストック3枚以上／味方をレストして後列へ）",
      text: afterBattleReverse + "あなたのストックが3枚以上なら、" + moveToBackRested,
      adjustment: -500
    },
    {
      label: "中学生（フロントされた味方を手札へ）",
      text: "【自】［(1) このカードを控え室に置く］ 他のあなたの《{trait}》のキャラがフロントアタックされた時、" + pay + "そのキャラを手札に戻す。",
      adjustment: -500
    },
    {
      label: "ボロ雑巾（果南型／味方の身代わり）",
      text: "【自】［このカードを控え室に置く］ 他のあなたのキャラ" + replaceFallenAlly,
      adjustment: -1000
    },
    {
      label: "ボロ雑巾（ピナ型／カード名の一部を指定して身代わり）",
      text: "【自】［このカードを控え室に置く］ 他のあなたのカード名に「{character}」を含むキャラ" + replaceFallenAlly,
      adjustment: -500
    },
    {
      label: "果南型（自身が舞台から控え室へ／山札の上か下へ）",
      text: "【自】このカードが舞台から控え室に置かれた時、あなたは自分の山札を上から1枚見て、山札の上か下に置く。",
      adjustment: -500
    },
    ...[
      ["控え室のCXが2枚以下", "あなたの控え室のCXが2枚以下", -1000],
      ["控え室のCXが6枚以上", "あなたの控え室のCXが6枚以上", -500],
      ["指定特徴が舞台に4枚以上", "あなたの《{trait}》のキャラが4枚以上", -1000]
    ].map(([label, condition, adjustment]) => ({
      label: "早出し（" + label + "）",
      text: "【永】" + condition + "なら、あなたの手札のこのカードのレベルを－1。",
      adjustment
    })),
    {
      label: "足立（リバース時／相手のレベルを超えるキャラと相打ち）",
      text: reverseOpponent + "相手のレベルより高いなら、あなたはそのキャラを【リバース】してよい。",
      adjustment: -1500
    },
    {
      label: "光景（登場時／1ストックで相手のストックを入れ替え）",
      text: "【自】［(1)］ " + onPlay + pay + "相手は自分のストックすべてを控え室に置き、自分の山札の上から同じ枚数をストック置場に置く。",
      adjustment: -1000
    },
    {
      label: "千鳥ヒール（登場時／手札1枚を切ってクロック上をストックへ）",
      text: onPlayDiscard + "あなたは自分のクロックの上から1枚をストック置場に置く。",
      adjustment: -1000
    },
    {
      label: "CXコンボ（CX配置時に特徴回収）",
      text: climaxPlaced + "前列にこのカードがいるなら、あなたは自分の控え室の《{trait}》のキャラを1枚まで選び、手札に戻す。",
      adjustment: -500
    },
    {
      label: "CXコンボ（CX配置時に4ルック）",
      text: climaxPlaced + "前列にこのカードがいるなら、" + traitLook,
      adjustment: -500
    },
    {
      label: "CXコンボ（CX配置時に控え室からLv1以下を展開）",
      text: "【自】【CXコンボ】［(1)］ あなたのCX置場に「{climax}」が置かれた時、前列にこのカードがいるなら、" + pay + "あなたは自分の控え室のレベル1以下の《{trait}》のキャラを1枚まで選び、舞台のキャラのいない枠に【レスト】して置く。",
      adjustment: -500
    },
    {
      label: "キャンセル時バーン（登場ターンに1回／Lv3）",
      text: "【自】この能力は1ターンにつき1回まで発動する。このカードが手札から舞台に置かれたターン中、このカードの与えたダメージがキャンセルされた時、あなたは相手に1ダメージを与えてよい。（ダメージキャンセルは発生する）",
      adjustment: -1000,
      level: 3
    },
    {
      label: "武蔵ショット（登場ターンのキャンセル時／山札上のレベル＋1）",
      text: "【自】この能力は1ターンにつき1回まで発動する。このカードが手札から舞台に置かれたターン中、このカードの与えたダメージがキャンセルされた時、あなたは自分の山札の上から1枚を控え室に置き、相手にXダメージを与える。Xはそのカードのレベル＋1に等しい。（CXのレベルは0として扱う。ダメージキャンセルは発生する）",
      adjustment: -1000,
      level: 3
    },
    {
      label: "CXコンボ（加速世界の絆 黒雪姫／2面にレベル分ショット）",
      text: climaxPlaced + "このカードが前列にいるなら、あなたはこのカードと他の自分のキャラ1枚を選ぶ。そのターン中、それぞれのパワーを＋1500し、次の能力を与える。『【自】この能力は1ターンにつき1回まで発動する。このカードの与えたダメージがキャンセルされた時、あなたは自分の山札の上から1枚を控え室に置き、相手にXダメージを与える。Xはそのカードのレベルに等しい。（CXのレベルは0として扱う。ダメージキャンセルは発生する）』",
      adjustment: -1000,
      level: 3
    },
    {
      label: "美希バーン（アタック時／山札上の指定特徴のレベル分）",
      text: "【自】このカードがアタックした時、あなたは自分の山札の上から1枚を公開する。公開したカードが《{trait}》のキャラなら、相手にそのキャラのレベルに等しいダメージを与える。（ダメージキャンセルは発生する。公開したカードは元に戻す）",
      adjustment: -1000,
      level: 3
    },
    {
      label: "CXコンボ（相手の山札下3枚のCX枚数バーン／Lv3）",
      text: "【自】【CXコンボ】［(2) 手札を1枚控え室に置く］ このカードのアタックの終わりに、あなたのCX置場に「{climax}」があるなら、" + pay + "相手は自分の山札の下から3枚を控え室に置き、あなたは相手にXダメージを与える。XはそれらのカードのCXの枚数に等しい。（ダメージキャンセルは発生する）",
      adjustment: -500,
      level: 3
    },
    ...[
      ["指定キャラ", "あなたの「{character}」すべてに"],
      ["指定キャラ2種", "あなたの「{character}」と「{secondCharacter}」すべてに"],
      ["応援", "応援 このカードの前のあなたのキャラすべてに"]
    ].map(([target, text]) => ({
      label: "能力付与（" + target + "）",
      text: "【永】" + text + "、次の能力を与える。『{grantedAbility}』"
    }))
  ];
  const normalize = line => line.normalize("NFKC").replaceAll("〖", "【").replaceAll("〗", "】")
    .replace(/\s+/gu, "").replace(/。$/u, "");
  const cardNamePattern = "[^「」\\r\\n]+";
  const patterns = {
    trait: "[^《》\\r\\n]+",
    climax: cardNamePattern,
    character: cardNamePattern,
    secondCharacter: cardNamePattern,
    grantedAbility: "[^\\r\\n]+"
  };
  const placeholder = new RegExp("\\{(" + Object.keys(patterns).join("|") + ")\\}", "gu");
  const validValue = Object.fromEntries(Object.entries(patterns).map(([field, pattern]) =>
    [field, new RegExp("^" + pattern + "$", "u")]));
  const templates = definitions.map(template => {
    const text = normalize(template.text);
    const fields = new Set();
    const pattern = text.split(placeholder).map((part, index) => {
      if (index % 2 === 0) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (fields.has(part)) return "\\k<" + part + ">";
      fields.add(part);
      return "(?<" + part + ">" + patterns[part] + ")";
    }).join("");
    return {...template, fields: [...fields], matcher: new RegExp("^" + pattern + "$", "u")};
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
      if (template?.adjustment == null || (template.level != null && template.level !== level)) {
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
