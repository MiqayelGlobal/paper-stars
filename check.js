'use strict'
;(() => {
 const examples = [
  "https://explorer.anoma.net/transactions/56_0x2feaf2f0a8e77b6b82b8b7e7a9fd3d8f58d4d3382d34749c2a892c3047068bd0_1031",
  "https://explorer.anoma.net/transactions/56_0x0e12fd61a9328914b1639ae6dd7a62e3d052917b9496ec77246fcb5280484848_984",
  "https://explorer.anoma.net/transactions/56_0x79385c62cbe04e6d722fae0d48f439e225ce64cb6d98493e899ae388561dfe11_432"
]
 const adapter='0x96f77c57a9fd3c3bd9fa249ded3d81335bfd053b'
 const event='0x862d83c6c5af275e697bfd4e27c8323c196b44bdd011dd9aaab6db0ec9943dce'
 const transfer='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
 const usdt='0x55d398326f99059ff775485246999027b3197955'
 const endpoint='https://bsc-dataseed.bnbchain.org'
 function parse(url){
   const parts=/^https:\/\/explorer\.anoma\.net\/transactions\/56_(0x[0-9a-f]{64})_(0|[1-9][0-9]{0,7})$/.exec(url)
   if(!parts) throw Error('Use a public Anoma Explorer link for BNB Chain, without extra parameters.')
   return {hash:parts[1],log:Number(parts[2])}
 }
 const qty=value=>typeof value==='string' && /^0x[0-9a-f]+$/.test(value) && Number.isSafeInteger(Number(value))
 function read({hash,log},r,b){
   if(!r || r.status!=='0x1'||r.transactionHash!==hash||r.to!==adapter||
      !qty(r.blockNumber)||!qty(r.transactionIndex)||!Array.isArray(r.logs)||
      !b||!/^0x[0-9a-f]{64}$/.test(b.hash)||b.hash!==r.blockHash||b.number!==r.blockNumber||
      !Array.isArray(b.transactions)||b.transactions[Number(r.transactionIndex)]!==hash)
     throw Error('The receipt, adapter or block did not match. No conclusion.')
   if(r.logs.some(l=>l.removed||l.transactionHash!==hash||l.blockHash!==b.hash||!Array.isArray(l.topics)))
     throw Error('The logs do not belong to this block and transaction.')
   const events=r.logs.filter(l=>l.address===adapter && qty(l.logIndex) && Number(l.logIndex)===log && l.topics[0]===event)
   if(events.length!==1) throw Error('No matching Anoma adapter event at this log index.')
   const moves=r.logs.filter(l=>l.topics[0]===transfer)
   let amount=null
   if(moves.length===1&&moves[0].address===usdt&&moves[0].topics.length===3&&/^0x[0-9a-f]{64}$/.test(moves[0].data)){
     const digits=BigInt(moves[0].data).toString().padStart(19,'0')
     amount=(digits.slice(0,-18)+'.'+digits.slice(-18)).replace(/0+$/,'').replace(/\.$/,'')
   }
   return {block:Number(r.blockNumber),count:moves.length,amount}
 }
 async function verify(item,rpc){
   if(await rpc('eth_chainId',[])!=='0x38')throw Error('Wrong network. Expected BNB Smart Chain.')
   const r=await rpc('eth_getTransactionReceipt',[item.hash])
   if(!r||!qty(r.blockNumber)) throw Error('No mined receipt found on this network.')
   return read(item,r,await rpc('eth_getBlockByNumber',[r.blockNumber,false]))
 }
 if(typeof module==='object'){module.exports={parse,read,verify,examples};return}
 const $=id=>document.getElementById(id)
 const field=$('url'), button=$('verify'),status=$('status'),result=$('result')
 const presets=Array.from(document.querySelectorAll('[data-sample]'))
 let controller
 function reset(){
   controller?.abort()
   controller=null
   button.disabled=false
   button.textContent='Check on BNB Chain →'
   result.hidden=true
   status.textContent='Ready. No request sent for this selection.'
   presets.forEach((p,i)=>p.setAttribute('aria-pressed',String(examples[i]===field.value)))
 }
 field.oninput=reset
 presets.forEach((p,i)=>p.onclick=()=>{field.value=examples[i];reset()})
 field.value=examples[0];reset()
 $('check').onsubmit=async e=>{
   e.preventDefault()
   if(button.disabled)return
   reset()
   let item
   try{item=parse(field.value.trim())}catch(error){status.textContent=error.message;return}
   const active=controller=new AbortController()
   const timer=setTimeout(()=>active.abort(),18000)
   button.disabled=true
   button.textContent='Reading public records…'
   status.textContent='Checking chain, receipt and block…'
   let id=0
   try{
     const live=await verify(item,async(method,params)=>{
       const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
         body:JSON.stringify({jsonrpc:'2.0',method,params,id:++id}),cache:'no-store',
         credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:active.signal})
       if(!response.ok) throw Error('BNB endpoint unavailable. Try again later.')
       const reply=await response.json()
       if(reply.id!==id||reply.jsonrpc!=='2.0'||reply.error)throw Error('The network returned an incomplete reply.')
       return reply.result
     })
     if(active!==controller)return
     $('block').textContent=live.block.toLocaleString('en-US')
     $('log').textContent=item.log
     $('amount').textContent=live.amount!==null?live.amount+' USDT':live.count?live.count+' transfer event(s)':'No transfer event'
     $('meaning').textContent=live.amount!==null?'One public USDT movement is visible. That amount alone cannot prove the value of a private purchase.':live.count?'Public movements are visible. A single invoice amount cannot be inferred from these events.':'No standard Transfer event appears in this receipt. An absent price is different from zero.'
     $('source').href='https://explorer.anoma.net/transactions/56_'+item.hash+'_'+item.log
     $('scan').href='https://bscscan.com/tx/'+item.hash
     $('hash').textContent=item.hash.slice(0,10)+'…'+item.hash.slice(-8)
     status.textContent='Matched on BNB Chain at '+new Date().toISOString().slice(11,19)+' UTC'
     result.hidden=false
   }catch(err){
     if(active===controller)status.textContent=(active.signal.aborted?'Timed out.':err instanceof TypeError?'Network unavailable.':err.message)+' No live result.'
   }finally{
     clearTimeout(timer)
     if(active===controller){button.disabled=false;button.textContent='Check again →'}
   }
 }
})()
