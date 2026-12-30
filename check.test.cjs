const test=require('node:test'),assert=require('node:assert/strict');
const {parse,read,verify,examples}=require('./check.js');
const {cases,links}=require('./chain.js');
test('all three Anoma Explorer URLs agree with the lesson',()=>{
  assert.deepEqual(examples,cases.map(c=>links(c)[0]));
  for(const s of examples) assert.ok(parse(s));
  for(const s of ['0x'+'f'.repeat(64),examples[0]+'?x',examples[0]+'#fragment',examples[1].replace('56_','1_'),examples[2].replace('.net/','.net.example/'),''])assert.throws(()=>parse(s));
});
function fixture(){
 const {hash,log}=parse(examples[0]),address='0x96f77c57a9fd3c3bd9fa249ded3d81335bfd053b',blockHash='0x'+'a'.repeat(64);
 const receipt={transactionHash:hash,blockHash,blockNumber:'0x20',status:'0x1',to:address,transactionIndex:'0x0',logs:[
 {address,logIndex:'0x'+log.toString(16),topics:['0x862d83c6c5af275e697bfd4e27c8323c196b44bdd011dd9aaab6db0ec9943dce','0x'+'c'.repeat(64)],data:'0x',removed:false,transactionHash:hash,blockHash},
 {address:'0x55d398326f99059ff775485246999027b3197955',topics:['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef','0x'+'0'.repeat(64),'0x'+'1'.repeat(64)],data:'0x'+2017838000000000000n.toString(16).padStart(64,'0'),removed:false,transactionHash:hash,blockHash}]};
 return [parse(examples[0]),receipt,{hash:blockHash,number:'0x20',transactions:[hash]}];
}
test('exact base units, absent transfers and unknown assets are distinct',()=>{
 const args=fixture();assert.deepEqual(read(...args),{block:32,count:1,amount:'2.017838'});
 args[1].logs[1].data='0x'+'0'.repeat(63)+'1';assert.equal(read(...args).amount,'0.000000000000000001');
 args[1].logs[1].address='0x'+'f'.repeat(40);assert.equal(read(...args).amount,null);
 args[1].logs.pop();assert.deepEqual(read(...args),{block:32,count:0,amount:null});
});
test('reject stale blocks, wrong destinations, failed receipts and removed or mismatched events',()=>{
 for(const mutate of [r=>r.status='0x0',r=>r.to='0x0',r=>r.transactionHash='bad',r=>r.logs[0].removed=true,r=>r.logs[0].logIndex='0x1',r=>r.logs[0].topics=[],r=>r.logs[0].address='bad',r=>r.logs[0].transactionHash='bad',r=>r.logs[0].blockHash='bad',r=>r.transactionIndex='0x1',(r,b)=>b.hash='bad',(r,b)=>b.number='0x1',(r,b)=>b.transactions=[]]){
 const a=fixture();mutate(a[1],a[2]);assert.throws(()=>read(...a))}
});
test('only read methods, wrong chain stops after first request',async()=>{
 const [item,r,b]=fixture(),calls=[];
 await verify(item,async m=>{calls.push(m);return ['0x38',r,b][calls.length-1]});
 assert.deepEqual(calls,['eth_chainId','eth_getTransactionReceipt','eth_getBlockByNumber']);
 await assert.rejects(verify(item,async()=> '0x1'));await assert.rejects(verify(item,async m=>m==='eth_chainId'?'0x38':null));
});
