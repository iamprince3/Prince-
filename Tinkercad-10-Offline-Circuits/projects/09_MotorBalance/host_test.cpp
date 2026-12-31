#include <iostream>
#include <cassert>
int adc[2],outputs[14];
#include "09_MotorBalance.ino"
int main(){setup(); int n=0;
adc[0]=0;adc[1]=0;loop();assert(outputs[5]==255&&outputs[6]==0&&outputs[8]==0);std::cout<<"PASS 0,0 -> 255,0,0\n";n++;
adc[0]=500;adc[1]=480;loop();assert(outputs[5]==255&&outputs[6]==0&&outputs[8]==0);std::cout<<"PASS 500,480 -> 255,0,0\n";n++;
adc[0]=500;adc[1]=400;loop();assert(outputs[5]==0&&outputs[6]==255&&outputs[8]==1);std::cout<<"PASS 500,400 -> 0,255,1\n";n++;
adc[0]=900;adc[1]=900;loop();assert(outputs[5]==0&&outputs[6]==255&&outputs[8]==1);std::cout<<"PASS 900,900 -> 0,255,1\n";n++;
for(int a=0;a<=1023;a+=31)for(int b=0;b<=1023;b+=31){adc[0]=a;adc[1]=b;loop();assert(outputs[5]>=0&&outputs[5]<=255&&outputs[6]>=0&&outputs[6]<=255&&(outputs[8]==0||outputs[8]==1));}std::cout<<"1156 range combinations PASS\n";}
