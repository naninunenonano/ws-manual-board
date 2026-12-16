const assert=require("node:assert/strict");
const test=require("node:test");
const {violations,additionError}=require("../deck-restrictions.js");
const entries=(...rows)=>rows.map(([id,num=1])=>({id,num}));

test("アイゼンと麻衣の枚数制限は通常版・加工違いを合算する",()=>{
  assert.deepEqual(violations(entries(["SFN/S136-006SP"],["SBY/W114-049",2])),[]);
  assert.match(additionError(entries(["SFN/S136-006"]),"SFN/S136-006S"),/アイゼンは1枚まで/);
  assert.match(violations(entries(["SBY/W114-049"],["SBY/W114-049ABR",2]))[0].message,/麻衣は2枚まで/);
});

test("アサルトリリィは同一選抜の同カード4枚まで使え、異なるカードの併用は不可",()=>{
  const deck=entries(["ALL/S127-037",2],["ALL/S127-037S",2],["ALL/S90-008",4]);
  assert.deepEqual(violations(deck),[]);
  assert.match(additionError(deck,"ALL/S127-055S"),/4種選抜/);
  assert.match(violations(entries(["SMP/W137-120S"],["Ksm/W102-037S"]))[0].message,/2種選抜/);
});

test("禁止と緩和、ハロー、ハッピーワールド！の例外を扱う",()=>{
  assert.match(violations(entries(["BD/W54-013"]))[0].message,/使用不可/);
  assert.deepEqual(violations(entries(["BD/W47-P28"],["BD/W47-P28S"],["HOL/W104-113SP",3],["DCT/S86-002",4])),[]);
  const deck=entries(["BD/W54-021"],["BD/W01-001"]);
  const find=()=>({type:"character",traits:["ハロー、ハッピーワールド！"]});
  assert.deepEqual(violations(deck,find),[]);
  assert.match(violations(deck)[0].message,/ミッシェルシールは使用不可/);
});
