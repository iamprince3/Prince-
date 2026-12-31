import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Rectangle, Circle, FancyArrowPatch, Arc, Wedge
from pathlib import Path
out=Path(__file__).parent
navy='#17365D'; steel='#B8CAD8'; copper='#C77539'; blue='#247BA0'; teal='#18867A'
def base(title):
 f,a=plt.subplots(figsize=(8.7,3.6));a.set_xlim(0,12);a.set_ylim(0,5);a.axis('off');a.set_title(title,fontsize=15,color=navy,fontweight='bold',pad=12);return f,a
def box(a,x,y,w,h,text,fc='#EDF3F8',fs=10):
 a.add_patch(FancyBboxPatch((x,y),w,h,boxstyle='round,pad=0.07',fc=fc,ec=navy,lw=1.1));a.text(x+w/2,y+h/2,text,ha='center',va='center',color=navy,fontsize=fs)
def arrow(a,x1,y1,x2,y2): a.add_patch(FancyArrowPatch((x1,y1),(x2,y2),arrowstyle='-|>',mutation_scale=13,color=navy,lw=1.4))
def label(a,x,y,t): a.text(x,y,t,ha='center',va='center',fontsize=10,color=navy)
def end(f,n): f.tight_layout();f.savefig(out/f'E{n:02d}_diagram.png',dpi=180,bbox_inches='tight',facecolor='white');plt.close(f)
f,a=base('CAD analysis and synthesis workflow')
for y,tag in [(3.2,'Analysis'),(1.1,'Synthesis')]:
 label(a,.8,y+.5,tag)
 for x,t in [(1.6,'Design\ninputs'),(4.2,'Numerical\nmodel'),(6.8,'Evaluate\nconstraints'),(9.4,'Selected\ndesign')]:box(a,x,y,2.0,1.0,t)
 for x in [3.6,6.2,8.8]:arrow(a,x,y+.5,x+.55,y+.5)
 if y>2: a.text(6.8,4.55,'Designer feedback',ha='center',color=teal,fontsize=10)
 else: a.text(6.8,.55,'Algorithm adjusts variables',ha='center',color=teal,fontsize=10)
end(f,1)
f,a=base('Matrix equation and parametric-coordinate model')
box(a,.4,2.1,3.1,2.1,'M = [3   6   9]\n       [6 15 12]\n       [9 12 20]')
box(a,4.0,2.1,2.0,2.1,'I = [I₁ I₂ I₃]ᵀ');label(a,3.75,3.12,'×');label(a,6.4,3.12,'=');box(a,6.8,2.1,2.1,2.1,'V = [10 15 12]ᵀ');arrow(a,8.95,3.15,9.35,3.15);box(a,9.5,2.1,2.1,2.1,'I = M⁻¹V\n(use M\\V)')
box(a,1.2,.35,2.25,.85,'time t (s)');arrow(a,3.5,.78,4.15,.78);box(a,4.25,.35,3.0,.85,'x(t)=2t; y(t)=sin(2πt/T)');arrow(a,7.3,.78,8.05,.78);box(a,8.15,.35,2.5,.85,'x–y trajectory')
end(f,2)
f,a=base('Laminated iron-core choke | conceptual section')
# core with two windows and interrupted center limb
a.add_patch(Rectangle((2,0.8),7.5,0.65,fc=steel,ec=navy));a.add_patch(Rectangle((2,4),7.5,.65,fc=steel,ec=navy))
for x in [2,8.85]:a.add_patch(Rectangle((x,1.45),.65,2.55,fc=steel,ec=navy))
a.add_patch(Rectangle((5.35,1.45),.7,1.1,fc=steel,ec=navy));a.add_patch(Rectangle((5.35,2.85),.7,1.15,fc=steel,ec=navy))
for y in [1.7,1.95,2.2,2.45,2.7,2.95,3.2,3.45]:
 a.add_patch(Rectangle((4.45,y),.85,.19,fc=copper,ec=navy,lw=.5));a.add_patch(Rectangle((6.1,y),.85,.19,fc=copper,ec=navy,lw=.5))
arrow(a,7.8,2.7,6.15,2.7);label(a,9.9,2.7,'Effective gap')
label(a,3.62,3.3,'Winding\nwindow');label(a,7.62,3.3,'Winding\nwindow');label(a,5.75,.35,'Laminated yoke');label(a,3.7,1.65,'N turns')
end(f,3)
f,a=base('Three-phase core-type transformer | preliminary geometry')
a.add_patch(Rectangle((2.2,.75),7.4,.55,fc=steel,ec=navy));a.add_patch(Rectangle((2.2,4.05),7.4,.55,fc=steel,ec=navy))
for x,ph in [(2.2,'R'),(5.6,'Y'),(9.0,'B')]:
 a.add_patch(Rectangle((x,1.3),.6,2.75,fc=steel,ec=navy))
 for y in [1.7,2.0,2.3,2.6,2.9,3.2,3.5]:
  a.add_patch(Rectangle((x-.42,y),.39,.24,fc=copper,ec=navy,lw=.5)); a.add_patch(Rectangle((x+.63,y),.39,.24,fc=copper,ec=navy,lw=.5))
 label(a,x+.3,.38,ph+' limb')
label(a,4.1,2.75,'Window 1');label(a,7.55,2.75,'Window 2');label(a,5.9,4.83,'Upper yoke')
end(f,4)
f,a=base('Concentric transformer winding | cross-section')
center=(4.35,2.5)
for r,fc in [(2.0,'#E8AE86'),(1.55,'#FFFFFF'),(1.26,'#99C8E2'),(.92,'#FFFFFF'),(.72,steel)]:
 a.add_patch(Circle(center,r,facecolor=fc,edgecolor=navy,lw=1.1))
for x,y,tx,ty,txt in [(4.35,2.5,8.6,4.25,'Steel core'),(5.5,3.1,8.6,3.4,'LV winding (inner)'),(5.76,2.5,8.6,2.55,'Insulation / clearance'),(6.05,2.2,8.6,1.7,'HV winding (outer)')]:
 arrow(a,tx-.4,ty,x,y);label(a,10.0,ty,txt)
label(a,4.35,.22,'Not to scale; insulation geometry is illustrative')
end(f,5)
f,a=base('Discrete transformer design comparison')
for i,txt in enumerate(['Kt .62 | B 1.50','Kt .64 | B 1.35','Kt .68 | B 1.55','Kt .70 | B 1.60']):
 box(a,.4,3.78-i*1.02,2.9,.64,txt);arrow(a,3.33,4.1-i*1.02,4.23,2.5)
box(a,4.3,1.75,3.2,1.5,'Common physical model\nLoss / geometry / efficiency');arrow(a,7.6,2.5,8.45,2.5);box(a,8.55,1.6,3.05,1.8,'Rank by objective\nV3 efficiency & Cu loss\nV2 iron loss\nV1 core area',fs=10)
end(f,6)
f,a=base('Squirrel-cage induction motor | stator and rotor section')
cx,cy=4.0,2.5
a.add_patch(Circle((cx,cy),2.1,fc=steel,ec=navy,lw=1.4))
a.add_patch(Circle((cx,cy),1.57,fc='white',ec=navy,lw=1))
for i in range(54):
 a.add_patch(Wedge((cx,cy),1.97,i*360/54+1,i*360/54+4.5,width=.31,fc=copper,ec='none'))
a.add_patch(Circle((cx,cy),1.44,fc='#CFD7DE',ec=navy))
for i in range(24):
 a.add_patch(Wedge((cx,cy),1.32,i*15+3,i*15+9,width=.19,fc='#655E57',ec='none'))
a.add_patch(Circle((cx,cy),.42,fc='white',ec=navy))
for (x,y,ty,t) in [(4.8,4.22,4.3,'Stator core'),(5.2,3.9,3.5,'54 stator slots'),(5.55,2.5,2.7,'Air gap'),(5.1,1.6,1.9,'Rotor bars (illustrative)'),(4.1,2.5,1.1,'Shaft')]:
 arrow(a,8.05,ty,x,y);label(a,9.75,ty,t)
label(a,4,.19,'Rotor slot count conceptual; not a final rotor design')
end(f,7)
f,a=base('Typical manufacturing process | visit observation guide')
for k,t in enumerate(['Core cutting\n& stacking','Coil\nwinding','Insulation\n& curing','Assembly','Quality\n& electrical tests','Nameplate\n& packing']):
 x=.2+k*1.96;box(a,x,2.35,1.65,1.0,t,fs=8.7)
 if k<5:arrow(a,x+1.67,2.85,x+1.94,2.85)
label(a,6,1.25,'Record actual equipment, process, material, safety and measurements during visit.')
label(a,6,.62,'Illustrative workflow only; not a statement of personal attendance.')
end(f,8)
