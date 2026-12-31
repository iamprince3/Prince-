function r = transformer_model(Kt,B,ratio,J)
% Preliminary 50 MVA transformer model; SI units except a [mm2].
S=50e6; Vlv=66000; Vhv=132000; f=50; rhoFe=7600; pf=.9;
Et0=Kt*sqrt(S/3000);
Nlv=ceil(Vlv/sqrt(3)/Et0); Nhv=ceil(Vhv/sqrt(3)/Et0);
Et=max(Vlv/sqrt(3)/Nlv,Vhv/sqrt(3)/Nhv);
Ai=Et/(4.44*f*B); d=sqrt(Ai/.56); stamp1=.85*d; stamp2=.53*d;
Kw=12/(30+Vhv/1000); Aw=S/(3.33*f*B*Ai*Kw*J*1e6);
Hw=sqrt(Aw*ratio); Ww=sqrt(Aw/ratio); D=Ww+stamp1;
Ay=1.15*Ai; Dy=stamp1; Hy=Ay/(.9*Dy); H=Hw+2*Hy; W=2*D+stamp1;
mC=3*Ai*Hw*rhoFe; mY=2*Ay*W*rhoFe;
spC=1.1*(B/1.5)^1.8; spY=1.1*((B*Ai/Ay)/1.5)^1.8;
PiC=mC*spC; PiY=mY*spY; Pi=PiC+PiY;
Ilv=S/(sqrt(3)*Vlv); Ihv=S/(sqrt(3)*Vhv);
alv=Ilv/J; ahv=Ihv/J;
tlv=Nlv*alv*1e-6/(.82*Hw*.72); thv=Nhv*ahv*1e-6/(.82*Hw*.72);
Dli=d+2*.05; Dlo=Dli+2*tlv; Dhi=Dlo+2*.08; Dho=Dhi+2*thv;
Llv=pi*(Dli+Dlo)/2; Lhv=pi*(Dhi+Dho)/2;
Rlv=.021*Nlv*Llv/alv; Rhv=.021*Nhv*Lhv/ahv;
Pcu=3*(Ilv^2*Rlv+Ihv^2*Rhv); loss=Pi+Pcu;
eff=100*S*pf/(S*pf+loss); clearance=D-Dho;
assert(Ai>0 && clearance>0 && eff>0 && eff<100);
assert(abs(S-3.33*f*B*Ai*Aw*Kw*J*1e6)<1e-5);
assert(abs(Et-4.44*f*B*Ai)<1e-8);
r=[Kt B ratio J Et0 Et Ai d stamp1 stamp2 Aw Hw Ww D Ay Dy Hy H W mC mY spC spY PiC PiY Pi Nlv Nhv Ilv Ihv alv ahv Dli Dlo Dhi Dho Llv Lhv Rlv Rhv Pcu loss eff clearance];
end
