function M19(out)
% Ideal current-compensation reference with explicit RMS current bound.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
N=4096;theta=(0:N-1)'*2*pi/N;fund=20*sin(theta);harm=7*sin(3*theta+.2)+5*cos(5*theta)+3*sin(7*theta);
rms0=@(x)sqrt(mean(x.^2));THD0=rms0(harm)/rms0(fund);rows=[];
for budget=[0 2 4 6 10]
 alpha=min(1,budget/rms0(harm));inject=-alpha*harm;
 residual=harm+inject;thd=rms0(residual)/rms0(fund);
 assert(rms0(inject)<=budget+1e-10);assert(abs(thd-(1-alpha)*THD0)<1e-12);
 assert(abs(rms0(fund+harm)^2-rms0(fund)^2-rms0(harm)^2)<1e-10);
 rows=[rows;budget rms0(inject) 100*THD0 100*thd]; %#ok<AGROW>
end
assert(all(diff(rows(:,4))<=0));
writematrix(rows,fullfile(out,'M19.csv'));fprintf('M19: 5 harmonic current budget cases\n');
end
