function result=induction_dq(outdir)
% Stationary reference-frame dq (alpha-beta) induction-machine flux model.
% Voltage-model observer; no mechanical sensor input for estimate.
% Educational synthetic plant only; not a drive firmware implementation.
if nargin<1,outdir=fullfile(fileparts(mfilename('fullpath')),'results');end
if ~exist(outdir,'dir'),mkdir(outdir);end
p=struct('Rs',.8,'Rr',.6,'Ls',.085,'Lr',.085,'Lm',.081,'pp',2,'J',.045,'B',.006);
p.det=p.Ls*p.Lr-p.Lm^2;p.sigma=1-p.Lm^2/(p.Ls*p.Lr);p.taur=p.Lr/p.Rr;
assert(p.det>0,'Invalid flux inductance matrix');
dt=.0004;t=(0:dt:4)';n=numel(t);x=zeros(n,5);i=zeros(n,2);tor=zeros(n,1);west=zeros(n,1);
psihat=zeros(2,1);prprev=zeros(2,1);
for k=2:n
 tm=t(k-1);u=x(k-1,:)';
 k1=rhs(tm,u,p);k2=rhs(tm+dt/2,u+dt*k1/2,p);
 k3=rhs(tm+dt/2,u+dt*k2/2,p);k4=rhs(tm+dt,u+dt*k3,p);
 x(k,:)=(u+dt*(k1+2*k2+2*k3+k4)/6)';
 Is=(p.Lr*x(k,1:2)-p.Lm*x(k,3:4))/p.det;i(k,:)=Is;
 tor(k)=1.5*p.pp*(x(k,1)*Is(2)-x(k,2)*Is(1));
 imeas=Is'+.008*[sin(137*tm);cos(113*tm)];
 iprev=i(k-1,:)'+.008*[sin(137*(tm-dt));cos(113*(tm-dt))];
 [v,~]=conditions(tm);[vn,~]=conditions(t(k));
 psihat=psihat+dt*((v+vn)/2-p.Rs*(imeas+iprev)/2-.025*psihat);
 pr=(p.Lr/p.Lm)*(psihat-p.sigma*p.Ls*imeas);
 dp=(pr-prprev)/dt;
 if pr'*pr>.05
   we=rot(pr)'*(dp-(p.Lm/p.taur)*imeas)/(pr'*pr*p.pp);
   ao=dt/(.03+dt);west(k)=(1-ao)*west(k-1)+ao*max(-200,min(200,we));
 else,west(k)=west(k-1);end
 prprev=pr;
end
mask=t>=1;ss=t>=3.5;pre=t>=1.7&t<1.9;
result=struct('speed_observer_rmse_rad_s',sqrt(mean((west(mask)-x(mask,5)).^2)),...
 'final_speed_rpm',mean(x(ss,5))*60/(2*pi),'pre_load_speed_rpm',mean(x(pre,5))*60/(2*pi),...
 'final_estimated_rpm',mean(west(ss))*60/(2*pi),'peak_phase_current_A',max(sqrt(sum(i.^2,2))));
assert(all(isfinite(x(:))),'Nonfinite plant trajectory');
assert(result.speed_observer_rmse_rad_s<6,'Observer RMSE >= 6 rad/s');
assert(result.final_speed_rpm>0 && result.final_speed_rpm<1500,'Expected subsynchronous motor speed');
assert(result.final_speed_rpm<result.pre_load_speed_rpm,'Load step should increase slip');
assert(mean(tor(ss))>8,'Electromagnetic torque must exceed load');
assert(result.peak_phase_current_A<100,'Synthetic phase current exceeded guardrail');
result.acceptance_tests_passed=6;
fid=fopen(fullfile(outdir,'timeseries.csv'),'w');assert(fid>=0);
fprintf(fid,'time_s,psi_s_d_Wb,psi_s_q_Wb,psi_r_d_Wb,psi_r_q_Wb,speed_truth_rad_s,i_d_A,i_q_A,torque_Nm,speed_observer_rad_s\n');fclose(fid);
dlmwrite(fullfile(outdir,'timeseries.csv'),[t x i tor west],'-append','precision','%.12g');
f=figure('Visible','off','Color','w');
subplot(3,1,1);plot(t,x(:,5)*60/(2*pi),t,west*60/(2*pi),'--');grid on; ylabel('Speed (rpm)');legend('Plant','Sensorless estimator','Location','best');title('Stationary dq induction machine: synthetic 3 to 8 Nm step');
subplot(3,1,2);plot(t,tor,t,3+5*(t>=2),'--');grid on;ylabel('Torque (N m)');legend('Electromagnetic','Load');
subplot(3,1,3);plot(t,i(:,1),t,i(:,2));grid on;xlabel('Time (s)');ylabel('Current (A)');legend('d','q');
print(f,fullfile(outdir,'induction_model.png'),'-dpng','-r160');close(f);
save(fullfile(outdir,'result.mat'),'result');disp(result);
end
function q=rot(x),q=[-x(2);x(1)];end
function [v,l]=conditions(t)
v=280*min(1,t/.55)*[cos(2*pi*50*t);sin(2*pi*50*t)];
if t<2,l=3;else,l=8;end
end
function dx=rhs(t,x,p)
s=x(1:2);r=x(3:4);w=x(5);[v,l]=conditions(t);
is=(p.Lr*s-p.Lm*r)/p.det;ir=(p.Ls*r-p.Lm*s)/p.det;
Te=1.5*p.pp*(s(1)*is(2)-s(2)*is(1));
dx=[v-p.Rs*is;-p.Rr*ir+p.pp*w*rot(r);(Te-l-p.B*w)/p.J];
end
