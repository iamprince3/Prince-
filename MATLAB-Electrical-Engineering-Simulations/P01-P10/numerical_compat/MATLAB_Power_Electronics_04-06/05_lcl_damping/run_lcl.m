function out=run_lcl(outputDir,makePlot)
% RUN_LCL Continuous per-phase balanced small-signal inverter/filter model.
% Ideal averaged voltage source, no switching, delay, saturation or PLL.
if nargin<1, outputDir=fullfile(fileparts(mfilename('fullpath')),'output'); end
if nargin<2, makePlot=true; end
if ~exist(outputDir,'dir'), mkdir(outputDir); end
L1=.0018; L2=.0009; Cf=12e-6; R1=.08; R2=.06;
Kp=2; Ki=400; wr=sqrt((L1+L2)/(L1*L2*Cf)); fr=wr/(2*pi);
Rd=1/(3*wr*Cf); Kad=4;
poles=zeros(4,3); mats=cell(3,1); Bs=cell(3,1);
for k=1:3
 rds=[0 Rd 0]; kas=[0 0 Kad]; [A,B]=model(L1,L2,Cf,R1,R2,rds(k),kas(k),Kp,Ki);
 mats{k}=A; Bs{k}=B; poles(:,k)=eig(A);
end
t=(0:10000)'*.00001; y=zeros(numel(t),2); yf=y;
for k=2:3
 y(:,k-1)=stepResponse(mats{k},Bs{k},t);
 tf=(0:20000)'*.000005; yhalf=stepResponse(mats{k},Bs{k},tf);
 yf(:,k-1)=yhalf(1:2:end);
end
peak=max(y,[],1); tail=max(abs(y(t>.05,:)-1),[],1);
stab=max(real(poles),[],1); resonanceImag=abs(imag(poles(:,1))); modelRes=max(resonanceImag)/(2*pi);
checks=[fr>1800 && fr<1950,abs(modelRes-fr)/fr<.03, ...
 stab(1)>0,stab(2)<0,stab(3)<0,all(isfinite(y(:))), ...
 all(peak<1.15),all(tail<1e-5),max(abs(y(:)-yf(:)))<1e-8, ...
 abs(y(end,1)-1)<1e-6,abs(y(end,2)-1)<1e-6, ...
 Rd>2 && Rd<2.6];
assert(all(checks),'One or more LCL verification checks failed');
names={'analytical resonance band','pole resonance agreement','undamped loop instability identified','passive stability','active stability','finite stable response','overshoot bound','tail error bound','exact-step refinement','passive terminal tracking','active terminal tracking','passive resistor range'};
fid=fopen(fullfile(outputDir,'verification.txt'),'w'); assert(fid>=0);
for k=1:numel(checks), fprintf(fid,'%s: %d\n',names{k},checks(k)); end
fprintf(fid,'Total %d/%d\nAnalytic resonance %.6f Hz; passive Rd %.6f ohm; active Kad %.3f ohm\nMaximum real eigenvalues: %.6f %.6f %.6f 1/s\nPeak 1-A step: %.6f %.6f A\n',sum(checks),numel(checks),fr,Rd,Kad,stab,peak); fclose(fid);
writematrix([t,y],fullfile(outputDir,'step_response.csv'));
writematrix([real(poles),imag(poles)],fullfile(outputDir,'eigenvalues.csv'));
if makePlot
 f=figure('Visible','off','Color','w','Position',[100 100 1050 700]);
 subplot(2,1,1); plot(t*1000,y,'LineWidth',1.25); hold on; plot(t*1000,ones(size(t)),'k--'); grid on; xlabel('Time (ms)'); ylabel('Grid current perturbation (A)'); legend('Passive','Active','Reference','Location','best'); title('1-A current command: damped closed-loop responses');
 subplot(2,1,2); plot(real(poles(:,1)),imag(poles(:,1))/(2*pi),'rx','MarkerSize',10,'LineWidth',1.5); hold on; plot(real(poles(:,2)),imag(poles(:,2))/(2*pi),'bo','MarkerSize',7); plot(real(poles(:,3)),imag(poles(:,3))/(2*pi),'k+','MarkerSize',8); plot([0 0],[-2200 2200],'--'); grid on; xlabel('Real part (1/s)'); ylabel('Imaginary part / 2pi (Hz)'); title('Closed-loop poles: no damping unstable, passive and active stable'); legend('Uncompensated','Passive','Active','Stability boundary','Location','best');
 saveas(f,fullfile(outputDir,'lcl_runtime.png')); close(f);
end
out=struct('checks',checks,'names',{names},'resonanceHz',fr,'passiveRd',Rd,'maximumRealPole',stab,'stepPeak',peak);
end
function [A,B]=model(L1,L2,C,R1,R2,Rd,Ka,Kp,Ki)
% u=Kp*(iref-i2)+Ki*z-Ka*(i1-i2), z'=iref-i2
% capacitor current iC=i1-i2, node v=vc+Rd*iC
A=[-(R1+Rd+Ka)/L1,-1/L1,(Rd+Ka-Kp)/L1,Ki/L1; ...
 1/C,0,-1/C,0; Rd/L2,1/L2,-(R2+Rd)/L2,0; 0,0,-1,0];
B=[Kp/L1;0;0;1];
end
function y=stepResponse(A,B,t)
% Exact zero-order hold transition: augmented matrix exponential, base MATLAB.
dt=t(2)-t(1); Z=expm([A,B;zeros(1,5)]*dt); F=Z(1:4,1:4); g=Z(1:4,5);
x=zeros(4,1); y=zeros(numel(t),1);
for k=2:numel(t), x=F*x+g; y(k)=x(3); end
end
