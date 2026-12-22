// Inverse Fourier transform of N x N complex numbers, in place: f(x) = sum over k of F(k) exp(i k x).
// Only waves longer than four points may be in F, so half of the columns are empty at first and are skipped.
export function makeFft(N) {
  const bits = Math.log2(N), order = new Uint16Array(N), cos = new Float64Array(N), sin = new Float64Array(N);
  for (let i = 0; i < N; i++) for (let b = 0; b < bits; b++) if (i & (1 << b)) order[i] |= 1 << (bits - 1 - b);
  for (let i = 0; i < N; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = Math.sin(2 * Math.PI * i / N); }
  const line = new Float32Array(N);

  // Transforms the columns from..to side by side, two stages at a time, which keeps the inner loop on neighbouring numbers.
  function columns(re, im, from, to) {
    let half = 1;
    if (bits % 2) {
      for (let start = 0; start < N; start += 2) for (let a = start * N + from, b = a + N, end = start * N + to; a < end; a++, b++) {
        const r = re[b], i = im[b];
        re[b] = re[a] - r; im[b] = im[a] - i; re[a] += r; im[a] += i;
      }
      half = 2;
    }
    for (; half < N; half *= 4) for (let j = 0; j < half; j++) {
      const at = j * (N / 4 / half), c1 = cos[2 * at], s1 = sin[2 * at], c2 = cos[at], s2 = sin[at], c3 = c1 * c2 - s1 * s2, s3 = c1 * s2 + s1 * c2;
      for (let start = j; start < N; start += 4 * half) {
        let a = start * N + from, b = a + half * N, c = b + half * N, d = c + half * N;
        for (const end = start * N + to; a < end; a++, b++, c++, d++) {
          const ar = re[a], ai = im[a], br = re[b] * c1 - im[b] * s1, bi = re[b] * s1 + im[b] * c1;
          const cr = re[c] * c2 - im[c] * s2, ci = re[c] * s2 + im[c] * c2, dr = re[d] * c3 - im[d] * s3, di = re[d] * s3 + im[d] * c3;
          const pr = ar + br, pi = ai + bi, mr = ar - br, mi = ai - bi, qr = cr + dr, qi = ci + di, nr = cr - dr, ni = ci - di;
          re[a] = pr + qr; im[a] = pi + qi; re[c] = pr - qr; im[c] = pi - qi;
          re[b] = mr - ni; im[b] = mi + nr; re[d] = mr + ni; im[d] = mi - nr;
        }
      }
    }
  }
  function reorder(re, im) {
    for (let i = 0; i < N; i++) if (order[i] > i) for (const a of [re, im]) {
      line.set(a.subarray(i * N, i * N + N));
      a.copyWithin(i * N, order[i] * N, order[i] * N + N);
      a.set(line, order[i] * N);
    }
  }
  function turn(a) {
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const keep = a[i * N + j]; a[i * N + j] = a[j * N + i]; a[j * N + i] = keep; }
  }
  return (re, im) => {
    reorder(re, im);
    columns(re, im, 0, N / 4 + 1);
    columns(re, im, N - N / 4 - 1, N);
    turn(re); turn(im);
    reorder(re, im);
    columns(re, im, 0, N);
    turn(re); turn(im);
  };
}
