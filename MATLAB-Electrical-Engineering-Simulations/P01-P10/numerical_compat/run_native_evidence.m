function status=run_native_evidence
root=fileparts(mfilename('fullpath')); out=fullfile(root,'native_numerical_results'); if ~exist(out,'dir'),mkdir(out);end
names={'MATLAB_Advanced_Power_Systems/01_AC_Loadflow','MATLAB_Advanced_Power_Systems/02_Volt_VAR','MATLAB_Advanced_Power_Systems/03_State_Estimation','MATLAB_Power_Electronics_04-06/04_cascaded_buck','MATLAB_Power_Electronics_04-06/05_lcl_damping','MATLAB_Power_Electronics_04-06/06_ev_station','07_battery_ekf','08_induction_dq','09_two_area_lfc','10_power_quality'};
funcs={'run_project','run_project','run_project','run_buck','run_lcl','run_ev_station','battery_ekf','induction_dq','two_area_lfc','power_quality'};
status=strings(10,1); seconds=zeros(10,1); diary(fullfile(out,'matlab_actual_log.txt')); c=onCleanup(@() diary('off')); fprintf('Native MATLAB version %s, computer %s\n',version,computer);
for k=1:10
 d=fullfile(root,names{k}); p=fullfile(out,sprintf('P%02d',k)); if ~exist(p,'dir'),mkdir(p);end
 addpath(d,'-begin'); clear run_project; tic; fprintf('BEGIN P%02d %s\n',k,names{k});
 try
  if k>=4 && k<=6, result=feval(funcs{k},p,false); else, result=feval(funcs{k},p); end; save(fullfile(p,'native_result.mat'),'result'); status(k)="PASS";
 catch err
  status(k)="FAIL"; fprintf(2,'%s\n',getReport(err,'extended','hyperlinks','off'));
 end
 seconds(k)=toc; fprintf('END P%02d %s elapsed %.3f sec\n',k,status(k),seconds(k));
 rmpath(d); clear run_project; writetable(table((1:10)',string(names)',status,seconds,'VariableNames',{'Project','Source','Status','Seconds'}),fullfile(out,'status.csv'));
end
fprintf('ACTUAL NATIVE NUMERICAL RESULT %d/10 PASS\n',sum(status=="PASS"));
end
