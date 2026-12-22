/** The heartbeat in the wall: two dull thumps a beat. Browsers allow sound after the first click. */
export class Sound {
  start() { this.context ||= new AudioContext(); }

  beat() {
    if (!this.context) return;
    for (const [after, pitch, loud] of [[0, 52, 0.5], [0.3, 66, 0.28]]) {
      const now = this.context.currentTime + after, tone = this.context.createOscillator(), volume = this.context.createGain();
      tone.frequency.setValueAtTime(pitch, now);
      tone.frequency.exponentialRampToValueAtTime(pitch * 0.6, now + 0.16);
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(loud, now + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      tone.connect(volume).connect(this.context.destination);
      tone.start(now);
      tone.stop(now + 0.25);
    }
  }
}
