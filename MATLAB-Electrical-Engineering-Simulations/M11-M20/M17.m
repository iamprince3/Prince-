function M17(out)
% Abstract MMC insertion sorting and capacitor charge conservation.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
rng(17,'twister');N=8;dt=1e-4;t=(0:dt:.3)';C=.004*(1+.15*linspace(-1,1,N));V0=100*(1+.08*rand(1,N));rows=[];
for balancing=[0 1]
 V=V0;Q0=sum(C.*V0);Qsum=0;
 for k=2:length(t)
  I=20*sin(2*pi*50*t(k));n=4;
  if balancing
   if I>=0,[~,order]=sort(V,'ascend');else,[~,order]=sort(V,'descend');end
  else,[~,order]=sort(mod((0:N-1)+k,N));end
  chosen=order(1:n);V(chosen)=V(chosen)+I*dt./C(chosen);
  Qsum=Qsum+n*I*dt;
  assert(all(V>0));
 end
 residual=abs(sum(C.*V)-Q0-Qsum);assert(residual<1e-10);
 rows=[rows;balancing max(V0)-min(V0) max(V)-min(V) residual]; %#ok<AGROW>
end
assert(rows(2,3)<rows(1,3));
writematrix(rows,fullfile(out,'M17.csv'));fprintf('M17: capacitor balance and charge conservation\n');
end
