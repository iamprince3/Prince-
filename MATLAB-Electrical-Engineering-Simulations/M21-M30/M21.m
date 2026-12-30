function A = M21(outdir)
% Negative-sequence voltage unbalance
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=(0:0.005:0.3)'; a=exp(2i*pi/3);
V=[ones(size(x)),a^2*(1-x),a*ones(size(x))].';
S=[1 1 1;1 a a^2;1 a^2 a]*V/3;
A=[x,100*abs(S(3,:).')./abs(S(2,:).'),abs(S(1,:).')];
assert(max(abs(A(:,2)-100*x./(3-x)))<1e-10);
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M21.csv'));
end
