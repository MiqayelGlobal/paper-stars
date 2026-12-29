'use strict';

// The example has no accounts or changing balances. Each field is a statement
// about what a particular viewer knows, including separately labelled context.
const perspectives = {
  observer: {
    title: 'Chain observer',
    public: {
      fields: ['A-17', 'B-42', 'Paper stars', '24'],
      description: 'A public transfer exposes both addresses, the asset and amount. The labels stand for addresses. A real name would need a separate clue.'
    },
    shielded: {
      fields: [null, null, null, null],
      description: 'An observer sees contract activity. The chain leaves out both parties, the asset and the amount of this internal AnomaPay transfer.'
    }
  },
  sender: {
    title: 'Mira, the sender',
    public: {
      fields: ['Mira · A-17', 'Jo · B-42', 'Paper stars', '24'],
      description: 'Mira knows who supplied the destination in their poster brief. Anyone can see the two addresses and payment details on the public chain.'
    },
    shielded: {
      fields: ['Mira · self', 'Jo · brief', 'Paper stars', '24'],
      description: 'Mira knows the destination, asset and amount she chose. The poster brief tells her the recipient’s name. Shielding the transfer does not prove who controls the destination.'
    }
  },
  recipient: {
    title: 'Jo, the recipient',
    public: {
      fields: ['A-17', 'Jo · B-42', 'Paper stars', '24'],
      description: 'Jo can see the sending address and what arrived. The poster brief adds a name. An address by itself cannot establish that Mira sent the payment.'
    },
    shielded: {
      fields: ['Mira? · brief', 'Jo · self', 'Paper stars', '24'],
      description: 'Jo knows what arrived. Jo expects Mira because of their brief. This example makes no claim that the app reveals a sender’s name or address to a recipient.'
    }
  },
  prover: {
    title: 'Proving service',
    public: {
      fields: [],
      description: 'A direct public transfer in this example uses no AnomaPay service. Switch to AnomaPay to see what its proving service processes.'
    },
    shielded: {
      fields: ['Sender data', 'Recipient data', 'Paper stars', '24'],
      description: 'Anoma says its proving service temporarily sees data about both parties, asset and amount. Processing this information gives the operator no authority to spend.'
    }
  }
};

function project(route, viewer) {
  if (!Object.hasOwn(perspectives,viewer) || !['public','shielded'].includes(route)) {
    throw new RangeError('Unknown lesson perspective');
  }
  return {title: perspectives[viewer].title, ...perspectives[viewer][route]};
}

const quiz = [
  {
    prompt: 'Which detail can a chain observer see during the shielded transfer?',
    answers: ['The exact payment amount', 'Activity at the protocol contracts', 'Jo’s receiving address'],
    correct: 1,
    explanation: 'A shielded transfer still leaves public evidence of contract activity. Its parties, token and amount stay out of that public view.'
  },
  {
    prompt: 'Can anyone besides the two participants process the details?',
    answers: ['Yes, the proving service', 'Only people reading a public explorer', 'No, the participants alone'],
    correct: 0,
    explanation: 'The proving service temporarily receives information about both parties, the asset and amount. This differs from what a chain observer sees.'
  },
  {
    prompt: 'What changes when Jo withdraws to a public address?',
    answers: ['The whole poster brief becomes public', 'Every address stays hidden', 'The withdrawal address is visible on the chain'],
    correct: 2,
    explanation: 'The withdrawal address is visible. A deposit also reveals its public address. The internal transfer and the pool boundaries follow different rules.'
  }
];

function mount(doc) {
  const el = id => doc.getElementById(id);
  const setText = (id, value) => { el(id).textContent = value; };
  const pressed = (id, yes) => el(id).setAttribute('aria-pressed', yes);
  const bind = (id, fn) => el(id).addEventListener('click', fn);
  const routes = ['public','shielded'];
  const viewers = Object.keys(perspectives);
  let route = 'shielded', viewer = 'observer', posted = false;
  const paint = () => {
    routes.forEach(id => pressed(id, route === id));
    viewers.forEach(id => pressed(id, viewer === id));
    const statement = project(route, viewer);
    el('receipt').dataset.route = route;
    setText('who', statement.title);
    setText('scope', route === 'public' ? 'Public transfer' : 'AnomaPay · internal');
    setText('description', statement.description);
    el('fields').hidden = !statement.fields.length;
    el('unused').hidden = !!statement.fields.length;
    for (let i=0; i<4; i++) {
      const value=statement.fields[i];
      setText('field'+i, value ?? 'Hidden');
      el('field'+i).dataset.hidden = String(value == null);
    }
    const card=el('receipt');
    if (card.animate && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      card.getAnimations().forEach(animation => animation.cancel());
      card.animate([{transform:'translateY(4px) rotate(-.45deg)'},{transform:'none'}],
        {duration:230, easing:'cubic-bezier(.2,.8,.2,1)'});
    }
  };
  routes.forEach(id => bind(id, () => { if(route !== id) { route=id; paint(); } }));
  viewers.forEach(id => bind(id, () => { if(viewer !== id) { viewer=id; paint(); } }));
  bind('togglePost', () => {
    posted = !posted;
    el('togglePost').setAttribute('aria-expanded', posted);
    el('post').hidden = !posted;
    setText('postAction', posted ? 'Hide the fictional post' : 'Show a fictional public post');
  });
  paint();

  let step = 0, solved = false;
  const choices = [0,1,2];
  const prepare = () => {
    solved = false;
    setText('position', 'Question ' + (step+1) + ' of ' + quiz.length);
    setText('prompt', quiz[step].prompt);
    setText('feedback', 'Select one answer. You can try again.');
    setText('next', step === quiz.length-1 ? 'See the checklist' : 'Next question');
    el('next').disabled = true;
    choices.forEach(index => {
      const id='choice'+index;
      setText(id,quiz[step].answers[index]);
      el(id).dataset.state = 'ready';
      el(id).setAttribute('aria-disabled',false);
    });
  };
  choices.forEach(index => bind('choice'+index, () => {
    if (solved) return;
    const item = quiz[step];
    solved = index === item.correct;
    choices.forEach(value => {
      el('choice'+value).dataset.state = value === index ? (solved ? 'right' : 'wrong') : 'ready';
      el('choice'+value).setAttribute('aria-disabled', solved);
    });
    setText('feedback', solved ? 'Correct. ' + item.explanation : 'Try again. ' + item.explanation);
    el('next').disabled = !solved;
  }));
  bind('next', () => {
    if (!solved) return;
    if (step === quiz.length - 1) {
      el('exercise').hidden = true;
      el('summary').hidden = false;
      el('finish').focus();
    } else {
      step++;
      prepare();
      el('prompt').focus();
    }
  });
  bind('again', () => {
    step=0;
    el('summary').hidden=true;
    el('exercise').hidden=false;
    prepare();
    el('prompt').focus();
  });
  prepare();
}

if (typeof module !== 'undefined') module.exports = {project, quiz, mount};
else mount(document);
