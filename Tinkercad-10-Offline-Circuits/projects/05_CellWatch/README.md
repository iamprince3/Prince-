# Battery voltage / temperature interlock

Educational charge and discharge permissions use separate temperature and voltage envelopes; LEDs are permissions, not a lithium charger or BMS.

Inputs: A0 cell voltage proxy (0–5 V); A1 TMP36 temperature.

Use Arduino Uno (ATmega328P, 16 MHz, 5 V logic, 10-bit ADC), 3 LEDs, three 220Ω resistors, two inputs per wiring.csv. See wiring.svg. For TMP36 with flat face toward you: left Vs, middle Vout, right GND. For pots: outer pins 5V/GND, center wiper analog input. Green LED D5, blue D6, red D8 via series 220Ω; return all to common GND. Approximate LED current (5–2)/220=13.6 mA. Do not connect to mains, motors, actual batteries/chargers or industrial hardware. Paste sketch into Tinkercad Text code when authorized; click Start Simulation and compare inputs to test vectors.

Evidence: native Tinkercad not executed. Host C++ uses Arduino pin I/O stubs, not MCU or analog electrical simulation. ADC inputs are proxies; numerical results only.
