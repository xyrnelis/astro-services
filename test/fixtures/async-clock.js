export function asyncClock() {
  let time = 0;
  let sequence = 0;
  const timers = new Map();
  const delays = [];
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const dependencies = {
    now: () => time,
    wallNow: () => Date.UTC(2026, 11, 13) + time,
    random: () => 0,
    setTimer(callback, delay) {
      const id = ++sequence;
      delays.push(delay);
      timers.set(id, { callback, at: time + delay });
      return id;
    },
    clearTimer: id => timers.delete(id),
  };
  async function advance(duration) {
    const target = time + duration;
    while (true) {
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > target) break;
      time = Math.max(time, next[1].at);
      timers.delete(next[0]);
      next[1].callback();
      await settle();
    }
    time = target;
    await settle();
  }
  return { dependencies, advance, settle, delays, pending: () => timers.size,
    jump: duration => { time += duration; } };
}
