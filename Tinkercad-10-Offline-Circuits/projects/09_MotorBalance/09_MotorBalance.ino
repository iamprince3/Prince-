#include <Arduino.h>
struct Output {int p1,p2; bool alarm;};
Output control(int a,int b){int hi=max(a,b); bool bad=hi>850||(hi>100&&100L*abs(a-b)>15L*hi); return {bad?0:255,bad?255:0,bad};}
void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}
void loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}
