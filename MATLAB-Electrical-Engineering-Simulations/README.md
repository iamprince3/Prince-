# MATLAB Electrical Engineering Simulations
**Prince Kumar — Electrical Engineering educational portfolio**

20 independent virtual numerical studies. Authentic MATLAB Online R2026b Update 2 (GLNXA64) numerical evidence from the recorded run: **P01–P10 10/10**, **M11–M20 10/10**, M11–M20 64 native scenario rows. This is prior recorded numerical evidence, not a new run in this publication staging. Original P01–P10 graphical exports failed; the separate graphics-only compatibility variant passed all 10 numerical runs. No Simulink blocks, native GUI recording, physical validation, or safety certification claimed.

| ID | Study |
|---|---|
| P01 | AC load flow and N-1 contingencies |
| P02 | Volt/VAR candidate evaluation |
| P03 | State estimation |
| P04 | Cascaded buck converter |
| P05 | LCL filter damping |
| P06 | EV charging station |
| P07 | Battery SOC EKF |
| P08 | Induction machine dq dynamics |
| P09 | Two-area load-frequency control |
| P10 | Synthetic power-quality classification |
| M11 | DC microgrid constant-power load |
| M12 | Grid-forming inverter synchronization proxy |
| M13 | Battery storage dynamic-programming dispatch |
| M14 | Transformer hotspot thermal response |
| M15 | PMSM synthetic sensorless estimation |
| M16 | Educational radial-network inverse-time relay margins |
| M17 | Abstract MMC capacitor balancing |
| M18 | PV partial-shading maximum-power search |
| M19 | Ideal active harmonic compensation |
| M20 | Simplified wind-energy/overspeed response |

## Run
Use MATLAB Online or compatible base MATLAB. For P01–P10, enter the **P01-P10/numerical_compat** folder and run `run_native_evidence`. This is the exact recorded graphics-disabled source set. The **original** folder preserves the originals for provenance, not a passing GUI claim. For M11–M20, enter **M11-M20** and run `BatchNativeEvidence`. Numeric CSVs and wrapper status are emitted in a fresh folder. `RunAll` and `PlotResults` are preserved original utilities; no native graphics claim. `reference.py` with NumPy/SciPy independently checks the M11–M20 synthetic model equations, distinct from MATLAB evidence.
See exact recorded CSV status files under each evidence folder and SHA256SUMS for provenance. Archived binary MAT files, raw logs, reports, private path identifiers and unrelated material intentionally excluded.

## Limitations
Synthetic, reduced-order models and parameter assumptions; not approved electrical-installation, relay-setting, battery-management or grid-control designs. No physical system testing or industrial deployment. Research references and equations in the source comments are educational context only.
