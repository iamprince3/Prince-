# 10 original Arduino Uno circuit designs — Tinkercad-ready
Native Tinkercad creation requires login; Autodesk documents a teacher class code + nickname for students without accounts. No classroom code was supplied. These are offline wiring recipes and Arduino sketches, NOT saved native circuit projects or actual simulator captures. All hardware evidence is pending.

Sources: https://www.tinkercad.com/circuits ; https://images.tinkercad.com/jl5ii4oqrdmc/6ANDNdPtR0OYItzYMaGsrl/d9ac4aad5addc5b670b82c6999b57309/46eec4cc.pdf#page=4 ; https://images.tinkercad.com/jl5ii4oqrdmc/5v197WuuaqspGT81cG5tT6/81154785a527f1b42a32325487a30e44/tinkercad-guides_classrooms-Printable.pdf#page=11

Reproduce host test: from pack root, g++ -std=c++17 -I. projects/<folder>/host_test.cpp -o /tmp/circuit-test && /tmp/circuit-test . Arduino.h is the host stub only (not a replacement for actual Arduino header).

## Project gallery

All diagrams are original wiring schematics; not Tinkercad UI captures. Source, BOM/wiring, firmware and reproducible host test are in each folder.

### 01_GridGuard — DC microgrid priority load shed

![DC microgrid priority load shed: wiring diagram](projects/01_GridGuard/wiring.svg)

[Project documentation](projects/01_GridGuard/README.md) · [Sketch](projects/01_GridGuard/01_GridGuard.ino) · [Wiring CSV](projects/01_GridGuard/wiring.csv) · [Host test log](projects/01_GridGuard/host_test.log)

### 02_ThermoSafe — Thermal ventilation staging

![Thermal ventilation staging: wiring diagram](projects/02_ThermoSafe/wiring.svg)

[Project documentation](projects/02_ThermoSafe/README.md) · [Sketch](projects/02_ThermoSafe/02_ThermoSafe.ino) · [Wiring CSV](projects/02_ThermoSafe/wiring.csv) · [Host test log](projects/02_ThermoSafe/host_test.log)

### 03_AquaCycle — Dual-tank transfer supervision

![Dual-tank transfer supervision: wiring diagram](projects/03_AquaCycle/wiring.svg)

[Project documentation](projects/03_AquaCycle/README.md) · [Sketch](projects/03_AquaCycle/03_AquaCycle.ino) · [Wiring CSV](projects/03_AquaCycle/wiring.csv) · [Host test log](projects/03_AquaCycle/host_test.log)

### 04_SolarBalance — Differential PV tracker control

![Differential PV tracker control: wiring diagram](projects/04_SolarBalance/wiring.svg)

[Project documentation](projects/04_SolarBalance/README.md) · [Sketch](projects/04_SolarBalance/04_SolarBalance.ino) · [Wiring CSV](projects/04_SolarBalance/wiring.csv) · [Host test log](projects/04_SolarBalance/host_test.log)

### 05_CellWatch — Battery voltage / temperature interlock

![Battery voltage / temperature interlock: wiring diagram](projects/05_CellWatch/wiring.svg)

[Project documentation](projects/05_CellWatch/README.md) · [Sketch](projects/05_CellWatch/05_CellWatch.ino) · [Wiring CSV](projects/05_CellWatch/wiring.csv) · [Host test log](projects/05_CellWatch/host_test.log)

### 06_EVPermit — EV charging pilot interlock model

![EV charging pilot interlock model: wiring diagram](projects/06_EVPermit/wiring.svg)

[Project documentation](projects/06_EVPermit/README.md) · [Sketch](projects/06_EVPermit/06_EVPermit.ino) · [Wiring CSV](projects/06_EVPermit/wiring.csv) · [Host test log](projects/06_EVPermit/host_test.log)

### 07_ProcessTrim — Bidirectional process error controller

![Bidirectional process error controller: wiring diagram](projects/07_ProcessTrim/wiring.svg)

[Project documentation](projects/07_ProcessTrim/README.md) · [Sketch](projects/07_ProcessTrim/07_ProcessTrim.ino) · [Wiring CSV](projects/07_ProcessTrim/wiring.csv) · [Host test log](projects/07_ProcessTrim/host_test.log)

### 08_AmbientLux — Dual-zone adaptive lighting

![Dual-zone adaptive lighting: wiring diagram](projects/08_AmbientLux/wiring.svg)

[Project documentation](projects/08_AmbientLux/README.md) · [Sketch](projects/08_AmbientLux/08_AmbientLux.ino) · [Wiring CSV](projects/08_AmbientLux/wiring.csv) · [Host test log](projects/08_AmbientLux/host_test.log)

### 09_MotorBalance — Dual current imbalance monitor

![Dual current imbalance monitor: wiring diagram](projects/09_MotorBalance/wiring.svg)

[Project documentation](projects/09_MotorBalance/README.md) · [Sketch](projects/09_MotorBalance/09_MotorBalance.ino) · [Wiring CSV](projects/09_MotorBalance/wiring.csv) · [Host test log](projects/09_MotorBalance/host_test.log)

### 10_SensorTwin — Redundant sensor plausibility monitor

![Redundant sensor plausibility monitor: wiring diagram](projects/10_SensorTwin/wiring.svg)

[Project documentation](projects/10_SensorTwin/README.md) · [Sketch](projects/10_SensorTwin/10_SensorTwin.ino) · [Wiring CSV](projects/10_SensorTwin/wiring.csv) · [Host test log](projects/10_SensorTwin/host_test.log)

## Verification scope

10/10 C++17 host builds and executions; 43 directed cases and 11,560 input-domain combinations. The range sweep checks output bounds, not electrical or hardware behavior. Native Tinkercad runtime and physical validation remain pending.
