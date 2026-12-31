#include <Arduino.h>
struct Output {int p1,p2; bool alarm;};
Output control(int a,int b){float t=a*500.0f/1023-50; int fan=t<30?0:t<45?120:255; int boost=b>800?255:0; return {max(fan,boost),t>=45?255:0,t>=65};}
void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}
void loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}
