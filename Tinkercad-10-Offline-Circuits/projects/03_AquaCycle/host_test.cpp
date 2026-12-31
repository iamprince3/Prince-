#include <iostream>
#include <cassert>
int adc[2],outputs[14];
#include "03_AquaCycle.ino"
int main(){setup(); int n=0;
adc[0]=100;adc[1]=500;loop();assert(outputs[5]==0&&outputs[6]==0&&outputs[8]==1);std::cout<<"PASS 100,500 -> 0,0,1\n";n++;
adc[0]=500;adc[1]=300;loop();assert(outputs[5]==255&&outputs[6]==0&&outputs[8]==0);std::cout<<"PASS 500,300 -> 255,0,0\n";n++;
adc[0]=500;adc[1]=850;loop();assert(outputs[5]==0&&outputs[6]==255&&outputs[8]==0);std::cout<<"PASS 500,850 -> 0,255,0\n";n++;
adc[0]=1000;adc[1]=950;loop();assert(outputs[5]==0&&outputs[6]==255&&outputs[8]==1);std::cout<<"PASS 1000,950 -> 0,255,1\n";n++;
for(int a=0;a<=1023;a+=31)for(int b=0;b<=1023;b+=31){adc[0]=a;adc[1]=b;loop();assert(outputs[5]>=0&&outputs[5]<=255&&outputs[6]>=0&&outputs[6]<=255&&(outputs[8]==0||outputs[8]==1));}std::cout<<"1156 range combinations PASS\n";}
