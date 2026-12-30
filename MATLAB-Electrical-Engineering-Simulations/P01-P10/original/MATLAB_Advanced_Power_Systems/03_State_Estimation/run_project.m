function result=run_project(outdir)
% DC WLS, synthetic 5-bus transmission fixture, angles in rad, power pu.
if nargin<1,outdir=fullfile(pwd,'results');end
if ~exist(outdir,'dir'),mkdir(outdir);end
br=[1 2 .1;1 3 .22;2 3 .16;2 4 .19;3 4 .12;3 5 .18;4 5 .16];
n=5; m=size(br,1); A=zeros(m,n);
for i=1:m, A(i,br(i,1))=1/br(i,3);A(i,br(i,2))=-1/br(i,3);end
D=zeros(n,m);
for i=1:m,D(br(i,1),i)=1;D(br(i,2),i)=-1;end
H=[A(:,2:end);D(2:end,:)*A(:,2:end);eye(n-1)]; 
truex=[-.035;-.071;-.094;-.116];
sigma=[.006*ones(m+4,1);.0015*ones(n-1,1)];
noise=[.001;-.003;.002;-.001;.0005;.002;-.002;.001;-.002;.003;.001;.0004;-.0002;.0001;-.0004];
z=H*truex+noise; assert(rank(H)==4,'Observable system');
normal=wls(H,z,sigma);
assert(max(abs(normal.x-truex))<.004,'Healthy estimate');
assert(normal.J<35,'Healthy weighted residual');
bad=4; corrupt=z; corrupt(bad)=corrupt(bad)+.22;
fault=wls(H,corrupt,sigma); [mx,idx]=max(abs(fault.nr));
assert(mx>4 && idx==bad,'Bad-data detection/localization');
keep=true(size(z));keep(idx)=false; assert(rank(H(keep,:))==4,'Retained observability');
recovered=wls(H(keep,:),corrupt(keep),sigma(keep));
assert(max(abs(recovered.x-truex))<.004,'Recovered estimate');
assert(norm(recovered.x-truex)<norm(fault.x-truex),'Recovery improves');
assert(all(eig(recovered.cov)>0),'Positive covariance');
assert(recovered.J<35,'Recovered weighted residual');
T=table((2:5)',truex,normal.x,fault.x,recovered.x,'VariableNames',{'Bus','True_rad','Normal_rad','Corrupt_rad','Recovered_rad'});
writetable(T,fullfile(outdir,'estimate.csv'));
writetable(table((1:numel(z))',z,corrupt,fault.nr,'VariableNames',{'Measurement','Normal_pu','Corrupt_pu','NormalizedResidual'}),fullfile(outdir,'residuals.csv'));
f=figure('Visible','off');subplot(2,1,1);plot(2:5,[truex normal.x fault.x recovered.x],'o-'); legend('True','Normal','Corrupt','Recovered'); ylabel('Radians');
subplot(2,1,2);bar(abs(fault.nr)); ylabel('Normalized residual');xlabel('Measurement ID');saveas(f,fullfile(outdir,'estimation.png'));close(f);
result=struct('normal',normal,'fault',fault,'recovered',recovered,'removed',idx);
fprintf('corrupt index %d, max residual %.3f, recovered state max err %.5f rad\n',idx,mx,max(abs(recovered.x-truex)));
end
function s=wls(H,z,sigma)
% Whiten the system and use QR instead of an explicit inverse for estimate.
W=H./sigma; y=z./sigma;
assert(rank(W)==size(H,2),'Unobservable input');
[Q,R]=qr(W,0); x=R\(Q'*y); e=y-W*x;
cov=R\(R'\eye(size(R))); lev=sum(Q.^2,2); d=sqrt(max(1-lev,eps));
nr=e./d; s=struct('x',x,'J',sum(e.^2),'nr',nr,'cov',cov);
end
