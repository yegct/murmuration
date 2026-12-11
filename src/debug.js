import GUI from 'three/addons/libs/lil-gui.module.min.js';

// The debug panel (t008): a lil-gui panel, hidden by default, toggled with
// the D key or ?debug=1, so clean screenshots stay clean.
//
// - Readouts (FPS, live starling count, hawk catches) are disabled
//   controllers bound to window.murmuration itself, so they track the stats
//   object directly; the render loop refreshes their display each frame.
// - Sliders write the shared params object, which the simulation reads every
//   tick, so every change applies live. The count slider resizes the live
//   mesh: flock.setCount changes the live number and birds.refresh() sets
//   mesh.count to match on the next frame.
// - The "release hawk" button runs the same path as the patrol timer
//   (hawk.release()), starting an attack immediately.
//
// Parameters that the simulation captures once at creation (the tuning gains,
// the hash cell size, the patrol angular rate) are deliberately not exposed:
// a live slider over them would do nothing.

export function createDebugPanel({ params, stats, flock, hawk, showOnLoad = false }) {
  const gui = new GUI({ title: 'Murmuration' });

  // ---- readouts -------------------------------------------------------------

  const readouts = [];
  function readout(prop, label, decimals) {
    const c = gui.add(stats, prop).name(label);
    if (decimals !== undefined) c.decimals(decimals);
    c.disable(); // a readout, not an input
    readouts.push(c);
    return c;
  }
  readout('fps', 'FPS', 0);
  readout('count', 'Starlings', 0);
  readout('catches', 'Hawk catches', 0);

  // ---- starling count ---------------------------------------------------------

  const countSlider = gui
    .add(params, 'birds', 1000, 6000)
    .step(1)
    .name('Starling count')
    .onChange((v) => flock.setCount(v));

  // Programmatic resize (window.__demo.setCount): same path as the slider,
  // without looping back through its onChange.
  function setCount(n) {
    const v = Math.min(6000, Math.max(1000, Math.round(n)));
    params.birds = v;
    flock.setCount(v);
    countSlider.updateDisplay();
  }

  // ---- rule parameters ----------------------------------------------------------
  // The seven rule weights plus the radii, bounds and constraint values the
  // simulation reads live every tick.

  gui.add(params, 'wSeparation', 0, 4, 0.01).name('Separation weight');
  gui.add(params, 'sepRadius', 0.2, 5, 0.05).name('Separation radius');
  gui.add(params, 'wAlignment', 0, 3, 0.01).name('Alignment weight');
  gui.add(params, 'wCohesion', 0, 3, 0.01).name('Cohesion weight');
  gui.add(params, 'wRoost', 0, 1, 0.01).name('Roost pull');
  gui.add(params, 'wObstacle', 0, 12, 0.1).name('Obstacle weight');
  gui.add(params, 'obstacleLookahead', 2, 40, 1).name('Obstacle lookahead');
  gui.add(params, 'wPanic', 0, 15, 0.1).name('Panic weight');
  gui.add(params, 'panicRadius', 5, 90, 1).name('Panic radius');
  gui.add(params, 'altMin', 0, 30, 1).name('Altitude min');
  gui.add(params, 'altMax', 40, 120, 1).name('Altitude max');
  gui.add(params, 'edgeMargin', 0, 80, 1).name('Edge margin');
  gui.add(params, 'speedMin', 4, 14, 0.1).name('Speed min');
  gui.add(params, 'speedMax', 12, 30, 0.1).name('Speed max');
  gui.add(params, 'cruiseSpeed', 6, 18, 0.1).name('Cruise speed');
  gui.add(params, 'fleeSpeedBoost', 1, 2, 0.01).name('Flee speed boost');
  gui.add(params, 'maxTurnRate', 0.5, 6, 0.05).name('Max turn rate');
  gui.add(params, 'maxAccel', 10, 200, 1).name('Max acceleration');

  // ---- hawk ---------------------------------------------------------------------

  const hawkAtk = params.hawk.attack;
  gui.add(hawkAtk, 'stalkSpeed', 4, 30, 0.5).name('Hawk stalk speed');
  gui.add(hawkAtk, 'stoopSpeed', 10, 40, 0.5).name('Hawk stoop speed');
  gui.add(hawkAtk, 'turnRate', 0.3, 4, 0.05).name('Hawk turn rate');

  const actions = { releaseHawk: () => hawk.release() };
  gui.add(actions, 'releaseHawk').name('Release hawk');

  // ---- visibility -----------------------------------------------------------------

  function setVisible(visible) {
    if (visible) gui.show();
    else gui.hide();
  }

  // D toggles the panel. Repeats are ignored (holding the key must not
  // flicker it), and key presses typed into a panel input do not toggle.
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyD' || event.repeat) return;
    const t = event.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    setVisible(gui.domElement.style.display === 'none');
  });

  setVisible(showOnLoad);

  return {
    gui,
    setCount,
    updateReadouts() {
      for (const c of readouts) c.updateDisplay();
    },
  };
}