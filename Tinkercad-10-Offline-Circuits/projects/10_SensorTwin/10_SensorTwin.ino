#include <Arduino.h>
struct Output {int p1,p2; bool alarm;};
Output control(int a,int b){bool fault=a<20||a>1000||b<20||b>1000||abs(a-b)>80; return {fault?0:(int)map((a+b)/2,0,1023,0,255),fault?255:0,fault};}
void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}
void loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}
