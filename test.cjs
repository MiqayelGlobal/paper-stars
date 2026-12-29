const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const { project, quiz, mount } = require('./lesson.js');

test('public ledger and shielded ledger differ on four fields, never on whether activity exists', () => {
  const publicView = project('public', 'observer');
  const shielded = project('shielded', 'observer');
  assert.deepEqual(publicView.fields, ['A-17', 'B-42', 'Paper stars', '24']);
  assert.ok(!JSON.stringify(publicView.fields).match(/Mira|Jo/));
  assert.deepEqual(shielded.fields, [null, null, null, null]);
  assert.match(shielded.description, /contract/i);
});

test('participants see their own context, proving service sees details, never invented extra evidence', () => {
  assert.match(project('shielded','sender').fields[1], /Jo/);
  assert.match(project('shielded','recipient').fields[0], /brief/i);
  for (const actor of ['sender','recipient','prover']) {
    const result = project('shielded',actor);
    assert.deepEqual(result.fields.slice(2), ['Paper stars','24']);
    assert.ok(result.fields.every(Boolean));
  }
  assert.equal(project('public','prover').fields.length, 0);
  assert.match(project('shielded','prover').description, /temporar/i);
  assert.throws(() => project('guess', 'sender'));
  assert.throws(() => project('shielded', 'unknown'));
});

test('each question has exactly one reachable answer with a rationale', () => {
  assert.equal(quiz.length,3);
  for (const row of quiz) {
    assert.ok(row.answers[row.correct]);
    assert.equal(row.answers.length, new Set(row.answers).size);
    assert.ok(row.explanation.length > 35);
  }
});

// A narrow DOM stand-in exercises the actual handlers against the shipped markup.
// Browser layout, assistive technology and real pointer interaction require a browser.
function harness() {
  const html = read('index.html');
  const ids = {};
  for (const match of html.matchAll(/<([a-z0-9]+)\b([^>]*?)\bid="([a-zA-Z0-9-]+)"([^>]*)>/g)) {
    const [,tag,before,id,after] = match;
    assert.ok(!ids[id], 'Duplicate ID ' + id);
    const attrs = before+after;
    ids[id] = {
      id, tag, textContent: '', hidden: /\bhidden\b/.test(attrs), disabled: false, dataset: {},
      handlers: {}, attributes: {}, addEventListener(kind, fn){this.handlers[kind] = fn},
      getAttribute(k){return this.attributes[k]},
      setAttribute(k,v){this.attributes[k] = String(v)},
      click(){if(!this.disabled) this.handlers.click({currentTarget:this})},
      focus(){this.focused=true}, scrollIntoView(){this.scrolled=true}
    };
  }
  const document = {getElementById(id){assert.ok(ids[id], 'No node ' + id);return ids[id]}};
  mount(document);
  return ids;
}

test('check all eight perspectives, repeat clicks, and the reversible fictional note', () => {
  const ui = harness();
  for (const route of ['public','shielded']) {
    for (const actor of ['observer','sender','recipient','prover']) {
      ui[route].click();
      ui[actor].click();
      ui[actor].click();
      assert.equal(ui[route].attributes['aria-pressed'],'true');
      assert.equal(ui[actor].attributes['aria-pressed'],'true');
      const outcome = project(route,actor);
      assert.equal(ui.fields.hidden, !outcome.fields.length);
      assert.equal(ui.description.textContent, outcome.description);
      for (const [index,field] of outcome.fields.entries()) {
        assert.equal(ui['field'+index].textContent,field || 'Hidden');
      }
    }
  }
  ui.observer.click();
  assert.equal(ui.post.hidden,true);
  ui.togglePost.click();
  assert.equal(ui.post.hidden,false);
  assert.equal(ui.field3.textContent,'Hidden');
  ui.togglePost.click();
  assert.equal(ui.post.hidden,true);
});

test('quiz distinguishes first attempts from corrections, completes and resets', () => {
  const ui = harness();
  for (const [index, item] of quiz.entries()) {
    assert.equal(ui.prompt.textContent,item.prompt);
    assert.equal(ui.next.disabled, true);
    ui['choice'+((item.correct+1)%3)].click();
    assert.match(ui.feedback.textContent,/try again/i);
    assert.equal(ui.next.disabled, true);
    ui['choice'+item.correct].click();
    assert.equal(ui.next.disabled,false);
    assert.match(ui.feedback.textContent,/correct/i);
    ui.next.click();
  }
  assert.equal(ui.summary.hidden,false);
  assert.equal(ui.exercise.hidden,true);
  ui.again.click();
  assert.equal(ui.summary.hidden,true);
  assert.equal(ui.exercise.hidden,false);
  assert.equal(ui.prompt.textContent, quiz[0].prompt);
  assert.equal(ui.next.disabled,true);
});

test('lesson has no remote assets, network APIs, wallet or storage calls', () => {
  const html=read('index.html'), css=read('style.css'), script=read('lesson.js');
  assert.match(html, /connect-src 'none'/);
  assert.doesNotMatch(html, /<(?:iframe|form|input)|src="https?:|<link[^>]+href="https?:/i);
  assert.doesNotMatch(css,/url\s*\(|@import/i);
  assert.doesNotMatch(script,/\b(?:fetch|XMLHttpRequest|WebSocket|ethereum|localStorage|sessionStorage|eval|innerHTML|sendBeacon)\b/);
  for(const ref of ['anoma-pay-introduction', 'anoma-pay-privacy-guarantees', 'anoma-pay-trust-model']){
    assert.ok(html.includes('https://docs.anoma.net/'+ref));
  }
  assert.match(css,/prefers-reduced-motion/);
  assert.match(html,/aria-live="polite"/);
  const ui=harness();
  for(const element of Object.values(ui).filter(el => el.tag==='button')) {
    assert.equal(typeof element.handlers.click, 'function', 'Unbound control '+element.id);
  }
});
