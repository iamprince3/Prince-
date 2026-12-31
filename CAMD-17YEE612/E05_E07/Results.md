# Experiments 5–7 — machine design numerical results
Source: CAMD Lab Manual 2025–26, 17YEE612, printed pp. 56–95. The independent reference calculations ran in Python; 109/109 checks passed. The MATLAB scripts implement the model separately and save native CSVs and plots when run. Native MATLAB execution status not yet confirmed.

## E05 — AC winding design
Given: 50 MVA, 66/132 kV, 50 Hz, 3-phase core type, CRGO, Bm 1.55 T, J 3.5 A/mm², steel density 7600 kg/m³, window ratio 3, PF 0.9. Preliminary assumptions: Y–Y, Kt=.65, Kw=12/(30+132), cruciform area factor .56; stamp widths .85d and .53d; yoke 1.15Ai; stacking .9; winding active height .82Hw and packing .72; radial gaps 50 and 80 mm; warm copper resistivity .021 ohm·mm²/m. Illustrative CRGO specific loss 1.1(B/1.5)^1.8 W/kg (no measured material data).
  
Key equations: Et=Kt√(S/3000), N=ceil(Vphase/Et), Ai=Eturn/(4.44fBm), Aw=S/(3.33fBmAiKwJ), R=ρNLmt/a, Pcu=3ΣI²R, η=100Pout/(Pout+Pcu+Pi).

| Result | Value |
|---|---:|
| Net core area | 0.243649 m² |
| LV/HV turns | 455/909 |
| LV/HV mean length per turn | 2.4861/3.1882 m |
| LV/HV resistance | 0.190089/0.973996 ohm |
| Iron loss | 33.9774 kW |
| Copper loss | 248.8455 kW |
| Total loss | 282.8229 kW |
| Estimated efficiency | 99.37543% |

Flux sweep: 1.35–1.60 T in 0.05 T increments; copper loss decreases from 261.845 to 245.983 kW with all other assumptions fixed. HV taps generally lower current stress and permit finer voltage change; circular coils distribute radial short-circuit forces more evenly than rectangular ones.

## E06 — transformer optimization
Actual problem rating 50 MVA notwithstanding title "small transformer". Four exact format (Kt, Bm, Hw/Ww, J) alternatives:
| Variant | Kt | Bm T | Ratio | J A/mm² | Ai m² | Pi kW | Pcu kW | Efficiency % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|1|0.62|1.50|2.5|3.50|0.240146|31.216|261.740|99.3532|
|2|0.64|1.35|3.0|3.40|0.275502|30.866|257.203|99.3639|
|3|0.68|1.55|3.5|3.30|0.254864|36.945|226.967|99.4169|
|4|0.70|1.60|2.0|3.45|0.254213|34.810|234.210|99.4057|
Best efficiency/minimum copper loss: variant 3. Minimum iron loss: variant 2. Minimum core area: variant 1. Selection restricted to these four candidates and same illustrative model as E05. Distribution transformers emphasize low no-load losses and all-day efficiency; power units emphasize loaded duty. Window space factor accounts for winding and insulation occupation and the volts/turn square root rule follows geometrically similar designs with fixed electric and magnetic loading.

## E07 — design of induction motor
Given 30 kW, 440 V, 6 pole, 50 Hz, delta winding, Bav=.48 T, ac=26000 A-cond/m, η=.88, PF=.86, kw=.955; assumption L/pole pitch=1, integral slots by choosing conductors per slot near 18, double-layer winding.
Q=Pout/(ηPF), ns=2f/p, Co=11kwBavac×10⁻³, Q=CoD²Lns, L=πD/p, Φ=BavπDL/p, Traw=Vphase/(4.44fkwΦ).
| Case | B T | ac A-cond/m | D m | L m | Traw | slots | turns/phase |
|---|---:|---:|---:|---:|---:|---:|---:|
|0|0.48|26000|0.3260|0.1707|148.39|54|144|
|1|0.55|26000|0.3115|0.1631|141.81|54|144|
|2|0.40|26000|0.3464|0.1814|157.69|54|162|
|3|0.48|30000|0.3108|0.1627|163.24|54|162|
|4|0.48|20000|0.3558|0.1863|124.58|36|120|
Base input apparent power 39.6406 kVA; synchronous speed 1000 rpm. Higher loadings decrease required volume but saturation and thermal effects constrain realizability. Rounded winding turns cause actual Bav/ac to differ from targets. Increased airgap affects magnetizing current and power factor; rotor slot selection needs harmonic/torque/strength evaluation. These are preliminary dimensions, not a fabrication drawing.

## How to execute in MATLAB
Set Current Folder to E05_E07 and run:
    E05_AC_Winding
    E06_Transformer_Optimization
    E07_Induction_Motor
The scripts use base MATLAB functions and save native output under MATLAB_Output. The independent reference exports are under Reference/ and Graphs/.
