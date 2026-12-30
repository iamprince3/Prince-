function out = run_buck(outputDir,makePlot)
% RUN_BUCK Averaged buck converter cascaded current/voltage controller.
% Reproducible educational model, no hardware switching or safety validation.
if nargin<1, outputDir=fullfile(fileparts(mfilename('fullpath')),'output'); end
if nargin<2, makePlot=true; end
if ~exist(outputDir,'dir'), mkdir(outputDir); end
r=simulate(2e-5); refined=simulate(1e-5);
pre=mean(r.v(r.t>.19 & r.t<.23));
minimum=min(r.v(r.t>=.24 & r.t<.30));
recovery=mean(r.v(r.t>.36 & r.t<.44));
faultV=r.v(find(r.t<.50,1,'last'));
Ein=sum(48*r.d(1:end-1).*r.i(1:end-1))*r.dt;
Eload=sum(r.v(1:end-1).^2./r.R(1:end-1))*r.dt;
Estore=.5*.002*r.i(end)^2+.5*.0022*r.v(end)^2;
residual=abs(Ein-Eload-Estore)/Ein;
% Assertions evaluate actual model outputs; no values are hard-coded as passes.
checks=[all(isfinite([r.i;r.v;r.d])),all(r.d>=0 & r.d<=.95), ...
 all(r.i>=0 & r.v>=0),all(r.d(r.fault)==0),max(r.ir)<=12+1e-9, ...
 abs(pre-24)<.05,minimum>20,abs(recovery-24)<.05,faultV<.2, ...
 abs(r.v(end)-24)<.05,abs(r.i(end)-6)<.05,residual<.005, ...
 abs(r.v(end)-refined.v(end))<.02,abs(minimum-min(refined.v(refined.t>=.24 & refined.t<.30)))<.1];
assert(all(checks),'One or more buck verification checks failed');
names={'finite outputs','duty bounds','nonnegative states','inhibit disables duty','reference current bound','pre-step voltage','step voltage dip','step recovery','inhibit discharge','final voltage','final current','energy closure','refined endpoint','refined load-step dip'};
fid=fopen(fullfile(outputDir,'verification.txt'),'w'); assert(fid>=0);
for k=1:numel(checks), fprintf(fid,'%s: %d\n',names{k},checks(k)); end
fprintf(fid,'Total %d/%d\nPre=%.6f V; dip=%.6f V; recovery=%.6f V; inhibit end=%.6f V; final=%.6f V and %.6f A\nEnergy input=%.6f J; load=%.6f J; stored=%.6f J; fractional residual=%.8f\n',sum(checks),numel(checks),pre,minimum,recovery,faultV,r.v(end),r.i(end),Ein,Eload,Estore,residual); fclose(fid);
writematrix([r.t,r.ref,r.v,r.i,r.ir,r.d,r.R,double(r.fault)],fullfile(outputDir,'traces.csv'));
if makePlot
 f=figure('Visible','off','Color','w','Position',[100 100 1100 770]);
 subplot(3,1,1); plot(r.t,r.ref,'--',r.t,r.v,'LineWidth',1.2); grid on; ylabel('Voltage (V)'); legend('Reference','Output','Location','best'); title('Averaged buck: startup, load step, command inhibit and restart');
 subplot(3,1,2); plot(r.t,r.ir,'--',r.t,r.i,'LineWidth',1.2); grid on; ylabel('Current (A)'); legend('Current reference','Inductor','Location','best');
 subplot(3,1,3); plot(r.t,r.d,'LineWidth',1.2); hold on; stairs(r.t,double(r.fault),'--'); grid on; xlabel('Time (s)'); ylabel('Duty / inhibit'); legend('Duty','Inhibit active','Location','best');
 saveas(f,fullfile(outputDir,'buck_runtime.png')); close(f);
end
out=struct('checks',checks,'names',{names},'preV',pre,'dipV',minimum,'recoveryV',recovery,'endV',r.v(end),'endI',r.i(end),'energyResidualFraction',residual);
end
function r=simulate(dt)
Vg=48; L=.002; C=.0022; t=(0:round(.75/dt))'*dt; n=numel(t);
v=zeros(n,1); i=v; d=v; ir=v;
R=6*ones(n,1); R(t>=.24)=4; fault=t>=.45 & t<.50;
ref=24*min(t/.08,1); xv=0; xi=0;
Kpv=.5; Kiv=30; Kpi=.055; Kii=8;
for k=1:n
 if fault(k)
  xv=0; xi=0; u=0; cr=0;
 else
  e=ref(k)-v(k); raw=Kpv*e+xv; cr=min(max(raw,0),12);
  if raw==cr || (raw>cr && e<0) || (raw<cr && e>0), xv=xv+dt*Kiv*e; end
  ei=cr-i(k); rawi=v(k)/Vg+Kpi*ei+xi; u=min(max(rawi,0),.95);
  if rawi==u || (rawi>u && ei<0) || (rawi<u && ei>0), xi=xi+dt*Kii*ei; end
 end
 d(k)=u; ir(k)=cr;
 if k<n
  i(k+1)=max(0,i(k)+dt*(u*Vg-v(k))/L);
  v(k+1)=max(0,v(k)+dt*(i(k)-v(k)/R(k))/C);
 end
end
r=struct('t',t,'dt',dt,'i',i,'v',v,'d',d,'ir',ir,'ref',ref,'R',R,'fault',fault);
end
