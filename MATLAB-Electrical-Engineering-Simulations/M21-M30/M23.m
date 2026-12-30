function A = M23(outdir)
% Synchronous generator electromechanical swing
% Synthetic educational model, not device ratings or physical validation.
if nargin < 1, outdir = fullfile(pwd,'matlab_results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
x=(0:.01:12)'; M=.18; D=.35; K=1.8; P=.65;
f=@(t,q)[q(2);(P+.12*(t>=1 && t<2)-K*sin(q(1))-D*q(2))/M];
opts=odeset('RelTol',1e-8,'AbsTol',1e-10,'MaxStep',.005);
[~,Q]=ode45(f,x,[asin(P/K);0],opts);
A=[x,Q]; assert(abs(Q(end,1)-asin(P/K))<.005);
assert(all(isfinite(A(:))), 'Nonfinite values');
writematrix(A, fullfile(outdir,'M23.csv'));
end
