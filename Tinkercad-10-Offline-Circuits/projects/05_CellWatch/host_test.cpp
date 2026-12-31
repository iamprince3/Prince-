#include <iostream>
#include <cassert>
int adc[2],outputs[14];
#include "05_CellWatch.ino"
int main(){setup(); int n=0;
adc[0]=700;adc[1]=154;loop();assert(outputs[5]==255&&outputs[6]==255&&outputs[8]==0);std::cout<<"PASS 700,154 -> 255,255,0\n";n++;
adc[0]=600;adc[1]=154;loop();assert(outputs[5]==0&&outputs[6]==0&&outputs[8]==1);std::cout<<"PASS 600,154 -> 0,0,1\n";n++;
adc[0]=900;adc[1]=154;loop();assert(outputs[5]==0&&outputs[6]==0&&outputs[8]==1);std::cout<<"PASS 900,154 -> 0,0,1\n";n++;
adc[0]=700;adc[1]=205;loop();assert(outputs[5]==0&&outputs[6]==0&&outputs[8]==1);std::cout<<"PASS 700,205 -> 0,0,1\n";n++;
adc[0]=840;adc[1]=154;loop();assert(outputs[5]==255&&outputs[6]==255&&outputs[8]==0);std::cout<<"PASS 840,154 -> 255,255,0\n";n++;
for(int a=0;a<=1023;a+=31)for(int b=0;b<=1023;b+=31){adc[0]=a;adc[1]=b;loop();assert(outputs[5]>=0&&outputs[5]<=255&&outputs[6]>=0&&outputs[6]<=255&&(outputs[8]==0||outputs[8]==1));}std::cout<<"1156 range combinations PASS\n";}
