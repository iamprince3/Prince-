# SPICE Power Electronics Labs
**Prince Kumar — Electrical Engineering educational portfolio**

Ten independent educational investigations, 15 original SPICE netlists including comparative variants. Authentic recorded ngspice 44.2 shared-library numerical evidence: first four **40/40**, six companion studies **18/18** defined checks. Native LTspice was not executed; the circuits are plain SPICE netlists and may require dialect adaptation. No physical prototype, fabricated screenshots, industrial certification, or real equipment-operating instructions.

| ID | Model |
|---|---|
| 01 | Active EMI input damping |
| 02 | Isolated current-sense conditioning |
| 03 | Synchronous buck transient/soft-start comparison |
| 04 | Three-phase SPWM output filter |
| 05 | SEPIC load-step response |
| 06 | Two-phase boost ripple cancellation |
| 07 | LLC resonant-tank frequency response |
| 08 | Switched-capacitor voltage doubler |
| 09 | Flying-capacitor equalization |
| 10 | Half-bridge deadtime sensitivity |

## Replay
Open a netlist in a compatible SPICE simulator; the provided models use generic educational components and synthetic parameters. For companion 05–10 studies, the exact Python shared-C-API runner is included: in a compatible Linux environment, install ngspice shared library and NumPy, then use `python tools/simulate_05_10.py projects_05_10/05_SEPIC.cir` on a writable copy. It writes raw numeric output and a log next to the circuit. Original 01–04 netlists can be run in ngspice; companion verification results and first-four acceptance criteria are preserved under evidence. The preview CSV files are samples of the actual solver output, not images of LTspice. No new solver execution occurred during staging.
All models are low-voltage or abstract circuit simulations, not for direct construction/installation. Vendor simulators, libraries and proprietary device models are not distributed.

## References
[ngspice documentation](https://ngspice.sourceforge.io/docs.html) · [Shared-library API](https://ngspice.sourceforge.io/shared.html) · [LTspice official page](https://www.analog.com/en/resources/design-tools-and-calculators/ltspice-simulator.html)
