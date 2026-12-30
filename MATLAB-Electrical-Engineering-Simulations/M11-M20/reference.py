"""Independent Python reference, NOT execution of MATLAB source."""
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq
from pathlib import Path
import itertools, csv, json
out=Path("reference");out.mkdir(exist_ok=True)
results=[]
def save(name,rows,columns):
    with (out/f"{name}.csv").open("w") as f:
        w=csv.writer(f);w.writerow(columns);w.writerows(rows)
    results.append({"project":name,"scenarios":len(rows),"status":"PASS: independent host reference only"})
def collapse(t,v): return v[0]-40
collapse.terminal=True;collapse.direction=-1
pcrit=400**2/(4*.35);rows=[]
for p in pcrit*np.array([.30,.65,.90,.99,1.05]):
    sol=solve_ivp(lambda t,v: ((400-v)/.35-p/np.maximum(v,40))/.025,(0,1.5),[400],rtol=1e-10,atol=1e-9,max_step=.002,events=collapse)
    if p<pcrit:
        eq=brentq(lambda v:(400-v)/.35-p/v,200,400)
        assert abs(sol.y[0,-1]-eq)<.1
    else:
        eq=np.nan;assert sol.y.min()<=40.001
    rows.append([p,eq,sol.y[0,-1],sol.y.min()])
save("M11",rows,["power_W","equilibrium_V","final_V","min_V"])
rows=[]
for lim,duration in itertools.product([.7,1,1.3],[.08,.25,.5]):
    def rhs(t,y):
        d,w=y;a=.3 if 1<=t<1+duration else 1.6
        return [w,(.55-np.clip(a*np.sin(d),-lim,lim)-2*w)/.12]
    sol=solve_ivp(rhs,(0,8),[np.arcsin(.55/1.6),0],rtol=1e-7,max_step=.002)
    assert np.isfinite(sol.y).all()
    rows.append([lim,duration,np.abs(sol.y[0]).max(),np.abs(sol.y[1]).max(),sol.y[1,-1]])
save("M12",rows,["limit_pu","duration_s","max_angle_rad","max_speed_rad_s","final_speed_rad_s"])
price=np.array([.12,.12,.12,.12,.20,.30,.47,.48,.31,.20,.13,.13,.14,.15,.22,.31,.55,.65,.64,.44,.25,.18,.16,.13])
rows=[];d=np.arange(21)[None,:]-np.arange(21)[:,None]
for wear in [0,.08,.20,.40]:
    a=np.full(21,np.inf);a[10]=0;paths=[[] for _ in a]
    for p in price:
        edge=p*(np.maximum(d,0)/.95+np.minimum(d,0)*.95)+wear*abs(d);edge[abs(d)>3]=np.inf
        costs=a[:,None]+edge;j=costs.argmin(axis=0);a=costs.min(axis=0)
        paths=[paths[j[k]]+[k] for k in range(21)]
    trajectory=np.array([10]+paths[10]);by=np.diff(trajectory);thru=abs(by).sum()
    assert trajectory[-1]==10 and abs(by).max()<=3
    direct=price@(np.maximum(by,0)/.95+np.minimum(by,0)*.95)+wear*thru
    assert abs(direct-a[10])<1e-9 and direct<=1e-9
    rows.append([wear,direct,thru])
assert np.all(np.diff(np.array(rows)[:,2])<=0)
save("M13",rows,["wear_currency_per_kWh","objective_currency","throughput_kWh"])
rows=[]
for cool in [1,.8,.6]:
    def f(t,x):
        load=.7+.55*(17<=t<22)+.15*(9<=t<17)
        return [(55*load**1.6/cool-x[0])/2.5,(25*load**2/cool-x[1])/.15]
    t=np.linspace(0,24,1441);sol=solve_ivp(f,(0,24),[45,15],t_eval=t,max_step=.005)
    temp=30+5*np.sin(2*np.pi*(t-6)/24)+sol.y.sum(axis=0)
    age=np.trapezoid(np.exp(15000/383-15000/(temp+273.15)),t)
    assert np.isfinite(age)
    rows.append([cool,temp.max(),age])
assert np.all(np.diff(np.array(rows)[:,1:],axis=0)>0)
save("M14",rows,["cooling_factor","peak_degC","equivalent_aging_hours"])
rows=[]
for rpm,m in itertools.product([80,400,1200],[0,.15,.4]):
    w=rpm*2*np.pi/60*4
    real=w*(.055-.0007*m*12);imag=.08*m*12
    rmse=np.degrees(abs(np.arctan2(imag,real)))
    assert rmse>=0 and (m>0 or rmse==0)
    rows.append([rpm,m,rmse])
save("M15",rows,["rpm","mismatch_fraction","analytic_error_deg"])
rows=[]
for dist,rf in itertools.product([1,3,5,8],[0,.5,1]):
    I=11000/np.sqrt(3)/np.hypot(.4+.2*dist+rf,.7+.35*dist)
    def curve(pickup,tm):return .14*tm/np.expm1(.02*np.log(I/pickup))
    s=curve(400,.24)-curve(200,.1);assert s>0
    rows.append([dist,rf,I,s,s>=.3])
save("M16",rows,["distance_km","fault_ohm","current_A","margin_s","meets_illustrative_margin"])
rows=[]
N=8;C=.004*(1+.15*np.linspace(-1,1,N));v0=100*(1+.08*np.random.default_rng(17).random(N))
for bal in [0,1]:
    v=v0.copy();dq=0;dt=.0001
    for k in range(1,3001):
        I=20*np.sin(2*np.pi*50*k*dt)
        j=np.argsort(v if I>=0 else -v)[:4] if bal else np.roll(np.arange(N),-k)[:4]
        q=I*dt;v[j]+=q/C[j];dq+=q*4
    err=abs(C@(v-v0)-dq);assert err<1e-10
    rows.append([bal,np.ptp(v0),np.ptp(v),err])
assert rows[1][2]<rows[0][2]
save("M17",rows,["balancing","initial_spread_V","final_spread_V","charge_residual_C"])
rows=[]
for g in [[1,1,1],[1,.55,.25],[1,.75,.4],[1,.32,.32]]:
    # Dense 180001 point reference rather than implementation's 1801.
    I=np.linspace(0,9,180001);p=I*np.maximum(np.maximum(20*(1-I[:,None]/(9*np.array(g))),-.35).sum(axis=1),0)
    ix=p.argmax();coarse=p[::100].max()
    assert p[ix]-coarse<.02
    rows.append([*g,I[ix],p[ix],coarse])
save("M18",rows,["G1_pu","G2_pu","G3_pu","global_current_A","dense_peak_W","coarse_peak_W"])
rows=[];hrms=np.sqrt((7**2+5**2+3**2)/2);frms=20/np.sqrt(2)
for b in [0,2,4,6,10]:
    a=min(1,b/hrms);thd=(1-a)*hrms/frms*100
    assert thd>=0 and hrms*a<=b+1e-12
    rows.append([b,hrms*a,hrms/frms*100,thd])
save("M19",rows,["budget_A_RMS","injected_A_RMS","initial_THD_percent","residual_THD_percent"])
rows=[]
for gain in [0,2,5]:
    omega=2.5;beta=0;mx=omega;E=0;err=0;dt=.005;J=1.2e6
    for k in range(1,18001):
        t=k*dt;v=9+4*(20<=t<55)+2*np.sin(2*np.pi*t/35)
        cp=.45*np.exp(-((omega*25/v-7)/3)**2-.07*beta)
        pa=.5*1.225*np.pi*25**2*v**3*cp;pg=min(1e6,4e4*omega**3)
        beta+=np.clip(np.clip(gain*(omega-2.7),0,35)-beta,-4*dt,4*dt)
        old=omega;omega=np.sqrt(omega**2+2*dt*(pa-pg)/J);err+=.5*J*(omega**2-old**2)-dt*(pa-pg)
        mx=max(mx,omega);E+=pg*dt
    assert abs(err)<1e-4 and 0<=beta<=35
    rows.append([gain,mx,E/3.6e6,err])
assert rows[2][1]<rows[0][1]
save("M20",rows,["gain","peak_speed_rad_per_s","energy_kWh","energy_residual_J"])
print(json.dumps(results,indent=2))
(out/"summary.json").write_text(json.dumps(results,indent=2))
