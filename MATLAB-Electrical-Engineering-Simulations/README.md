# MATLAB Electrical Engineering Simulations
**Prince Kumar — Electrical Engineering educational portfolio**

20 independent virtual numerical studies in the original release. Historical MATLAB Online R2026b Update 2 (GLNXA64) reports and the retained numerical status CSVs record **P01–P10 10/10 PASS**, **M11–M20 10/10 PASS** and 64 M11–M20 scenario rows. The present documentation audit re-read those status CSVs; original raw session logs are excluded from this public edition and licensed MATLAB was not independently rerun. Original P01–P10 graphical exports were reported failed; the separate graphics-disabled compatibility variant recorded 10/10 numerical PASS. Python reference checks and the recorded numerical results are separate evidence scopes. No Simulink blocks, native GUI recording, physical validation, or safety certification claimed. For the later ten studies and the precise full-collection scope, see [release overview](RELEASE_OVERVIEW.md).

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
Use MATLAB Online or compatible base MATLAB. For P01–P10, enter the **P01-P10/numerical_compat** folder and run `run_native_evidence`. This is the retained graphics-disabled source set associated with the recorded numerical status. The **original** folder preserves the originals for provenance, not a passing GUI claim. For M11–M20, enter **M11-M20** and run `BatchNativeEvidence`. Numeric CSVs and wrapper status are emitted in a fresh folder. `RunAll` and `PlotResults` are preserved original utilities; no native graphics claim. `reference.py` with NumPy/SciPy independently checks the M11–M20 synthetic model equations, distinct from the reported native numerical evidence.
See the retained [P01–P10 status CSV](P01-P10/evidence/status.csv) and [M11–M20 native status CSV](M11-M20/evidence/native_status.csv). SHA256SUMS files are historical release integrity records; the source and result files remain unchanged, and the earlier README is preserved in Git history. Archived binary MAT files, raw logs, reports, private path identifiers and unrelated material intentionally excluded.

## Limitations
Synthetic, reduced-order models and parameter assumptions; not approved electrical-installation, relay-setting, battery-management or grid-control designs. No physical system testing or industrial deployment. Research references and equations in the source comments are educational context only.
