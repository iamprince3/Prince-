function M12(out)
% Reduced-order GFM swing equation, no electromagnetic switching model.
if nargin<1,out=pwd;end
if ~isfolder(out),mkdir(out);end
M=.12;D=2;Pmax=1.6;P0=.55;dt=.0005;t=(0:dt:8)'; rows=[];
for lim=[.70 1.00 1.30]
 for duration=[.08 .25 .50]
  delta=asin(P0/Pmax);w=0;dmax=delta;wmax=0;clip=0;
  for k=2:length(t)
   a=Pmax;if t(k)>=1 && t(k)<1+duration,a=.30;end
   pe0=a*sin(delta);pe=max(-lim,min(lim,pe0));clip=clip+(abs(pe0)>lim);
   w=w+dt*(P0-pe-D*w)/M;delta=delta+dt*w;
   dmax=max(dmax,abs(delta));wmax=max(wmax,abs(w));
   assert(abs(pe)<=lim+1e-12);
  end
  assert(all(isfinite([delta,w])));
  rows=[rows;lim duration dmax wmax delta w clip*dt]; %#ok<AGROW>
 end
end
assert(abs(Pmax*sin(asin(P0/Pmax))-P0)<1e-12);
writematrix(rows,fullfile(out,'M12.csv'));fprintf('M12: %d bounded disturbance scenarios\n',size(rows,1));
end
