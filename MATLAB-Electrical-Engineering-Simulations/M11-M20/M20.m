function M20(out)
% Reduced-order wind rotor & bounded pitch control; synthetic Cp surface.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
rho=1.225;R=25;A=pi*R^2;J=1.2e6;dt=.01;t=(0:dt:90)';rated=1e6;rows=[];
for gain=[0 2 5]
 omega=2.5;beta=0;energy=0;maxw=omega;maxP=0;balance=0;
 for k=2:length(t)
  v=9+4*(t(k)>=20 && t(k)<55)+2*sin(2*pi*t(k)/35);
  lambda=omega*R/v;Cp=.45*exp(-((lambda-7)/3)^2)*exp(-.07*beta);
  pa=.5*rho*A*v^3*Cp;
  pg=min(rated,4e4*omega^3);target=max(0,min(35,gain*(omega-2.7)));
  beta=beta+max(-4*dt,min(4*dt,target-beta));assert(beta>=0 && beta<=35);
  old=omega;omega=sqrt(max(.01,omega^2+2*dt*(pa-pg)/J));
  balance=balance+(.5*J*(omega^2-old^2)-dt*(pa-pg));
  energy=energy+pg*dt;maxw=max(maxw,omega);maxP=max(maxP,pg);
  assert(Cp>=0 && Cp<.593 && pg<=rated);
 end
 assert(abs(balance)<1e-4);rows=[rows;gain maxw maxP energy/3.6e6 beta balance]; %#ok<AGROW>
end
assert(rows(3,2)<rows(1,2));
writematrix(rows,fullfile(out,'M20.csv'));fprintf('M20: 3 bounded pitch cases, kinetic energy conservation\n');
end
