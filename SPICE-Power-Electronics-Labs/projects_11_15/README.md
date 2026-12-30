# SPICE 11-15 | five additional low-voltage circuit studies

Independent projects, actual ngspice shared library simulations and analytical verification; native LTspice/physical hardware not tested.

- 11_DCLINK: DC-link precharge dynamics
- 12_BATTERY_ECM: Battery equivalent circuit identification
- 13_RTD: PT100 ratiometric bridge conditioning
- 14_SALLENKEY: Sallen-Key sensor anti-alias filter
- 15_TIA: Photodiode transimpedance front end

Run: python build.py (requires libngspice, numpy, matplotlib, reportlab). Individual portable .cir decks can be opened in compatible SPICE tools. No vendor models or proprietary assets. Source and simulation data are included per project.
