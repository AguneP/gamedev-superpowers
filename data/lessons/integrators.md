## Why swapping two lines is the difference between a calm game and an explosion

Every physics step answers one question: given position $x_n$ and velocity $v_n$ at step $n$, where is the body at $n + 1$ after time $h$?

Most beginners write **Explicit (Forward) Euler**: move with the current velocity, then update velocity from the force:

```cpp
// EXPLICIT EULER — unconditionally unstable on undamped springs/orbits!
x += v * h;
v += a(x) * h;
```

Watch what happens on a simple undamped spring ($a = -\omega^2 x$, total mechanical energy $E = \frac{1}{2}v^2 + \frac{1}{2}\omega^2 x^2$). Substitute Explicit Euler into $E_{n+1}$:

```text
x_{n+1} = x_n + v_n * h
v_{n+1} = v_n - ω² * x_n * h

E_{n+1} = 0.5 * (v_n - ω² x_n h)² + 0.5 * ω² * (x_n + v_n h)²
        = (1 + ω² h²) * E_n
```

Look at that factor: **`(1 + ω²h²)` is strictly greater than 1 for EVERY non-zero step size `h`!** Explicit Euler injects phantom energy into every spring, pendulum, and orbit on *every single step*.

Plug in real numbers: a 1 Hz spring ($\omega = 2\pi \approx 6.283$) stepped at 60 Hz ($h = 1/60$):
- Per-step growth: $1 + (2\pi / 60)^2 \approx 1.010966$ (+1.1% energy *every frame*).
- After 10 seconds (600 steps): $1.010966^{600} \approx \mathbf{695\times}$ the starting energy!

Now swap those two lines—update velocity *first*, then move with the **new** velocity (**Semi-Implicit / Symplectic Euler**):

```cpp
// SEMI-IMPLICIT (SYMPLECTIC) EULER — what Box2D, PhysX, Bullet, and Jolt use
v += a(x) * h;   // 1. new velocity
x += v * h;      // 2. move with the NEW velocity
```

Same flop count. Same memory footprint. Completely different mathematics: semi-implicit Euler is **symplectic** (it preserves phase-space area). Instead of growing exponentially, its energy oscillates slightly around a nearby conserved shadow Hamiltonian—and stays bounded forever as long as $\omega h < 2$.

---

## Comparing all four integrators side by side

```cpp
struct Body { float x, v, a; };

// 1. Explicit Euler: O(h), adds energy every step -> DO NOT USE for physics
void stepExplicitEuler(Body& b, float h, auto accel) {
    float a = accel(b.x);
    b.x += b.v * h;
    b.v += a * h;
}

// 2. Semi-implicit (Symplectic) Euler: O(h), symplectic, 1 force eval/step
void stepSemiImplicitEuler(Body& b, float h, auto accel) {
    b.v += accel(b.x) * h;
    b.x += b.v * h;
}

// 3. Velocity Verlet: O(h²), symplectic, 1 force eval/step (reuses previous a)
void stepVelocityVerlet(Body& b, float h, auto accel) {
    b.x += b.v * h + 0.5f * b.a * h * h;
    float aNew = accel(b.x);
    b.v += 0.5f * (b.a + aNew) * h;
    b.a = aNew;
}

// 4. RK4: O(h⁴), 4 force evals/step, NOT symplectic (drains energy at large h)
void stepRK4(Body& b, float h, auto accel) {
    float k1x = b.v,                 k1v = accel(b.x);
    float k2x = b.v + 0.5f * h * k1v, k2v = accel(b.x + 0.5f * h * k1x);
    float k3x = b.v + 0.5f * h * k2v, k3v = accel(b.x + 0.5f * h * k2x);
    float k4x = b.v + h * k3v,        k4v = accel(b.x + h * k3x);
    b.x += (h / 6.0f) * (k1x + 2.0f * k2x + 2.0f * k3x + k4x);
    b.v += (h / 6.0f) * (k1v + 2.0f * k2v + 2.0f * k3v + k4v);
}
```

| Integrator | Order | Force evals / step | Energy on undamped spring (10 s @ 60 Hz) | Best for |
| --- | --- | --- | --- | --- |
| Explicit Euler | $O(h)$ | 1 | **~695×** (explodes) | Never use for physics |
| Semi-implicit Euler | $O(h)$ | 1 | Bounded (~±5% wobble, 0% long-term drift) | Rigid-body engines, character controllers |
| Velocity Verlet | $O(h^2)$ | 1 | Bounded (up to 0.3% wobble) | Orbits, cloth, rope, molecular/particle toys |
| RK4 | $O(h^4)$ | 4 | Slight decay at coarse steps | Smooth, contact-free trajectories (aerodynamics, spaceflight) |

---

## Why game physics engines don't use RK4

On paper, RK4 looks superior because its error over a whole run shrinks with $h^4$. In a real game engine, RK4 is almost always the wrong choice:

1. **Contacts are discontinuous.** RK4 assumes forces are smooth ($C^4$) across the step. Hitting a wall mid-step breaks that assumption and requires rolling back or sub-stepping collisions across 4 intermediate stages.
2. **4× force evaluations.** Evaluating broadphase/narrowphase contacts, springs, and drag four times per tick is far more expensive than simply running **Semi-Implicit Euler at 2× or 4× the substep rate**—which *also* improves collision detection and constraint stiffness!
3. **Games care about stability over precision.** Nobody notices a 0.2% trajectory error on a tumbling crate; everybody notices a ragdoll exploding to infinity.

> [!TIP] Substeps beat higher-order integrators
> If a stiff spring or suspension is unstable ($\omega h$ approaching 2), do not switch to RK4—cut $h$ in half with substeps (or use an implicit spring solver). Halving $h$ stabilizes both the integrator *and* the collision/constraint solver.

---

## Common failure modes

- **Masking Explicit Euler with fake damping:** Adding arbitrary drag (`v *= 0.99`) hides most of the energy blowup at 60 Hz: the spring above gains 1.6 times its energy in 10 seconds instead of 695. At 30 Hz the same drag leaves it 18,000 times too strong. Fix the two-line order instead.
- **Stepping with variable `dt`:** Even Semi-Implicit Euler breaks if a single slow frame pushes $\omega \cdot dt \ge 2$. Always pair it with a fixed timestep.
- **Checking energy on a single frame:** Symplectic Euler's energy oscillates within each cycle (it is right at the ends and in the middle of the swing, and furthest off halfway between them). Measure drift across full periods, not single steps.
- **Writing velocities externally on a Position-Verlet body:** Classic Verlet (`x_new = 2*x - x_old + a*h*h`) encodes velocity implicitly in `x - x_old`. Changing `x` without updating `x_old` teleports the velocity too.
