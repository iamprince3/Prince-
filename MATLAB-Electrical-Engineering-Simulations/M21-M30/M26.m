function A = M26(outdir)
% Averaged converter output-filter frequency response
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=logspace(0,5,401)'; w=2*pi*x;
G=24./(1-.0012*220e-6*w.^2+1i*w*.0012/10);
A=[x,20*log10(abs(G)),angle(G)*180/pi]; assert(abs(A(1,2)-20*log10(24))<.01);
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M26.csv'));
end
