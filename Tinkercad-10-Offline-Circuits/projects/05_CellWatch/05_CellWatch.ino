#include <Arduino.h>
struct Output {int p1,p2; bool alarm;};
Output control(int a,int b){float v=a*5.0f/1023; float t=b*500.0f/1023-50; bool safe=t>=0 && t<45; return {safe&&v>=3.0&&v<4.2?255:0,safe&&v>3.0&&v<=4.25?255:0,!safe||v<3.0||v>4.25};}
void setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}
void loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}
