const test=require("node:test");
const assert=require("node:assert/strict");
require("./address-sdk.js");
const {sample,review}=require("./batch.js");
const {example}=globalThis.AddressDesk;
const a=example(0),b=example(1);
const line=(x,y)=>x+"\t"+y;

test("valid addresses traded between two invoices point back to each other",()=>{
  const report=sample();
  assert.deepEqual(report.map(r=>r.swap),[[2],[1]]);
  assert.ok(report.every(r=>r.review && r.type==="different"));
  assert.ok(!JSON.stringify(report).includes(a));
  assert.ok(!JSON.stringify(report).includes(b));
});
test("preserve line numbers, handle CRLF and mark duplicates even on matching rows",()=>{
  const rows=review([line(a,a),line(b,a),"",line(b,b)].join("\r\n")+"\r\n");
  assert.deepEqual(rows.map(r=>r.type),["match","different","columns","match"]);
  assert.deepEqual(rows.map(r=>r.review),[true,true,true,false]);
  assert.deepEqual(rows[1].other,[1]);
  assert.deepEqual(rows[0].repeated,[2]);
  assert.deepEqual(rows[1].swap,[]);
});
test("never normalize a typo, extra column, pasted wallet or oversized list",()=>{
  for(const value of [a+" "," "+a,a.slice(1)])assert.equal(review(line(a,value))[0].type,"invalid");
  assert.equal(review(line(a,b)+"\t"+a)[0].type,"columns");
  assert.equal(review(line(a,"0x"+"a".repeat(40)))[0].type,"wallet");
  for(const bad of ["","x".repeat(20001),"a\n".repeat(51)])assert.throws(()=>review(bad));
  const rows=review((line(a,a)+"\n").repeat(50));
  assert.equal(rows.length,50);
  assert.ok(rows.every(r=>r.repeated.length===49 && r.review));
});
