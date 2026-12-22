## Why a running total is the GPU's most useful trick

You have 1,000,000 particles and a compute shader that decides which ones are alive. Now you want the living ones packed into a tight buffer so one indirect draw can render them. Each living particle needs to know *where* to write: its slot is the number of living particles before it. That number, for every element at once, is a ==prefix sum== (or ==scan==).

```
alive:   1 0 1 1 0 0 1 1
slot:    0 1 1 2 3 3 3 4     exclusive scan: sum of everything before me
total:   5
```

On a CPU this is a five-line loop. On a GPU with tens of thousands of threads it looks impossible, because every output depends on every input before it. Yet scan is the building block under stream compaction, radix sort, GPU particle emitters, light lists, GPU culling, histogram equalization and sparse voxel builds. Once you can scan, a huge class of "every thread needs a unique output slot" problems becomes a few short dispatches.

---

## Three ways to add up a row

**Sequential.** `n − 1` additions, `n − 1` steps. Perfect work, no parallelism.

**Hillis–Steele (naive parallel).** In step `d`, every element adds the element `2^d` places to its left. After `log2(n)` steps each element holds its inclusive prefix. It is short (20 steps for a million elements) but wasteful: every step touches almost every element, so the total is about `n × log2(n)` additions, 20 million instead of 1 million.

**Blelloch (work-efficient).** Two sweeps over an implicit binary tree (Blelloch 1990):

1. **Up-sweep (reduce).** Add pairs, then pairs of pairs, building partial sums in place. The last element ends up holding the total.
2. **Down-sweep.** Clear the last element to 0, then walk back down the tree: each node passes its value to its left child and passes `value + old left child` to its right child.

That is `2 × log2(n)` steps and about `2n` additions: as little work as the CPU loop, times two, with all the parallelism of the tree.

| n = 1,048,576 | Steps (depth) | Additions (work) |
| --- | --- | --- |
| Sequential | 1,048,575 | 1,048,575 |
| Hillis–Steele | 20 | ≈ 19.9 million |
| Blelloch | 40 | ≈ 2.1 million |

On a GPU, work is what you pay for in bandwidth and power; depth is what you pay for in barriers. Inside one workgroup of 256 threads, Hillis–Steele's extra work is cheap and its simplicity often wins. Across a million elements, only work-efficient algorithms scale.

---

## Runnable reference: Blelloch on the CPU

Write the algorithm on the CPU first and test it against the plain loop. The GPU version is the same index math with a barrier between steps.

```js
// Exclusive Blelloch scan, in place. Works for any length: pads to a power of two.
function blellochScan(input) {
  let n = 1; while (n < input.length) n <<= 1;
  const a = new Uint32Array(n); a.set(input);
  // up-sweep: stride 1, 2, 4, ...
  for (let s = 1; s < n; s <<= 1)
    for (let i = 2 * s - 1; i < n; i += 2 * s) a[i] += a[i - s];        // every i in this loop runs in parallel
  const total = a[n - 1];
  a[n - 1] = 0;
  // down-sweep: stride n/2, n/4, ..., 1
  for (let s = n >> 1; s >= 1; s >>= 1)
    for (let i = 2 * s - 1; i < n; i += 2 * s) { const t = a[i - s]; a[i - s] = a[i]; a[i] += t; }
  return { scan: a.subarray(0, input.length), total };
}

function sequentialScan(input) {
  const out = new Uint32Array(input.length); let sum = 0;
  for (let i = 0; i < input.length; i++) { out[i] = sum; sum += input[i]; }
  return { scan: out, total: sum };
}

// test on random sizes, including non-powers of two
for (let trial = 0; trial < 200; trial++) {
  const n = 1 + Math.floor(Math.random() * 5000);
  const v = Uint32Array.from({ length: n }, () => Math.floor(Math.random() * 4));
  const A = blellochScan(v), B = sequentialScan(v);
  if (A.total !== B.total || A.scan.some((x, i) => x !== B.scan[i])) throw new Error('mismatch at n=' + n);
}
console.log('blelloch scan matches the loop');
```

---

## On the GPU: one workgroup scans 512 elements

Each thread loads two elements into ==shared memory==, the tree runs there, and a barrier separates every level. This WGSL kernel scans 512 numbers per workgroup and writes each block's total to a second buffer:

```wgsl
const N: u32 = 512u;                       // elements per workgroup, 2 per thread
@group(0) @binding(0) var<storage, read>       src:  array<u32>;
@group(0) @binding(1) var<storage, read_write> dst:  array<u32>;
@group(0) @binding(2) var<storage, read_write> sums: array<u32>;   // one total per workgroup
var<workgroup> t: array<u32, 512>;

@compute @workgroup_size(256)
fn scan_block(@builtin(local_invocation_index) li: u32, @builtin(workgroup_id) wg: vec3u) {
  let base = wg.x * N;
  let len = arrayLength(&src);
  // load two elements, padding the tail with 0 (never return early: every thread must reach each barrier)
  t[2u * li]      = select(0u, src[base + 2u * li],      base + 2u * li      < len);
  t[2u * li + 1u] = select(0u, src[base + 2u * li + 1u], base + 2u * li + 1u < len);

  // up-sweep
  var offset = 1u;
  for (var d = N >> 1u; d > 0u; d >>= 1u) {
    workgroupBarrier();
    if (li < d) {
      let ai = offset * (2u * li + 1u) - 1u;
      let bi = offset * (2u * li + 2u) - 1u;
      t[bi] += t[ai];
    }
    offset <<= 1u;
  }
  // save the block total and clear the root
  if (li == 0u) { sums[wg.x] = t[N - 1u]; t[N - 1u] = 0u; }

  // down-sweep
  for (var d = 1u; d < N; d <<= 1u) {
    offset >>= 1u;
    workgroupBarrier();
    if (li < d) {
      let ai = offset * (2u * li + 1u) - 1u;
      let bi = offset * (2u * li + 2u) - 1u;
      let x = t[ai]; t[ai] = t[bi]; t[bi] += x;
    }
  }
  workgroupBarrier();
  if (base + 2u * li      < len) { dst[base + 2u * li]      = t[2u * li]; }
  if (base + 2u * li + 1u < len) { dst[base + 2u * li + 1u] = t[2u * li + 1u]; }
}
```

The index pattern is the GPU Gems 3 one (Harris, Sengupta and Owens 2007). On NVIDIA and AMD hardware, the strided accesses in the deep levels hit the same ==shared-memory bank== and serialize; the chapter's fix leaves one empty slot after every 16 elements, one per bank of its 2007 hardware, so neighboring threads land in different banks. With today's 32 banks that is `index + (index >> 5)`.

---

## Arrays larger than a workgroup

A workgroup can scan its own block, but blocks cannot wait for each other inside one dispatch. The classic answer is three dispatches:

1. **Scan blocks.** The kernel above: each block is scanned locally and writes its total to `sums`.
2. **Scan the block totals.** 1,048,576 elements is 2,048 blocks of 512; one more workgroup (or a recursive call) scans those 2,048 totals.
3. **Add.** Every element adds its block's scanned total.

Memory traffic is what limits it: the data is read twice and written twice, about `4n` element moves, while a straight copy is `2n`. Merrill and Garland's ==decoupled look-back== (2016) gets to one pass: each block publishes its local total as soon as it has it, then looks back at its predecessors' published values, adding until it finds one that already carries an inclusive prefix. Their CUB implementation reaches about the speed of a memcpy of the same data.

The catch is portability. Look-back has a block spin-waiting on a value another block will write, which assumes that block will eventually run. CUDA on NVIDIA guarantees that; Vulkan, Metal and WebGPU do not promise ==forward progress== between workgroups, and Raph Levien (2021) walks through why the look-back is not guaranteed to finish on every GPU and API, and what it takes to make it portable. For portable code, the three-dispatch version is the safe default; use single-pass scan where the platform guarantees progress and you have measured the win.

---

## Using it: stream compaction in two lines

With an exclusive scan of the "alive" flags, compaction is trivially parallel:

```wgsl
// after scanning alive[] into slot[]
if (alive[i] == 1u) { packed[slot[i]] = particles[i]; }
// the draw count is slot[n-1] + alive[n-1], written straight into the indirect args buffer
```

No atomics, a stable order (survivors keep their relative order, which matters for transparent sorting and determinism), and a count that never leaves the GPU. Radix sort is the same move applied per digit: scan the digit histograms, and every key knows its output slot.

---

## Failure modes

- **Inclusive versus exclusive off by one.** Compaction needs the exclusive scan. Using the inclusive one writes every survivor one slot to the right, leaves the first slot empty and runs one past the end.
- **Early return before a barrier.** A thread that skips `workgroupBarrier()` because it is past the end of the array makes the whole group undefined; on some drivers it hangs. Pad with zeros instead, as above.
- **Overflow.** 32-bit counts overflow after 4.29 billion. Summing byte sizes rather than counts reaches that quickly; use 64-bit or scan in a smaller unit.
- **Reading results on the CPU.** Mapping `total` back to JavaScript or C++ the same frame stalls the pipeline. Write it into an indirect argument buffer instead.
- **Workgroup size versus shared memory.** 512 u32 values are 2 KB, fine everywhere. 1,024 `vec4` values or 4,096 `u32` values already fill the 16 KB that WebGPU guarantees, and large blocks lower occupancy.

---

## Sources

- Guy E. Blelloch, *Prefix Sums and Their Applications*, CMU technical report, 1990: https://www.cs.cmu.edu/~guyb/papers/Ble93.pdf
- Mark Harris, Shubhabrata Sengupta, John D. Owens, *Parallel Prefix Sum (Scan) with CUDA*, GPU Gems 3 chapter 39, 2007: https://developer.nvidia.com/gpugems/gpugems3/part-vi-gpu-computing/chapter-39-parallel-prefix-sum-scan-cuda
- Duane Merrill, Michael Garland, *Single-pass Parallel Prefix Scan with Decoupled Look-back*, NVIDIA technical report, 2016: https://research.nvidia.com/publication/2016-03_single-pass-parallel-prefix-scan-decoupled-look-back
- Raph Levien, *Prefix sum on portable compute shaders*, 2021: https://raphlinus.github.io/gpu/2021/11/17/prefix-sum-portable.html
