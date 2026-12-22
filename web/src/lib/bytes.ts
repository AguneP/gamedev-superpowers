/** 2048 as "2 KB". Kept apart from the console data so that a page script can use it. */
export function formatBytes(bytes: number): string {
  const units = ['bytes', 'KB', 'MB', 'GB'];
  const step = Math.min(Math.floor(Math.log2(bytes) / 10), units.length - 1);
  return `${bytes / 1024 ** step} ${units[step]}`;
}
