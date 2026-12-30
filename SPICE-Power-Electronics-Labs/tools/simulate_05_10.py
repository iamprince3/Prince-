from pathlib import Path
import ctypes as C
import sys
import numpy as np
lib=C.CDLL('libngspice.so.0')
# ngSpice_Init signature documented in sharedspice.h
OUT=C.CFUNCTYPE(C.c_int,C.c_char_p,C.c_int,C.c_void_p)
EXIT=C.CFUNCTYPE(C.c_int,C.c_int,C.c_bool,C.c_bool,C.c_int,C.c_void_p)
log=[]
@OUT
def out(s,i,p):
    log.append(s.decode(errors='replace')); return 0
@EXIT
def ex(st,imm,quit,id,p):
    log.append(f'EXIT {st}'); return 0
lib.ngSpice_Init.argtypes=[OUT,OUT,EXIT,C.c_void_p,C.c_void_p,C.c_void_p,C.c_void_p]
lib.ngSpice_Command.argtypes=[C.c_char_p]
lib.ngSpice_Circ.argtypes=[C.POINTER(C.c_char_p)]
lib.ngSpice_Init(out,out,ex,None,None,None,None)
def cmd(s):
    return lib.ngSpice_Command(s.encode())
def run(path):
    path=Path(path).resolve()
    rows=path.read_text().splitlines()
    arr=(C.c_char_p*(len(rows)+1))(*[x.encode() for x in rows],None)
    log.clear()
    assert lib.ngSpice_Circ(arr)==0
    cmd('run')
    cmd('set filetype=ascii')
    cmd('write '+str(path.with_suffix('.raw'))+' all')
    path.with_suffix('.log').write_text('\n'.join(log)+'\n')
    if not path.with_suffix('.raw').exists(): raise RuntimeError(log)
if __name__=='__main__': run(sys.argv[1])
