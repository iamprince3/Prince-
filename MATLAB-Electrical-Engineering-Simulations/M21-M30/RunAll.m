function RunAll
base=pwd; out=fullfile(base,'matlab_results'); if ~exist(out,'dir'), mkdir(out); end
fid=fopen(fullfile(out,'native_status.csv'),'w'); fprintf(fid,'project,status,max_scaled_error\n');
for k=21:30
 id=sprintf('M%d',k);
 try
  A=feval(id,out); B=readmatrix(fullfile(base,'evidence',[id '.csv']));
  assert(isequal(size(A),size(B))); e=max(abs(A(:)-B(:))./(1+abs(B(:))));
  assert(e<2e-5, 'Reference discrepancy');
  fprintf(fid,'%s,PASS,%.12g\n',id,e);
 catch ME
  fprintf(fid,'%s,FAIL,NaN\n',id); disp(ME.message)
 end
end
fclose(fid);
end
