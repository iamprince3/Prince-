function result = run_project(outdir)
% 5-bus synthetic AC load flow. Base MATLAB; no toolbox.
if nargin<1, outdir=fullfile(pwd,'results'); end
if ~exist(outdir,'dir'), mkdir(outdir); end
% All entries are per-unit on 100 MVA base; line charging is total b.
branch=[1 2 .02 .06 .03; 1 3 .08 .24 .025; 2 3 .06 .18 .02; ...
        2 4 .06 .18 .02; 2 5 .04 .12 .015; 3 4 .01 .03 .01; 4 5 .08 .24 .025];
p=[0;.30;-.45;-.34;-.41]; q=[0;0;-.19;-.135;-.165];
vm=[1.04;1.02;1;1;1]; qlim=[-.20,.15];
base=solve_case(branch,p,q,vm,qlim);
assert(base.ok && base.residual<1e-8,'Base convergence');
assert(abs(base.p_balance)<1e-8 && abs(base.q_balance)<1e-8,'Power balance');
assert(base.Q(2)>=qlim(1)-1e-7 && base.Q(2)<=qlim(2)+1e-7,'PV reactive limit');
% Tighter bounds guarantee a PV-to-PQ conversion even if base is at a limit.
tight=solve_case(branch,p,q,vm,[0,0]);
assert(tight.ok && tight.switched && abs(tight.Q(2))<1e-7,'Tight Q limit');
n=size(branch,1); report=nan(n,6);
for k=1:n
    b=branch; b(k,:)=[]; s=solve_case(b,p,q,vm,qlim);
    report(k,:)=[k branch(k,1:2) s.ok min(abs(s.V)) s.lossMW];
    if s.ok
        assert(s.residual<1e-8 && abs(s.p_balance)<1e-8,'Contingency balance');
    end
end
assert(all(report(:,4)==1),'Expected connected outages converge');
assert(any(report(:,5)<min(abs(base.V))-1e-5),'Sensitivity');
assert(all(report(:,6)>=-1e-7),'Loss sign');
T=table((1:5)',abs(base.V),angle(base.V)*180/pi,base.P*100,base.Q*100,...
'VariableNames',{'Bus','V_pu','Angle_deg','P_MW','Q_Mvar'});
writetable(T,fullfile(outdir,'base_bus.csv'));
writetable(array2table(report,'VariableNames',{'Outage','From','To','Converged','MinV_pu','Loss_MW'}),fullfile(outdir,'N_minus_1.csv'));
f=figure('Visible','off'); subplot(2,1,1); bar(abs(base.V)); ylabel('Voltage (pu)'); xlabel('Bus');
subplot(2,1,2); bar(report(:,5)); ylabel('Minimum V (pu)'); xlabel('Outage index');
saveas(f,fullfile(outdir,'loadflow.png')); close(f);
result=struct('base',base,'tight',tight,'contingencies',report);
fprintf('Base residual %.3g, losses %.4f MW, PV switched %d\n',base.residual,base.lossMW,base.switched);
end

function r=solve_case(branch,p,q,vm,qlim)
n=numel(p); Y=complex(zeros(n));
for e=1:size(branch,1)
    i=branch(e,1); j=branch(e,2); y=1/complex(branch(e,3),branch(e,4));
    Y(i,i)=Y(i,i)+y+1i*branch(e,5)/2; Y(j,j)=Y(j,j)+y+1i*branch(e,5)/2;
    Y(i,j)=Y(i,j)-y; Y(j,i)=Y(j,i)-y;
end
pq=3:n; sw=false; x=[zeros(n-1,1);vm(pq)]; vm0=vm;
for outer=1:2
    fun=@(z)mismatch(z,Y,p,q,vm0,pq);
    [x,ok]=newton(fun,x);
    [V,S]=unpack(x,Y,vm0,pq);
    if ~ok, break; end
    if ~sw && (imag(S(2))<qlim(1)-1e-9 || imag(S(2))>qlim(2)+1e-9)
        q(2)=max(qlim(1),min(qlim(2),imag(S(2))));
        pq=2:n; sw=true; x=[angle(V(2:n));abs(V(pq))]; continue;
    end
    break;
end
loss=0; reactive=0;
for e=1:size(branch,1)
    i=branch(e,1);j=branch(e,2); y=1/complex(branch(e,3),branch(e,4));
    Iij=(V(i)-V(j))*y+1i*branch(e,5)/2*V(i);
    Iji=(V(j)-V(i))*y+1i*branch(e,5)/2*V(j);
    a=V(i)*conj(Iij)+V(j)*conj(Iji); loss=loss+real(a); reactive=reactive+imag(a);
end
r=struct('ok',ok,'V',V,'P',real(S),'Q',imag(S),'residual',norm(fun(x),inf),...
 'switched',sw,'lossMW',100*loss,'p_balance',sum(real(S))-loss,'q_balance',sum(imag(S))-reactive);
end
function m=mismatch(x,Y,p,q,vm,pq)
[~,S]=unpack(x,Y,vm,pq); m=[p(2:end)-real(S(2:end));q(pq)-imag(S(pq))];
end
function [V,S]=unpack(x,Y,vm,pq)
n=numel(vm); vm(pq)=x(n:end); V=vm.*exp(1i*[0;x(1:n-1)]); S=V.*conj(Y*V);
end
function [x,ok]=newton(fun,x)
ok=false; h=1e-6;
for it=1:40
    f=fun(x); if norm(f,inf)<1e-10, ok=true; return; end
    J=zeros(numel(f),numel(x));
    for j=1:numel(x)
        d=zeros(size(x)); d(j)=h; J(:,j)=(fun(x+d)-fun(x-d))/(2*h);
    end
    if rcond(J)<1e-12, return; end
    step=-(J\f); scale=1;
    while scale>1/128 && norm(fun(x+scale*step),inf)>=norm(f,inf), scale=scale/2; end
    x=x+scale*step;
end
ok=norm(fun(x),inf)<1e-10;
end
