# Computer Aided Machine Design — computational experiments (17YEE612)

Original educational MATLAB-compatible source, reproducible numerical reference data, explanatory engineering diagrams and calculated plots. Eight experiments, not ten. The original faculty manual and private documentation are excluded.

## Execution evidence

- Numerical cores of E01–E07 separately executed in **GNU Octave Online 9.3.0** (31 December 2026). Returned PASS markers for all seven; E02–E07 also produced native Octave/Gnuplot figures.
- Independent Python/NumPy reference calculations and verification logs are included: 109 checks for E05–E07, 11 grouped E03/E04 checks, and additional E01/E02 checks. All recorded checks passed.
- Included PNG **reference plots** were generated with Python, not captured MATLAB screenshots. Conceptual diagrams are illustrative, not fabrication drawings.
- Licensed MATLAB execution of complete .m export scripts remains unverified. No physical measurement, lab attendance or industrial visit is claimed.

## Experiment index

| No. | Topic | Outcome |
|---|---|---|
| E01 | CAD software survey, matrix inverse | Numerical matrix identity checked |
| E02 | Matrix solve and parametric trajectory | Network residual and periodicity checked |
| E03 | Choke coil | 488 turns; 0.183028 H (ideal model) |
| E04 | 250 kVA transformer | 486.54 W illustrative iron loss |
| E05 | 50 MVA winding analysis | 99.37543% estimated efficiency |
| E06 | Four transformer design variants | Variant 3 best modeled efficiency |
| E07 | Induction motor sensitivity | 0.3260 m bore; 54 slots, 144 turns |
| E08 | Industrial visit | Blank evidence worksheet, not a simulation or claimed visit |

From licensed MATLAB, set the Current Folder to this directory and invoke `run_all_camd`. The individual .m scripts and helper functions remain in their original grouped directories. Read the assumptions in the accompanying Results.md files. Numerical reference Python scripts can be rerun with NumPy and Matplotlib. Transformer material loss curves, winding factors, packing, and clearances are explicitly illustrative where material data is missing. Engineering design requires real thermal, dielectric, mechanical and material verification.

## Diagrams and calculated evidence

### Experiment 01

![E01 conceptual diagram](diagrams/E01_diagram.png)

![E01 calculated reference graph](E01_E02_E08/E01_inverse_reference.png)

### Experiment 02

![E02 conceptual diagram](diagrams/E02_diagram.png)

![E02 calculated reference graph](E01_E02_E08/E02_displacement_reference.png)

### Experiment 03

![E03 conceptual diagram](diagrams/E03_diagram.png)

![E03 calculated reference graph](E03_E04/E03_air_gap_reference.png)

### Experiment 04

![E04 conceptual diagram](diagrams/E04_diagram.png)

![E04 calculated reference graph](E03_E04/E04_iron_loss_reference.png)

### Experiment 05

![E05 conceptual diagram](diagrams/E05_diagram.png)

![E05 calculated reference graph](E05_E07/Graphs/E05_flux_sweep.png)

### Experiment 06

![E06 conceptual diagram](diagrams/E06_diagram.png)

![E06 calculated reference graph](E05_E07/Graphs/E06_variants.png)

### Experiment 07

![E07 conceptual diagram](diagrams/E07_diagram.png)

![E07 calculated reference graph](E05_E07/Graphs/E07_motor.png)

### Experiment 08

![E08 conceptual diagram](diagrams/E08_diagram.png)

