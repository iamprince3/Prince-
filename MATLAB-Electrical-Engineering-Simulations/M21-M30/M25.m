function A = M25(outdir)
% Regenerative demand buffer energy cycle
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=(0:.1:60)'; p=1500*(x>=5 & x<20)-1100*(x>=30 & x<48);
C=80; E=.5*C*48^2+[0;cumsum(p(1:end-1))*.1];
A=[x,sqrt(2*E/C),E/3600]; assert(all(E>0));
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M25.csv'));
end
