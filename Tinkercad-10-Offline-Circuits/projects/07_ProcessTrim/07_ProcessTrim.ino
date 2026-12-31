#include <Arduino.h>
struct Output {int p1,p2; bool alarm;};
Output control(int a,int b){int e=a-b; if(abs(e)<=20)return {0,0,0}; int duty=min(255,abs(e)); return {e>0?duty:0,e<0?duty:0,abs(e)>350};}
void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}
void loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}
