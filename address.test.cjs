const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
require('./address-sdk.js');
const {verify,pair,example}=globalThis.AddressDesk;
test('both pay addresses validate independently while comparison detects substitution',()=>{
 const a=example(0), b=example(1);
 assert.equal(verify(a),true);assert.equal(verify(b),true);
 assert.equal(pair(a,b),'different');assert.equal(pair(a,a),'match');
 assert.equal(pair(a+' ',a),'invalid');assert.equal(pair('',b),'invalid');
 assert.equal(pair(a,'0x'+'1'.repeat(40)),'wallet');
 for (const bad of [null,{},[], 'x'.repeat(60000),'0x'+'0'.repeat(64),'']) assert.equal(verify(bad),false);
});
test('reject a typo at every character and every truncated prefix of each practice value',()=>{
 for(const id of [0,1]){
  const a=example(id);
  for(let i=0;i<a.length;i++){
    const other=a[i]==='a'?'b':'a';
    assert.equal(verify(a.slice(0,i)+other+a.slice(i+1)),false);
    assert.equal(verify(a.slice(0,i)),false);
  }
 }
});
test('static offline page, no network or persistence in the address tool',()=>{
 const page=fs.readFileSync('addresses.html','utf8');
 assert.match(page,/connect-src 'none'/);
 assert.match(page,/form-action 'none'/);
 assert.doesNotMatch(page+fs.readFileSync('address-sdk.js','utf8'),/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|sendBeacon|indexedDB|ethereum|postMessage)\b/);
});
