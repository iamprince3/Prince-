function M18(out)
% PV three-substring piecewise linear IV curve with ideal bypass clamps.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
I=linspace(0,9,1801);Voc=20;rows=[];
for irradiance=[1 1 1;1 .55 .25;1 .75 .40;1 .32 .32]'
 isc=9*irradiance';V=zeros(size(I));
 for j=1:3,V=V+max(Voc*(1-I/isc(j)),-.35);end
 P=I.*max(V,0);[globalP,ix]=max(P);
 for start=[100 900 1600]
  q=start;
  for k=1:length(I)
   cand=max(1,q-1):min(length(I),q+1);[val,ind]=max(P(cand));if val<=P(q),break;end;q=cand(ind);
  end
  assert(globalP+1e-12>=P(q));
  rows=[rows;irradiance' I(ix) globalP I(q) P(q) 100*(globalP-P(q))/globalP]; %#ok<AGROW>
 end
end
writematrix(rows,fullfile(out,'M18.csv'));fprintf('M18: 12 deterministic global versus local MPPT comparisons\n');
end
