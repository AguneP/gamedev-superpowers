export class Hud {
  constructor() {
    [this.fuel, this.far, this.say, this.clocks] = ['fuel', 'far', 'say', 'clocks'].map((id) => document.getElementById(id));
  }

  show(ship, data, over, clocks) {
    this.fuel.innerHTML = `Fuel <b>${ship.fuel.toFixed(0)}</b>`;
    const [x, y, z] = data.station.position, away = Math.hypot(ship.position.x - x, ship.position.y - y, ship.position.z - z);
    this.far.innerHTML = `Station <b>${away.toFixed(0)}</b>`;
    const read = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
    this.clocks.innerHTML = `On board <b>${read(clocks.ship)}</b><br>Station <b>${read(clocks.station)}</b>`;
    this.say.textContent = over && `${over} Press R.`;
  }
}
