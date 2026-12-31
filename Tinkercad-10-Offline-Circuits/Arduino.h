#pragma once
#include <cstdlib>
#include <algorithm>
using std::min; using std::max;
#define A0 14
#define A1 15
#define OUTPUT 1
inline long map(long v,long a,long b,long c,long d){return(v-a)*(d-c)/(b-a)+c;}
inline void pinMode(int,int){}
extern int adc[2]; extern int outputs[14];
inline int analogRead(int p){return adc[p-A0];}
inline void analogWrite(int p,int d){outputs[p]=d;}
inline void digitalWrite(int p,int d){outputs[p]=d;}
inline void delay(int){}
#define HIGH 1
#define LOW 0
