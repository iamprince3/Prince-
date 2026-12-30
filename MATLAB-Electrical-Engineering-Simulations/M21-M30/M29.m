function A = M29(outdir)
% Distributed-parameter transmission line no-load charging
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=(0:300)'; Z=.08+1i*.42; Y=1i*3.3e-6;
g=sqrt(Z*Y); Zc=sqrt(Z/Y); a=cosh(g*x); b=Zc*sinh(g*x); c=sinh(g*x)/Zc;
Vr=132e3/sqrt(3); A=[x,abs(a*Vr)*sqrt(3)/1e3,abs(c*Vr)];
assert(max(abs(a.^2-b.*c-1))<1e-10);
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M29.csv'));
end
