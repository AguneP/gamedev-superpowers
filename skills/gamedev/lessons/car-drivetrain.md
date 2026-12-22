# Engine, gears and drag

Also called: gear ratio, final drive, torque curve, rpm, redline, clutch, drag, rolling resistance, top speed, automatic transmission, differential.

Climb a hill in the wrong gear, then find the right one. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/car-drivetrain/

## Symptoms

- car accelerates the same at every speed
- car keeps switching gears up and down
- car cannot climb the hill
- top speed feels like a wall
- engine sound does not match the speed
- wheels always spin at the start

## Use it when

Use it when players should hear and feel gears, when cars should differ by more than a top speed, or when hills and towing matter. For an arcade racer, one curve of acceleration against speed is enough, and you can play a gear change in sound only.

## Not when

Do not simulate a clutch, flywheel and differential for a car the player only holds a trigger for. Do not add a boost to make a car feel fast before checking the camera, the sound and the gearing.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Gear ratios and final drive: pull against speed
- Torque curve: where in the revs the car comes alive
- Mass: everything at once, so change it last
- Drag: top speed, with little effect in town
- Tire grip: the ceiling on what first gear can use
- Shift time and shift points: how smooth or how sporty it feels
- Sound and camera: most of what a player calls fast

## Targets and checks

Plot pull against speed for every gear. On a flat road the measured top speed must be within 2% of the point where the best line crosses the resistance. At a steady 50 km/h, compare rpm with speed / radius * gear * final * 60 / (2*pi). Drive a slope that rises slowly from 0 to 20%: the box may change down once per gear and must not switch back within 2 s. The revs must drop on every upshift by the ratio of the two gears.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Model the drivetrain as data: a torque curve as rpm/Nm points, gear ratios, final drive, efficiency, wheel radius, idle and redline. Each physics step get engine rpm from the driven wheels, floor it at idle with a slipping clutch, read the torque, multiply by throttle, gear, final drive and efficiency, and divide by the wheel radius for force. Cut the drive while a shift lasts (0.2 to 0.5 s). Shift up when the next gear pulls at least as hard and down with a margin of at least 10%. Take drag as 0.5*rho*Cd*A*v^2 plus rolling resistance. Plot pull per gear and total resistance against speed; use the plot to set the top speed and the time to 100 km/h.

- **Unity:** WheelCollider.motorTorque is the torque at that wheel, after gears. There is no engine or gearbox: compute them in FixedUpdate from WheelCollider.rpm of the driven wheels, and split the torque between them.
- **Unreal:** ChaosWheeledVehicleMovementComponent has EngineSetup (torque curve, max torque, max and idle RPM), TransmissionSetup (ratios, final ratio, change-up and change-down RPM, gear change time, efficiency) and DifferentialSetup. In Unreal 5.9 the brake wins over the throttle on a wheel, so a launch against the brake needs your own code.
- **Godot:** VehicleBody3D.engine_force is a plain force with no gears. Compute it yourself in _physics_process from the wheel speed (VehicleWheel3D.get_rpm), and set use_as_traction on the driven wheels.

## Traps

Working out rpm from the throttle and not from the wheels, so the sound has nothing to do with the speed. Capping the speed with a clamp, which makes the car hit a wall at its limit; let drag do it. Changing up and down at the same speed, so the box hunts on every hill. Pushing with full force during a gear change. Forgetting that at a stop the wheels give 0 rpm: the engine needs a floor at idle and a clutch that slips. Giving first gear so much torque that the tires always spin, then blaming the tire model.

## In VR

Show the gear and the revs on the car's own dashboard, not on a flat overlay near the eyes.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Car Physics for Games](https://asawicki.info/Mirror/Car%20Physics%20for%20Games/Car%20Physics%20for%20Games.html) (Marco Monster, 2003). Goes from engine torque through the gears to force at the wheels, with a real sports car's ratios as the example, and shows how top speed comes out of drag.
- [PhysX 5.4.1: Vehicles](https://nvidia-omniverse.github.io/PhysX/physx/5.4.1/docs/Vehicles.html) (NVIDIA, 2024). The parts of a drivetrain in a production library: engine, clutch, gears, differential, and how they pass torque on.
