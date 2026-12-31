#include <iostream>
#include <cassert>
int adc[2],outputs[14];
#include "02_ThermoSafe.ino"
int main(){setup(); int n=0;
adc[0]=102;adc[1]=0;loop();assert(outputs[5]==0&&outputs[6]==0&&outputs[8]==0);std::cout<<"PASS 102,0 -> 0,0,0\n";n++;
adc[0]=184;adc[1]=0;loop();assert(outputs[5]==120&&outputs[6]==0&&outputs[8]==0);std::cout<<"PASS 184,0 -> 120,0,0\n";n++;
adc[0]=225;adc[1]=0;loop();assert(outputs[5]==255&&outputs[6]==255&&outputs[8]==0);std::cout<<"PASS 225,0 -> 255,255,0\n";n++;
adc[0]=250;adc[1]=0;loop();assert(outputs[5]==255&&outputs[6]==255&&outputs[8]==1);std::cout<<"PASS 250,0 -> 255,255,1\n";n++;
adc[0]=100;adc[1]=900;loop();assert(outputs[5]==255&&outputs[6]==0&&outputs[8]==0);std::cout<<"PASS 100,900 -> 255,0,0\n";n++;
for(int a=0;a<=1023;a+=31)for(int b=0;b<=1023;b+=31){adc[0]=a;adc[1]=b;loop();assert(outputs[5]>=0&&outputs[5]<=255&&outputs[6]>=0&&outputs[6]<=255&&(outputs[8]==0||outputs[8]==1));}std::cout<<"1156 range combinations PASS\n";}
