function out=run_ev_station(outputDir,makePlot)
% RUN_EV_STATION Reduced-order EV station scheduling model, synthetic inputs.
% Compare four-port FCFS unrestricted charging with capped equal sharing.
if nargin<1, outputDir=fullfile(fileparts(mfilename('fullpath')),'output'); end
if nargin<2, makePlot=true; end
if ~exist(outputDir,'dir'), mkdir(outputDir); end
arr=[0;0;5;10;20;25;35;45;55;80;100;130];
dem=[30;40;35;45;20;30;38;25;30;40;30;35];
eta=.94; ports=4; rated=50; hard=180; target=140; dt=5/60;
t=(0:5:355)'; base=30+12*sin(pi*t/360).^2+5*(t>=120 & t<180);
b=simulate(arr,dem,t,base,dt,eta,ports,rated,inf);
c=simulate(arr,dem,t,base,dt,eta,ports,rated,min(target,hard));
check=@(r) all(r.site>=base-1e-9) && all(r.occupancy<=ports) && all(r.remaining>=-1e-8) && all(r.start>=arr) && all(r.finish>=r.start) && all(r.maxPort<=rated+1e-9);
eb=sum((b.site-base)*dt); ec=sum((c.site-base)*dt);
deliveredB=sum(dem-b.remaining); deliveredC=sum(dem-c.remaining);
checks=[check(b),check(c),all(isfinite([c.site;b.site])), ...
 max(b.site)>hard, max(c.site)<=target+1e-8, all(c.site<=hard+1e-8), ...
 sum(b.remaining)<1e-8,sum(c.remaining)<1e-8, ...
 abs(eta*eb-deliveredB)<1e-8,abs(eta*ec-deliveredC)<1e-8, ...
 max(c.site)<max(b.site),all(c.wait>=0),all(b.wait>=0), ...
 abs(deliveredB-sum(dem))<1e-8,abs(deliveredC-sum(dem))<1e-8];
assert(all(checks),'One or more charging-station verification checks failed');
names={'baseline resource bounds','capped resource bounds','finite states','baseline violates hard limit','candidate enforces target cap','candidate enforces hard limit','baseline fulfills requests','candidate fulfills requests','baseline energy closure','candidate energy closure','candidate has lower peak','candidate wait nonnegative','baseline wait nonnegative','baseline demand fulfilled','candidate demand fulfilled'};
fid=fopen(fullfile(outputDir,'verification.txt'),'w'); assert(fid>=0);
for k=1:numel(checks), fprintf(fid,'%s: %d\n',names{k},checks(k)); end
fprintf(fid,'Total %d/%d\nBaseline peak %.6f kW; candidate peak %.6f kW; reduction %.3f percent\nDC delivered %.6f %.6f kWh; charger AC %.6f %.6f kWh\nMean queue wait %.3f %.3f min; final completion %.1f %.1f min\n',sum(checks),numel(checks),max(b.site),max(c.site),100*(1-max(c.site)/max(b.site)),deliveredB,deliveredC,eb,ec,mean(b.wait),mean(c.wait),max(b.finish),max(c.finish)); fclose(fid);
writematrix([t,base,b.site,c.site,b.occupancy,c.occupancy,b.queue,c.queue],fullfile(outputDir,'station_timeline.csv'));
writematrix([(1:numel(arr))',arr,dem,b.start,b.finish,b.wait,c.start,c.finish,c.wait],fullfile(outputDir,'session_metrics.csv'));
if makePlot
 f=figure('Visible','off','Color','w','Position',[100 100 1100 740]);
 subplot(3,1,1); stairs(t,b.site,'LineWidth',1.1); hold on; stairs(t,c.site,'LineWidth',1.1); plot(t,hard*ones(size(t)),'r--'); plot(t,target*ones(size(t)),'k--'); ylabel('Site AC kW'); legend('Unrestricted','Cap-shared','Hard limit','Target cap','Location','best'); grid on; title('Synthetic fast-charging station demand-aware scheduling');
 subplot(3,1,2); stairs(t,b.queue,'LineWidth',1.1); hold on; stairs(t,c.queue,'LineWidth',1.1); ylabel('Waiting EVs'); grid on; legend('Unrestricted','Cap-shared','Location','best');
 subplot(3,1,3); bar([b.wait,c.wait]); ylabel('Wait (min)'); xlabel('EV session'); legend('Unrestricted','Cap-shared','Location','best'); grid on;
 saveas(f,fullfile(outputDir,'station_runtime.png')); close(f);
end
out=struct('checks',checks,'names',{names},'baselinePeak',max(b.site),'candidatePeak',max(c.site),'baselineMeanWait',mean(b.wait),'candidateMeanWait',mean(c.wait),'DCkWh',deliveredC);
end
function r=simulate(arr,dem,t,base,dt,eta,ports,rated,cap)
n=numel(arr); m=numel(t); rem=dem; start=-ones(n,1); finish=start;
active=[]; arrived=0; site=zeros(m,1); occupancy=site; queue=site; maxPort=site;
for k=1:m
 while arrived<n && arr(arrived+1)<=t(k), arrived=arrived+1; end
 waiting=find((1:n)'<=arrived & start<0);
 slots=min(ports-numel(active),numel(waiting));
 if slots>0
  new=waiting(1:slots); start(new)=t(k); active=[active;new];
 end
 queue(k)=sum((1:n)'<=arrived & start<0);
 occupancy(k)=numel(active);
 if isempty(active), p=[]; else
  upper=min(rated,rem(active)/dt); 
  if isinf(cap), p=upper; else
   budget=eta*max(0,cap-base(k)); p=share(upper,budget);
  end
  rem(active)=max(0,rem(active)-p*dt);
 end
 site(k)=base(k)+sum(p)/eta;
 if ~isempty(p), maxPort(k)=max(p); end
 completed=rem(active)<1e-9; finish(active(completed))=t(k)+dt*60; active=active(~completed);
end
r=struct('site',site,'remaining',rem,'start',start,'finish',finish,'wait',start-arr,'occupancy',occupancy,'queue',queue,'maxPort',maxPort);
end
function p=share(upper,budget)
% Work-conserving max-min equal-sharing: iteratively free unused port caps.
p=zeros(size(upper)); avail=1:numel(upper); left=budget;
while ~isempty(avail) && left>1e-12
 q=left/numel(avail); room=upper(avail)-p(avail); add=min(q,room);
 p(avail)=p(avail)+add; left=max(0,left-sum(add));
 avail=avail(upper(avail)-p(avail)>1e-12);
end
end
