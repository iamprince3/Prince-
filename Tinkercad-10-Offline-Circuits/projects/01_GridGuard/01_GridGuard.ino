#include <Arduino.h>
struct Output {int p1,p2; bool alarm;};
Output control(int a,int b){float v=a*15.0f/1023; int d=map(b,0,1023,0,255); return {v<10?0:255,v<11.5?0:d,v<11.5};}
void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}
void loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}
