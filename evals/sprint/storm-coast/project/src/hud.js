const at = (id) => document.getElementById(id);

export class Hud {
  show(boat, mines, data, over) {
    at('mines').innerHTML = `Mines left <b>${mines.length}</b>`;
    at('hull').innerHTML = `Hull <b>${Math.round(boat.hull)}%</b> &nbsp; Wind <b>${data.wind.speed} m/s</b>`;
    at('say').textContent = over;
  }
}
