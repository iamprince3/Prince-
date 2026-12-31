% CAMD laboratory Experiment 3: choke coil design, manual pp. 27-40.
% Educational linear magnetic circuit; cast steel B=1.2 T assumed.
clear; clc;
V=230; I=4; f=50; J=2.3; mu0=4*pi*1e-7;
Te=interp1([400 500],[2.3 2.0],V*I/2);
N=ceil(V*Te); Phi=V/(4.44*f*N);
B=[1;1.2]; Ac=Phi./B; Ag=Ac/.9;
a=I/J; dreq=sqrt(4*a/pi); d=1.5; di=1.605; aact=pi*d^2/4;
sf=.8*(d/di)^3; Aw=1.2*N*aact/sf;
L=V/(2*pi*f*I); gap=mu0*N^2*Ac/L;
D=[B,repmat([Te N Phi],2,1),Ac*1e6,Ag*1e6,sqrt(Ag)*1000,repmat([dreq d di aact Aw L],2,1),gap*1000,gap*500];
header='B_T,turns_per_V,turns,flux_Wb,net_core_mm2,gross_core_mm2,limb_mm,required_wire_mm,bare_wire_mm,insulated_wire_mm,bare_area_mm2,window_mm2,L_H,total_gap_mm,gap_each_if_two_mm';
fid=fopen('E03_design.csv','w'); fprintf(fid,'%s\n',header); fclose(fid); dlmwrite('E03_design.csv',D,'-append','precision','%.10g');
mult=(1.5:.5:4)'; G=[mult,mult*gap(1)*1000,L./mult];
fid=fopen('E03_air_gap.csv','w'); fprintf(fid,'gap_multiple,total_gap_mm,L_H\n'); fclose(fid); dlmwrite('E03_air_gap.csv',G,'-append','precision','%.10g');
assert(d>=dreq); assert(abs(2*pi*f*L*I-V)<1e-10);
assert(max(abs(4.44*f*N*Ac.*B-V))<1e-10);
assert(all(diff(G(:,3))<0)); assert(max(abs(mu0*N^2*Ac(1)./(G(:,2)/1000)-G(:,3)))<1e-10);
disp(D); disp(G); disp('Experiment 3 checks PASS');
figure('Color','w'); plot(G(:,2),G(:,3),'o-','LineWidth',2); grid on; xlabel('Total effective series air gap (mm)');ylabel('Inductance (H)'); title('Experiment 3: Air gap sensitivity'); print(gcf,'E03_air_gap.png','-dpng','-r180');
figure('Color','w'); bar(B,[Ac Ag]*1e6); grid on; xlabel('Maximum flux density (T)'); ylabel('Core cross section (mm^2)'); legend('Net','Gross'); title('Experiment 3: Core area comparison'); print(gcf,'E03_core_area.png','-dpng','-r180');
