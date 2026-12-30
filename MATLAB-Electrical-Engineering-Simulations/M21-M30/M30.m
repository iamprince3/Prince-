function A = M30(outdir)
% Induction-machine steady-state slip envelope
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=linspace(.001,1,1000)'; V=230; R1=.3; R2=.25; X=.9; ws=2*pi*1500/60;
I=V./sqrt((R1+R2./x).^2+X^2); Pg=3*I.^2.*R2./x;
A=[x,Pg/ws,(1-x).*Pg/1000]; assert(abs(A(end,3))<1e-10);
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M30.csv'));
end
