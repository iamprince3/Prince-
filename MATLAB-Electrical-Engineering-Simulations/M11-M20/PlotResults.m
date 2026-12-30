function PlotResults(out)
% Optional graphics, run only after successful native RunAll.
if nargin<1,out=fullfile(pwd,'native_outputs');end
cols=[1 3;2 3;1 3;1 2;1 3;1 6;1 3;4 5;1 4;1 2];
ylabels={'Final DC voltage (V)','Peak angle (rad)','Throughput (kWh)','Peak hotspot (deg C)','Angle RMSE (deg)','Coordination margin (s)','Final cell voltage spread (V)','Global peak power (W)','Residual THD (%)','Peak rotor speed (rad/s)'};
for k=1:10
 file=fullfile(out,sprintf('M%02d.csv',k+10));if ~isfile(file),continue;end
 a=readmatrix(file);fig=figure('Name',sprintf('M%02d native result',k+10));plot(a(:,cols(k,1)),a(:,cols(k,2)),'o','LineWidth',1.5);
 title(sprintf('M%02d native reduced-order simulation',k+10));xlabel('Sweep parameter (see README)');ylabel(ylabels{k});grid on;
 exportgraphics(fig,fullfile(out,sprintf('M%02d.png',k+10)));
end
end
