export class Hud {
  constructor() {
    [this.lost, this.filter, this.line] = ['lost', 'filter', 'say'].map((id) => document.getElementById(id));
    this.say('It is warm in here.');
  }

  say(text) {
    this.line.textContent = text;
    this.line.style.opacity = 1;
    clearTimeout(this.fade);
    this.fade = setTimeout(() => { this.line.style.opacity = 0; }, 3500);
  }

  show(lost, filter) {
    this.lost.textContent = lost > 0.5 ? `${lost.toFixed(0)} ml` : '';
    this.filter.textContent = filter === 'none' ? '' : `${filter} filter`;
  }
}
