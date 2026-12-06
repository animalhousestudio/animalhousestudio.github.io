const hints = {
  keyboard: [
    'Tieni premuto il tasto destro e muovi il mouse per guardarti intorno',
    'Cammina con WASD o con le frecce',
    'Tieni premuto Maiusc mentre cammini per correre',
  ],
  touch: [
    'Trascina il dito sulla destra dello schermo per guardarti intorno',
    'Trascina il joystick per camminare',
    'Spingi il joystick fino al bordo per correre',
  ],
  gamepad: [
    'Guardati intorno con la levetta destra',
    'Cammina con la levetta sinistra',
    'Tieni premuto R1 mentre cammini per correre',
  ],
};

const stepSeconds = 3.5;

// Only a landing starts the sequence. Direct review views and booth returns
// are already playable, and held input stays live across each unlock.
export function createMovementIntro() {
  let step = 3;
  let elapsed = 0;
  return {
    start() { step = 0; elapsed = 0; },
    get canWalk() { return step >= 1; },
    get canRun() { return step >= 2; },
    advance(dt) {
      if (step === 3) return;
      elapsed += dt;
      if (elapsed >= stepSeconds) {
        elapsed -= stepSeconds;
        step++;
      }
    },
    hint(mode) { return hints[mode][step] ?? ''; },
  };
}

export function createExplorationHud(root) {
  const dot = document.createElement('span');
  dot.className = 'aim-dot';
  dot.setAttribute('aria-hidden','true');
  const hint = document.createElement('div');
  hint.className = 'movement-hint';
  hint.setAttribute('role','status');
  const button = document.createElement('button');
  button.className = 'wip-toggle objectives-toggle';
  button.textContent = '!';
  button.setAttribute('aria-label','Obiettivi');
  const list = document.createElement('ul');
  list.className = 'objective-list';
  list.id = 'objectives';
  list.popover = 'auto';
  list.setAttribute('aria-label','Obiettivi');
  button.popoverTargetElement = list;
  for (const [i,text] of ['atterra', 'scopri che sta succedendo', 'entra nella casa'].entries()) {
    const item = document.createElement('li');
    item.textContent = text;
    if (i===0) { item.className='complete'; item.setAttribute('aria-label','atterra, completato'); }
    list.append(item);
  }
  dot.hidden = button.hidden = hint.hidden = true;
  root.append(dot,hint,button,list);
  const movement = createMovementIntro();
  return {
    movement,
    update(dt, playing, landed, mode) {
      button.hidden = !landed;
      if (!landed && list.matches(':popover-open')) list.hidePopover();
      const active = playing && !list.matches(':popover-open');
      dot.hidden = !active;
      if (active) movement.advance(dt);
      const text = active ? movement.hint(mode) : '';
      if (hint.textContent !== text) hint.textContent = text;
      hint.hidden = !text;
    },
  };
}
