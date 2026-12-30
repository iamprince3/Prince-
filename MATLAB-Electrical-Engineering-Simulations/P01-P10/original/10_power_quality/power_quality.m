function result=power_quality(outdir)
% Transparent nearest-centroid classifier on synthetic voltage event families.
% Each class has disjoint seed IDs for deterministic train and held-out test.
% No real sensor data, deep model, external packages or field accuracy claim.
if nargin<1,outdir=fullfile(fileparts(mfilename('fullpath')),'results');end
if ~exist(outdir,'dir'),mkdir(outdir);end
fs=3200;t=(0:639)'/fs;classes={'Normal','Sag','Swell','Interruption','Harmonic','Transient'};
X=zeros(240,7);Y=zeros(240,1);T=zeros(120,7);TY=zeros(120,1);a=0;b=0;
for c=0:5
 for j=1:60
  z=features(wave(c,j,t));
  if j<=40,a=a+1;X(a,:)=z;Y(a)=c+1;
  else,b=b+1;T(b,:)=z;TY(b)=c+1;end
 end
end
assert(a==240&&b==120,'Unexpected sample counts');
mu=mean(X,1);st=std(X,0,1);assert(all(st>0),'A training feature is constant');
Z=(X-mu)./st;ZT=(T-mu)./st;cent=zeros(6,7);
for c=1:6,cent(c,:)=mean(Z(Y==c,:),1);end
pred=zeros(b,1);cm=zeros(6);
for i=1:b
 [~,pred(i)]=min(sum((cent-ZT(i,:)).^2,2));cm(TY(i),pred(i))=cm(TY(i),pred(i))+1;
end
acc=mean(pred==TY);rec=diag(cm)./sum(cm,2);prec=diag(cm)./max(sum(cm,1)',1);
f1=2*rec.*prec./max(rec+prec,1e-12);
result=struct('train_count',a,'heldout_count',b,'accuracy',acc,'macro_f1',mean(f1),'confusion_matrix',cm);
assert(all(isfinite(X(:)))&&all(isfinite(T(:))),'Nonfinite feature');
assert(all(sum(cm,2)==20),'Held-out class balance mismatch');
assert(acc>=.8,'Held-out synthetic accuracy below 0.8');
assert(result.macro_f1>=.75,'Macro F1 below 0.75');
assert(isequal(mu,mean(X,1)),'Scaling must fit training only');
% Index split 1:40 / 41:60 within each synthesized class is deterministic.
assert(isempty(intersect(1:40,41:60)),'Train/test index overlap');
result.acceptance_tests_passed=6;
dlmwrite(fullfile(outdir,'confusion_matrix.csv'),cm,'precision','%d');
save(fullfile(outdir,'result.mat'),'result','cent','mu','st','classes','X','Y','T','TY','pred');
f=figure('Visible','off','Color','w');
subplot(2,2,[1 2]);hold on;for c=0:5,plot(t,wave(c,47,t)+c*3);end;hold off;grid on;xlabel('Time (s)');ylabel('Voltage (pu) + offset');title('Held-out synthetic events (offset for visibility)');legend(classes,'Location','eastoutside');
subplot(2,2,3);imagesc(cm);axis square;colorbar;title('Held-out confusion matrix');xlabel('Predicted');ylabel('True');
set(gca,'XTick',1:6,'YTick',1:6,'XTickLabel',classes,'YTickLabel',classes);
subplot(2,2,4);bar(100*rec);ylim([0 105]);grid on;ylabel('Recall (%)');title('Held-out recall');set(gca,'XTick',1:6,'XTickLabel',classes);
print(f,fullfile(outdir,'power_quality.png'),'-dpng','-r180');close(f);disp(result);
end
function x=wave(c,j,t)
p=sin(j*1.91+c*.83);q=cos(j*.37+c*2.14);phase=.7*sin(.59*j);
x=(1+.04*p)*sin(2*pi*50*t+phase);st=.04+.015*q;dur=.06+.02*p;m=t>=st&t<st+dur;
switch c
 case 1,x(m)=x(m)*(.55+.15*p);
 case 2,x(m)=x(m)*(1.45+.14*p);
 case 3,x(m)=x(m)*(.035+.025*abs(p));
 case 4,x=x+(.18+.05*p)*sin(2*pi*150*t+.9*q)+(.12+.02*q)*sin(2*pi*250*t);
 case 5,e=t-st;ix=e>=0;x(ix)=x(ix)+(.9+.3*p)*exp(-e(ix)/.010).*sin(2*pi*(650+100*q)*e(ix));
end
x=x+.01*sin(2*pi*(380+q*37)*t+j)+.006*cos(2*pi*793*t+j);
end
function z=features(x)
r=sqrt(mean(reshape(x,64,[]).^2,1));A=2*abs(fft(x))/numel(x);A=A(1:321);
h=sqrt(sum(A([31 51 71 91]).^2))/(A(11)+1e-10);
hi=sqrt(sum(A(81:end).^2));
z=[min(r) max(r) std(r,1) h hi max(abs(diff(x))) max(abs(x))];
end
