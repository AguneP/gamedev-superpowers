export class Hud {
  constructor() {
    [this.fuel, this.far, this.say] = ['fuel', 'far', 'say'].map((id) => document.getElementById(id));
  }

  show(ship, data, over) {
    this.fuel.innerHTML = `Fuel <b>${ship.fuel.toFixed(0)}</b>`;
    const [x, y, z] = data.station.position, away = Math.hypot(ship.position.x - x, ship.position.y - y, ship.position.z - z);
    this.far.innerHTML = `Station <b>${away.toFixed(0)}</b>`;
    this.say.textContent = over && `${over} Press R.`;
  }
}
