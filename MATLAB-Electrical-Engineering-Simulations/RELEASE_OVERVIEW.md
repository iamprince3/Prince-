# MATLAB Electrical Engineering Simulations — complete numerical source collection

30 independent synthetic/reduced-order educational studies, verified by actual previous MATLAB Online numerical runs (not a new numerical test during source publication).

| Batch | Studies | Source and evidence |
| --- | ---: | --- |
| P01–P10 | 10 | [Original and numerical-only compatibility source](P01-P10/) with recorded native results |
| M11–M20 | 10 | [MATLAB source, native numerical CSVs and Python reference](M11-M20/) |
| M21–M30 | 10 | [Exact source and independent Python reference](M21-M30/), plus [native MATLAB result CSVs](M21-M30/native_evidence/matlab_results/) and [native result summary](M21-M30/native_evidence/native_summary.csv) |

P01–P10 originally encountered graphical-export limitations; the recorded graphics-disabled compatibility variant passed all ten numerical studies. M11–M20 10/10 prior native numerical PASS. M21–M30 10/10 actual native numerical PASS, 5,317 rows independently checked against reference tolerances. Historical `README.md` describes only the first 20 models; `M21-M30/README.md` reflects its original reference-only stage and is superseded for numerical execution scope by the separate actual recorded native CSVs. Neither historical file is overwritten.

## Run and limitations

Use a writable, isolated copy. See [the original first-20 source instructions](README.md) and [the additional ten independent model instructions](M21-M30/README.md). MATLAB Online or base MATLAB runs are expected; external technology-specific packages may be required for other source paths. No graphical export, live native GUI footage, Simulink block execution, field measurements, equipment design approval, physical validation or safety certification is claimed. All numeric data are synthetic. MATLAB is not included or relicensed. The original code and documentation fall under the [repository MIT license](../LICENSE).

[Release-integrity manifest](../RELEASE_SHA256SUMS.txt)
