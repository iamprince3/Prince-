from pathlib import Path
import os,sys,re,subprocess, json, csv, hashlib, zipfile
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor,white
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.lib.utils import simpleSplit
ROOT=Path(__file__).resolve().parent
D=ROOT/'projects'
D.mkdir(exist_ok=True)
P=[
('11_DCLINK','DC-link precharge dynamics','Industrial drive startup','24 V supply; 100 ohm and 47 ohm precharge alternatives; 1 mF link capacitor; 10 kohm bleed.','Vfinal=Vin*Rb/(Rp+Rb); tau=(Rp||Rb)*C; V(t)=Vfinal*(1-exp(-t/tau)).','Model does not include switching arc, ESR, thermal design, contactor sequencing or live HV.'),
('12_BATTERY_ECM','Battery equivalent circuit identification','Battery pulse load characterization','3.7 V ideal cell; 50 mohm series resistance; 20 mohm polarization branch; 500 F effective capacitor; 1 A pulse.','Vterminal=Voc-I*R0-I*R1*(1-exp(-t/(R1*C1))). Recovery is exponential after pulse release.','Single linear ECM at fixed SOC and temperature; no aging, nonlinear chemistry or physical cell test.'),
('13_RTD','PT100 ratiometric bridge conditioning','Industrial temperature instrumentation','1 V bridge excitation, reference and top resistors 100 ohm, ideal differential gain 20, linear Pt100 model 100+0.385*T.','Vout=20*[Vexc*R(T)/(100+R(T))-Vexc/2]. Differential bridge output is nonlinear despite linear RTD.','Linearized sensor resistance, ideal amplifier, no lead compensation or calibration against a real RTD.'),
('14_SALLENKEY','Sallen-Key sensor anti-alias filter','Industrial data acquisition','Unity gain ideal buffer; R1=R2=10 kohm; C1=22 nF feedback, C2=11 nF ground.','H(s)=1/(1+2*R*C2*s+R^2*C1*C2*s^2); f0=1/(2*pi*R*sqrt(C1*C2)); Q=0.707.','Ideal amplifier has no finite gain-bandwidth, noise, slew rate, input loading or component tolerances.'),
('15_TIA','Photodiode transimpedance front end','Optical industrial inspection sensor','50 microamp optical current pulse, 100 kohm feedback and 100 pF feedback capacitance. Ideal opamp gain 1e6.','Vout=-I*Rf; tau=Rf*Cf; t10-90=ln(9)*tau.','Ideal current-source photodiode; excludes junction capacitance, noise, stability margins and supply clipping.')]
DECKS={
'11_DCLINK':{'R100':'''DC link baseline
Vbus bus 0 PULSE(0 24 1m 1u 1u 5 10)
Rpre bus out 100
Cdc out 0 1m
Rbleed out 0 10k
.tran 0.2m 0.7
.end''','R47':'''DC link comparison
Vbus bus 0 PULSE(0 24 1m 1u 1u 5 10)
Rpre bus out 47
Cdc out 0 1m
Rbleed out 0 10k
.tran 0.2m 0.7
.end'''},
'12_BATTERY_ECM':{'pulse':'''Battery ECM
Voc oc 0 3.7
Rohm oc x 0.05
Rpol x out 0.02
Cpol x out 500
Iload out 0 PULSE(0 1 2 1m 1m 30 100)
.tran 0.02 65
.end'''},
'13_RTD':{'sweep':'''PT100 ratiometric bridge
Vexc exc 0 1
Vtemp temp 0 0
R1 exc p 100
R2 exc ref 100
R3 ref 0 100
Bpt p 0 I=V(p)/(100+0.385*V(temp))
Eamp out 0 p ref 20
.dc Vtemp 0 100 1
.end'''},
'14_SALLENKEY':{'ac':'''Sallen-Key anti-alias filter
Vin in 0 DC 0 AC 1
R1 in x 10k
R2 x y 10k
C1 x out 22n
C2 y 0 11n
Ebuffer out 0 y 0 1
.ac dec 100 10 1Meg
.end'''},
'15_TIA':{'pulse':'''Optical current to voltage
Iphoto 0 neg PULSE(0 50u 10u 10n 10n 100u 300u)
Eamp out 0 0 neg 1Meg
Rf out neg 100k
Cf out neg 100p
.tran 0.1u 150u
.end'''}
}
def read(p):
 with p.open() as f:
  h=[]
  for l in f:
   if l.startswith('Values:'):break
   h.append(l)
  s=''.join(h); n=int(re.search(r'No. Variables:\s*(\d+)',s).group(1)); m=int(re.search(r'No. Points:\s*(\d+)',s).group(1)); names=[l.split()[1] for l in h if re.match(r'\s+\d+\s+',l)]
  v=[l.strip().split()[-1] for l in f if l.strip()]
  a=np.array([complex(*map(float,t.split(','))) for t in v] if 'Flags: complex' in s else v,dtype=complex if 'Flags: complex' in s else float).reshape(m,n)
  return dict(zip(names,a.T))
def checks(m,name,actual,expected,tol,unit):
 m.append(dict(check=name,actual=float(actual),expected=float(expected),abs_tolerance=float(tol),unit=unit,PASS=bool(abs(actual-expected)<=tol)))
def at(t,v,x):return float(np.interp(x,t,v))
def makeplot(key,rr):
 f,ax=plt.subplots(figsize=(8,3.45),layout='constrained')
 m=[]; c=lambda name,a,e,t,u:checks(m,name,a,e,t,u)
 if key=='11_DCLINK':
  cross=[]
  for n,d in rr.items():
   r=int(n[1:]); t=d['time']; v=d['v(out)']; vf=24*10000/(r+10000); tau=(r*10000/(r+10000))*.001
   ref=vf*(1-np.exp(-np.maximum(t-.0010005,0)/tau))
   ax.plot(t*1000,v,label=f'{r} ohm actual'); ax.plot(t*1000,ref,'--',lw=1,label=f'{r} ohm formula')
   c(n+' initial current',-d['i(vbus)'][np.argmin(abs(t-.00101))],24/r,.006,'A')
   c(n+' 63.2% voltage',at(t,v,.0010005+tau),vf*(1-np.exp(-1)),.025,'V')
   c(n+' 95% time',np.interp(.95*vf,v,t)-.0010005, -tau*np.log(.05),.001,'s')
   c(n+' final voltage',v[-1],vf,.03,'V')
  ax.set(xlabel='Time (ms)',ylabel='DC link voltage (V)')
 elif key=='12_BATTERY_ECM':
  d=rr['pulse']; t=d['time']; v=d['v(out)']; dur=np.maximum(t-2.0005,0); pol=.02*(1-np.exp(-dur/10)); ref=3.7-np.where(t<2,0,np.where(t<32.001,.05+pol,.02*(1-np.exp(-30/10))*np.exp(-(t-32.001)/10)))
  ax.plot(t,v,label='actual terminal');ax.plot(t,ref,'--',label='analytical')
  for x in [1,2.01,12,31.9,32.01,42,64]:c(f'Voltage at {x}s',at(t,v,x),at(t,ref,x),.0015,'V')
  ax.set(xlabel='Time (s)',ylabel='Terminal voltage (V)')
 elif key=='13_RTD':
  d=rr['sweep']; t=d['v(temp)']; v=d['v(out)']; r=100+.385*t; ref=20*(r/(100+r)-.5)
  ax.plot(t,v,label='actual bridge');ax.plot(t,ref,'--',label='analytical')
  for x in [0,20,40,60,80,100]:c(f'Bridge output at {x} C',at(t,v,x),at(t,ref,x),.0001,'V')
  c('Full sweep worst error',np.max(abs(v-ref)),0,.0001,'V');ax.set(xlabel='Model temperature (C)',ylabel='Conditioned output (V)')
 elif key=='14_SALLENKEY':
  d=rr['ac']; t=d['frequency'].real; v=20*np.log10(abs(d['v(out)'])); s=2j*np.pi*t; ref=20*np.log10(abs(1/(1+2*10000*11e-9*s+10000**2*22e-9*11e-9*s*s)))
  ax.semilogx(t,v,label='actual response');ax.semilogx(t,ref,'--',label='analytical')
  for x in [10,100,1000,10000,100000,1000000]:c(f'Gain at {x} Hz',at(t,v,x),at(t,ref,x),.015,'dB')
  fc=1/(2*np.pi*10000*np.sqrt(22e-9*11e-9));c('Cutoff frequency',np.interp(-3.0103,v[::-1],t[::-1]),fc,1,'Hz');ax.set(xlabel='Frequency (Hz)',ylabel='Gain (dB)')
 elif key=='15_TIA':
  d=rr['pulse']; t=d['time']; v=d['v(out)']; u=np.maximum(t-10.005e-6,0); ref=-5*(1-np.exp(-u/10e-6));ref=np.where(t>110.015e-6,-5*(1-np.exp(-100e-6/10e-6))*np.exp(-(t-110.015e-6)/10e-6),ref)
  ax.plot(t*1e6,v,label='actual TIA');ax.plot(t*1e6,ref,'--',label='analytical')
  for x in [5,20,40,75,100,140]:c(f'Output at {x} us',at(t,v,x*1e-6),at(t,ref,x*1e-6),.008,'V')
  tsel=t<100e-6; rise=np.interp(4.5,-v[tsel],t[tsel])-np.interp(.5,-v[tsel],t[tsel]);c('10-90 rise time',rise,np.log(9)*10e-6,.2e-6,'s')
  ax.set(xlabel='Time (us)',ylabel='Transimpedance output (V)')
 ax.grid(alpha=.24);ax.legend(fontsize=8,ncol=2);ax.spines[['top','right']].set_visible(False)
 f.savefig(D/key/'actual_vs_equation.png',dpi=180);plt.close(f);return m
def report(meta,m):
 key,title,field,params,eq,lim=meta
 path=D/key; pdf=path/'Technical_Report.pdf';c=canvas.Canvas(str(pdf),pagesize=A4);w,h=A4
 col=HexColor({'11_DCLINK':'#245D9C','12_BATTERY_ECM':'#93611E','13_RTD':'#973D59','14_SALLENKEY':'#433F88','15_TIA':'#246A88'}[key]);ink=HexColor('#202B3B')
 def block(label,body,y):
  c.setFillColor(col);c.setFont('Helvetica-Bold',12);c.drawString(44,y,label)
  c.setFont('Helvetica',10);c.setFillColor(ink)
  for line in simpleSplit(body,'Helvetica',10,w-88):y-=15;c.drawString(44,y,line)
  return y-30
 c.setFillColor(HexColor('#101B2A'));c.rect(0,0,w,h,fill=1,stroke=0);c.setFillColor(col);c.rect(0,h-20,w,20,fill=1,stroke=0)
 c.setFillColor(white);c.setFont('Helvetica',12);c.drawString(44,h-65,'ELECTRICAL ENGINEERING / CIRCUIT SIMULATION')
 c.setFont('Helvetica-Bold',30);c.drawString(44,h-122,'SPICE '+key[:2])
 y=h-173
 for line in simpleSplit(title,'Helvetica-Bold',27,w-88):c.setFont('Helvetica-Bold',27);c.drawString(44,y,line);y-=35
 c.setFont('Helvetica',13);c.drawString(44,y-20,field)
 c.drawImage(str(path/'actual_vs_equation.png'),44,280,w-88,220,preserveAspectRatio=True)
 c.setFont('Helvetica-Bold',22);c.drawString(44,206,f"{sum(x['PASS'] for x in m)}/{len(m)} checks passed")
 c.setFont('Helvetica',11);c.drawString(44,178,'Actual ngspice numerical solver vs independent circuit equations.')
 c.drawString(44,155,'Native LTspice and physical hardware: not tested.')
 c.setFont('Helvetica-Bold',14);c.drawString(44,82,'Prince Kumar  |  B.Tech Electrical Engineering')
 c.setFont('Helvetica',10);c.drawString(44,63,'29 December 2026  /  Educational engineering portfolio')
 c.showPage()
 c.setFillColor(col);c.rect(0,h-55,w,55,fill=1,stroke=0);c.setFillColor(white);c.setFont('Helvetica-Bold',15);c.drawString(44,h-34,'MODEL, ANALYSIS AND VERIFICATION')
 y=block('Engineering model',params,h-85)
 y=block('Analytical reference',eq,y)
 y=block('Scope and limitations',lim,y)
 c.setFont('Helvetica-Bold',11);c.setFillColor(col);c.drawString(44,y,'Acceptance checks (absolute error tolerance)'); y-=20
 c.setFont('Helvetica-Bold',9);c.setFillColor(ink)
 for x,a in [(44,'Check'),(262,'Actual'),(351,'Expected'),(439,'Tolerance'),(524,'Status')]:c.drawString(x,y,a)
 y-=20
 for a in m:
  if y<100: raise RuntimeError('table overflow')
  c.setFont('Helvetica',9);c.drawString(44,y,(a['check']+' ('+a['unit']+')')[:40]);c.drawString(262,y,f"{a['actual']:.6g}");c.drawString(351,y,f"{a['expected']:.6g}");c.drawString(439,y,f"{a['abs_tolerance']:.3g}");c.drawString(524,y,'PASS' if a['PASS'] else 'FAIL');y-=19
 y=block('Reproducibility', 'Run the supplied SPICE decks with ngspice shared library and the provided Python runner. Actual plots, raw numerical data, logs and check JSON are included. LTspice netlist compatibility intended; native LTspice execution still pending.',y-14)
 c.setFont('Helvetica',8);c.setFillColor(ink);c.drawString(44,32,'Documentation: ngspice.sourceforge.io/docs.html  |  analog.com/ltspice');c.drawRightString(w-44,32,'02 / 02');c.showPage();c.save()
allm=[]
for key,*_ in P:
 dr=D/key;dr.mkdir(exist_ok=True); rr={}
 for n,s in DECKS[key].items():
  deck=dr/(n+'.cir');deck.write_text(s+'\n')
  subprocess.run([sys.executable,str(ROOT/'simulate.py'),str(deck)],check=True)
  d=read(deck.with_suffix('.raw'));rr[n]=d
  np.savez_compressed(deck.with_suffix('.npz'),**d)
  assert all(np.isfinite(a).all() for a in d.values())
  deck.with_suffix('.raw').unlink()
 m=makeplot(key,rr)
 (dr/'checks.json').write_text(json.dumps(m,indent=2))
 allm.extend([dict(project=key,**a) for a in m]);report(next(x for x in P if x[0]==key),m)
 print(key,[(a['check'],a['actual'],a['expected']) for a in m if not a['PASS']],sum(x['PASS'] for x in m),len(m))
(ROOT/'acceptance_checks.csv').write_text('')
with (ROOT/'acceptance_checks.csv').open('w') as f:
 wr=csv.DictWriter(f,fieldnames=list(allm[0]));wr.writeheader();wr.writerows(allm)
(ROOT/'README.md').write_text('# SPICE 11-15 | five additional low-voltage circuit studies\n\nIndependent projects, actual ngspice shared library simulations and analytical verification; native LTspice/physical hardware not tested.\n\n'+'\n'.join(f'- {k}: {t}' for k,t,*_ in P)+'\n\nRun: python build.py (requires libngspice, numpy, matplotlib, reportlab). Individual portable .cir decks can be opened in compatible SPICE tools. No vendor models or proprietary assets. Source and simulation data are included per project.\n')
