function A = M28(outdir)
% Series RLC capacitor energization transient
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=linspace(0,.04,1001)'; R=6; L=.018; C=.0002; V=48;
a=R/(2*L); wd=sqrt(1/(L*C)-a^2);
v=V*(1-exp(-a*x).*(cos(wd*x)+a/wd*sin(wd*x)));
i=V/(L*wd)*exp(-a*x).*sin(wd*x); A=[x,v,i]; assert(abs(v(1))<1e-9 && abs(i(1))<1e-9);
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M28.csv'));
end
