function M13(out)
% Quantized storage DP: kWh state, 1h slots, tariff in currency/kWh.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
price=[.12 .12 .12 .12 .20 .30 .47 .48 .31 .20 .13 .13 .14 .15 .22 .31 .55 .65 .64 .44 .25 .18 .16 .13];
E=0:1:20;init=11;etaC=.95;etaD=.95;N=numel(price);rows=[];
for wear=[0 .08 .20 .40]
 V=inf(21,N+1);V(init,end)=0;act=zeros(21,N);
 for t=N:-1:1
  for i=1:21
   for j=max(1,i-3):min(21,i+3)
    d=E(j)-E(i);grid=max(d,0)/etaC+min(d,0)*etaD;
    c=price(t)*grid+wear*abs(d)+V(j,t+1);
    if c<V(i,t),V(i,t)=c;act(i,t)=j;end
   end
  end
 end
 i=init;cost=0;through=0;
 for t=1:N
  j=act(i,t);assert(j>=1 && j<=21);d=E(j)-E(i);
  cost=cost+price(t)*(max(d,0)/etaC+min(d,0)*etaD);through=through+abs(d);i=j;
 end
 assert(i==init);assert(abs(cost+wear*through-V(init,1))<1e-9);
 assert(cost+wear*through<=1e-9);
 rows=[rows;wear cost through V(init,1)]; %#ok<AGROW>
end
assert(all(diff(rows(:,3))<=0));
writematrix(rows,fullfile(out,'M13.csv'));fprintf('M13: 4 optimal discrete dispatch scenarios, terminal SOC enforced\n');
end
