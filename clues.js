'use strict'

;(function(){
  const sdk = typeof module !== 'undefined' ? require('./sdk-display.js') : window.paperDisplay
  const jobs = [
    ['A','Tue','Moon','24.5600001'], ['B','Wed','Leaf','24.5600004'],
    ['C','Tue','Sun','12.7500002'],  ['D','Thu','Moon','12.7500003'],
    ['E','Wed','Sun','0.00000014'], ['F','Thu','Leaf','0.00000019']
  ].map(([id,day,design,raw])=>({
    id,day,design,raw,price:sdk.formatTokenAmount(raw,{symbol:'star'})
  }))
  const rounds = [
    {order:0,need:2,task:'The courier needs the day. Leave at least two possible orders.',
     why:'Two prices round to the same label. Only one order has both that price label and that day.'},
    {order:4,need:4,task:'The gallery needs the design. Leave at least two possible orders.',
     why:'The first nonzero digit after the point is in seventh place. The SDK keeps every digit.'}
  ]
  const fields=['price','day','design']
  function matching(index,mask){
    if(!Number.isInteger(index)||!jobs[index]||!Number.isInteger(mask)||mask<0||mask>7)
      throw Error('Unknown order or clue')
    return jobs.filter(job=>fields.every((name,i)=>!(mask & (1<<i))||job[name]===jobs[index][name])).map(job=>job.id)
  }
  const start=()=>({phase:'predict',index:0,mask:1,guesses:[]})
  function review(s){
    if(s.phase==='done'){
      const answers=rounds.map(r=>matching(r.order,1).length)
      return {answers,correct:answers.filter((n,i)=>n===s.guesses[i]).length}
    }
    if(s.phase==='explore'){
      const current=matching(s.order,s.mask)
      const first=s.pinned?matching(s.order,s.pinned):null
      const matches=first?current.filter(id=>first.includes(id)):current
      const combinedOnly=Boolean(first&&first.length>1&&current.length>1&&matches.length===1)
      return {job:jobs[s.order],first,current,matches,combinedOnly}
    }
    const round=rounds[s.index]
    const matches=s.phase==='edit'?matching(round.order,s.mask):null
    const hasRequired=Boolean(s.mask & round.need)
    return {round,job:jobs[round.order],matches,hasRequired,ready:hasRequired&&matches?.length>=2}
  }
  function step(s,action,value){
    if(action==='restart')return start()
    if(s.phase==='predict'&&action==='guess'&&[1,2,3].includes(value))
      return {...s,phase:'edit',guesses:[...s.guesses,value]}
    if(s.phase==='done'&&action==='explore')return {...s,phase:'explore',order:0,mask:1,raw:false}
    if(s.phase==='explore'){
      if(action==='pin'&&!s.pinned&&s.mask)return {...s,pinned:s.mask,mask:0}
      if(action==='unpin'&&s.pinned)return {...s,pinned:0}
      if(action==='order'&&!s.pinned&&Number.isInteger(value)&&jobs[value])return {...s,order:value}
      if(action==='next')return {...s,phase:'done',pinned:0}
    }
    if(s.phase==='edit'||s.phase==='explore'){
      if(action==='compare')return {...s,raw:!s.raw}
      if(action==='toggle'&&[1,2,4].includes(value))return {...s,mask:s.mask^value}
      if(action==='next'&&review(s).ready)return s.index+1===rounds.length?
        {...s,phase:'done'}:{...start(),index:s.index+1,guesses:s.guesses}
    }
    throw Error('Unavailable step')
  }

  function mount(doc){
    const by=id=>doc.getElementById('clue-'+id)
    const root=doc.getElementById('clues')
    const title=by('title')
    const buttons=[...root.querySelectorAll('button')]
    const showGuess=g=>g===3?'3+':String(g)
    const switches=buttons.filter(b=>b.dataset.act==='toggle')
    const pin=root.querySelector('[data-act="pin"]')
    const unpin=root.querySelector('[data-act="unpin"]')
    const compare=root.querySelector('[data-act="compare"]')
    const next=root.querySelector('[data-act="next"]')
    const tickets=jobs.map(job=>{
      const row=by('ticket').content.firstElementChild.cloneNode(true)
      row.querySelector('b').textContent=job.id
      row.querySelector('use').setAttribute('href','#print-'+job.design)
      row.querySelector('.proof-design').textContent=job.design
      row.querySelector('.proof-day').textContent=job.day
      row.querySelector('.proof-price').textContent=job.raw
      by('roll').append(row)
      return row
    })
    let s=start()
    const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
    function paint(){
      const r=review(s),explore=s.phase==='explore',editing=explore||s.phase==='edit',done=s.phase==='done'
      root.dataset.phase=s.phase
      const pinned=explore&&Boolean(s.pinned)
      by('pair').hidden=!explore
      by('saved').hidden=!pinned
      pin.hidden=!explore||pinned
      pin.disabled=!s.mask
      unpin.hidden=!pinned
      by('joined').hidden=!pinned
      by('joined').textContent=by('note').textContent=''
      if(pinned){
        const notes=fields.filter((_,i)=>s.pinned & (1<<i)).map(k=>r.job[k]).join(' · ')
        by('note').textContent=notes
        by('joined').textContent='First note · '+r.first.join(', ')+'   /   Second · '+r.current.join(', ')
      }
      by('editor').hidden=done
      by('ledger').hidden=done
      by('recap').hidden=!done
      by('step').textContent=pinned?'Order '+r.job.id+' · Note 2':explore?'All six orders':done?'First guesses':'Draft '+(s.index+1)+' of 2'
      title.textContent=pinned?'Two notes, one order?':explore?'Test a clue':done?r.correct+' of 2 predicted':editing?'Edit the draft':'How many match?'
      if(!editing)for(const name of ['answer','why','count','hint'])by(name).textContent=''
      if(done){
        by('scores').textContent=s.guesses.map((g,i)=>'Draft '+(i+1)+' · You chose '+showGuess(g)+' · Actual '+r.answers[i]).join('\n')
        return
      }
      by('scores').textContent=''
      by('orders').hidden=!explore||pinned
      if(explore)for(const button of by('orders').children){
        button.setAttribute('aria-pressed',String(Number(button.dataset.value)===s.order))
      }
      by('predict').hidden=editing
      by('edit').hidden=!editing
      by('label').textContent=r.job.price
      by('rule').textContent=s.index?'Watch the seventh decimal place. The SDK can keep more than six digits.':'The SDK usually rounds to six decimal places. Check the seventh digit.'
      by('task').textContent=pinned?'A teammate knows both notes concern the same order. Which rows still fit both?':explore?'Show a clue, then pin it. Can two separate notes reveal more together?':editing?r.round.task:'How many orders would show this price? Compare the raw prices on the order sheet.'
      by('price-heading').textContent=editing&&!s.raw?'SDK price':'Raw price'
      compare.hidden=!editing
      compare.textContent=s.raw?'Show SDK prices':'Show raw prices'
      tickets.forEach((row,i)=>{
        const fits=editing&&r.matches.includes(jobs[i].id)
        row.dataset.fit=editing?String(fits):''
        row.querySelector('.proof-mark').textContent=editing?(fits?'✓':'–'):''
        row.querySelector('.proof-price').textContent=editing&&!s.raw?jobs[i].price.split(' ')[0]:jobs[i].raw
      })
      if(editing){
        const count=matching(explore?s.order:r.round.order,1).length
        by('answer').textContent=explore?'Order '+r.job.id+' · '+r.job.raw+' → '+r.job.price:'Price alone · You chose '+showGuess(s.guesses[s.index])+' · Actual '+count
        by('why').textContent=explore?(count===1?'Only this order shows that price.':'Two raw prices share this display label.') :r.round.why
        switches.forEach((button,i)=>{
          const on=Boolean(s.mask & (1<<i))
          button.setAttribute('aria-pressed',String(on))
          button.querySelector('b').textContent=r.job[fields[i]]
          button.querySelector('span').textContent=on?'Shown':'Hidden'
        })
        const n=r.matches.length
        by('count').textContent=(pinned?'Together · ':'')+n+' of 6 '+(n===1?'fits':'fit')+' · '+r.matches.join(', ')
        by('hint').textContent=pinned?(
          r.first.length===1?'The first note already singles out this order. Change that note before sharing anything else.':
          r.combinedOnly?'Each note fits several orders. Together they point to just one. Hide the new detail and watch the choices return.':
          r.current.length===1?'The second note singles out this order even without the first. Try hiding one clue.':
          !s.mask?'Now show a different clue. Try the day if you pinned the price.':
          'Several orders still fit both notes. Other information could narrow the list.'):explore?(n===6?'No clues shown. Every row still fits.':n===1?'A single match on this sheet cannot prove a payment.':'Try combining two clues to narrow the set.'):r.ready?'Brief met. Other clues could still narrow it down.':
          n===1?'One order stands out. Hide a detail to widen the set.':
          'Add the '+(r.round.need===2?'day':'design')+' to meet the brief.'
        next.disabled=!explore&&!r.ready
        next.textContent=explore?'Back to first guesses':s.index===0?'Try a tiny price →':'See first guesses →'
      }
    }
    for(const button of buttons)button.addEventListener('click',()=>{
      const phase=s.phase
      s=step(s,button.dataset.act,Number(button.dataset.value))
      paint()
      if(phase===s.phase&&button.dataset.act!=='compare'&&!reduced()){
        const count=by('count')
        count.getAnimations().forEach(animation=>animation.cancel())
        count.animate([{opacity:.68,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:155,easing:'ease-out'})
      }
      if(button.dataset.act==='pin'||button.dataset.act==='unpin'){
        const focus=button.dataset.act==='pin'?unpin:pin
        if(focus.disabled)title.focus({preventScroll:true})
        else focus.focus({preventScroll:true})
      }
      if(phase!==s.phase){
        title.focus({preventScroll:true})
        const frame=by('work').getBoundingClientRect()
        if(frame.top<0||frame.top>innerHeight*.38)
          by('work').scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'})
      }
    })
    paint()
    root.hidden=false
    by('link').hidden=false
    by('jump').hidden=false
  }
  if(typeof module!=='undefined')module.exports={jobs,rounds,matching,start,step,review}
  else mount(document)
})()
