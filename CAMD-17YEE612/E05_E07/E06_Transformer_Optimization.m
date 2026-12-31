% CAMD Experiment 6: four specified 50 MVA transformer variants.
inputs=[.62 1.50 2.5 3.50; .64 1.35 3.0 3.40; .68 1.55 3.5 3.30; .70 1.60 2.0 3.45];
R=zeros(4,length(transformer_model(inputs(1,1),inputs(1,2),inputs(1,3),inputs(1,4))));
for k=1:4, R(k,:)=transformer_model(inputs(k,1),inputs(k,2),inputs(k,3),inputs(k,4)); end
out='MATLAB_Output'; if ~exist(out,'dir'),mkdir(out);end
T=array2table(R,'VariableNames',transformer_columns());disp(T(:,[1 2 3 4 7 26 41 42 43]));
writetable(T,fullfile(out,'E06_variants.csv'));
[~,maxEta]=max(R(:,43)); [~,minFe]=min(R(:,26)); [~,minCu]=min(R(:,41)); [~,minArea]=min(R(:,7));
fprintf('Maximum efficiency: %d; minimum iron loss: %d; minimum copper loss: %d; minimum core area: %d\n',maxEta,minFe,minCu,minArea);
figure('Color','w'); subplot(2,1,1); bar(1:4,[R(:,26) R(:,41)]/1000,'stacked'); grid on; xlabel('Design variant'); ylabel('Loss (kW)'); legend('Iron','Copper'); title('Four specified alternatives');
subplot(2,1,2); plot(1:4,R(:,43),'o-','LineWidth',1.8); grid on; xlabel('Design variant'); ylabel('Efficiency (%)'); set(gca,'XTick',1:4); print(gcf,fullfile(out,'E06_variants.png'),'-dpng','-r180');
