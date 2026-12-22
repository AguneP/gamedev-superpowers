// The tread bends before it slides. What it is bent by, in metres, is remembered from step to step, so a car that stands
// on a hill hangs on its tires instead of creeping, and nothing divides by the speed.
const LONG = 0.3; // metres a wheel rolls until the bend has settled
const ALONG = 0.1, ACROSS = 0.13; // slip at which a tire holds best
const LEFT = 0.76; // what is left of the grip when it slides

/** Force of one tire as [along, across]. roll and slide are the speed of the wheel over the ground, slip that of the tread along it. */
export function tireForce(wheel, roll, slide, slip, limit, dt) {
  const { bent } = wheel, fast = Math.max(Math.abs(roll), Math.abs(roll - slip));
  if (limit <= 0) {
    bent[0] = bent[1] = 0;
    return [0, 0];
  }
  const settle = 1 / (1 + fast / LONG * dt);
  let x = (bent[0] + slip * dt) * settle / (LONG * ALONG), y = (bent[1] + slide * dt) * settle / (LONG * ACROSS);
  const much = Math.hypot(x, y);
  if (much > 1) {
    x /= much;
    y /= much;
  }
  bent[0] = x * LONG * ALONG;
  bent[1] = y * LONG * ACROSS;
  const held = Math.min(1, much), over = Math.hypot(slip / ALONG, slide / ACROSS) / Math.max(fast, 0.5);
  wheel.slip = over;
  const grip = over <= 1 ? 1 : LEFT + (1 - LEFT) / (1 + ((over - 1) * 0.45) ** 2);
  const curve = limit * grip * (1.5 - 0.5 * held * held);
  let along = -curve * x, across = -curve * y;
  // Rubber damps itself. This matters only near standstill.
  const calm = limit * 1.6 / (1 + (fast * 0.8) ** 2);
  along -= calm * slip;
  across -= calm * slide;
  const total = Math.hypot(along, across), most = limit * grip;
  return total > most ? [along * most / total, across * most / total] : [along, across];
}
