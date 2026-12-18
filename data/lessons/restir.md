## A bright sign behind a pillar

At one point on the pavement four lights would contribute 1, 2, 5 and 12 units. A pillar hides the five-unit lamp. The correct answer is **15**. You can compute it with four shadow rays. What happens if you only have one?

Choose a light uniformly, check its visibility and multiply its contribution by four. The possible estimates are 4, 8, 0 and 48. Their mean is 15. The arithmetic works, but neighboring pixels can disagree by a factor of twelve even when both selected lights are visible.

A cheap estimate of brightness before shadows gives you a better way to spend that ray. There is a catch. If you choose the bright sign more often and still multiply by four, the pavement gets brighter.

## Choose one candidate without storing the list

Call the estimated unshadowed brightness the ==target==. Give a candidate weight equal to its target divided by its draw probability. With uniform proposals our four weights are 4, 8, 20 and 48. Keep a ==reservoir== containing a winner, a running weight sum and a count M.

Suppose you draw the 12-unit sign, then the two-unit lamp. The sign wins the first draw. The lamp replaces it with probability 8 / 56. If you next draw the five-unit lamp, it replaces either winner with probability 20 / 76. The sign survives with probability (48 / 56) × (56 / 76), exactly 48 / 76. You can forget the earlier draws.

The winner is sampled in proportion to its weight **within this list**. To recover a lighting estimate, multiply its true visible contribution by the ==normalization== W.

```text
W = sum of weights / (M × target of winner)
estimate = W × visible contribution of winner
```

Here the visible contribution is either zero or the target. For those three draws the result is zero or 76 / 3. That can exceed 15. Each small list is noisy. The test is whether the mean over independently generated lists converges.

## Carry a sample across a change

A previous reservoir might represent four draws. A fresh set of four plus that old winner represents eight draws. The old winner enters the new selection with weight equal to its **current** target times its old W times its old M. With unchanged lighting this recovers the previous sum of weights.

Try this Python 3 experiment. It builds history under one set of lamps and shades under another. It compares against an exhaustive reference and spends one visibility query per estimate. Each trial starts with independent history so the reported spread is easy to interpret.

```python
from random import Random
from statistics import fmean, pstdev

rng = Random(2020)
old = (12, 2, 5, 1)
now = (1, 2, 5, 12)
visible = (1, 1, 0, 1)

def select(target, fresh, history=None):
    winner, total, count = None, 0.0, 0

    def offer(light, weight, represented):
        nonlocal winner, total, count
        count += represented
        total += weight
        if rng.random() * total < weight:
            winner = light

    for _ in range(fresh):
        light = rng.randrange(len(target))
        offer(light, target[light] * len(target), 1)
    if history is not None:
        light, W, M = history
        offer(light, target[light] * W * M, M)

    # Every lamp has positive target here.
    return winner, total / (count * target[winner]), count

def estimate(fresh, reuse):
    previous = select(old, 4) if reuse else None
    light, W, M = select(now, fresh, previous)
    assert M == fresh + (4 if reuse else 0)
    return now[light] * visible[light] * W

exact = sum(a * b for a, b in zip(now, visible))
for fresh, reuse in [(1, False), (4, False), (4, True)]:
    samples = [estimate(fresh, reuse) for _ in range(50000)]
    mean, sigma = fmean(samples), pstdev(samples)
    print(fresh, reuse, round(mean, 2), round(sigma, 2))
    assert abs(mean - exact) < 5 * sigma / len(samples)**0.5
```

## When yesterday's winner hurts

Read the last column as the standard deviation of a single estimate. The old distribution here favors the wrong lamp. Rarely, the old reservoir retains the formerly dim sign, which is now twelve times brighter. Its large weight can make reuse **noisier**. Set `old = now` and compare again. Accurate reprojection alone cannot make stale lighting a good proposal.

Three checks matter when moving from this experiment to the arcade demo.

- **Support.** Every useful lamp has positive target in both frames. If the old sampler could never select a newly created lamp, the simple merge above cannot represent it correctly. Reset incompatible history. Count zero-weight draws, and handle an empty reservoir before dividing.
- **Visibility.** Trace toward the final winner from the current surface. Reusing yesterday's visibility lets the pillar leave a bright trail. With RGB lighting, a scalar target can guide selection, while the final contribution keeps all three channels.
- **Correlation.** Consecutive frames share winners. M counts represented candidates, and repeated reuse can give a single old observation considerable influence. The demo limits the history count to eight times the fresh count. It has stationary receivers and illustrates temporal reuse only. Spatial reuse across different surfaces also needs compatibility and bias handling.

Bitterli and colleagues derive the estimators and compare biased and unbiased variants in [Spatiotemporal reservoir resampling for real-time ray tracing with dynamic direct lighting](https://research.nvidia.com/publication/2020-07_spatiotemporal-reservoir-resampling-real-time-ray-tracing-dynamic-direct). The [RTXDI implementation](https://github.com/NVIDIA-RTX/RTXDI) separates candidate generation, reuse and shading.
