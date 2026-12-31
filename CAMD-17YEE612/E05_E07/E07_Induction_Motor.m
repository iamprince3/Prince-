% CAMD Experiment 7: 30 kW delta connected six-pole induction motor.
P=30; V=440; f=50; poles=6; eta=.88; pf=.86; kw=.955;
inputs=[.48 26000;.55 26000;.40 26000;.48 30000;.48 20000];
Q=P/(eta*pf); ns=2*f/poles; I=Q*1000/(3*V);
R=zeros(5,14);
for k=1:5
 B=inputs(k,1); ac=inputs(k,2); Co=11*kw*B*ac*1e-3;
 D=(Q*poles/(Co*ns*pi))^(1/3); L=pi*D/poles;
 flux=B*pi*D*L/poles; Tr=V/(4.44*f*kw*flux);
 q=min(7,max(2,round(2*Tr/(poles*18)))); slots=3*poles*q;
 tc=round(Tr/(slots/3)); T=tc*slots/3;
 Ba=V/(4.44*f*kw*T)/(pi*D*L/poles); aca=6*T*I/(pi*D);
 assert(abs(Co*D^2*L*ns-Q)<1e-9 && mod(slots,3*poles)==0 && mod(tc,1)==0);
 R(k,:)=[B ac Q ns*60 Co D L flux Tr slots tc T Ba aca];
end
cols={'Bav_T','ac_Acond_m','Q_kVA','Ns_rpm','Co','D_m','L_m','Flux_Wb','Turns_raw','Slots','Turns_coil','Turns_phase','Bav_actual_T','ac_actual_Acond_m'};
out='MATLAB_Output'; if ~exist(out,'dir'),mkdir(out);end
T=array2table(R,'VariableNames',cols); disp(T); writetable(T,fullfile(out,'E07_sensitivity.csv'));
figure('Color','w'); subplot(2,1,1); plot(0:4,R(:,6),'o-',0:4,R(:,7),'s-','LineWidth',1.8); grid on; xlabel('Case (0 = base)'); ylabel('Dimension (m)'); legend('Bore D','Length L'); title('Stator sizing sensitivity');
subplot(2,1,2); bar(0:4,[R(:,9) R(:,12) R(:,10)]); grid on; xlabel('Case (0 = base)'); ylabel('Count'); legend('Raw turns','Realized turns','Slots'); print(gcf,fullfile(out,'E07_motor.png'),'-dpng','-r180');
