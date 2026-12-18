export function sound(toggle: HTMLButtonElement) {
  let audio: AudioContext | undefined;
  let enabled = false;
  const chime = (grade: number, combo: number) => {
    if (!enabled || !audio) return;
    const pitch = 440 * 2 ** (Math.min(combo, 5) / 12);
    const notes = grade === 2 ? [pitch, pitch * 1.5, pitch * 2] : grade === 1 ? [440, 660] : [294, 220];
    for (const [index, frequency] of notes.entries()) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + index * 0.07;
      tone.type = 'triangle';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.2);
    }
  };
  toggle.addEventListener('click', async () => {
    try {
      audio ??= new AudioContext();
      if (!enabled) await audio.resume();
      enabled = !enabled;
      toggle.textContent = enabled ? 'Sound on' : 'Sound off';
      toggle.setAttribute('aria-pressed', String(enabled));
      if (enabled) chime(1, 0);
      else await audio.suspend();
    } catch {
      toggle.textContent = 'Sound unavailable';
      toggle.disabled = true;
    }
  });
  return chime;
}
