# Verify networking

**Contents:** Step 1: make the link bad · Step 2: run two clients and log both · Step 3: divergence · Step 4: snaps and corrections · Step 5: bandwidth per client · A short test matrix · Sources

Make the network bad on purpose, run two clients without looking at either, log what each one thinks, and compute how far apart they drift. A netcode fix is only proven when it holds under delay, jitter and loss. On a perfect local link almost everything works.

## Step 1: make the link bad

Pick the tool nearest the game. Engine tools affect only that game. OS tools affect everything on the interface.

### Unreal

The console and command-line form is `NetEmulation.<Setting> <Value>` (command line: `<Setting>=<Value>`). Settings from Epic's "Using Network Emulation" page:

| Setting | Meaning |
| --- | --- |
| `PktLag` | Delay outgoing packets, in ms. Cannot be used with `PktOrder` |
| `PktLagVariance` | Random extra delay. Needs `PktLag` |
| `PktLagMin`, `PktLagMax` | Outgoing delay range |
| `PktIncomingLagMin`, `PktIncomingLagMax` | Incoming delay range |
| `PktLoss`, `PktIncomingLoss` | Percent of packets dropped |
| `PktDup` | Percent duplicated |
| `PktOrder` | Packets arrive out of order |
| `PktJitter` | Jitter |
| `PktEmulationProfile` | A preset. The editor ships `Custom`, `Average` and `Bad` |
| `Off` | Turn emulation off |

Example: `NetEmulation.PktLag 100` then `NetEmulation.PktLoss 2`. To set it for every run, add a `[PacketSimulationSettings]` section to `DefaultEngine.ini` with `PktLag=100` lines. In the editor, enable it under Edit > Editor Preferences > Level Editor > Play > Multiplayer Options. Older posts use `Net PktLag=100`. The current page uses the `NetEmulation.` form.

### Unity (Netcode for GameObjects)

```csharp
using Unity.Netcode;
using Unity.Netcode.Transports.UTP;

void Start()
{
#if UNITY_EDITOR || DEVELOPMENT_BUILD
    var utp = NetworkManager.Singleton.GetComponent<UnityTransport>();
    utp.SetDebugSimulatorParameters(packetDelay: 120, packetJitter: 5, dropRate: 3);  // ms, ms, percent
#endif
    NetworkManager.Singleton.StartClient();
}
```

- Delay and jitter are in milliseconds, drop rate in percent. The simulator only works in the editor and in development builds, and the values must be set before the connection starts. Relaunch to change them.
- Multiplayer Play Mode runs several editor players on one machine (up to four in total, per the 2.0 manual).
- The Netcode 1.9.1 testing page says its text is no longer updated. For release builds it points to Clumsy and dummynet.

### Godot

The ENet and high-level multiplayer docs describe no built-in latency or loss simulation (only bandwidth limits). Use an OS tool below. Start extra instances with user arguments after `--` and read them with `OS.get_cmdline_user_args()`, for example `godot --headless --path . -- --role=server` and `-- --role=client`.

### Linux: `tc netem`

```
sudo tc qdisc add dev lo root netem delay 100ms 20ms distribution normal loss 1%
sudo tc qdisc change dev lo root netem delay 100ms 20ms loss 5%
sudo tc qdisc del dev lo root              # remove it when done
```

From the netem manual: `delay TIME [JITTER [CORRELATION]]` with `distribution { uniform | normal | pareto | paretonormal }`, `loss PERCENT`, `duplicate PERCENT`, `reorder PERCENT [CORRELATION]` (needs a delay), `rate RATE`. The man page's example delays packets "100ms ± 20ms" on a normal curve. Use `lo` when both clients run on one machine, or the real interface (`eth0`) for a remote server. It affects all traffic on that interface, so remove the rule afterwards. The man page shows `add` and `change`. `del` is ordinary `tc` usage.

### Windows: clumsy

Clumsy (built on WinDivert) simulates lag, drop, throttle, duplicate, out-of-order and tamper. It needs administrator rights and is a GUI program: you type a WinDivert filter, tick the effect and set values. Presets can go in `config.txt`. The docs I could read show no command-line switches. Loopback packets are captured twice, so for localhost tests expect the effect to double, or test across two machines.

## Step 2: run two clients and log both

Start a server and two clients with scripted input (see [determinism.md](determinism.md) for recorded input). Each process writes a CSV of what it believes, once per tick:

```
tick,entity,x,y,source
1200,player1,12.40,3.00,local
1200,player2,8.15,3.00,remote
```

Include the **simulation tick or server time**, not local wall-clock time, so rows from different machines line up. Also log each correction when it happens (`tick,entity,dx,dy,reason`), and bytes sent and received.

## Step 3: divergence

Compare what client A thinks player 2 is doing with what the server thinks, tick by tick.

```python
# divergence.py  usage: python divergence.py server.csv clientA.csv
import sys
import numpy as np, pandas as pd

srv = pd.read_csv(sys.argv[1]); cli = pd.read_csv(sys.argv[2])
m = srv.merge(cli, on=["tick", "entity"], suffixes=("_srv", "_cli"))
err = np.hypot(m.x_srv - m.x_cli, m.y_srv - m.y_cli)
print(f"{len(m)} matched rows  mean {err.mean():.3f}  p95 {np.percentile(err, 95):.3f}  max {err.max():.3f}")
print(m.assign(err=err).groupby("entity").err.agg(["mean", "max"]))
```

Remote entities on a client run a little behind by design (interpolation delay), so compare against the server's state from that many ticks back, or accept an error of about the delay times the speed. A local predicted player should match the server closely once corrections settle. Report how far the client was from the server **at the end** and **at its worst**.

## Step 4: snaps and corrections

A snap is a jump in position that is larger than the movement could explain.

```python
d = np.hypot(np.diff(cli.x), np.diff(cli.y))              # one entity, rows in tick order
snaps = int((d > 0.5).sum())                              # threshold: more than the fastest possible step
print(f"{snaps} snaps; largest {d.max():.2f}")
```

Count snaps per minute at 0%, 2% and 5% loss and at 50, 100 and 200 ms delay. A fix should lower the count at each setting, not only on a good link. Corrections the game applies by smoothing show as many small steps instead of one jump. Log both.

## Step 5: bandwidth per client

Count the bytes in the layer that sends and receives (a wrapper around your socket or transport), keyed by client and by second. Report the average and the peak. Compare with the budget (for example "under 20 KB/s per client"). Packet captures (Wireshark) give the same numbers outside the game, including protocol overhead.

## A short test matrix

| Delay | Jitter | Loss | What to look at |
| --- | --- | --- | --- |
| 0 | 0 | 0 | Baseline: divergence near 0, no snaps |
| 50 ms | 10 ms | 0 | Normal home connection |
| 120 ms | 20 ms | 2% | Typical bad one: snaps, rubber banding |
| 250 ms | 50 ms | 5% | Worst case you plan to support |

## Sources

- https://dev.epicgames.com/documentation/en-us/unreal-engine/using-network-emulation-in-unreal-engine
- https://docs.unity3d.com/Packages/com.unity.netcode.gameobjects@1.7/api/Unity.Netcode.Transports.UTP.UnityTransport.SetDebugSimulatorParameters.html
- https://mp-docs.dl.it.unity3d.com/netcode/1.9.1/tutorials/testing/testing_with_artificial_conditions/
- https://docs.unity3d.com/Packages/com.unity.multiplayer.playmode@2.0/manual/index.html
- https://docs.godotengine.org/en/stable/classes/class_enetconnection.html
- https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html
- https://man7.org/linux/man-pages/man8/tc-netem.8.html
- https://jagt.github.io/clumsy/
- https://jagt.github.io/clumsy/manual.html
