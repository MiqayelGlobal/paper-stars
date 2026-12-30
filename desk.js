'use strict'
;(() => {
 const $=id=>document.getElementById(id)
 const {pair,example,verify}=window.AddressDesk
 const firstAnswers = new Map()
 const demos = [...document.querySelectorAll('[data-case]')]
 const a=example(0), options=[example(1),a.slice(0,-1)+(a.endsWith('b')?'c':'b'),a]
 let index=0
 function clear(){
   $('ref').value=$('dest').value=''
   $('verdict').hidden=true
   $('first').textContent=''
 }
 function mode(local){
   clear()
   $('practice').setAttribute('aria-pressed',String(!local))
   $('compare').setAttribute('aria-pressed',String(local))
   $('lesson').hidden=local
   $('local').hidden=!local
   if(local)$('ref').focus()
   else choose(index)
 }
 function choose(i){
   index=i
   demos.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
   for(const [id,v] of [['a',a],['b',options[i]]]){
     const status=$('v'+id),valid=verify(v)
     status.textContent=valid?'✓ Format passes':'× Format fails'
     status.classList.toggle('bad',!valid)
     $(id).textContent=v.slice(0,7)+' … '+v.slice(-9)
   }
   $('verdict').hidden=true
 }
 function show(type,decision){
   const [title,reason]={
     wallet:['Public wallet format','The destination looks like an EVM address, not an Anoma Pay Address. Stop and check the requested payment route.'],
     different:['Both pass. They differ.','A checksum can catch an accidental edit. A replacement can have its own valid checksum. Confirm the destination independently before proceeding.'],
     invalid:['Format check failed','Check both complete values for missing characters, typos or whitespace. Do not guess a correction.'],
     match:['Exact text match','The complete addresses match and both pass the format check. This does not prove identity or confirm that the address can receive funds.']
   }[type]
   $('out').textContent=title
   $('out').classList.toggle('red',type!=='match')
   $('reason').textContent=reason
   if(decision){
     const correct=decision===(type==='match'?'same':'stop')
     if(!firstAnswers.has(index))firstAnswers.set(index,correct)
     $('first').textContent='First choice '+(firstAnswers.get(index)?'correct':'incorrect')+' · Current choice '+(correct?'correct':'incorrect')
   }else $('first').textContent=''
   $('verdict').hidden=false
 }
 demos.forEach((b,i)=>b.onclick=()=>choose(i))
 for(const id of ['same','stop'])$(id).onclick=()=>show(pair(a,options[index]),id)
 $('practice').onclick=()=>mode(false)
 $('compare').onclick=()=>mode(true)
 $('clear').onclick=()=>{clear();$('ref').focus()}
 $('run').onclick=()=>show(pair($('ref').value,$('dest').value))
 for(const id of ['ref','dest'])$(id).oninput=()=>{$('verdict').hidden=true}
 window.addEventListener('pagehide',clear)
 window.addEventListener('pageshow',clear)
 choose(0)
})()
