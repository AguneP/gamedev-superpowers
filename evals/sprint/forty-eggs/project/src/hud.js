const at = (id) => document.getElementById(id);

export class Hud {
  show(car, eggs, place, time, left, over) {
    at('eggs').innerHTML = `Eggs <b>${eggs}</b>`;
    at('dash').innerHTML = `<b>${Math.round(car.velocity.length() * 3.6)}</b> km/h<br>${car.gear < 0 ? 'R' : car.gear} &middot; ${Math.round(car.rpm / 50) * 50} rpm`;
    const rest = Math.max(0, Math.ceil(place.ferry - time));
    at('ferry').innerHTML = place.goal ? `Ferry leaves in <b>${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}</b><br>${Math.max(0, Math.round(left))} m to the harbor` : place.name;
    at('say').textContent = over;
  }
}
