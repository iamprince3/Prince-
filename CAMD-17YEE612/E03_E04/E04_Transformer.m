% CAMD laboratory Experiment 4, manual pp. 41-55.
% Preliminary star-star model. Loss curve illustrative, not measured Grade 92 data.
clear; clc;
S=250e3; VH=11000; VL=430; f=50; J=2.3e6; rho=7600;
B=(1:.1:1.5)'; Et=.45*sqrt(S/3000);
NH=ceil(VH/sqrt(3)/Et); NL=ceil(VL/sqrt(3)/Et);
E=max(VH/sqrt(3)/NH,VL/sqrt(3)/NL);
Ai=E./(4.44*f*B); d=sqrt(Ai/.56); Wc=.85*d; W2=.53*d;
Kw=10/(30+VH/1000); Aw=S./(3.33*f*B.*Ai*Kw*J);
Hw=sqrt(3*Aw); Ww=sqrt(Aw/3); D=Ww+Wc;
Ay=1.15*Ai; Dy=Wc; Hy=Ay./(.9*Dy); H=Hw+2*Hy; W=2*D+Wc;
Mc=3*Ai.*Hw*rho; My=2*Ay.*W*rho;
pC=2*(B/1.5).^1.8; pY=2*(B/(1.15*1.5)).^1.8;
PiC=Mc.*pC; PiY=My.*pY; Pi=PiC+PiY;
R=[B,repmat([Et E NH NL],numel(B),1),Ai*1e6,Wc*1000,W2*1000,Aw*1e6,Hw*1000,Ww*1000,D*1000,Ay*1e6,Hy*1000,Dy*1000,H*1000,W*1000,Mc,My,pC,pY,PiC,PiY,Pi];
header='B_T,Et_initial_V,E_actual_V,HV_turns,LV_turns,net_core_mm2,large_stamping_mm,small_stamping_mm,window_mm2,window_height_mm,window_width_mm,limb_spacing_mm,yoke_area_mm2,yoke_height_mm,yoke_depth_mm,overall_height_mm,overall_width_mm,core_mass_kg,yoke_mass_kg,core_specific_Wkg,yoke_specific_Wkg,core_loss_W,yoke_loss_W,total_iron_loss_W';
fid=fopen('E04_sweep.csv','w'); fprintf(fid,'%s\n',header); fclose(fid); dlmwrite('E04_sweep.csv',R,'-append','precision','%.10g');
fid=fopen('E04_base.csv','w'); fprintf(fid,'%s\n',header); fclose(fid); dlmwrite('E04_base.csv',R(1,:),'-append','precision','%.10g');
assert(all(Ai>0));assert(max(abs(4.44*f*B.*Ai-E))<1e-10);assert(max(abs(3.33*f*B.*Ai.*Aw*Kw*J-S))<1e-6);assert(all(diff(Ai)<0));assert(all(Pi>0));assert(max(abs(Hw./Ww-3))<1e-10);
disp(R(1,:)); disp(R); disp('Experiment 4 checks PASS');
figure('Color','w');plot(B,Pi,'o-',B,PiC,'s--',B,PiY,'d--','LineWidth',2);grid on;xlabel('Core flux density (T)');ylabel('Calculated iron loss (W)');legend('Total','Core limbs','Yokes','Location','northwest'); title('Experiment 4: Estimated iron loss vs flux density'); print(gcf,'E04_iron_loss.png','-dpng','-r180');
figure('Color','w');plot(B,Ai*1e6,'o-',B,Ay*1e6,'s--','LineWidth',2);grid on;xlabel('Core flux density (T)');ylabel('Net cross section (mm^2)');legend('Core','Yoke');title('Experiment 4: Core and yoke sizing');print(gcf,'E04_core_area.png','-dpng','-r180');
