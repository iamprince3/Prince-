import os, pathlib, json, hashlib
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor,white
root=pathlib.Path('.')
(root/'evidence').mkdir(exist_ok=True)
D=[]
def project(i,title,formula,lim,mat,x,y,z,labels,checks,notes):
    assert all(checks.values()), (i,checks)
    f=f'M{i}'
    a=np.column_stack((x,y,z))
    np.savetxt(root/'evidence'/f'{f}.csv',a,delimiter=',',header=','.join(labels),comments='')
    src=f"""function A = {f}(outdir)
% {title}
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
{mat}
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'{f}.csv'));
end
"""
    (root/f'{f}.m').write_text(src)
    fig, axes=plt.subplots(2,1,figsize=(10,6),layout='constrained')
    fig.patch.set_facecolor('#f3f5fa')
    for ax,vals,name,col in zip(axes,[y,z],labels[1:],['#174b8a','#c27419']):
        ax.plot(x,vals,color=col,lw=2);ax.set_ylabel(name);ax.set_xlabel(labels[0]);ax.grid(alpha=.25)
    fig.suptitle(f'{f} | {title}\nActual Python numerical reference — synthetic data',fontsize=13,weight='bold')
    fig.savefig(root/'evidence'/f'{f}.png',dpi=145);plt.close(fig)
    D.append(dict(id=f,title=title,formula=formula,limitation=lim,checks=checks,notes=notes,columns=labels,rows=len(x),minimum=a[:,1:].min(0).tolist(),maximum=a[:,1:].max(0).tolist()))
# 21 sequence phasors
x=np.linspace(0,0.3,61); a0=np.exp(2j*np.pi/3)
V=np.array([np.ones_like(x),a0**2*(1-x),a0*np.ones_like(x)])
seq=np.array([[1,1,1],[1,a0,a0**2],[1,a0**2,a0]])@V/3
y=100*abs(seq[2])/abs(seq[1]);z=abs(seq[0])
project(21,'Negative-sequence voltage unbalance','Vseq = T Vabc / 3; VUF = 100 |V2| / |V1|','Synthetic phasors, no feeder equipment rating or protection setting.',
"""x=(0:0.005:0.3)'; a=exp(2i*pi/3);
V=[ones(size(x)),a^2*(1-x),a*ones(size(x))].';
S=[1 1 1;1 a a^2;1 a^2 a]*V/3;
A=[x,100*abs(S(3,:).')./abs(S(2,:).'),abs(S(1,:).')];
assert(max(abs(A(:,2)-100*x./(3-x)))<1e-10);""",x,y,z,['phase_B_reduction_pu','VUF_pct','zero_sequence_pu'],{'balanced_limit':bool(y[0]<1e-10),'closed_form':bool(np.max(abs(y-100*x/(3-x)))<1e-10),'inverse_transform':bool(np.max(abs(np.array([[1,1,1],[1,a0**2,a0],[1,a0,a0**2]])@seq-V))<1e-10)},'1 pu positive sequence nominal; A,C unchanged; B magnitude is decreased by 0–30%.')
# 22 feeder capacitor reactive compensation
x=np.linspace(0,40e-6,401);f=50;w=2*np.pi*f;V=230;R=30;L=.12
Y=1/(R+1j*w*L)+1j*w*x;S=V**2*np.conj(Y);y=abs(S)/V;z=S.imag
project(22,'Shunt compensation and feeder current','S = V^2 conj(1/(R+jwL)+jwC)','Single-phase sinusoidal steady state; no live installation recommendation.',
"""x=linspace(0,40e-6,401)'; w=2*pi*50; V=230; R=30; L=.12;
S=V^2*conj(1/(R+1i*w*L)+1i*w*x);
A=[x,abs(S)/V,imag(S)];
assert(max(abs(real(S)-V^2*R/(R^2+(w*L)^2)))<1e-9);""",x,y,z,['C_F','source_current_A','reactive_power_var'],{'real_power_invariance':bool(np.ptp(S.real)<1e-9),'Q_linear':bool(np.max(abs(z-(z[0]-w*V**2*x)))<1e-8),'power_factor_peak':bool(y.min()<y[0])},'50 Hz, 230 V RMS, R=30 ohm, L=0.12 H. Sweep C across ideal compensation point.')
# 23 swing dynamics
x=np.linspace(0,12,1201); M=.18;Damp=.35;K=1.8;P=.65; initial=np.arcsin(P/K)
def fun(t,q):return [q[1],(P+(0.12 if 1<=t<2 else 0)-K*np.sin(q[0])-Damp*q[1])/M]
q=solve_ivp(fun,[0,12],[initial,0],t_eval=x,max_step=.005,rtol=1e-8,atol=1e-10).y
y=q[0];z=q[1]
project(23,'Synchronous generator electromechanical swing','M delta_ddot = Pm - K sin(delta) - D delta_dot','Single-machine infinite-bus reduced-order model; no fault-clearing or stability certificate.',
"""x=(0:.01:12)'; M=.18; D=.35; K=1.8; P=.65;
f=@(t,q)[q(2);(P+.12*(t>=1 && t<2)-K*sin(q(1))-D*q(2))/M];
opts=odeset('RelTol',1e-8,'AbsTol',1e-10,'MaxStep',.005);
[~,Q]=ode45(f,x,[asin(P/K);0],opts);
A=[x,Q]; assert(abs(Q(end,1)-asin(P/K))<.005);""",x,y,z,['time_s','rotor_angle_rad','speed_deviation_rad_s'],{'initial_equilibrium':bool(abs(fun(0,[initial,0])[1])<1e-12),'settling':bool(abs(y[-1]-initial)<.005),'bounded':bool(np.max(abs(y))<1)},'Synthetic inertia and damping; 0.12 pu power disturbance during seconds 1–2.')
# 24 polarization
x=np.linspace(.01,.85,169);V0=1.04;b=.045;R=.22;C=.035;Imax=1.
y=V0-b*np.log(1+x/.02)-R*x+C*np.log(1-x/Imax);z=x*y
project(24,'PEM fuel-cell polarization and power envelope','V=V0-b log(1+i/i0)-Ri+c log(1-i/ilim)','Empirical model, no hydrogen-system design or hardware validation.',
"""x=linspace(.01,.85,169)'; V=1.04-.045*log(1+x/.02)-.22*x+.035*log(1-x);
A=[x,V,x.*V]; assert(all(diff(V)<0));""",x,y,z,['current_density_A_cm2','cell_voltage_V','power_density_W_cm2'],{'positive':bool(y.min()>0),'voltage_monotonic':bool(np.all(np.diff(y)<0)),'power_bound':bool(np.all(z<=x*V0))},'Synthetic reversible potential and polarization coefficients; current-density domain restricted below limiting current.')
# 25 supercapacitor cycle
x=np.linspace(0,60,601);dt=x[1]-x[0];Cap=80.; p=np.where((x>=5)&(x<20),1500.,np.where((x>=30)&(x<48),-1100.,0.));E0=.5*Cap*48**2
E=E0+np.r_[0,np.cumsum(p[:-1])*dt];y=np.sqrt(2*E/Cap);z=E/3600
project(25,'Regenerative demand buffer energy cycle','E[k+1]=E[k]+P[k]dt; V=sqrt(2E/C)','Ideal capacitor; ignores ESR, balancing, converters, and device protections.',
"""x=(0:.1:60)'; p=1500*(x>=5 & x<20)-1100*(x>=30 & x<48);
C=80; E=.5*C*48^2+[0;cumsum(p(1:end-1))*.1];
A=[x,sqrt(2*E/C),E/3600]; assert(all(E>0));""",x,y,z,['time_s','capacitor_voltage_V','stored_energy_Wh'],{'exact_energy_balance':bool(abs(E[-1]-E0-(1500*15-1100*18))<1e-8),'cap_relation':bool(np.max(abs(.5*Cap*y*y-E))<1e-7),'positive_energy':bool(E.min()>0)},'48 V initial, 80 F; positive/negative power denotes absorb/discharge. No hardware design.')
# 26 converter line and load small signal
x=np.logspace(0,5,401);w=2*np.pi*x;L=.0012;C=220e-6;R=10;G=24/(1-L*C*w*w+1j*w*L/R);y=20*np.log10(abs(G));z=np.angle(G)*180/np.pi
project(26,'Averaged converter output-filter frequency response','Gvd(s)=Vin/(LC s^2 + (L/R)s +1)','Ideal averaged open-loop plant, not a hardware compensation design.',
"""x=logspace(0,5,401)'; w=2*pi*x;
G=24./(1-.0012*220e-6*w.^2+1i*w*.0012/10);
A=[x,20*log10(abs(G)),angle(G)*180/pi]; assert(abs(A(1,2)-20*log10(24))<.01);""",x,y,z,['frequency_Hz','gain_dB','phase_deg'],{'dc_gain':bool(abs(y[0]-20*np.log10(24))<.01),'high_frequency_rolloff':bool(y[-1]<y[-25]),'stable_poles':bool(np.all(np.real(np.roots([L*C,L/R,1]))<0))},'24 V input, L=1.2 mH, C=220 uF, R=10 ohm. Analysis in frequency domain.')
# 27 thermal identification
x=np.linspace(0,900,181);T0=25.;P=120.;Rth=.35;tau=240.;y=T0+P*Rth*(1-np.exp(-x/tau));z=np.log(np.maximum((T0+P*Rth-y)/(P*Rth),1e-12));fit=np.polyfit(x,z,1)
project(27,'Motor thermal time-constant identification','T(t)=Tamb+P Rth(1-exp(-t/tau)); log residual slope=-1/tau','Noise-free synthetic experiment, no machine temperature limits or safety predictions.',
"""x=(0:5:900)'; T=25+120*.35*(1-exp(-x/240)); z=log(max((25+120*.35-T)/(120*.35),1e-12));
A=[x,T,z]; p=polyfit(x,z,1); assert(abs(-1/p(1)-240)<1e-8);""",x,y,z,['time_s','temperature_C','log_residual'],{'tau_identification':bool(abs(-1/fit[0]-tau)<1e-8),'initial_temp':bool(y[0]==T0),'thermal_monotonic':bool(np.all(np.diff(y)>0))},'120 W fixed loss, 25 C ambient, 0.35 K/W thermal resistance and 240 s time constant.')
# 28 RLC transient
x=np.linspace(0,.04,1001);R=6;L=.018;C=.0002;Vs=48
a=R/(2*L);wd=np.sqrt(1/(L*C)-a*a);y=Vs*(1-np.exp(-a*x)*(np.cos(wd*x)+a/wd*np.sin(wd*x)));z=Vs/(L*wd)*np.exp(-a*x)*np.sin(wd*x)
q=solve_ivp(lambda t,s:[s[1]/C,(Vs-R*s[1]-s[0])/L],[0,.04],[0,0],t_eval=x,rtol=1e-9,atol=1e-10).y
project(28,'Series RLC capacitor energization transient','vC=Vs[1-exp(-at)(cos(wdt)+a sin(wdt)/wd)]; i=C dv/dt','Ideal low-voltage lumped model, no switching hardware or live mains test.',
"""x=linspace(0,.04,1001)'; R=6; L=.018; C=.0002; V=48;
a=R/(2*L); wd=sqrt(1/(L*C)-a^2);
v=V*(1-exp(-a*x).*(cos(wd*x)+a/wd*sin(wd*x)));
i=V/(L*wd)*exp(-a*x).*sin(wd*x); A=[x,v,i]; assert(abs(v(1))<1e-9 && abs(i(1))<1e-9);""",x,y,z,['time_s','capacitor_voltage_V','branch_current_A'],{'ODE_agreement_voltage':bool(np.max(abs(q[0]-y))<1e-5),'ODE_agreement_current':bool(np.max(abs(q[1]-z))<1e-5),'initial_zero':bool(y[0]==0 and z[0]==0)},'48 V ideal step, 6 ohm, 18 mH, 200 uF. Compare analytic transient against independent ODE.')
# 29 long-line
x=np.linspace(0,300,301);Z=.08+1j*.42;Y=1j*3.3e-6;gamma=np.sqrt(Z*Y);Zc=np.sqrt(Z/Y);A=np.cosh(gamma*x);B=Zc*np.sinh(gamma*x);C=np.sinh(gamma*x)/Zc
Vr=132e3/np.sqrt(3);I=0;Vs=A*Vr+B*I;y=np.abs(Vs)*np.sqrt(3)/1e3;z=np.abs(C*Vr+A*I)
project(29,'Distributed-parameter transmission line no-load charging','A=D=cosh(gamma l); B=Zc sinh(gamma l); C=sinh(gamma l)/Zc','Illustrative per-km line constants; no conductor or utility design.',
"""x=(0:300)'; Z=.08+1i*.42; Y=1i*3.3e-6;
g=sqrt(Z*Y); Zc=sqrt(Z/Y); a=cosh(g*x); b=Zc*sinh(g*x); c=sinh(g*x)/Zc;
Vr=132e3/sqrt(3); A=[x,abs(a*Vr)*sqrt(3)/1e3,abs(c*Vr)];
assert(max(abs(a.^2-b.*c-1))<1e-10);""",x,y,z,['length_km','sending_line_voltage_kV','charging_current_A'],{'reciprocity':bool(np.max(abs(A*A-B*C-1))<1e-10),'zero_length':bool(abs(y[0]-132)<1e-10 and z[0]==0),'charging_increases':bool(z[-1]>z[1])},'Balanced 132 kV line-line receiving voltage, unloaded and nominal 50 Hz constants.')
# 30 IM torque vs slip
x=np.linspace(.001,1,1000);V=230;R1=.3;R2=.25;X=.9;ws=2*np.pi*1500/60;I=V/np.sqrt((R1+R2/x)**2+X*X);Pg=3*I*I*R2/x;y=Pg/ws;z=(1-x)*Pg/1000
project(30,'Induction-machine steady-state slip envelope','T=3 I^2 R2/(s ws), Pmech=(1-s)T ws','Approximate equivalent circuit neglects magnetizing branch, core and mechanical loss.',
"""x=linspace(.001,1,1000)'; V=230; R1=.3; R2=.25; X=.9; ws=2*pi*1500/60;
I=V./sqrt((R1+R2./x).^2+X^2); Pg=3*I.^2.*R2./x;
A=[x,Pg/ws,(1-x).*Pg/1000]; assert(abs(A(end,3))<1e-10);""",x,y,z,['slip_pu','developed_torque_Nm','mechanical_power_kW'],{'synchronous_limit':bool(y[0]<y.max()),'locked_rotor_power':bool(z[-1]==0),'peak_slip':bool(abs(x[y.argmax()]-R2/np.sqrt(R1*R1+X*X))<.002)},'Four-pole 50 Hz, 230 V phase RMS; resistance and leakage values synthetic.')
# native wrapper compares full CSV evidence by scaled tolerance
(root/'RunAll.m').write_text("""function RunAll
base=pwd; out=fullfile(base,'matlab_results'); if ~exist(out,'dir'), mkdir(out); end
fid=fopen(fullfile(out,'native_status.csv'),'w'); fprintf(fid,'project,status,max_scaled_error\\n');
for k=21:30
 id=sprintf('M%d',k);
 try
  A=feval(id,out); B=readmatrix(fullfile(base,'evidence',[id '.csv']));
  assert(isequal(size(A),size(B))); e=max(abs(A(:)-B(:))./(1+abs(B(:))));
  assert(e<2e-5, 'Reference discrepancy');
  fprintf(fid,'%s,PASS,%.12g\\n',id,e);
 catch ME
  fprintf(fid,'%s,FAIL,NaN\\n',id); disp(ME.message)
 end
end
fclose(fid);
end
""")
(root/'README.md').write_text('# M21–M30 electrical engineering numerical simulations\n\nTen distinct synthetic, reduced-order studies. Actual Python reference execution. MATLAB sources authored, native MATLAB execution not yet confirmed. In MATLAB, change Current Folder and run `RunAll`. The reference CSVs are exported from Python. No hardware, physical or Simulink evidence.\n\n'+'\n'.join(f"- {d['id']} **{d['title']}** — {d['formula']}. {d['notes']} Limitation: {d['limitation']}" for d in D))
(root/'evidence'/'summary.json').write_text(json.dumps(D,indent=2))
# Professional per-project PDF sections
from reportlab.lib.utils import simpleSplit
from reportlab.lib.pagesizes import A4
c=canvas.Canvas('MATLAB_M21_M30_Engineering_Report.pdf',pagesize=A4)
W,H=A4
for d in D:
 c.setFillColor(HexColor('#122a46'));c.rect(0,H-180,W,180,fill=1,stroke=0)
 c.setFont('Helvetica-Bold',17);c.setFillColor(HexColor('#e8b66d'));c.drawString(42,H-52,d['id']+' / ENGINEERING MODEL')
 c.setFillColor(white);c.setFont('Helvetica-Bold',23)
 yy=H-83
 for line in simpleSplit(d['title'],'Helvetica-Bold',23,W-84):c.drawString(42,yy,line);yy-=28
 c.setFont('Helvetica',12);c.drawString(42,H-158,'Prince Kumar  |  Electrical Engineering  |  29 December 2026')
 yy=H-210
 for h,body in [('MODEL',d['formula']),('ASSUMPTIONS',d['notes']),('VALIDATION',f"{len(d['checks'])}/{len(d['checks'])} numerical checks passed; "+', '.join(k.replace('_',' ') for k in d['checks'])),('SCOPE',d['limitation']+' MATLAB source provided; native run not yet verified.')]:
   c.setFillColor(HexColor('#174b8a'));c.setFont('Helvetica-Bold',10);c.drawString(42,yy,h);yy-=17
   c.setFillColor(HexColor('#263548'));c.setFont('Helvetica',11)
   for line in simpleSplit(body,'Helvetica',11,W-84):c.drawString(42,yy,line);yy-=14
   yy-=11
 c.drawImage(str(root/'evidence'/f"{d['id']}.png"),42,70,width=W-84,height=275,preserveAspectRatio=True,anchor='c')
 c.setFont('Helvetica',9);c.drawString(42,42,'ACTUAL PYTHON REFERENCE PLOT — not native MATLAB screenshot');c.showPage()
c.save()
print('PASS:',sum(len(d['checks']) for d in D),'assertions;',sum(d['rows'] for d in D),'numerical rows')
