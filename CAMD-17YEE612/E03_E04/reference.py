import numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from pathlib import Path
plt.rcParams.update({'figure.dpi':180,'font.size':10,'axes.spines.top':False,'axes.spines.right':False})
checks=[]
def check(name, value):
    assert np.all(value),name
    checks.append(name)
V,I,f,J=230,4,50,2.3
Te=np.interp(V*I/2,[400,500],[2.3,2.0]); N=np.ceil(V*Te); Phi=V/(4.44*f*N)
B=np.array([1,1.2]); A=Phi/B; Ag=A/.9; dreq=np.sqrt(4*I/J/np.pi); d=1.5; di=1.605; aact=np.pi*d*d/4
sf=.8*(d/di)**3; Aw=1.2*N*aact/sf; L=V/(2*np.pi*f*I); mu0=4*np.pi*1e-7; gap=mu0*N*N*A/L
D=np.column_stack([B,np.tile([Te,N,Phi],(2,1)),A*1e6,Ag*1e6,np.sqrt(Ag)*1000,np.tile([dreq,d,di,aact,Aw,L],(2,1)),gap*1000,gap*500])
hd='B_T,turns_per_V,turns,flux_Wb,net_core_mm2,gross_core_mm2,limb_mm,required_wire_mm,bare_wire_mm,insulated_wire_mm,bare_area_mm2,window_mm2,L_H,total_gap_mm,gap_each_if_two_mm'
np.savetxt('E03_design_reference.csv',D,delimiter=',',header=hd,comments='',fmt='%.10g')
m=np.arange(1.5,4.01,.5); G=np.c_[m,m*gap[0]*1000,L/m]
np.savetxt('E03_air_gap_reference.csv',G,delimiter=',',header='gap_multiple,total_gap_mm,L_H',comments='',fmt='%.10g')
check('E3 wire size sufficient',d>=dreq);check('E3 impedance closes',np.isclose(2*np.pi*f*L*I,V));check('E3 induced voltage closes',np.isclose(4.44*f*N*A*B,V));check('E3 gap trend',np.diff(G[:,2])<0);check('E3 magnetic circuit relation',np.isclose(mu0*N**2*A[0]/(G[:,1]/1000),G[:,2]))
def plot(x,ys,labels,xlabel,ylabel,title,name):
    fig,ax=plt.subplots(figsize=(7.6,4.3)); 
    for y,l in zip(ys,labels):ax.plot(x,y,'o-',linewidth=2,label=l)
    ax.set(xlabel=xlabel,ylabel=ylabel,title=title);ax.grid(alpha=.25);ax.legend(loc='best');fig.text(.01,.01,'Calculated reference | Python/NumPy | not native MATLAB',fontsize=8,color='#596b7b');fig.tight_layout(rect=(0,.035,1,1));fig.savefig(name);plt.close(fig)
plot(G[:,1],[G[:,2]],['Inductance'],'Total effective series air gap (mm)','Inductance (H)','Experiment 3 | Air gap sensitivity','E03_air_gap_reference.png')
plot(B,[A*1e6,Ag*1e6],['Net','Gross'],'Maximum flux density (T)','Core cross section (mm²)','Experiment 3 | Core area comparison','E03_core_area_reference.png')
S,VH,VL,f,J,rho=250e3,11000,430,50,2.3e6,7600
B=np.arange(1,1.51,.1); Et=.45*np.sqrt(S/3000); NH=np.ceil(VH/np.sqrt(3)/Et); NL=np.ceil(VL/np.sqrt(3)/Et); E=max(VH/np.sqrt(3)/NH,VL/np.sqrt(3)/NL)
Ai=E/(4.44*f*B); d=np.sqrt(Ai/.56); Wc=.85*d; W2=.53*d; Kw=10/(30+VH/1000); Aw=S/(3.33*f*B*Ai*Kw*J)
Hw=np.sqrt(3*Aw); Ww=np.sqrt(Aw/3); D=Ww+Wc; Ay=1.15*Ai; Dy=Wc; Hy=Ay/(.9*Dy); H=Hw+2*Hy; W=2*D+Wc; Mc=3*Ai*Hw*rho; My=2*Ay*W*rho
pC=2*(B/1.5)**1.8; pY=2*(B/(1.15*1.5))**1.8; PiC=Mc*pC; PiY=My*pY; Pi=PiC+PiY
R=np.column_stack([B,np.tile([Et,E,NH,NL],(len(B),1)),Ai*1e6,Wc*1000,W2*1000,Aw*1e6,Hw*1000,Ww*1000,D*1000,Ay*1e6,Hy*1000,Dy*1000,H*1000,W*1000,Mc,My,pC,pY,PiC,PiY,Pi])
hd='B_T,Et_initial_V,E_actual_V,HV_turns,LV_turns,net_core_mm2,large_stamping_mm,small_stamping_mm,window_mm2,window_height_mm,window_width_mm,limb_spacing_mm,yoke_area_mm2,yoke_height_mm,yoke_depth_mm,overall_height_mm,overall_width_mm,core_mass_kg,yoke_mass_kg,core_specific_Wkg,yoke_specific_Wkg,core_loss_W,yoke_loss_W,total_iron_loss_W'
np.savetxt('E04_sweep_reference.csv',R,delimiter=',',header=hd,comments='',fmt='%.10g');np.savetxt('E04_base_reference.csv',R[:1],delimiter=',',header=hd,comments='',fmt='%.10g')
check('E4 core positive',Ai>0);check('E4 EMF relation',np.isclose(4.44*f*B*Ai,E));check('E4 three phase output',np.isclose(3.33*f*B*Ai*Aw*Kw*J,S));check('E4 core area decreasing',np.diff(Ai)<0);check('E4 positive losses',Pi>0);check('E4 aspect ratio',np.isclose(Hw/Ww,3))
plot(B,[Pi,PiC,PiY],['Total','Core limbs','Yokes'],'Core flux density (T)','Calculated iron loss (W)','Experiment 4 | Estimated iron loss vs flux density','E04_iron_loss_reference.png')
plot(B,[Ai*1e6,Ay*1e6],['Core','Yoke'],'Core flux density (T)','Net cross section (mm²)','Experiment 4 | Core and yoke sizing','E04_core_area_reference.png')
Path('reference_checks.txt').write_text('\n'.join('PASS: '+c for c in checks)+'\n'+str(len(checks))+' grouped checks passed.\n')
print('E03',np.loadtxt('E03_design_reference.csv',delimiter=',',skiprows=1))
print('E04',R[0])
print('E04 loss sweep',np.c_[B,Pi]);print(len(checks),'grouped checks passed')
