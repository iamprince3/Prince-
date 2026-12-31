from pathlib import Path
import json, subprocess, zipfile, html, csv
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
P=[
("01_GridGuard","DC microgrid priority load shed","A0 bus-voltage proxy (0–15 V)","A1 load request (0–100%)","A low-voltage bench microgrid sheds flexible load before overload; critical channel stays on except severe undervoltage.","float v=a*15.0f/1023; int d=map(b,0,1023,0,255); return {v<10?0:255,v<11.5?0:d,v<11.5};",[(0,1023,0,0,1),(700,1023,255,0,1),(900,512,255,127,0),(1023,1023,255,255,0)]),
("02_ThermoSafe","Thermal ventilation staging","A0 TMP36 temperature (°C)","A1 manual boost demand","TMP36 feedback adjusts cooling command; red LED indicates a high-temperature alert; fan command is represented by LED PWM only.","float t=a*500.0f/1023-50; int fan=t<30?0:t<45?120:255; int boost=b>800?255:0; return {max(fan,boost),t>=45?255:0,t>=65};",[(102,0,0,0,0),(184,0,120,0,0),(225,0,255,255,0),(250,0,255,255,1),(100,900,255,0,0)]),
("03_AquaCycle","Dual-tank transfer supervision","A0 source tank level proxy (0–100%)","A1 destination level proxy (0–100%)","Pump enable requires available source and destination headroom. LED stands in for motor contactor, and alarm distinguishes dry/overflow conditions.","return {a>205 && b<818?255:0,b>=818?255:0,a<=205 || b>=920};",[(100,500,0,0,1),(500,300,255,0,0),(500,850,0,255,0),(1000,950,0,255,1)]),
("04_SolarBalance","Differential PV tracker control","A0 east light proxy","A1 west light proxy","Differential two-channel tracker calculates direction and proportional command; deadband suppresses movement around balanced irradiance. LEDs represent direction commands.","int e=a-b; int duty=min(255,abs(e)/2); if(abs(e)<40)return {0,0,0}; return {e>0?duty:0,e<0?duty:0,0};",[(500,500,0,0,0),(530,500,0,0,0),(700,500,100,0,0),(100,900,0,255,0)]),
("05_CellWatch","Battery voltage / temperature interlock","A0 cell voltage proxy (0–5 V)","A1 TMP36 temperature","Educational charge and discharge permissions use separate temperature and voltage envelopes; LEDs are permissions, not a lithium charger or BMS.","float v=a*5.0f/1023; float t=b*500.0f/1023-50; bool safe=t>=0 && t<45; return {safe&&v>=3.0&&v<4.2?255:0,safe&&v>3.0&&v<=4.25?255:0,!safe||v<3.0||v>4.25};",[(700,154,255,255,0),(600,154,0,0,1),(900,154,0,0,1),(700,205,0,0,1),(840,154,255,255,0)]),
("06_EVPermit","EV charging pilot interlock model","A0 pilot-state proxy (0–1023 counts)","A1 thermal proxy (0–100%)","Three-state educational pilot model admits charge only in the ready band with acceptable thermal input. No actual EVSE, mains, or vehicle connection.","bool ready=a>=300&&a<=600; bool fault=a>850||b>800; return {ready&&!fault?255:0,a>100&&!fault?255:0,fault};",[(50,300,0,0,0),(200,300,0,255,0),(400,300,255,255,0),(900,300,0,0,1),(400,900,0,0,1)]),
("07_ProcessTrim","Bidirectional process error controller","A0 setpoint proxy","A1 measured process variable proxy","A signed proportional error produces mutually exclusive heating and cooling commands with deadband; plant model not claimed.","int e=a-b; if(abs(e)<=20)return {0,0,0}; int duty=min(255,abs(e)); return {e>0?duty:0,e<0?duty:0,abs(e)>350};",[(500,490,0,0,0),(700,500,200,0,0),(100,500,0,255,1),(900,100,255,0,1)]),
("08_AmbientLux","Dual-zone adaptive lighting","A0 zone 1 light proxy","A1 zone 2 light proxy","Inverted proportional light control maintains brightness command independently, with anomaly when both sensor inputs nearly zero; PWM varies visible LED intensity.","return {(int)(255-map(a,0,1023,0,255)),(int)(255-map(b,0,1023,0,255)),a<10&&b<10};",[(0,0,255,255,1),(1023,1023,0,0,0),(512,1023,128,0,0),(1023,512,0,128,0)]),
("09_MotorBalance","Dual current imbalance monitor","A0 motor channel 1 current proxy","A1 motor channel 2 current proxy","Detects current-channel imbalance using relative difference; inhibits run command at high magnitude or imbalance. Uses safe DC proxy, not live AC phases.","int hi=max(a,b); bool bad=hi>850||(hi>100&&100L*abs(a-b)>15L*hi); return {bad?0:255,bad?255:0,bad};",[(0,0,255,0,0),(500,480,255,0,0),(500,400,0,255,1),(900,900,0,255,1)]),
("10_SensorTwin","Redundant sensor plausibility monitor","A0 sensor channel 1 proxy","A1 sensor channel 2 proxy","Averaged process value controls indicator only if both sensors remain in range and agree; safe fallback on rail faults or disagreement.","bool fault=a<20||a>1000||b<20||b>1000||abs(a-b)>80; return {fault?0:(int)map((a+b)/2,0,1023,0,255),fault?255:0,fault};",[(512,512,127,0,0),(10,500,0,255,1),(500,700,0,255,1),(800,780,196,0,0)])
]
root=Path('projects');root.mkdir(exist_ok=True)
styles=getSampleStyleSheet()
story=[Paragraph("TEN EMBEDDED CIRCUIT PROJECTS",styles['Title']),Paragraph("Arduino Uno / Tinkercad-ready educational designs",styles['Heading2']),Paragraph("Native Tinkercad execution has NOT been performed. Autodesk requires sign-in for creation, or a teacher-issued class code plus nickname. The controller source is independently host-compiled and executed; physical circuits, real equipment, and native simulator are unverified.",styles['BodyText']),Spacer(1,12)]
stub='''#pragma once
#include <cstdlib>
#include <algorithm>
using std::min; using std::max;
#define A0 14
#define A1 15
#define OUTPUT 1
inline long map(long v,long a,long b,long c,long d){return(v-a)*(d-c)/(b-a)+c;}
inline void pinMode(int,int){}
extern int adc[2]; extern int outputs[14];
inline int analogRead(int p){return adc[p-A0];}
inline void analogWrite(int p,int d){outputs[p]=d;}
inline void digitalWrite(int p,int d){outputs[p]=d;}
inline void delay(int){}
#define HIGH 1
#define LOW 0
'''
Path('Arduino.h').write_text(stub)
results=[]
for slug,title,a,b,desc,logic,cases in P:
 d=root/slug;d.mkdir(exist_ok=True)
 source='#include <Arduino.h>\nstruct Output {int p1,p2; bool alarm;};\nOutput control(int a,int b){'+logic+'}\nvoid setup(){pinMode(5,OUTPUT);pinMode(6,OUTPUT);pinMode(8,OUTPUT);}\nvoid loop(){Output o=control(analogRead(A0),analogRead(A1));analogWrite(5,o.p1);analogWrite(6,o.p2);digitalWrite(8,o.alarm?HIGH:LOW);delay(100);}\n'
 (d/(slug+'.ino')).write_text(source)
 ca=[]
 for label,pin in [(a,'A0'),(b,'A1')]:
  typ='TMP36' if 'TMP36' in label else '10 kΩ potentiometer'
  ca.append((typ, pin, label))
 wiring=[["Arduino Uno","5V","Each pot outer + / TMP36 Vs"],["Arduino Uno","GND","Each pot outer − / TMP36 GND; all LED cathodes"],*[ [typ,pin,"Middle/wiper or Vout; "+label] for typ,pin,label in ca],["D5","PWM","220Ω series resistor → green LED anode"],["D6","PWM","220Ω series resistor → blue LED anode"],["D8","Digital","220Ω series resistor → red LED anode"]]
 with (d/'wiring.csv').open('w') as f: w=csv.writer(f);w.writerow(['Component/source','Pin','Connection']);w.writerows(wiring)
 esc=html.escape
 svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="960" height="510"><rect width="960" height="510" fill="#edf3f8"/><text x="34" y="40" font-size="24" fill="#153348">{esc(title)}</text><rect x="345" y="110" width="260" height="280" rx="14" fill="#147d83"/><text x="410" y="150" fill="white" font-size="24">ARDUINO UNO</text><text x="370" y="195" fill="white" font-size="17">A0</text><text x="370" y="255" fill="white" font-size="17">A1</text><text x="550" y="195" fill="white" font-size="17">D5</text><text x="550" y="265" fill="white" font-size="17">D6</text><text x="550" y="335" fill="white" font-size="17">D8</text>'
 for i,(typ,pin,label) in enumerate(ca):
  y=190+i*60; svg+=f'<rect x="34" y="{y-23}" width="250" height="46" rx="5" fill="white" stroke="#284b63"/><text x="46" y="{y+5}" font-size="14">{esc(typ)} → {pin}</text><path d="M284 {y} H345" stroke="#2365a5" stroke-width="3"/>'
 for i,(c,pin) in enumerate([('#169653','D5'),('#246ab5','D6'),('#dc3c3c','D8')]):
  y=190+i*70;svg+=f'<path d="M605 {y} H700" stroke="{c}" stroke-width="3"/><rect x="700" y="{y-10}" width="65" height="20" fill="white" stroke="#444"/><text x="708" y="{y+5}" font-size="12">220 Ω</text><path d="M765 {y} H815" stroke="{c}" stroke-width="3"/><circle cx="835" cy="{y}" r="16" fill="{c}"/><text x="860" y="{y+5}" font-size="14">LED</text>'
 svg+='<text x="34" y="440" font-size="16">5 V: sensor supply / pot outer high. GND: sensor return, pot outer low, LED cathodes.</text><text x="34" y="470" font-size="14">Wiring diagram (schematic aid), not a Tinkercad screenshot. Use 5 V USB only.</text></svg>'
 (d/'wiring.svg').write_text(svg)
 (d/'README.md').write_text(f'# {title}\n\n{desc}\n\nInputs: {a}; {b}.\n\nUse Arduino Uno (ATmega328P, 16 MHz, 5 V logic, 10-bit ADC), 3 LEDs, three 220Ω resistors, two inputs per wiring.csv. See wiring.svg. For TMP36 with flat face toward you: left Vs, middle Vout, right GND. For pots: outer pins 5V/GND, center wiper analog input. Green LED D5, blue D6, red D8 via series 220Ω; return all to common GND. Approximate LED current (5–2)/220=13.6 mA. Do not connect to mains, motors, actual batteries/chargers or industrial hardware. Paste sketch into Tinkercad Text code when authorized; click Start Simulation and compare inputs to test vectors.\n\nEvidence: native Tinkercad not executed. Host C++ uses Arduino pin I/O stubs, not MCU or analog electrical simulation. ADC inputs are proxies; numerical results only.\n')
 tests='''#include <iostream>
#include <cassert>
int adc[2],outputs[14];
#include "'''+slug+'''.ino"
int main(){setup(); int n=0;
'''
 for x,y,p1,p2,al in cases:
  tests+=f'adc[0]={x};adc[1]={y};loop();assert(outputs[5]=={p1}&&outputs[6]=={p2}&&outputs[8]=={al});std::cout<<"PASS {x},{y} -> {p1},{p2},{al}\\n";n++;\n'
 tests+='for(int a=0;a<=1023;a+=31)for(int b=0;b<=1023;b+=31){adc[0]=a;adc[1]=b;loop();assert(outputs[5]>=0&&outputs[5]<=255&&outputs[6]>=0&&outputs[6]<=255&&(outputs[8]==0||outputs[8]==1));}std::cout<<"1156 range combinations PASS\\n";}\n'
 (d/'host_test.cpp').write_text(tests)
 cmd=['g++','-std=c++17','-O0','-I'+str(Path('.').resolve()),str(d/'host_test.cpp'),'-o',str(d/'host_test')]
 c=subprocess.run(cmd,capture_output=True,text=True)
 r=subprocess.run([str((d/'host_test').resolve())],capture_output=True,text=True) if c.returncode==0 else c
 (d/'host_test.log').write_text(c.stdout+c.stderr+r.stdout+r.stderr)
 if (d/'host_test').exists(): (d/'host_test').unlink()
 results.append({'project':title,'compile':c.returncode,'run':r.returncode,'directed_cases':len(cases),'range_combinations':1156})
 story += [PageBreak(),Paragraph(title,styles['Title']),Paragraph(desc,styles['BodyText']),Spacer(1,10),Paragraph('Build and wiring',styles['Heading2'])]
 rows=[['Component','Pin','Connection']]+[[Paragraph(html.escape(s),styles['BodyText']) for s in row] for row in wiring]
 t=Table(rows,colWidths=[95,65,320]);t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#d6eaf0')),('VALIGN',(0,0),(-1,-1),'TOP'),('GRID',(0,0),(-1,-1),0.4,colors.grey)]));story.append(t)
 story += [Spacer(1,10),Paragraph('Directed test vector: ADC0, ADC1, PWM D5, PWM D6, alarm D8',styles['Heading3']),Table([['ADC0','ADC1','D5','D6','D8']]+[list(x) for x in cases],colWidths=[75]*5),Spacer(1,8),Paragraph('Host test result: '+ ('PASS' if r.returncode==0 and c.returncode==0 else 'FAIL')+'; '+str(len(cases))+' directed cases and range checks. No native Tinkercad or hardware validation.',styles['BodyText'])]
Path('verification.json').write_text(json.dumps(results,indent=2))
print(results)
SimpleDocTemplate('Circuit_Design_Handbook.pdf',pagesize=A4,leftMargin=48,rightMargin=48,topMargin=42,bottomMargin=42).build(story)
Path('README.md').write_text('''# 10 original Arduino Uno circuit designs — Tinkercad-ready\nNative Tinkercad creation requires login; Autodesk documents a teacher class code + nickname for students without accounts. No classroom code was supplied. These are offline wiring recipes and Arduino sketches, NOT saved native circuit projects or actual simulator captures. All hardware evidence is pending.\n\nSources: https://www.tinkercad.com/circuits ; https://images.tinkercad.com/jl5ii4oqrdmc/6ANDNdPtR0OYItzYMaGsrl/d9ac4aad5addc5b670b82c6999b57309/46eec4cc.pdf#page=4 ; https://images.tinkercad.com/jl5ii4oqrdmc/5v197WuuaqspGT81cG5tT6/81154785a527f1b42a32325487a30e44/tinkercad-guides_classrooms-Printable.pdf#page=11\n\nReproduce host test: from pack root, g++ -std=c++17 -I. projects/<folder>/host_test.cpp -o /tmp/circuit-test && /tmp/circuit-test . Arduino.h is the host stub only (not a replacement for actual Arduino header).\n''')
with zipfile.ZipFile('Tinkercad_10_Offline_Circuits.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in [Path('README.md'),Path('Arduino.h'),Path('verification.json'),Path('Circuit_Design_Handbook.pdf'),*root.glob('*/*')]:
  if p.is_file():z.write(p,p)
with zipfile.ZipFile('Tinkercad_10_Offline_Circuits.zip') as z: assert z.testzip() is None
