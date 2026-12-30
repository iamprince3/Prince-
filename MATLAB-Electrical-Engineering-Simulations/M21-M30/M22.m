function A = M22(outdir)
% Shunt compensation and feeder current
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=linspace(0,40e-6,401)'; w=2*pi*50; V=230; R=30; L=.12;
S=V^2*conj(1/(R+1i*w*L)+1i*w*x);
A=[x,abs(S)/V,imag(S)];
assert(max(abs(real(S)-V^2*R/(R^2+(w*L)^2)))<1e-9);
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M22.csv'));
end
