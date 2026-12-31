# Experiment 3 — optimum choke coil design
Manual printed pp. 27–40 (PDF 38–51). Inputs: 230 V rms, 4 A rms, 50 Hz, Bm=1.0 T, current density 2.3 A/mm²; lamination stacking factor 0.9. VA rating 920; Table 3.1 linear interpolation at half VA (460 VA) gives 2.12 turns/V. Ceiling gives 488 turns; peak flux = V/(4.44 f N) = 0.00212302 Wb. Net core area = flux/B; gross area = net/0.9; square limb width = sqrt(gross). Conductor area requirement I/J, wire diameter sqrt(4 I/(pi J)); select actual 1.5 mm, medium enamel 1.605 mm from Table 3.2. Actual wire section = pi d²/4; space factor 0.8(d/di)^3; window = 1.2 N a_actual / space factor. For ideal choke L=V/(2 pi f I); total effective air gap g=mu0 N² Ac/L, neglect iron reluctance, fringing and winding resistance. Two identical physical gaps each g/2.
 
| Quantity | Iron B=1.0 T | Illustrative cast steel B=1.2 T |
| --- | ---: | ---: |
| Net core mm² | 2123.02 | 1769.19 |
| Gross core mm² | 2358.92 | 1965.76 |
| Limb width mm | 48.57 | 44.34 |
| Turns | 488 | 488 |
| Required wire diameter mm | 1.488 | 1.488 |
| Selected bare / enamel mm | 1.500 / 1.605 | 1.500 / 1.605 |
| Bare area mm² | 1.76715 | 1.76715 |
| Window mm² | 1584.66 | 1584.66 |
| Rated inductance H | 0.183028 | 0.183028 |
| Total effective air gap mm | 3.47126 | 2.89271 |

Air gap sweep multiples 1.5, 2, 2.5, 3, 3.5, 4; inductance respectively 0.122019, 0.091514, 0.073211, 0.061009, 0.052294, 0.045757 H.
Conclusion: larger effective air gap decreases inductance inversely for fixed turns and geometry. Higher assumed permissible flux density reduces core area by 16.7%; winding design held constant. A choke limits AC current with reactive impedance and less real power dissipation than equivalent resistance; practical copper and core losses remain. Cast-steel 1.2 T is a scenario, not a guaranteed material rating. This is not a fabrication-validated model.

# Experiment 4 — 250 kVA three-phase distribution transformer
Manual printed pp. 41–55 (PDF 52–66). Inputs: 250 kVA, 11 kV/430 V line, 50 Hz, B=1 T, J=2.3 A/mm², density 7600 kg/m³, window height/width=3, two-stepped cruciform core, Grade 92 hot-rolled silicon steel, oil immersed/naturally cooled. Star-star assumed for phase turns. Preliminary empirical Et=0.45 sqrt(per-phase kVA); turns rounded upward; use maximum actual phase volts/turn. Ai=E/(4.44 f B), core diameter sqrt(Ai/0.56); stampings 0.85d and 0.53d. Kw=10/(30+HV_kV); window area S/(3.33 f B Ai Kw J). Hw=sqrt(3Aw), Ww=sqrt(Aw/3), D=Ww+largest stamping, Ay=1.15Ai, Dy=largest stamping, Hy=Ay/(0.9Dy); overall width=2D+largest stamping, height=Hw+2Hy. Core mass=3AiHw rho; yoke mass=2AyW rho. No measured Grade 92 loss curve provided: use **illustrative** 2(B/1.5)^1.8 W/kg; yoke B=B_core/1.15.

| Quantity | Baseline |
| --- | ---: |
| Initial volts/turn | 4.107919 |
| Actual maximum volts/turn | 4.105270 |
| HV / LV turns | 1547 / 61 |
| Net core mm² | 18492.21 |
| Stampings mm | 154.46 / 96.31 |
| Window mm² | 144741.48 |
| Window height / width mm | 658.96 / 219.65 |
| Limb spacing mm | 374.11 |
| Net yoke area mm² | 21266.04 |
| Yoke height / depth mm | 152.98 / 154.46 |
| Overall height / width mm | 964.91 / 902.69 |
| Core / yoke mass kg | 277.83 / 291.79 |
| Core / yoke specific loss W/kg | 0.96397 / 0.74957 |
| Core / yoke estimated iron loss W | 267.82 / 218.71 |
| Total estimated iron loss W | 486.54 |

Sweep B=1.0–1.5 T in 0.1 T steps gives total iron loss 486.54, 519.45, 551.62, 583.14, 614.07, 644.46 W. Core area decreases while illustrative iron loss rises. Core-type windings encircle limbs; shell-type core surrounds windings, commonly alternating winding sections. CRGO reduces loss and improves permeability along rolling direction, with correct lamination orientation required. Empirical geometry and loss curve do not establish thermal, dielectric or practical performance; replace assumed data with approved material curve.

## Execution and verification
E03_Choke.m and E04_Transformer.m are MATLAB scripts with no additional toolbox. Run each in its own working folder; they output CSV and graphs. Native MATLAB execution not verified at authoring; the included reference.py actually executed 11 grouped NumPy checks and emitted four plots and four CSVs. The reference graphs are labelled accordingly.
