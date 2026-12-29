// Receiver dispatch from @anomaorg/anoma-app-sdk 2.0.1 dist/index.js, Apache-2.0.
// See LICENSE-APACHE. The method is unchanged. Its surroundings are an offline teaching
// wrapper. Inert placeholders replace every dependency. No chain data is used.
'use strict'
;(function(){
  // Intentionally empty. The imported method expects this constructor.
  // No data is created, retained, signed, or passed to a real client.
  class NullifierKey {}
  const choices=['AnomaAddress','EvmAddress',null]
  const helpers=[{name:'Lia',pool:true},{name:'Tao',pool:true},{name:'Bo',pool:false}]
  const receiverDesk={
    chain:{},
    transferBuilder:{client:{
      createBurnResource(){return 'Burn'},
      createTransferResource(){return 'Transfer'}
    }},
	getCreateIntents(receivers) {
		return receivers.map((receiver) => {
			if (!receiver.token) throw new Error("Consumed resource is missing token information");
			const commonParams = {
				forwarderAddress: this.chain.forwarderAddress,
				token: receiver.token.address,
				quantity: receiver.quantity
			};
			if (receiver.type === "EvmAddress") return {
				resource: this.transferBuilder.client.createBurnResource({
					...commonParams,
					nullifierKey: new NullifierKey(this.senderNullifierKey),
					receiverAddress: receiver.address
				}),
				receiver
			};
			if (receiver.type === "AnomaAddress") return {
				resource: this.transferBuilder.client.createTransferResource({
					...commonParams,
					receiverPublicKeys: receiver.userPublicKeys
				}),
				receiver
			};
			throw new Error("Unknown receiver type");
		});
	}
  }
  function dispatch(types){
    const receivers=types.map(type=>({type,token:{}}))
    return receiverDesk.getCreateIntents(receivers).map(item=>item.resource)
  }
  function review(plan){
    if(!Array.isArray(plan)||plan.length!==3||!choices.includes(plan[0])||
       !choices.includes(plan[1])||!choices.includes(plan[2]))throw Error('Invalid plan')
    const rows=plan.map((type,i)=>type===null?'Held':type==='AnomaAddress'&&!helpers[i].pool?'Unconfirmed':null)
    const calls=dispatch(plan.filter((type,i)=>rows[i]===null))
    let j=0
    rows.forEach((value,i)=>{if(value===null)rows[i]=calls[j++]})
    const exits=calls.filter(value=>value==='Burn').length
    const inside=calls.length-exits
    const done=inside===2&&!exits&&rows[2]==='Held'
    const message=rows.includes('Unconfirmed')?'Bo hasn’t confirmed a Pay Address. Leave that row out until Bo replies.':
      exits?'A wallet withdrawal would make its destination public. Everyone asked to keep theirs private.':
      done?'Lia and Tao can stay inside the pool. Ask Bo to confirm a Pay Address before adding that job.':
      inside===0?'Zero public exits, but every job is on hold. Which two people gave a Pay Address?':
      helpers[rows.indexOf('Held')].name+' can use a confirmed Pay Address. Can you keep both eligible jobs in the plan?'
    return {rows,calls,exits,inside,done,message}
  }
  function mount(doc){
    const root=doc.getElementById('rehearsal')
    const el=name=>root.querySelector('[data-part="'+name+'"]')
    const plan=[null,null,null]
    const rows=helpers.map((helper,i)=>{
      const row=el('template').content.firstElementChild.cloneNode(true)
      row.querySelector('b').textContent=helper.name
      row.querySelector('small').textContent=helper.pool?'Pay + wallet':'Wallet only'
      row.setAttribute('aria-label',helper.name+' · '+(helper.pool?'Pay Address or wallet':'Wallet only'))
      const buttons=[...row.querySelectorAll('button')]
      buttons.forEach((button,j)=>{
        button.onclick=()=>{plan[i]=choices[j];paint(true)}
      })
      el('rows').append(row)
      return {buttons,mark:row.querySelector('strong')}
    })
    function paint(motion=false){
      const result=review(plan)
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
      root.dataset.solved=String(result.done)
      const count=(n,label)=>n+' '+label+(n===1?'':'s')
      el('score').textContent=count(result.inside,'transfer')+' · '+count(result.exits,'exit')
      el('message').textContent=result.message
      el('status').textContent=result.done?'Plan fits the brief':'Practice draft'
      rows.forEach(({buttons,mark},i)=>{
        buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(plan[i]===choices[j])))
        mark.textContent=result.rows[i]
        mark.dataset.operation=result.rows[i]
      })
      el('calls').textContent=result.rows.map((op,i)=>helpers[i].name+' · '+
        (op==='Transfer'?'AnomaAddress → createTransferResource':op==='Burn'?'EvmAddress → createBurnResource':
        op==='Held'?'Held → excluded':'Unconfirmed → excluded')).join('\n')
      if(motion&&!reduced&&el('result').animate){
        el('result').getAnimations().forEach(a=>a.cancel())
        el('result').animate([{transform:'translateY(3px)',opacity:.79},{transform:'none',opacity:1}],{duration:165,easing:'ease-out'})
      }
    }
    el('reset').onclick=()=>{plan.fill(null);el('trace').open=false;paint(true)}
    paint()
    root.hidden=false
    doc.querySelector('[data-link-rehearsal]').hidden=false
  }
  if(typeof module!=='undefined')module.exports={dispatch,review,helpers}
  else mount(document)
})()
