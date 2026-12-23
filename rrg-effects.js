"use strict";

const rrgIs=(card,n)=>card?.id==="RRG/S01-"+String(n).padStart(3,"0");
const rrgAlly=card=>matchesPracticeTrait(card,"共鳴者");
const rrgOthers=(p,source)=>stellaStage(p).filter(c=>c!==source&&rrgAlly(c)).length;
const rrgCx=(p,n)=>players[p].cx.some(c=>rrgIs(c,n));
const rrgRecordActivation=p=>{match.bot.uses["rrg-act:"+p]=match.turn.number};
const rrgActivated=p=>match.bot.uses["rrg-act:"+p]===match.turn.number;
const rrgConditions={
  "rrg-7-2":(p,c)=>rrgCx(p,19)&&rrgOthers(p,c)>=3,
  "rrg-8-2":rrgActivated,
  "rrg-9-3":p=>rrgCx(p,21),
  "rrg-10-2":rrgActivated,
  "rrg-11-1":p=>players[p].level.length===2,
  "rrg-11-3":(p,c,{placedCx})=>rrgIs(placedCx,20)&&sfnFront(p,c),
  "rrg-14-1":p=>players[1-p].cx.length>0,
  "rrg-15-1":p=>rrgCx(p,20),
  "rrg-17-3":p=>match.turn.player===p&&stellaStage(1-p).every(c=>!sfnFront(1-p,c)||c.orientation===180)
};

function rrgPower(p,c){
  if(!c.id.startsWith("RRG/")||!stellaStage(p).includes(c))return 0;
  const own=match.turn.player===p,others=rrgOthers(p,c);
  let power=500*stellaStage(p).filter(a=>a!==c&&rrgIs(a,2)).length;
  if(own&&rrgIs(c,7)&&others>=3)power+=2500;
  if(own&&rrgIs(c,9)&&others>=2)power+=4000;
  if(rrgIs(c,16)&&others>=2)power+=2000;
  if(rrgIs(c,17))power+=500*others;
  return power;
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
    const reorder=rrgIs(source,7)&&pick&&stellaLevel(pick)>=2;
    const nia=rrgIs(source,4)&&rest.some(c=>rrgIs(c,4));
    stellaShow(p,"手札に加えるカードを公開",pick?[pick]:[],()=>{
      if(pick)stellaMove(board,"deck",pick,"hand");
      for(const c of rest)stellaMove(board,"deck",c,"waiting");
      resolveBoardRules(p,()=>{
        if(reorder){autoRuleReorderTop(p,done,true);return}
        if(!nia){done();return}
        stellaChoose(p,"ストックの下に置くニア",board.waiting.filter(c=>rrgIs(c,4)),c=>{
          if(c)stellaMove(board,"waiting",c,"stock","bottom");
          done();
        },{optional:true});
      });
    });
  },{optional:true,shown:viewed}));
}

function rrgStock(p,c,done){
  stellaRevealTop(p,top=>{
    if(!top||!rrgAlly(top)){done();return}
    stellaConfirm(p,"公開した共鳴者をストックへ？",use=>{
      if(use)stellaMove(players[p],"deck",top,"stock");
      resolveBoardRules(p,done);
    });
  });
}

function rrgDeploy(p,c,done){
  const board=players[p];
  sfnPay(p,"手札を1枚捨てて同名の陽菜を登場",0,1,()=>true,()=>{
    stellaChoose(p,"舞台に置く陽菜",board.waiting.filter(a=>rrgIs(a,9)),pick=>{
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
    stellaChoose(p,"手札から登場させる詩音",board.hand.filter(a=>rrgIs(a,15)),pick=>{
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
  "rrg-1-1":rrgClockLook,
  "rrg-1-2":(p,c,done)=>stellaConfirm(p,"律をストックへ？",use=>{
    const slot=stellaStageSlot(players[p],c);
    if(use&&slot)stellaMove(players[p],slot,c,"stock");
    done();
  }),
  "rrg-3-1":(p,c,done)=>stellaChoose(p,"移動を禁止するキャラ",stellaStage(1-p).filter(stellaCanTarget),target=>{
    if(target)target.oshiLockedUntil=match.turn.number+1;
    done();
  }),
  "rrg-3-2":(p,c,done)=>stellaChoose(p,"控え室に置く共鳴者",stellaStage(p).filter(a=>a!==c&&rrgAlly(a)),ally=>{
    if(!ally){done();return}
    const board=players[p];
    stellaMove(board,stellaStageSlot(board,ally),ally,"waiting");
    stellaRevealTop(p,top=>{
      if(top&&rrgAlly(top))stellaMove(board,"deck",top,"hand");
      resolveBoardRules(p,done);
    });
  },{optional:true}),
  "rrg-4-1":(p,c,done)=>sfnPay(p,"手札1枚で山札を4枚まで確認",0,1,()=>true,()=>rrgLookFour(p,c,done),done),
  "rrg-6-1":(p,c,done)=>sfnPay(p,"①と手札のCXでCX交換",1,1,a=>a.cx,()=>stellaSalvage(p,a=>a.cx,done),done),
  "rrg-7-2":rrgLookFour,
  "rrg-8-1":(p,c,done)=>sfnBuffOne(p,rrgAlly,1500,done),
  "rrg-8-2":rrgStock,
  "rrg-9-2":rrgDeploy,
  "rrg-9-3":(p,c,done)=>sfnTakeWaiting(p,rrgAlly,done),
  "rrg-10-1":(p,c,done)=>{if(stellaStageSlot(players[p],c))autoRuleAddTurnStat(c,"power",1500);done()},
  "rrg-10-2":rrgStock,
  "rrg-11-1":(p,c,done)=>botRevealTop(p,top=>{top.faceUp=true;players[p].clock.push(top)},()=>done()),
  "rrg-11-2":(p,c,done)=>sfnPay(p,"①で詩音を回収",1,0,()=>true,()=>{
    stellaChoose(p,"回収する詩音",players[p].waiting.filter(a=>rrgIs(a,15)),pick=>{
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
      sfnStockTop(p,1,done);
    });
  },done),
  "rrg-17-2":stellaHealOnPlay,
  "rrg-17-3":rrgEncore,
  "rrg-18-2":(p,c,done)=>stellaConfirm(p,"相手のストックを入れ替える？",use=>use?resolveKoukei(p,done):done()),
  "rrg-18-3":(p,c,done)=>sfnBuffOne(p,rrgAlly,2000,done)
};
