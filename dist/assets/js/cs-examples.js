/* Example circuits for the SimvaTech circuit simulator. Coordinates are on a 20 px grid.
   Two-terminal parts: pin 1 at (x, y), pin 2 80 px further along the rotation (0° = right, 90° = down). */
(function(){
let id=0;
const P=(type,name,x,y,rot,p)=>({id:"c"+(++id),type,name,x,y,rot:rot||0,p:p||{}});
const W=(...pts)=>{const out=[];for(let i=0;i+1<pts.length;i++)out.push({x1:pts[i][0],y1:pts[i][1],x2:pts[i+1][0],y2:pts[i+1][1]});return out};
const ex={};

ex.rc={title:"RC circuit: charging a capacitor",stop:0.005,step:1e-6,
 note:"A 10 V source charges a 1 µF capacitor through 1 kΩ. The time constant RC = 1 ms: after 1 ms the capacitor reaches 63.2% of 10 V, and after 5 ms it is practically full.",
 comps:[P("vdc","V1",120,140,90,{V:"10"}),P("R","R1",200,100,0,{R:"1k"}),P("C","C1",360,140,90,{C:"1u"}),P("ground","GND",120,260),P("vm","VM1",480,140,90,{plot:"1"})],
 wires:[...W([120,140],[120,100],[200,100]),...W([280,100],[360,100],[360,140]),...W([120,220],[120,260]),...W([360,220],[360,260],[120,260]),...W([360,100],[480,100],[480,140]),...W([480,220],[480,260],[360,260])]};

ex.divider={title:"Voltage divider",stop:0.001,step:1e-5,
 note:"12 V across 1 kΩ and 2 kΩ in series. The output across the 2 kΩ resistor is 12 × 2/(1 + 2) = 8 V, and 4 mA flows.",
 comps:[P("vdc","V1",120,140,90,{V:"12"}),P("am","AM1",160,100,0,{plot:"2"}),P("R","R1",300,100,0,{R:"1k"}),P("R","R2",440,140,90,{R:"2k"}),P("ground","GND",120,260),P("vm","VM1",560,140,90,{plot:"1"})],
 wires:[...W([120,140],[120,100],[160,100]),...W([240,100],[300,100]),...W([380,100],[440,100],[440,140]),...W([120,220],[120,260]),...W([440,220],[440,260],[120,260]),...W([440,100],[560,100],[560,140]),...W([560,220],[560,260],[440,260])]};

ex.rl={title:"AC circuit: R and L in series",stop:0.2,step:2e-5,
 note:"230 V RMS (325 V peak), 50 Hz, across 10 Ω and 31.83 mH (X_L = 10 Ω). |Z| = 14.14 Ω, so the current is 230/14.14 = 16.25 A RMS and lags the voltage by 45°. RMS values are measured over the second half of the run, after the switch-on transient.",
 comps:[P("vac","V1",120,160,90,{Vp:"325.27",f:"50",ph:"0"}),P("am","AM1",180,120,0,{plot:"2"}),P("R","R1",320,120,0,{R:"10"}),P("L","L1",460,160,90,{L:"31.831m"}),P("ground","GND",120,300),P("vm","VM1",40,160,90,{plot:"1"})],
 wires:[...W([120,160],[120,120],[180,120]),...W([260,120],[320,120]),...W([400,120],[460,120],[460,160]),...W([120,240],[120,300]),...W([460,240],[460,300],[120,300]),...W([120,120],[40,120],[40,160]),...W([40,240],[40,300],[120,300])]};

ex.rlc={title:"Series RLC circuit: ringing",stop:0.03,step:2e-6,
 note:"A 1 V step into R = 2 Ω, L = 10 mH, C = 100 µF. The damping ratio is 0.1, so the capacitor voltage overshoots to about 1.73 V and rings at about 159 Hz before settling at 1 V.",
 comps:[P("vdc","V1",120,140,90,{V:"1"}),P("R","R1",200,100,0,{R:"2"}),P("L","L1",340,100,0,{L:"10m"}),P("C","C1",500,140,90,{C:"100u"}),P("ground","GND",120,260),P("vm","VM1",600,140,90,{plot:"1"})],
 wires:[...W([120,140],[120,100],[200,100]),...W([280,100],[340,100]),...W([420,100],[500,100],[500,140]),...W([120,220],[120,260]),...W([500,220],[500,260],[120,260]),...W([500,100],[600,100],[600,140]),...W([600,220],[600,260],[500,260])]};

ex.xfmr={title:"Transformer: 230 V to 23 V",stop:0.04,step:2e-5,
 note:"An ideal transformer with turns ratio 10 : 1 steps 325 V peak down to 32.5 V peak (23 V RMS) across a 100 Ω load.",
 comps:[P("vac","V1",120,140,90,{Vp:"325",f:"50",ph:"0"}),P("xfmr","T1",280,140,0,{n:"10"}),P("R","RL",440,140,90,{R:"100"}),P("ground","GND",120,280),P("ground","GND2",360,280),P("vm","VM1",40,140,90,{plot:"1"}),P("vm","VM2",540,140,90,{plot:"2"})],
 wires:[...W([120,140],[120,100],[280,100],[280,140]),...W([120,220],[120,280]),...W([280,220],[280,260],[120,260]),...W([360,140],[360,100],[440,100],[440,140]),...W([360,220],[360,280]),...W([440,220],[440,260],[360,260]),...W([120,100],[40,100],[40,140]),...W([40,220],[40,260],[120,260]),...W([440,100],[540,100],[540,140]),...W([540,220],[540,260],[440,260])]};

ex.spike={title:"Inductor switch-off spike (no protection)",stop:0.008,step:5e-8,
 note:"12 V drives 1.2 A through R1 = 10 Ω and a 10 mH coil (τ = L/R = 1 ms). At 6 ms the switch opens. The coil keeps pushing its current, and the only path left is R2 = 10 kΩ, which stands for stray leakage and insulation. The voltage across the opening switch (Scope 1) jumps to roughly 11 000 V (ideally 1.2 A × 10 kΩ = 12 000 V; the finite time step rounds off the extremely fast peak). In a real circuit this is the spark, or a destroyed transistor. Scope 2 shows the coil current.",
 comps:[P("vdc","V1",120,140,90,{V:"12"}),P("R","R1",160,100,0,{R:"10"}),P("sw","S1",280,100,0,{closed:"1",t:"6m"}),P("am","AM1",560,100,90,{plot:"2"}),P("L","L1",560,180,90,{L:"10m"}),P("R","R2",780,140,90,{R:"10k"}),P("ground","GND",120,300),P("vm","VM1",280,220,0,{plot:"1"})],
 wires:[...W([120,140],[120,100],[160,100]),...W([240,100],[280,100]),...W([360,100],[780,100],[780,140]),...W([120,220],[120,300]),...W([560,260],[560,300]),...W([780,220],[780,300],[120,300]),...W([280,220],[280,100]),...W([360,220],[360,100])]};

ex.flyback={title:"Inductor switch-off with a flyback diode",stop:0.03,step:2e-6,
 note:"The same circuit with a flyback diode D1 across the coil, cathode towards the positive side. While the switch is closed the diode blocks. When the switch opens at 6 ms, the coil current (Scope 2) keeps flowing through the diode and fades away instead of stopping instantly, so the switch (Scope 1) only sees 12 V plus one diode drop instead of thousands of volts.",
 comps:[P("vdc","V1",120,140,90,{V:"12"}),P("R","R1",160,100,0,{R:"10"}),P("sw","S1",280,100,0,{closed:"1",t:"6m"}),P("am","AM1",560,100,90,{plot:"2"}),P("L","L1",560,180,90,{L:"10m"}),P("D","D1",640,260,270,{Is:"1n",n:"1.8"}),P("R","R2",780,140,90,{R:"10k"}),P("ground","GND",120,300),P("vm","VM1",280,220,0,{plot:"1"})],
 wires:[...W([120,140],[120,100],[160,100]),...W([240,100],[280,100]),...W([360,100],[780,100],[780,140]),...W([640,100],[640,180]),...W([120,220],[120,300]),...W([560,260],[560,300]),...W([640,260],[640,300]),...W([780,220],[780,300],[120,300]),...W([280,220],[280,100]),...W([360,220],[360,100])]};

ex.bridge={title:"Full-wave bridge rectifier with smoothing capacitor",stop:0.1,step:2e-5,
 note:"A 20 : 1 transformer gives 16 V peak. Four diodes turn both half-waves positive, and a 1000 µF capacitor smooths the voltage across the 100 Ω load. The ripple repeats at 100 Hz, and the output sits about two diode drops below the secondary peak.",
 comps:[P("vac","V1",80,160,90,{Vp:"325",f:"50",ph:"0"}),P("xfmr","T1",200,160,0,{n:"20"}),
  P("D","D1",360,180,270,{Is:"1n",n:"1.8"}),P("D","D3",360,340,270,{Is:"1n",n:"1.8"}),P("D","D2",460,180,270,{Is:"1n",n:"1.8"}),P("D","D4",460,340,270,{Is:"1n",n:"1.8"}),
  P("C","C1",560,180,90,{C:"1000u"}),P("R","RL",660,180,90,{R:"100"}),P("ground","GND",80,280),P("ground","GND2",460,380),P("vm","VM1",760,180,90,{plot:"1"})],
 wires:[...W([80,160],[80,120],[200,120],[200,160]),...W([80,240],[80,280]),...W([200,240],[200,280],[80,280]),
  ...W([360,180],[360,260]),...W([460,180],[460,260]),...W([280,160],[300,160],[300,220],[360,220]),...W([280,240],[460,240]),
  ...W([360,100],[460,100],[560,100],[560,180]),...W([560,100],[660,100],[660,180]),...W([660,100],[760,100],[760,180]),
  ...W([360,340],[460,340],[560,340]),...W([460,340],[460,380]),...W([560,260],[560,340]),...W([660,260],[660,340],[560,340]),...W([760,260],[760,340],[660,340])]};

ex.buck={title:"Buck converter: 24 V to about 12 V",stop:0.01,step:1e-6,
 note:"A switch chops 24 V at 20 kHz with 50% duty cycle. The inductor and capacitor filter the pulses, so the load sees roughly duty × 24 V, minus a little for the diode. Watch the inductor current ripple and the output settle.",
 comps:[P("vdc","V1",80,160,90,{V:"24"}),P("pwmsw","S1",120,120,0,{f:"20k",d:"50"}),P("D","D1",220,240,270,{Is:"1n",n:"1.8"}),P("am","AM1",240,120,0,{plot:"2"}),P("L","L1",340,120,0,{L:"1m"}),
  P("C","C1",500,160,90,{C:"100u"}),P("R","RL",600,160,90,{R:"10"}),P("ground","GND",80,300),P("vm","VM1",700,160,90,{plot:"1"})],
 wires:[...W([80,160],[80,120],[120,120]),...W([200,120],[240,120]),...W([220,160],[220,120]),...W([320,120],[340,120]),...W([420,120],[500,120],[500,160]),...W([500,120],[600,120],[600,160]),...W([600,120],[700,120],[700,160]),
  ...W([80,240],[80,300]),...W([80,280],[700,280]),...W([220,240],[220,280]),...W([500,240],[500,280]),...W([600,240],[600,280]),...W([700,240],[700,280])]};

const sw=(dev,name,params,title,note,src,rload,rgate)=>({title,stop:0.004,step:1e-6,note,
 comps:[P("vdc","V1",520,120,90,{V:"12"}),P("R",rload[0],440,80,0,{R:rload[1]}),P(dev,name,320,180,0,params),P("R",rgate[0],160,180,0,{R:rgate[1]}),P("vpulse","VG",80,220,90,src),
  P("ground","GND",80,340),P("vm","VM1",520,40,180,{plot:"1"}),dev==="npn"?P("am","AM1",360,220,90,{plot:"2"}):P("vm","VM2",240,220,90,{plot:"2"})],
 wires:[...W([520,120],[520,80]),...W([440,80],[360,80],[360,140]),...W([440,40],[440,80]),...W([520,40],[520,80]),
  ...W([80,220],[80,180],[160,180]),...W([240,180],[320,180]),...W([80,300],[80,340]),...W([80,320],[520,320]),...W([520,200],[520,320]),
  ...(dev==="npn"?W([360,300],[360,320]):[...W([360,220],[360,320]),...W([240,180],[240,220]),...W([240,300],[240,320])])]});
ex.mosfet=sw("nmos","M1",{Vth:"2",k:"0.4",lam:"0.01"},"MOSFET as a switch","A 0 to 10 V pulse at 1 kHz drives the gate of an N-MOSFET through 100 Ω. When the gate is high the MOSFET conducts and almost the full 12 V appears across the 10 Ω load; when it is low the load is off.",{V1:"0",V2:"10",f:"1k",d:"50"},["RL","10"],["RG","100"]);
ex.bjt=sw("npn","Q1",{beta:"100",Is:"1f"},"NPN transistor as a switch","A 0 to 5 V pulse drives the base through 10 kΩ, about 0.43 mA of base current. With a current gain of 100 the transistor saturates, so the 1 kΩ collector load sees almost the full 12 V.",{V1:"0",V2:"5",f:"1k",d:"50"},["RC","1k"],["RB","10k"]);

window.CS_EXAMPLES=ex;
})();
