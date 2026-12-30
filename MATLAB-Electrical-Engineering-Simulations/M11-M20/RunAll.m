function RunAll(out)
% Numeric-only entry point. No graphics or paid toolboxes required.
if nargin<1,out=fullfile(pwd,'native_outputs');end
if ~isfolder(out),mkdir(out);end
names={'M11','M12','M13','M14','M15','M16','M17','M18','M19','M20'};
status=cell(numel(names),3);
for k=1:numel(names)
 status{k,1}=names{k};tic;
 try
  feval(names{k},out);status{k,2}='PASS';status{k,3}=toc;
 catch ME
  status{k,2}=['FAIL: ' ME.message];status{k,3}=toc;
 end
end
writecell([{'project','native_status','runtime_s'};status],fullfile(out,'native_status.csv'));
disp(status);
end
