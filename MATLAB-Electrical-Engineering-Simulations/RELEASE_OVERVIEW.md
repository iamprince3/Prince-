# MATLAB Electrical Engineering Simulations — complete numerical source collection

30 independent synthetic/reduced-order educational studies, with independent numerical reference checks and historical reported MATLAB Online numerical results. The current audit re-read retained status/result CSVs and independently compared the M21–M30 numerical data; no licensed MATLAB rerun or raw session-log verification was performed.

| Batch | Studies | Source and evidence |
| --- | ---: | --- |
| P01–P10 | 10 | [Original and numerical-only compatibility source](P01-P10/) with retained numerical status/results |
| M11–M20 | 10 | [MATLAB source, reported native numerical CSVs and Python reference](M11-M20/) |
| M21–M30 | 10 | [Exact source and independent Python reference](M21-M30/), plus [retained reported MATLAB result CSVs](M21-M30/native_evidence/matlab_results/) and [retained numerical result summary](M21-M30/native_evidence/native_summary.csv) |

P01–P10 originally encountered graphical-export limitations; the retained graphics-disabled compatibility status reports ten numerical PASS results. The retained M11–M20 status CSV reports 10/10 PASS. Dated M21–M30 verification reports attribute ten numerical PASS results to MATLAB Online R2026b Update 2: the original M21 function and equivalent M22–M30 command-window computational bodies, not complete wrapper/GUI execution. All 5,317 rows of the ten retained output CSVs were independently compared against the separate Python reference CSVs in this audit: finite matching dimensions and maximum elementwise scaled error < 1.21e-8 (denominator max(1, abs(reference)), acceptance 2e-5). This confirms numerical agreement, not independent authentication of the simulator that generated the historical outputs. Native plotting/export was reported unsuccessful. The historical first-20 README has been clarified; `M21-M30/README.md` retains the original reference-only stage. Original raw session logs are not included in this public source edition.

## Run and limitations

Use a writable, isolated copy. See [the original first-20 source instructions](README.md) and [the additional ten independent model instructions](M21-M30/README.md). MATLAB Online or base MATLAB runs are expected; external technology-specific packages may be required for other source paths. No graphical export, live native GUI footage, Simulink block execution, field measurements, equipment design approval, physical validation or safety certification is claimed. All numeric data are synthetic. MATLAB is not included or relicensed. The original code and documentation fall under the [repository MIT license](../LICENSE).

[Historical release-integrity manifest](../RELEASE_SHA256SUMS.txt) — corresponds to the original release checkpoint; README-only clarifications do not modify the numerical or source files.
