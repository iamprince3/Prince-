#include <Arduino.h>
struct Output {int p1,p2; bool alarm;};
Output control(int a,int b){bool ready=a>=300&&a<=600; bool fault=a>850||b>800; return {ready&&!fault?255:0,a>100&&!fault?255:0,fault};}
void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}
void loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}
