#include <iostream>
#include <cassert>
int adc[2],outputs[14];
#include "10_SensorTwin.ino"
int main(){setup(); int n=0;
adc[0]=512;adc[1]=512;loop();assert(outputs[5]==127&&outputs[6]==0&&outputs[8]==0);std::cout<<"PASS 512,512 -> 127,0,0\n";n++;
adc[0]=10;adc[1]=500;loop();assert(outputs[5]==0&&outputs[6]==255&&outputs[8]==1);std::cout<<"PASS 10,500 -> 0,255,1\n";n++;
adc[0]=500;adc[1]=700;loop();assert(outputs[5]==0&&outputs[6]==255&&outputs[8]==1);std::cout<<"PASS 500,700 -> 0,255,1\n";n++;
adc[0]=800;adc[1]=780;loop();assert(outputs[5]==196&&outputs[6]==0&&outputs[8]==0);std::cout<<"PASS 800,780 -> 196,0,0\n";n++;
for(int a=0;a<=1023;a+=31)for(int b=0;b<=1023;b+=31){adc[0]=a;adc[1]=b;loop();assert(outputs[5]>=0&&outputs[5]<=255&&outputs[6]>=0&&outputs[6]<=255&&(outputs[8]==0||outputs[8]==1));}std::cout<<"1156 range combinations PASS\n";}
