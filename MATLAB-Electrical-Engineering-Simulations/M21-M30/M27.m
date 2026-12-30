function A = M27(outdir)
% Motor thermal time-constant identification
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=(0:5:900)'; T=25+120*.35*(1-exp(-x/240)); z=log(max((25+120*.35-T)/(120*.35),1e-12));
A=[x,T,z]; p=polyfit(x,z,1); assert(abs(-1/p(1)-240)<1e-8);
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M27.csv'));
end
