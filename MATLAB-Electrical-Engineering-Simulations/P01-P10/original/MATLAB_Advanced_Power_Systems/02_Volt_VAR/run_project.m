function result=run_project(outdir)
% Radial feeder, balanced single-phase equivalent, base 1 MVA.
if nargin<1, outdir=fullfile(pwd,'results');end
if ~exist(outdir,'dir'),mkdir(outdir);end
% Parent-before-child tree; branches are x/r pu on common base.
br=[1 2 .016 .026;2 3 .022 .032;3 4 .018 .027;2 5 .025 .034;5 6 .019 .028];
P=[0;.30;.24;.22;.18;.19]; Q=[0;.13;.11;.10;.08;.09]; pv=.18;
P(6)=P(6)-pv;
base=flow(br,P,Q,0,0);
assert(base.ok && abs(base.balance)<1e-9,'Baseline convergence/balance');
caps=0:.05:.15; inv=-.10:.05:.10;
rows=[]; solutions={};
for c=caps
    for u=inv
        % PV inverter 0.21 pu apparent power, fixed real power.
        if pv^2+u^2>.21^2+1e-12, continue; end
        s=flow(br,P,Q,c,u);
        feasible=s.ok && min(abs(s.V))>=.95 && max(abs(s.V))<=1.05;
        objective=s.loss + .02*sum((abs(s.V)-1).^2) + .0002*(c/.05);
        rows(end+1,:)=[c u feasible s.loss min(abs(s.V)) max(abs(s.V)) objective]; %#ok<AGROW>
        solutions{end+1}=s; %#ok<AGROW>
        if s.ok, assert(abs(s.balance)<1e-9 && s.loss>=0,'Candidate accounting'); end
    end
end
indices=find(rows(:,3)==1); assert(~isempty(indices),'Feasible controls');
[~,k]=min(rows(indices,7)); idx=indices(k); best=solutions{idx};
assert(best.loss<base.loss,'Loss reduction expected for fixture');
assert(min(abs(best.V))>=.95 && max(abs(best.V))<=1.05,'Voltage band');
assert(rows(idx,7)<=min(rows(indices,7))+eps,'Enumerated optimum');
T=array2table(rows,'VariableNames',{'Cap_pu','PV_Q_pu','Feasible','Loss_pu','MinV_pu','MaxV_pu','Objective'});
writetable(T,fullfile(outdir,'candidates.csv'));
writetable(table((1:6)',abs(base.V),abs(best.V),'VariableNames',{'Bus','Baseline','Optimized'}),fullfile(outdir,'voltage.csv'));
f=figure('Visible','off'); plot(1:6,abs(base.V),'o-',1:6,abs(best.V),'s-'); hold on;
plot([1 6],[.95 .95],'--'); plot([1 6],[1.05 1.05],'--');grid on;legend('Baseline','Optimized','Lower bound','Upper bound');
xlabel('Bus');ylabel('Voltage (pu)');saveas(f,fullfile(outdir,'voltvar.png'));close(f);
result=struct('base',base,'best',best,'control',rows(idx,:));
fprintf('Baseline %.5f pu losses, optimized %.5f pu, C %.2f, inverter Q %.2f\n',base.loss,best.loss,rows(idx,1),rows(idx,2));
end
function s=flow(br,P,Q,c,u)
Q(4)=Q(4)-c; Q(6)=Q(6)-u; S=complex(P,Q); n=numel(P);
V=ones(n,1); z=complex(br(:,3),br(:,4)); ok=false;
for it=1:200
    I=conj(S./V); B=zeros(size(z));
    for k=size(br,1):-1:1
        a=br(k,1);b=br(k,2); B(k)=I(b); I(a)=I(a)+B(k);
    end
    W=ones(n,1);
    for k=1:size(br,1)
        W(br(k,2))=W(br(k,1))-z(k)*B(k);
    end
    if max(abs(W-V))<1e-12, V=W;ok=true;break;end
    V=W;
end
loss=sum(br(:,3).*abs(B).^2);
s=struct('V',V,'ok',ok,'loss',loss,'balance',real(V(1)*conj(sum(B(br(:,1)==1))))-sum(P)-loss);
end
