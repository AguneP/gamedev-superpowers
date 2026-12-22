# GPU work graphs

Also called: work graphs, DispatchGraph, node shader, record, mesh nodes, backing memory, ExecuteIndirect, GPU-driven.

Let a shader hand work to the next shader without going back to the CPU. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/work-graphs/

## Symptoms

- buffers are sized for the worst case and mostly empty
- a long chain of compute passes spends its time on barriers and idle GPU
- the CPU reads back a count to size the next dispatch
- recursive subdivision or generation on the GPU needs a fixed number of passes
- many material shaders each get a dispatch that is often empty

## Use it when

Use it when work fans out by amounts known only on the GPU and runs through several stages: procedural placement, recursive subdivision, sorting pixels or objects into many material shaders, variable-size culling hierarchies. Use ordinary dispatch and ExecuteIndirect when the number of stages is fixed and the sizes are easy to bound, or when you must run on phones, the web or older GPUs.

## Not when

Do not use it for a fixed pipeline with known sizes, on targets without support, or to replace ordinary culling that indirect draws already handle. Do not rely on record order. Mesh nodes, which draw directly from the graph, arrived as a preview feature: check their status before planning a shipped renderer on them.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Launch type: threads per record and how records are packed onto the GPU
- Record size and count: backing memory and the traffic between nodes
- Coalescing: fewer, larger launches and draws
- Declared output limits and recursion depth: memory reserved and how far the graph may expand
- Graph shape: how many nodes and how much state the draws switch between

## Targets and checks

Compare the graph with an indirect-dispatch version on the same input: GPU time, peak memory (backing memory included) and result. Run on a second GPU vendor. Test with recursion at its declared maximum and confirm records are never exceeded, using the debug layer. Check that the fallback path runs on a device reporting no support. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Decide first whether ExecuteIndirect or DispatchIndirect already does the job: fixed stages with boundable sizes do not need a work graph. If it does need one (D3D12, shader model 6.8), check feature support at startup, draw the graph with each node's launch type (thread, coalescing, broadcasting) and its largest record output, keep a non-work-graph path for unsupported GPUs, query the backing memory requirements, allocate it and initialize it once, and dispatch entry records with DispatchGraph. Allocate only the output records actually needed and complete them. Count records per node in a debug UAV, and capture the graph in PIX.

- **Unity:** No work graph workflow in Unity's C# compute API to build on: use ComputeShader.DispatchIndirect and Graphics.RenderPrimitivesIndirect. A work graph needs a native D3D12 plugin.
- **Unreal:** Build on RDG compute with indirect dispatch. Check whether your engine version exposes work graphs, and treat any support as experimental.
- **Godot:** RenderingDevice offers compute lists and compute_list_dispatch_indirect; it has no work graph API. Use indirect chains.

## Traps

Declaring huge output limits to be safe, which inflates the memory the graph reserves and can exceed the limits. Sending one tiny record per item to a node that launches a whole thread group for it. Relying on records arriving in order, or on every producer having finished, since there is no built-in join. Reusing one backing memory for two queues at once. Shipping with no path for GPUs without support.

## In VR

No VR-specific technique. A headset's frame budget leaves no room for non-deterministic spikes, and standalone headsets do not run D3D12, so this is PC VR only.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [D3D12 Work Graphs](https://devblogs.microsoft.com/directx/d3d12-work-graphs/) (Microsoft DirectX team, 2024). The model, the node types, the limits and a minimal setup from start to DispatchGraph.
- [D3D12 Work Graphs specification](https://microsoft.github.io/DirectX-Specs/d3d/WorkGraphs.html) (Microsoft, 2024). Exact output limits, backing memory rules and ordering guarantees.
- [D3D12 Mesh Nodes in Work Graphs](https://devblogs.microsoft.com/directx/d3d12-mesh-nodes-in-work-graphs/) (Microsoft DirectX team, 2024). Drawing straight from a graph, published as a preview.
- [Work graphs mesh nodes: tips, tricks and best practices](https://gpuopen.com/learn/work_graphs_mesh_nodes/work_graphs_mesh_nodes-tips_tricks_best_practices/) (AMD GPUOpen, 2024). Why small dispatches are slow and how coalescing and shared records fix it.
- [Real-Time Procedural Generation with GPU Work Graphs](https://gpuopen.com/download/Real-Time_Procedural_Generation_with_GPU_Work_Graphs-GPUOpen_preprint.pdf) (Bastian Kuth, Max Oberberger, Carsten Faber and others, 2024). A full procedural system with timings and the limits its authors hit.
- [Advanced Graphics Summit: GPU Work Graphs: Welcome to the Future of GPU Programming](https://www.gdcvault.com/play/1034630/Advanced-Graphics-Summit-GPU-Work) (Matthäus Chajdas (AMD) and Shawn Hargreaves (Microsoft), 2024). The launch introduction: what the API is for.
- [Advanced Graphics Summit: GPU Work Graphs: Towards GPU-Driven Games](https://www.gdcvault.com/play/1035577/Advanced-Graphics-Summit-GPU-Work) (Max Oberberger (AMD), 2025). Workloads that gain from work graphs, mesh nodes included.
