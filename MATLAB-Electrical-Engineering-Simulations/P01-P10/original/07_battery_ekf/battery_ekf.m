function result = battery_ekf(outdir)
% Reproducible educational equivalent-circuit battery model.
% Capacity/SOH is estimated from a full completed calibration cycle; the EKF
% replays that same synthetic record retrospectively. Not a live BMS.
if nargin < 1, outdir=fullfile(fileparts(mfilename('fullpath')),'results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
t=(0:2200)'; dt=1; n=numel(t); I=zeros(n,1);
m=t>=180 & t<2020; I(m)=2.4+.65*sin(.035*t(m))+.3*sin(.11*t(m));
I(t>=900 & t<960)=-.7;
Rs=.035; Rp=.025; tau=35; a=exp(-dt/tau); qtrue=2.7; qrated=3;
z=.88*ones(n,1); vp=zeros(n,1);
im=I+.025+.006*sin(.31*t)+.003*cos(.093*t);
for k=2:n
    z(k)=z(k-1)-I(k-1)*dt/(3600*qtrue);
    vp(k)=a*vp(k-1)+Rp*(1-a)*I(k-1);
end
vm=ocv(z)-vp-Rs*I+.003*sin(.17*t)+.002*cos(.043*t);
i0=mean(im(1:160)); z0=invocv(mean(vm(121:160)));
z1=invocv(mean(vm(end-39:end)));
qhat=sum(im(161:2040)-i0)*dt/(3600*(z0-z1));
assert(isfinite(qhat) && qhat>0,'Calibration capacity invalid');
est=zeros(n,3); est(1,:)=[.81 0 0]; base=.81*ones(n,1);
P=diag([.05^2 .03^2 .05^2]); W=diag([2e-7 2e-7 1e-7]); rv=2.5e-5;
F=[1 0 dt/(3600*qhat);0 a -Rp*(1-a);0 0 1];
for k=2:n
    base(k)=base(k-1)-im(k-1)*dt/(3600*qrated);
    b=est(k-1,3); ic=im(k-1)-b;
    pred=[est(k-1,1)-ic*dt/(3600*qhat); a*est(k-1,2)+Rp*(1-a)*ic; b];
    P=F*P*F'+W;
    H=[docv(pred(1)) -1 Rs];
    h=ocv(pred(1))-pred(2)-Rs*(im(k)-pred(3));
    K=P*H'/(H*P*H'+rv); pred=pred+K*(vm(k)-h);
    A=eye(3)-K*H; P=A*P*A'+rv*(K*K'); % Joseph update
    pred(1)=max(0,min(1,pred(1)));pred(3)=max(-.1,min(.1,pred(3)));
    est(k,:)=pred';
end
ix=121:n;
result=struct('true_capacity_ah',qtrue,'estimated_capacity_ah',qhat,...
 'capacity_error_percent',100*abs(qhat-qtrue)/qtrue,'soh_percent',100*qhat/qrated,...
 'soc_ekf_rmse_percent',100*rmse_local(est(ix,1),z(ix)),...
 'coulomb_count_rmse_percent',100*rmse_local(base(ix),z(ix)),...
 'true_final_soc',z(end),'final_soc',est(end,1),'final_bias_A',est(end,3));
assert(result.capacity_error_percent<4,'Capacity error exceeds 4 percent');
assert(result.soc_ekf_rmse_percent<2,'SOC RMSE exceeds 2 percentage points');
assert(result.soc_ekf_rmse_percent<result.coulomb_count_rmse_percent,'EKF baseline comparison failed');
assert(all(est(:,1)>=0 & est(:,1)<=1),'SOC outside [0,1]');
assert(min(eig((P+P')/2))>=-1e-12,'Covariance is not PSD');
assert(z(960)>z(901),'Charge pulse must increase SOC');
result.acceptance_tests_passed=6;
write_csv(fullfile(outdir,'timeseries.csv'),...
 'time_s,current_true_A,current_measured_A,voltage_V,soc_truth,soc_coulomb,soc_EKF,polarization_V,bias_A',[t I im vm z base est]);
f=figure('Visible','off','Color','w'); subplot(3,1,1);plot(t,[100*z,100*base,100*est(:,1)]);grid on;
ylabel('SOC (%)');legend('Truth','Nominal coulomb count','EKF','Location','best');title('Synthetic battery SOC (retrospective calibrated EKF)');
subplot(3,1,2); plot(t,vm,t,I/10);grid on;legend('Terminal V','Current/10'); ylabel('V / scaled A');
subplot(3,1,3);plot(t,est(:,3),t,.025*ones(n,1),'--');grid on;xlabel('Time (s)');ylabel('Current bias (A)');legend('Estimated','True bias');
print(f,fullfile(outdir,'battery_ekf.png'),'-dpng','-r160');close(f);
save(fullfile(outdir,'result.mat'),'result');disp(result);
end
function y=ocv(z), y=3.1+1.05*z+.08*tanh(8*(z-.5));end
function y=docv(z),y=1.05+.64./cosh(8*(z-.5)).^2;end
function z=invocv(v)
l=0;h=1;for i=1:50,m=(l+h)/2;if ocv(m)<v,l=m;else,h=m;end;end;z=(l+h)/2;
end
function y=rmse_local(a,b),y=sqrt(mean((a(:)-b(:)).^2));end
function write_csv(path,header,A)
fid=fopen(path,'w');assert(fid>=0);fprintf(fid,'%s\n',header);fclose(fid);dlmwrite(path,A,'-append','precision','%.12g');
end
