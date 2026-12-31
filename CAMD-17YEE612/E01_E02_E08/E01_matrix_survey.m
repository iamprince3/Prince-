% CAMD Experiment 1 - CAD tools survey and matrix inverse
clear; clc;
A=[2 1 0;1 2 1;0 1 2];
Ainv=inv(A);
disp('Matrix inverse:'); disp(Ainv);
res=max(max(abs(A*Ainv-eye(3))));
assert(res<1e-12,'Identity residual failed');
fprintf('Maximum inverse residual = %.12g\n',res);
writematrix(Ainv,'E01_inverse.csv');
figure('Color','w'); imagesc(Ainv); axis equal tight; colorbar;
title('Experiment 1: Matrix inverse'); xlabel('Column'); ylabel('Row');
for i=1:3, for j=1:3, text(j,i,sprintf('%.2f',Ainv(i,j)),'HorizontalAlignment','center','Color','w','FontWeight','bold'); end,end
print(gcf,'E01_inverse','-dpng','-r160');
