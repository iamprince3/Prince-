function M11(out)
% DC bus, resistive Thevenin source and ideal constant-power load (SI).
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
Vs=400;R=0.35;C=0.025;Pcrit=Vs^2/(4*R);
p=Pcrit*[.30 .65 .90 .99 1.05]; result=zeros(numel(p),6);
for k=1:numel(p)
 P=p(k); f=@(t,v)((Vs-v)/R-P/max(v,40))/C;
 [t,v]=ode45(f,[0 1.5],Vs,odeset('RelTol',1e-9,'AbsTol',1e-8,'MaxStep',.002,'Events',@collapse));
 if P<Pcrit
  Vref=(Vs+sqrt(Vs^2-4*R*P))/2;
  er=abs(v(end)-Vref);assert(er<0.1);
  slope=(-1/R+P/Vref^2)/C;assert(slope<0);
 else,Vref=NaN;er=NaN;slope=NaN;assert(min(v)<=40.001);end
 result(k,:)=[P Vref v(end) er slope min(v)];
end
writematrix(result,fullfile(out,'M11.csv'));
fprintf('M11: %d scenario checks passed; critical power %.2f W\n',numel(p),Pcrit);
end

function [value,isterminal,direction]=collapse(~,v)
value=v-40;isterminal=1;direction=-1;
end
