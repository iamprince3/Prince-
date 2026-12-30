function M15(out)
% PMSM alpha-beta back-EMF observer; synthetic sinusoidal current, no inverter.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
R=.08;L=.0007;psi=.055;dt=1e-4;t=(0:dt:1)';rows=[];
for rpm=[80 400 1200]
 w=rpm*2*pi/60*4;theta=w*t;I=12;
 ia=I*cos(theta);ib=I*sin(theta);da=-I*w*sin(theta);db=I*w*cos(theta);
 ea=-psi*w*sin(theta);eb=psi*w*cos(theta);
 va=R*ia+L*da+ea;vb=R*ib+L*db+eb;
 for mismatch=[0 .15 .4]
  eah=va-R*(1+mismatch)*ia-L*(1+mismatch)*da;
  ebh=vb-R*(1+mismatch)*ib-L*(1+mismatch)*db;
  est=atan2(-eah,ebh);err=atan2(sin(est-theta),cos(est-theta));
  rmse=sqrt(mean(err.^2))*180/pi;
  assert(isfinite(rmse));
  if mismatch==0,assert(rmse<1e-9);end
  rows=[rows;rpm mismatch rmse]; %#ok<AGROW>
 end
end
writematrix(rows,fullfile(out,'M15.csv'));fprintf('M15: 9 synthetic observer cases; zero-mismatch identity\n');
end
