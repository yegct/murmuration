// window.murmuration (DESIGN.md): the live stats object, kept current from
// what the simulation tick already accumulates -- no extra pass. main.js calls
// update() after every advanceSim (so probes see fresh values even before the
// next rendered frame) and every rendered frame; noteRender() feeds the fps
// EMA from the real frame time (under harness=1 it reflects render cost).

export function createStats(flock, hawk) {
  const stats = {
    fps: 60,
    count: flock.count,
    meanSpeed: flock.meanSpeed,
    polarization: flock.polarization,
    spread: flock.spread,
    hawkState: hawk.state,
    catches: hawk.catches,
  };
  window.murmuration = stats;

  let emaMs = 1000 / 60;

  return {
    stats,
    noteRender(realDtSeconds) {
      const ms = realDtSeconds * 1000;
      if (ms > 0 && ms < 1000) emaMs += (ms - emaMs) * 0.08;
      stats.fps = 1000 / emaMs;
    },
    update() {
      stats.count = flock.count;
      stats.meanSpeed = flock.meanSpeed;
      stats.polarization = flock.polarization;
      stats.spread = flock.spread;
      stats.hawkState = hawk.state;
      stats.catches = hawk.catches;
    },
  };
}