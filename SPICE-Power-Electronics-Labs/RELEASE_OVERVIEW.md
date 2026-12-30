# SPICE Power Electronics Labs — complete source collection

15 independent educational electrical circuit investigations using plain SPICE netlists, actual recorded ngspice numerical solution data, analytical checks, and portable reproduction utilities. No native LTspice GUI execution or real hardware validation is claimed. All component values are illustrative low-voltage or abstract educational models, not direct installation instructions.

| Batch | Models | Evidence |
| --- | ---: | --- |
| 01–04 | 4 | [Original netlists](projects_01_04/) and recorded earlier 40/40 scoped checks |
| 05–10 | 6 | [Original comparative netlists](projects_05_10/), [earlier ngspice numeric evidence](evidence/), 18/18 scoped checks |
| 11–15 | 5 | [Additional circuit sources and numerical validation](projects_11_15/projects/), [36/36 check records](projects_11_15/acceptance_checks.csv), finite numerical NPZ arrays |

The earlier 10-model `README.md` and its manifest are preserved exactly as historical documentation. The added project group is independent: DC-link precharge, battery equivalent circuit, PT100 bridge, Sallen–Key filtering and photodiode transimpedance front end. Combined historical numerical acceptance: 94 defined checks, not a physical laboratory certification.

## Replay and limits

Use an isolated writable copy of these educational SPICE decks; see [original replay instructions](README.md) and [additional model instructions](projects_11_15/README.md). The actual recorded solver was ngspice 44.2; some dialect adaptations may be necessary for other tools. Data arrays in the supplied .npz files are numerical, inspected with object/pickle loading disabled. The repository does not redistribute proprietary simulator binaries, vendor models or private raw logs, and no native LTspice GUI, real prototype, hardware, industrial deployment or safety certification is claimed. The original code and documentation fall under the [repository MIT license](../LICENSE).

[Release-integrity manifest](../RELEASE_SHA256SUMS.txt)
