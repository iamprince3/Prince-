function outputDir=BatchNativeEvidence()
% Run exact M11-M20 in MATLAB. No figures, Simulink, or paid toolboxes.
% Put this file in the original directory containing M11.m through M20.m.
sourceDir=fileparts(mfilename('fullpath'));
addpath(sourceDir,'-begin');rehash;
outputDir=tempname(sourceDir);
[created,msg]=mkdir(outputDir);assert(created,msg);
modelNames=arrayfun(@(n)sprintf('M%02d',n),11:20,'UniformOutput',false);
expectedRows=[5 9 4 3 9 12 2 12 5 3];
expectedCols=[6 7 4 3 3 7 4 8 4 6];
header={'project','native_status','elapsed_s','csv_rows','csv_cols','error_id','error_message'};
status=cell(10,7);results=cell(10,1);
runMeta=struct('started',char(datetime('now','TimeZone','UTC','Format','yyyy-MM-dd HH:mm:ss Z')), ...
 'matlab_version',version,'release',version('-release'),'computer',computer,'source_dir',sourceDir);
for k=1:10
 status(k,:)={modelNames{k},'NOT_RUN',NaN,NaN,NaN,'',''};
end
checkpoint(outputDir,status,header,results,runMeta);
for k=1:10
 name=modelNames{k};
 status{k,2}='RUNNING';checkpoint(outputDir,status,header,results,runMeta);
 t0=tic;
 commandLog=evalc('[data,ok,errId,errMsg]=runOne(name,sourceDir,outputDir,expectedRows(k),expectedCols(k));');
 fid=fopen(fullfile(outputDir,[name '.log']),'wt');
 assert(fid>=0,'Cannot create per-model log.');
 fprintf(fid,'%s',commandLog);fclose(fid);
 status{k,3}=toc(t0);
 if ok
  status{k,2}='PASS';status{k,4}=size(data,1);status{k,5}=size(data,2);
  results{k}=data;
 else
  status{k,2}='FAIL';status{k,6}=errId;status{k,7}=errMsg;
 end
 checkpoint(outputDir,status,header,results,runMeta);
 fprintf('%s: %s (%.3f s)\n',name,status{k,2},status{k,3});
end
runMeta.finished=char(datetime('now','TimeZone','UTC','Format','yyyy-MM-dd HH:mm:ss Z'));
checkpoint(outputDir,status,header,results,runMeta);
disp(cell2table(status,'VariableNames',header));
fprintf('Native model checks passed: %d/10\n',sum(strcmp(status(:,2),'PASS')));
fprintf('Native evidence folder: %s\n',outputDir);
end

function [data,ok,errId,errMsg]=runOne(name,src,out,nrow,ncol)
data=[];ok=false;errId='';errMsg='';
try
 resolved=which(name);
 assert(strcmpi(resolved,fullfile(src,[name '.m'])),'Unexpected model path: %s',resolved);
 feval(name,out); % A thrown model assertion becomes a visible failure.
 file=fullfile(out,[name '.csv']);
 assert(isfile(file),'Model returned without expected CSV.');
 data=readmatrix(file);
 assert(isequal(size(data),[nrow,ncol]),'Unexpected model result dimensions.');
 if strcmp(name,'M11')
  % Above-critical case intentionally has undefined equilibrium, error, and slope.
  nanMask=false(nrow,ncol);nanMask(end,[2 4 5])=true;
  assert(isequal(isnan(data),nanMask),'Unexpected NaNs in M11 results.');
  assert(all(isfinite(data(~nanMask))),'Unexpected non-finite M11 results.');
 else
  assert(all(isfinite(data(:))),'Unexpected non-finite model results.');
 end
 ok=true;
catch ME
 errId=ME.identifier;errMsg=ME.message;
 fprintf(2,'%s\n',getReport(ME,'extended','hyperlinks','off'));
end
end

function checkpoint(out,status,header,results,runMeta)
% Durable snapshots even if later models fail or the session is interrupted.
writecell([header;status],fullfile(out,'native_status.csv'));
save(fullfile(out,'native_evidence.mat'),'status','header','results','runMeta','-v7');
end
