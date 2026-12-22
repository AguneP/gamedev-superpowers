/** The monsters of the Daily, one a day in this order. Each is a real kind of bug, and `crime` says what it does. */
interface Bug {
  name: string;
  crime: string;
  theme: string;
  color: string;
}

const bugs: Bug[] = [
  { name: 'Off-by-One', crime: 'Always takes one step too many.', theme: 'night', color: '#8d7bd8' },
  { name: 'Null Pointer', crime: 'Points at something that was never there.', theme: 'space', color: '#6fd3cf' },
  { name: 'Input Lag', crime: 'Hears every button, a little too late.', theme: 'city', color: '#ff9d42' },
  { name: 'Race Condition', crime: 'Only wins when two things happen at once.', theme: 'desert', color: '#e0562f' },
  { name: 'Z-Fighter', crime: 'Flickers wherever two surfaces meet.', theme: 'castle', color: '#ff86b2' },
  { name: 'Desync', crime: 'Shows every player a different game.', theme: 'snow', color: '#6aa8e8' },
  { name: 'Memory Leak', crime: 'Takes a little more every frame and never gives it back.', theme: 'cavern', color: '#74d6a0' },
  { name: 'Infinite Loop', crime: 'Has never once finished what it started.', theme: 'lab', color: '#d7a9f0' },
  { name: 'Dropped Frame', crime: 'Skips work and hopes nobody saw.', theme: 'dawn', color: '#f3c44e' },
  { name: 'Heisenbug', crime: 'Disappears as soon as you look at it.', theme: 'dusk', color: '#b48cff' },
  { name: 'Stack Overflow', crime: 'Calls itself for help until nothing is left.', theme: 'castle', color: '#ff7a5c' },
  { name: 'Softlock', crime: 'Leaves the game running with no way forward.', theme: 'night', color: '#79c08f' },
];

export const bugOf = (day: number) => bugs[(day - 1) % bugs.length];
