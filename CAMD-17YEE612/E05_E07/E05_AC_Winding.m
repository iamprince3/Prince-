% CAMD Experiment 5: AC winding and flux-density sweep.
base=transformer_model(.65,1.55,3,3.5);
B=(1.35:.05:1.60)'; sweep=zeros(numel(B),numel(base));
for k=1:numel(B), sweep(k,:)=transformer_model(.65,B(k),3,3.5); end
out='MATLAB_Output'; if ~exist(out,'dir'),mkdir(out);end
T=array2table(base,'VariableNames',transformer_columns()); disp(T);
writetable(T,fullfile(out,'E05_base.csv'));
T=array2table(sweep,'VariableNames',transformer_columns()); disp(T(:,[2 26 41 42 43]));
writetable(T,fullfile(out,'E05_sweep.csv'));
figure('Color','w'); subplot(2,1,1); plot(B,sweep(:,41)/1000,'o-','LineWidth',1.8); hold on; plot(B,sweep(:,26)/1000,'s-','LineWidth',1.8); plot(B,sweep(:,42)/1000,'^-','LineWidth',1.8); grid on; xlabel('Core flux density (T)'); ylabel('Loss (kW)'); legend('Copper','Iron','Total','Location','best'); title('50 MVA transformer losses');
subplot(2,1,2); plot(B,sweep(:,43),'o-','LineWidth',1.8); grid on; xlabel('Core flux density (T)'); ylabel('Efficiency (%)'); title('Full-load efficiency at 0.9 power factor'); print(gcf,fullfile(out,'E05_flux_sweep.png'),'-dpng','-r180');
