function M16(out)
% Illustrative IEC normal-inverse curve + abstract radial impedance.
% Educational coordination NOT suitable for selecting real protective settings.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
Vphase=11000/sqrt(3);Zsource=.4+1i*.7;Zkm=.20+1i*.35;
curve=@(I,pickup,tm) .14*tm/((I/pickup)^.02-1);
rows=[];
for d=[1 3 5 8]
 for rf=[0 .5 1]
  I=abs(Vphase/(Zsource+Zkm*d+rf));
  assert(I>400);
  primary=curve(I,200,.10);backup=curve(I,400,.24);slack=backup-primary;
  assert(primary>0 && backup>primary);
  rows=[rows;d rf I primary backup slack double(slack>=.30)]; %#ok<AGROW>
 end
end
assert(curve(2000,200,.1)<curve(1000,200,.1));
writematrix(rows,fullfile(out,'M16.csv'));fprintf('M16: %d coordination cases; %d meet illustrative 0.30s margin\n',size(rows,1),sum(rows(:,7)));
end
