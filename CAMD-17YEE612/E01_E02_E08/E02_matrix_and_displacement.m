% CAMD Experiment 2 - current equations and parametric displacement plot
clear; clc;
M=[3 6 9;6 15 12;9 12 20]; V=[10;15;12];
I=M\V; residual=max(abs(M*I-V));
fprintf('Currents (A): I1=%.8f I2=%.8f I3=%.8f\n',I);
fprintf('Residual = %.12g V\n',residual);
assert(residual<1e-10);
T=0.005; t=linspace(0,0.010,201)'; x=2*t; y=sin(2*pi*t/T);
assert(max(abs(y(1:101)-y(101:201)))<1e-12);
writematrix([I,M*I-V],'E02_current.csv');
writematrix([t*1000,x,y],'E02_displacement.csv');
figure('Color','w'); subplot(2,1,1); plot(t*1e3,y,'LineWidth',1.8); grid on; xlabel('Time (ms)'); ylabel('y (given units)'); title('Vertical displacement');
subplot(2,1,2); plot(x,y,'LineWidth',1.8); grid on; xlabel('x (given units)'); ylabel('y (given units)'); title('Parametric trajectory x vs y');
print(gcf,'E02_displacement','-dpng','-r160');
figure('Color','w'); bar(I); grid on; set(gca,'XTick',1:3,'XTickLabel',{'I1','I2','I3'}); ylabel('Current (A)'); title('Solved network currents');
print(gcf,'E02_current','-dpng','-r160');
