function A = M24(outdir)
% PEM fuel-cell polarization and power envelope
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=linspace(.01,.85,169)'; V=1.04-.045*log(1+x/.02)-.22*x+.035*log(1-x);
A=[x,V,x.*V]; assert(all(diff(V)<0));
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M24.csv'));
end
