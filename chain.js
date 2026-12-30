'use strict';
(() => {
  const cases = [
    {
      hash: '0x2feaf2f0a8e77b6b82b8b7e7a9fd3d8f58d4d3382d34749c2a892c3047068bd0', block: 141998964, log: 1031, usdt: '2.017838',
      question: 'Which caption can you print?',
      choices: ['A customer paid this exact invoice.', 'This much USDT entered the pool.', 'No amount is public.'],
      answer: 1,
      why: 'Anoma Explorer lists a deposit with an amount and address. The deposit alone cannot establish the purpose or price of a later payment.'
    },
    {
      hash: '0x0e12fd61a9328914b1639ae6dd7a62e3d052917b9496ec77246fcb5280484848', block: 142012273, log: 984, usdt: null,
      question: 'Can you put a zero on the receipt?',
      choices: ['Yes, the payment was free.', 'Yes, zero tokens exist in the pool.', 'No, the amount is unknown here.'],
      answer: 2,
      why: 'A missing token transfer log does not give you a price. AnomaPay can keep the amount of an internal payment hidden. This record alone cannot tell you whether a purchase took place.'
    },
    {
      hash: '0x79385c62cbe04e6d722fae0d48f439e225ce64cb6d98493e899ae388561dfe11', block: 142012152, log: 432, usdt: null,
      question: 'Same contract as the last record. Same customer?',
      choices: ['There is too little evidence to tell.', 'Yes, the contract identifies the buyer.', 'No, each block has its own buyer.'],
      answer: 0,
      why: 'Many people can use the same contract. A contract address identifies the software called. You would need independent evidence to connect these records to a customer.'
    }
  ]
  const links = c => ['https://explorer.anoma.net/transactions/56_'+c.hash+'_'+c.log,
    'https://bscscan.com/tx/'+c.hash]
  const start = () => ({first: [], solved: 0})
  function choose(state, index, option) {
    const item = cases[index]
    if (!item || index !== state.solved || !Number.isInteger(option) ||
        option < 0 || option >= item.choices.length) return null
    state.first[index] ??= option
    if (item.answer !== option) return false
    state.solved++
    return true
  }
  const summary = state => ({
    correct: state.first.filter((answer,i) => cases[i].answer === answer).length,
    attempted: state.first.length
  })
  if (typeof module !== 'undefined') {
    module.exports = {cases, links, start, choose, summary}
    return
  }

  const el = id => document.getElementById('chain-'+id)
  const options = [...el('answers').querySelectorAll('button')]
  for (const [control,label] of [['reset','Reset ↺'],['next','Next exhibit →'],['report','Save first answers (.txt)']]) {
    const b = document.createElement('button')
    b.id = 'chain-'+control
    b.type = 'button'
    b.textContent = label
    if (control !== 'reset') b.className = 'solid'
    el(control+'-slot').replaceWith(b)
  }
  let state = start()
  function score() {
    const s = summary(state)
    el('score').textContent = s.attempted ? s.correct+' / '+s.attempted+' correct on first try' : 'First tries stay on this page'
  }
  function show(i) {
    const c = cases[i]
    el('number').textContent = 'Exhibit '+(i+1)+' / 3'
    el('block').textContent = c.block.toLocaleString('en-US')
    el('log').textContent = c.log
    el('amount').textContent = c.usdt ? c.usdt+' USDT' : 'No transfer log'
    el('movement').textContent = c.usdt ? 'Deposit' : 'None listed'
    el('prompt').textContent = c.question
    const [anoma, bsc] = links(c)
    el('source').href = anoma
    el('scan').href = bsc
    el('note').textContent = ''
    el('next').hidden = el('report').hidden = true
    options.forEach((b,j) => {
      b.textContent = c.choices[j]
      b.disabled = false
      b.removeAttribute('data-mark')
      b.onclick = () => {
        const right = choose(state,i,j)
        if (right === null) return
        b.dataset.mark = right ? 'yes' : 'no'
        b.textContent = (right ? '✓ ' : '× ')+c.choices[j]
        score()
        el('note').textContent = (right ? 'Correct. ' : 'Try again. ')+c.why
        if (!right) return
        options.forEach(button => {button.disabled = true})
        if (state.solved < cases.length) {
          el('next').hidden = false
          el('next').focus({preventScroll:true})
        } else {
          el('report').hidden = false
          el('report').focus({preventScroll:true})
        }
      }
    })
    score()
  }
  el('next').onclick = () => {show(state.solved); el('prompt').focus()}
  el('reset').onclick = () => {state = start(); show(0); el('prompt').focus()}
  el('report').onclick = () => {
    const rows = cases.map((c,i) => [c.question,'First choice — '+c.choices[state.first[i]],
      'Checked answer — '+c.choices[c.answer],...links(c)].join('\n'))
    const body = ['Paper Stars · BNB Chain · self-check',el('score').textContent,
      'Local exercise. No identity or independent validation.',...rows].join('\n\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}))
    a.download = 'paper-stars-self-check.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href),30000)
  }
  show(0)
  document.getElementById('chain').hidden = false
  el('jump').hidden = false
})()
