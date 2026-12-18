# Light probes and spherical harmonics

Also called: SH9, spherical harmonics, irradiance probes, PRT.

Rotate a surface under a compressed sky. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/light-probes/

## Symptoms

- moving characters receive flat ambient light
- probe lighting rotates with the camera

## Do not use it when

Keep a filtered environment map for sharp view-dependent reflections.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Project linear incident radiance onto real orthonormal SH with solid-angle weights. Apply Lambertian band factors π, 2π/3 and π/4 once, then divide by π for unit diffuse reflection. Interpolate matching coefficients in a common frame.

- **Unity:** Check LightProbes.GetInterpolatedProbe against a matte test sphere.
- **Unreal:** Visualize volumetric lightmap samples near doorways.
- **Godot:** Compare LightmapGIProbe placements along the character path.

## Check that it worked

Project constant radiance and recover uniform output. Rotate a directional source by 90° and check the lobe follows it.

## In VR

Share world-space coefficients and evaluate per-eye surface normals consistently.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [An Efficient Representation for Irradiance Environment Maps](https://graphics.stanford.edu/papers/envmap/) (Ravi Ramamoorthi, Pat Hanrahan, 2001). Why nine SH coefficients are enough for diffuse light (about 1 percent average error, 9 percent worst case) and the closed form with the constants c1 to c5 that fits in a few lines of shader code.
- [Precomputed Radiance Transfer for Real-Time Rendering in Dynamic, Low-Frequency Lighting Environments](https://www.microsoft.com/en-us/research/publication/precomputed-radiance-transfer-real-time-rendering-dynamic-low-frequency-lighting-environments/) (Sloan, Kautz and Snyder, 2002). See what remains fixed when incident lighting changes.
- [Stupid Spherical Harmonics (SH) Tricks](https://www.ppsloan.org/publications/StupidSH36.pdf) (Peter-Pike Sloan, 2008). What ringing (Gibbs) is, why SH lighting can go negative next to a bright source, and how a windowing function trades ringing against blur.
