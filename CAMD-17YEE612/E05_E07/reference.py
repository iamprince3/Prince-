"""Independent scalar reference implementation; no MATLAB execution claimed."""
import math as m, csv, pathlib
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
p=pathlib.Path(__file__).resolve().parent
checks=[]
def check(label, condition):
    assert condition, label
    checks.append(label)
def tf(Kt,B,ratio,J):
    s=5e7; vl=66000; vh=132000; f=50; e0=Kt*m.sqrt(s/3000)
    n=[m.ceil(v/m.sqrt(3)/e0) for v in (vl,vh)]
    e=max(v/m.sqrt(3)/nt for v,nt in zip((vl,vh),n))
    ai=e/(4.44*f*B); d=m.sqrt(ai/.56); st1=.85*d; st2=.53*d; kw=12/(30+vh/1000)
    aw=s/(3.33*f*B*ai*kw*J*1e6)
    ww=m.sqrt(aw/ratio); hw=ratio*ww; pitch=ww+st1; ay=1.15*ai
    dy=st1; hy=ay/(.9*dy); h=hw+2*hy; w=2*pitch+st1
    mc=3*ai*hw*7600; my=2*ay*w*7600
    spc=1.1*(B/1.5)**1.8; spy=1.1*(B*ai/ay/1.5)**1.8
    plc=mc*spc; ply=my*spy; pi=plc+ply
    i=[s/(m.sqrt(3)*v) for v in (vl,vh)]; a=[z/J for z in i]
    thick=[nt*ar*1e-6/(.82*hw*.72) for nt,ar in zip(n,a)]
    dli=d+.1; dlo=dli+2*thick[0]; dhi=dlo+.16; dho=dhi+2*thick[1]
    ml=[m.pi*(dli+dlo)/2,m.pi*(dhi+dho)/2]; res=[.021*nt*length/ar for nt,length,ar in zip(n,ml,a)]
    pc=3*sum(c*c*r for c,r in zip(i,res)); loss=pi+pc; eff=100*s*.9/(s*.9+loss)
    for label,x in [('power identity',m.isclose(3.33*f*B*ai*hw*ww*kw*J*1e6,s)),('flux identity',m.isclose(e/(4.44*f*ai),B)),('turns positive',all(z>0 for z in n)),('winding fit',pitch>dho),('loss positive',loss>0),('energy balance',m.isclose((s*.9+loss)*eff/100,s*.9)),('current ratio',m.isclose(i[0]/i[1],2)),('area identity',m.isclose(hw*ww,aw))]:
        check(f'transformer {Kt},{B},{ratio},{J}: {label}',x)
    return [Kt,B,ratio,J,e0,e,ai,d,st1,st2,aw,hw,ww,pitch,ay,dy,hy,h,w,mc,my,spc,spy,plc,ply,pi,*n,*i,*a,dli,dlo,dhi,dho,*ml,*res,pc,loss,eff,pitch-dho]
columns='Kt Bm_T Hw_Ww J_A_mm2 Et_nom_V Et_max_V Ai_m2 Core_d_m Stamp1_m Stamp2_m Aw_m2 Hw_m Ww_m Pitch_m Ay_m2 Dy_m Hy_m H_m W_m Core_kg Yoke_kg Core_W_kg Yoke_W_kg Core_loss_W Yoke_loss_W Iron_loss_W LV_turns HV_turns LV_A HV_A LV_mm2 HV_mm2 LV_inner_m LV_outer_m HV_inner_m HV_outer_m LV_MLT_m HV_MLT_m LV_R_ohm HV_R_ohm Copper_loss_W Total_loss_W Efficiency_pct Clearance_m'.split()
def save(name, header, rows):
    with (p/'Reference'/name).open('w',newline='') as fd: csv.writer(fd).writerows([header,*rows])
base=tf(.65,1.55,3,3.5); sweep=np.array([tf(.65,b,3,3.5) for b in (1.35,1.40,1.45,1.50,1.55,1.60)])
variants=np.array([tf(*v) for v in [(0.62,1.5,2.5,3.5),(.64,1.35,3,3.4),(.68,1.55,3.5,3.3),(.7,1.6,2,3.45)]])
save('E05_base.csv',columns,[base]);save('E05_sweep.csv',columns,sweep);save('E06_variants.csv',columns,variants)
check('E05 copper loss monotonic decreasing',np.all(np.diff(sweep[:,40])<0))
check('E06 best efficiency V3',np.argmax(variants[:,42])==2);check('E06 minimum iron loss V2',np.argmin(variants[:,25])==1);check('E06 minimum copper loss V3',np.argmin(variants[:,40])==2);check('E06 minimum core area V1',np.argmin(variants[:,6])==0)
motor=[]
for b,ac in [(.48,26000),(.55,26000),(.4,26000),(.48,30000),(.48,20000)]:
    qva=30/(.88*.86); rpm=120*50/6; kw=.955; co=11*kw*b*ac/1000
    d=(qva*6/(co*(rpm/60)*m.pi))**(1/3); l=m.pi*d/6
    flux=b*m.pi*d*l/6; tr=440/(4.44*50*kw*flux)
    slots=18*min(7,max(2,round(2*tr/(6*18)))); tc=round(tr/(slots/3)); t=tc*slots/3
    bav=440/(4.44*50*kw*t)/(m.pi*d*l/6); aca=6*t*(qva*1000/(3*440))/(m.pi*d)
    check('motor output identity '+str((b,ac)),m.isclose(co*d*d*l*rpm/60,qva))
    check('motor integral winding '+str((b,ac)),slots%18==0 and tc>0 and t==int(t))
    check('motor actual flux identity '+str((b,ac)),m.isclose(4.44*50*kw*t*bav*m.pi*d*l/6,440))
    motor.append([b,ac,qva,rpm,co,d,l,flux,tr,slots,tc,t,bav,aca])
motor=np.array(motor);save('E07_sensitivity.csv','Bav_T ac_Acond_m Q_kVA Ns_rpm Co D_m L_m Flux_Wb Turns_raw Slots Turns_coil Turns_phase Bav_actual_T ac_actual_Acond_m'.split(),motor)
check('motor baseline matches preliminary sizing',m.isclose(motor[0,5],.326007,rel_tol=1e-5))
plt.rcParams.update({'figure.facecolor':'white','axes.spines.top':False,'axes.spines.right':False,'axes.grid':True,'grid.alpha':.22,'font.size':11})
def finish(fig,name):
    fig.suptitle('Independent computed reference — not a MATLAB screenshot',fontsize=10,y=.01,color='#546575');fig.tight_layout(rect=(0,.04,1,1));fig.savefig(p/'Graphs'/name,dpi=180);plt.close(fig)
fig,(a,b)=plt.subplots(2,1,figsize=(8,6))
for idx,label in [(40,'Copper'),(25,'Iron'),(41,'Total')]:a.plot(sweep[:,1],sweep[:,idx]/1000,'o-',label=label)
a.set(xlabel='Core flux density (T)',ylabel='Loss (kW)',title='50 MVA transformer loss');a.legend()
b.plot(sweep[:,1],sweep[:,42],'o-',color='#00876c');b.set(xlabel='Core flux density (T)',ylabel='Efficiency (%)',title='Full-load efficiency at PF = 0.9');finish(fig,'E05_flux_sweep.png')
x=np.arange(1,5);fig,(a,b)=plt.subplots(2,1,figsize=(8,6));a.bar(x,variants[:,25]/1000,label='Iron');a.bar(x,variants[:,40]/1000,bottom=variants[:,25]/1000,label='Copper');a.legend();a.set(xlabel='Variant',ylabel='Loss (kW)',xticks=x,title='Four transformer design alternatives');b.plot(x,variants[:,42],'o-',color='#00876c');b.set(xlabel='Variant',ylabel='Efficiency (%)',xticks=x);finish(fig,'E06_variants.png')
x=np.arange(5);fig,(a,b)=plt.subplots(2,1,figsize=(8,6));a.plot(x,motor[:,5],'o-',label='Bore diameter');a.plot(x,motor[:,6],'s-',label='Core length');a.legend();a.set(xlabel='Case (0 = base)',ylabel='Dimension (m)',xticks=x,title='30 kW induction motor design'); 
for offset,idx,label in [(-.25,8,'Raw turns'),(0,11,'Realized turns'),(.25,9,'Slots')]:b.bar(x+offset,motor[:,idx],.24,label=label)
b.set(xlabel='Case (0 = base)',ylabel='Count',xticks=x);b.legend();finish(fig,'E07_motor.png')
(p/'Reference'/'verification.txt').write_text(f'Python independent calculation checks: {len(checks)}/{len(checks)} PASS\n'+'\n'.join('PASS '+v for v in checks)+'\n')
print(len(checks), 'checks passed');print('E05',base[6],base[25],base[40],base[42]); print('E06',variants[:,[6,25,40,42]]);print('E07',motor)
