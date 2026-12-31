import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from pathlib import Path
p=Path(__file__).parent
plt.rcParams.update({'figure.dpi':150,'axes.grid':True,'font.size':12,'axes.spines.top':False,'axes.spines.right':False})
a=np.array([[2,1,0],[1,2,1],[0,1,2]],float); ai=np.linalg.inv(a)
r=np.max(np.abs(a@ai-np.eye(3))); assert r<1e-12
np.savetxt(p/'E01_inverse_reference.csv',ai,delimiter=',',fmt='%.12g')
fig,ax=plt.subplots(figsize=(6,4)); im=ax.imshow(ai,cmap='RdBu_r',vmin=-.8,vmax=.8); ax.grid(False)
for i in range(3):
 for j in range(3): ax.text(j,i,f'{ai[i,j]:.2f}',ha='center',va='center',color='black',bbox={'facecolor':'white','alpha':.75,'edgecolor':'none'})
fig.colorbar(im,ax=ax); ax.set(xlabel='Column',ylabel='Row',title='E01 | Inverse of illustrative 3×3 matrix'); ax.set_xticks(range(3),range(1,4)); ax.set_yticks(range(3),range(1,4)); fig.tight_layout(); fig.savefig(p/'E01_inverse_reference.png'); plt.close(fig)
m=np.array([[3,6,9],[6,15,12],[9,12,20]],float); v=np.array([10,15,12]); i=np.linalg.solve(m,v); err=np.max(np.abs(m@i-v)); assert err<1e-10
t=np.linspace(0,.01,201); x=2*t; y=np.sin(2*np.pi*t/.005); periodic=np.max(np.abs(y[:101]-y[100:])); assert periodic<1e-12
assert np.isclose(y.max(),1) and np.isclose(y.min(),-1); assert np.isclose(x[-1],.02)
np.savetxt(p/'E02_current_reference.csv',np.c_[i,m@i-v],delimiter=',',header='current_A,residual_V',comments='')
np.savetxt(p/'E02_displacement_reference.csv',np.c_[t*1000,x,y],delimiter=',',header='time_ms,x_given_units,y_given_units',comments='')
fig,ax=plt.subplots(2,1,figsize=(8,5.8)); ax[0].plot(t*1000,y,color='#1676a8',lw=2); ax[0].set(xlabel='Time (ms)',ylabel='y (given units)',title='E02 | Vertical displacement'); ax[1].plot(x,y,color='#c66c27',lw=2); ax[1].set(xlabel='x (given units)',ylabel='y (given units)',title='Parametric trajectory'); fig.tight_layout(); fig.savefig(p/'E02_displacement_reference.png'); plt.close(fig)
fig,ax=plt.subplots(figsize=(7,3.5)); b=ax.bar(['I1','I2','I3'],i,color=['#b54a40','#168783','#168783']); ax.bar_label(b,fmt='%.4f A',padding=4); ax.axhline(0,color='black',lw=.7); ax.set(ylabel='Current (A)',title='E02 | Currents calculated by matrix solve',ylim=(-4.4,2.2)); fig.tight_layout(); fig.savefig(p/'E02_current_reference.png'); plt.close(fig)
(p/'validation.txt').write_text(f'Python/NumPy numerical reference checks PASS\nInverse residual={r:.12g}\nNetwork current={i.tolist()} A\nNetwork residual={err:.12g} V\nPeriodicity residual={periodic:.12g}\nAmplitude and endpoint checks PASS\nNative MATLAB was not executed in this script.\n')
print((p/'validation.txt').read_text())
