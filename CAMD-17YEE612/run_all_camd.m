function run_all_camd
% Runs all numerical CAMD experiments; generates native MATLAB CSV/PNG.
% Keep this file and all three experiment folders together.
root=fileparts(mfilename('fullpath'));
run_one(fullfile(root,'E01_E02_E08','E01_matrix_survey.m'));
run_one(fullfile(root,'E01_E02_E08','E02_matrix_and_displacement.m'));
run_one(fullfile(root,'E03_E04','E03_Choke.m'));
run_one(fullfile(root,'E03_E04','E04_Transformer.m'));
run_one(fullfile(root,'E05_E07','E05_AC_Winding.m'));
run_one(fullfile(root,'E05_E07','E06_Transformer_Optimization.m'));
run_one(fullfile(root,'E05_E07','E07_Induction_Motor.m'));
disp('Completed computational experiments 1–7; experiment 8 requires actual industrial visit.');
end
function run_one(script)
run(script);
end
