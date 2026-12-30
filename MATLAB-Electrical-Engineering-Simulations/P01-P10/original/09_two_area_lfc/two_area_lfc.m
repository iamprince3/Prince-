function result=two_area_lfc(outdir)
% Discrete integral LQR and Kalman estimator vs fixed PI ACE controller.
% Base MATLAB matrix operations only; no Control/System Identification toolbox.
% Synthetic small-signal two-area model, not actual utility dispatch.
if nargin<1,outdir=fullfile(fileparts(mfilename('fullpath')),'results');end
if ~exist(outdir,'dir'),mkdir(outdir);end
H1=5;H2=4.5;D1=1;D2=1.2;Tt=.45;Tg=.18;R=.05;T12=.08;
A=zeros(7);B=zeros(7,2);E=zeros(7,2);
A(1,[1 2 7])=[-D1/(2*H1),1/(2*H1),-1/(2*H1)];E(1,1)=-1/(2*H1);
A(2,[2 3])=[-1/Tt,1/Tt];A(3,[1 3])=[-1/(R*Tg),-1/Tg];B(3,1)=1/Tg;
A(4,[4 5 7])=[-D2/(2*H2),1/(2*H2),1/(2*H2)];E(4,2)=-1/(2*H2);
A(5,[5 6])=[-1/Tt,1/Tt];A(6,[4 6])=[-1/(R*Tg),-1/Tg];B(6,2)=1/Tg;
A(7,[1 4])=[2*pi*T12,-2*pi*T12];
C=zeros(3,7);C(1,1)=1;C(2,4)=1;C(3,7)=1;
ACE=[D1+1/R 0 1;0 D2+1/R -1];dt=.05;
M=expm([A B E;zeros(4,11)]*dt);Ad=M(1:7,1:7);Bd=M(1:7,8:9);Ed=M(1:7,10:11);
Aa=[Ad zeros(7,2);dt*ACE*C eye(2)];Ba=[Bd;zeros(2,2)];
Q=diag([5000 5 1 5000 5 1 500 240 240]);Rc=4*eye(2);
% Infinite-horizon Riccati fixed-point iteration. No dare/lqr function.
P=Q;converged=false;
for iter=1:40000
    K=(Rc+Ba'*P*Ba)\(Ba'*P*Aa);
    Pnew=Q+Aa'*P*Aa-Aa'*P*Ba*K;
    Pnew=(Pnew+Pnew')/2;
    if norm(Pnew-P,'fro')<=1e-10*max(1,norm(Pnew,'fro'))
        P=Pnew;converged=true;break;
    end
    P=Pnew;
end
assert(converged,'Riccati iteration failed to converge');
K=(Rc+Ba'*P*Ba)\(Ba'*P*Aa);
rho=max(abs(eig(Aa-Ba*K)));assert(rho<1,'Closed-loop design is unstable');
t=(0:dt:50)';b=simulate(false,t,dt,Ad,Bd,Ed,C,ACE,K);l=simulate(true,t,dt,Ad,Bd,Ed,C,ACE,K);
bf=b(:,[1 4]);lf=l(:,[1 4]);err=lf-l(:,10:11);
result=struct('closed_loop_max_pole',rho,'riccati_iterations',iter,...
'baseline_freq_rms_Hz',50*sqrt(mean(bf(:).^2)),'lqr_freq_rms_Hz',50*sqrt(mean(lf(:).^2)),...
'estimator_freq_rmse_Hz',50*sqrt(mean(err(:).^2)),'max_control_abs_pu',max(max(abs(l(:,8:9)))),...
'final_freq_dev_Hz',50*l(end,[1 4]));
assert(result.lqr_freq_rms_Hz<result.baseline_freq_rms_Hz,'No improvement against declared PI fixture');
assert(result.max_control_abs_pu<=.4+1e-12,'Control saturation failure');
assert(result.estimator_freq_rmse_Hz<.02,'State estimate RMSE exceeded guardrail');
assert(max(abs(result.final_freq_dev_Hz))<.03,'Frequency failed terminal bound');
assert(all(isfinite(l(:))),'Nonfinite experiment');
result.acceptance_tests_passed=6;
fid=fopen(fullfile(outdir,'timeseries.csv'),'w');assert(fid>=0);
fprintf(fid,'time_s,baseline_f1_pu,baseline_f2_pu,baseline_tie_pu,lqr_f1_pu,lqr_f2_pu,lqr_tie_pu,u1_pu,u2_pu,fhat1_pu,fhat2_pu\n');fclose(fid);
dlmwrite(fullfile(outdir,'timeseries.csv'),[t b(:,[1 4 7]) l(:,[1 4 7 8 9 10 11])],'-append','precision','%.12g');
f=figure('Visible','off','Color','w');subplot(3,1,1);plot(t,50*b(:,1),'--',t,50*l(:,1),t,50*b(:,4),'--',t,50*l(:,4));grid on;ylabel('Deviation (Hz)');title('Two-area LFC: identical synthetic load disturbances');legend('PI area 1','LQR/KF area 1','PI area 2','LQR/KF area 2');
subplot(3,1,2);plot(t,b(:,7),'--',t,l(:,7));grid on;ylabel('Tie-line (pu)');legend('PI','LQR/KF');
subplot(3,1,3);plot(t,l(:,8:9));grid on;xlabel('Time (s)');ylabel('Command (pu)');legend('Area 1','Area 2');
print(f,fullfile(outdir,'lfc_comparison.png'),'-dpng','-r160');close(f);
save(fullfile(outdir,'result.mat'),'result','K');disp(result);
end
function data=simulate(use_lqr,t,dt,Ad,Bd,Ed,C,ACE,K)
n=numel(t);x=zeros(7,1);xh=zeros(7,1);integ=zeros(2,1);Ph=eye(7)*1e-4;
V=eye(3)*1e-8;W=diag([2e-7 2e-8 2e-8 2e-7 2e-8 2e-8 1e-8]);data=zeros(n,11);
for k=1:n
    tm=t(k);d=[.08*(tm>=5)-.025*(tm>=32);.05*(tm>=18)];
    y=C*x+1.5e-5*[sin(12.1*tm);cos(9.3*tm);sin(7.7*tm)];
    if use_lqr
        L=(Ph*C')/(C*Ph*C'+V);xh=xh+L*(y-C*xh);
        F=eye(7)-L*C;Ph=F*Ph*F'+L*V*L';
        u=-K*[xh;integ];
    else,u=-.16*ACE*y-.45*integ;end
    u=max(-.4,min(.4,u));data(k,:)=[x;u;xh([1 4])]';
    integ=integ+dt*ACE*y;
    x=Ad*x+Bd*u+Ed*d;
    if use_lqr,xh=Ad*xh+Bd*u;Ph=Ad*Ph*Ad'+W;end
end
end
