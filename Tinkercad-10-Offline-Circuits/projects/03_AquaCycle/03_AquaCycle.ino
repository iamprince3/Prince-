#include <Arduino.h>
struct Output {int p1,p2; bool alarm;};
Output control(int a,int b){return {a>205 && b<818?255:0,b>=818?255:0,a<=205 || b>=920};}
void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}
void loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}
