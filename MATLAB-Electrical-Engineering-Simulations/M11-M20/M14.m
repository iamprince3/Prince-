function M14(out)
% Illustrative hotspot RC model; aging proxy, not a certified loading guide.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
t=(0:1/60:24)';ambient=30+5*sin(2*pi*(t-6)/24);
load=.7+.55*(t>=17 & t<22)+.15*(t>=9 & t<17);rows=[];
for cool=[1 .8 .6]
 oil=45;winding=15;aging=0;peak=-Inf;
 for k=2:length(t)
  oilTarget=55*load(k)^1.6/cool;windTarget=25*load(k)^2/cool;
  oil=oilTarget+(oil-oilTarget)*exp(-(1/60)/2.5);
  winding=windTarget+(winding-windTarget)*exp(-(1/60)/.15);
  hot=ambient(k)+oil+winding;peak=max(peak,hot);
  factor=exp(15000/383-15000/(hot+273.15));aging=aging+factor/60;
  assert(isfinite(hot) && hot>-273.15);
 end
 rows=[rows;cool peak aging]; %#ok<AGROW>
end
assert(all(diff(rows(:,2))>0) && all(diff(rows(:,3))>0));
writematrix(rows,fullfile(out,'M14.csv'));fprintf('M14: 3 cooling health cases, thermal aging proxy\n');
end
