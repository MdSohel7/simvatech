/* SimvaTech circuit simulator engine.
   Modified nodal analysis (Ho, Ruehli & Brennan, 1975) with backward-Euler companion models for
   capacitors and inductors, and Newton-Raphson for diodes, MOSFETs and BJTs, as in SPICE (Nagel, 1975).
   Diode: Shockley equation. MOSFET: square-law (Shichman-Hodges) model. BJT: Ebers-Moll model. */
(function(){
const VT=0.025852; // thermal voltage at 300 K
const GRID=20;

/* ---------- component library: terminals in local grid coordinates (before rotation) ---------- */
const P2=[[0,0],[80,0]];
const LIB={
 ground:{cat:"Basic",label:"Ground",prefix:"GND",pins:[[0,0]],params:[]},
 R:{cat:"Basic",label:"Resistor",prefix:"R",pins:P2,params:[["R","Resistance","1k","Ω"]]},
 C:{cat:"Basic",label:"Capacitor",prefix:"C",pins:P2,params:[["C","Capacitance","1u","F"]]},
 L:{cat:"Basic",label:"Inductor",prefix:"L",pins:P2,params:[["L","Inductance","10m","H"]]},
 sw:{cat:"Basic",label:"Switch",prefix:"S",pins:P2,params:[["closed","Initially closed (1 = yes, 0 = no)","1",""],["t","Changes over at (s, 0 = never)","0","s"]]},
 vdc:{cat:"Sources",label:"DC voltage",prefix:"V",pins:P2,params:[["V","Voltage","12","V"]]},
 vac:{cat:"Sources",label:"AC voltage",prefix:"V",pins:P2,params:[["Vp","Peak voltage","325","V"],["f","Frequency","50","Hz"],["ph","Phase","0","°"]]},
 vpulse:{cat:"Sources",label:"Pulse voltage",prefix:"V",pins:P2,params:[["V1","Low level","0","V"],["V2","High level","5","V"],["f","Frequency","1k","Hz"],["d","Duty cycle","50","%"]]},
 idc:{cat:"Sources",label:"DC current",prefix:"I",pins:P2,params:[["I","Current","1m","A"]]},
 D:{cat:"Semiconductors",label:"Diode",prefix:"D",pins:P2,params:[["Is","Saturation current","1n","A"],["n","Ideality factor","1.8",""]]},
 pwmsw:{cat:"Semiconductors",label:"PWM switch",prefix:"S",pins:P2,params:[["f","Switching frequency","10k","Hz"],["d","Duty cycle","50","%"]]},
 nmos:{cat:"Semiconductors",label:"N-MOSFET",prefix:"M",pins:[[0,0],[40,-40],[40,40]],pinNames:["G","D","S"],params:[["Vth","Threshold voltage","2","V"],["k","Transconductance k","0.4","A/V²"],["lam","Channel-length modulation λ","0.01","1/V"]]},
 npn:{cat:"Semiconductors",label:"NPN transistor",prefix:"Q",pins:[[0,0],[40,-40],[40,40]],pinNames:["B","C","E"],params:[["beta","Current gain βF","100",""],["Is","Saturation current","1f","A"]]},
 xfmr:{cat:"Power",label:"Transformer",prefix:"T",pins:[[0,0],[0,80],[80,0],[80,80]],pinNames:["P+","P−","S+","S−"],params:[["n","Turns ratio N1 : N2","10",""]]},
 vm:{cat:"Meters",label:"Voltmeter",prefix:"VM",pins:P2,params:[["plot","Show on scope","1",""]]},
 am:{cat:"Meters",label:"Ammeter",prefix:"AM",pins:P2,params:[["plot","Show on scope","1",""]]}
};
const PFX={T:1e12,G:1e9,M:1e6,k:1e3,K:1e3,"":1,m:1e-3,u:1e-6,"µ":1e-6,n:1e-9,p:1e-12,f:1e-15};
function val(s){const m=String(s).trim().replace(",",".").match(/^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*(meg|[TGMkKmuµnpf]?)/i);if(!m)return NaN;let p=m[2];if(p.toLowerCase()==="meg")p="M";return parseFloat(m[1])*(PFX[p]??1)}
function rot(pt,r){const [x,y]=pt;switch(((r%360)+360)%360){case 90:return [-y,x];case 180:return [-x,-y];case 270:return [y,-x];default:return [x,y]}}
function pinsOf(c){return LIB[c.type].pins.map(p=>{const q=rot(p,c.rot||0);return [c.x+q[0],c.y+q[1]]})}

/* ---------- netlist from schematic ---------- */
function netlist(sch){
 const parent=new Map(),key=p=>p[0]+","+p[1];
 const find=k=>{if(!parent.has(k))parent.set(k,k);let r=k;while(parent.get(r)!==r)r=parent.get(r);let a=k;while(parent.get(a)!==r){const n=parent.get(a);parent.set(a,r);a=n}return r};
 const uni=(a,b)=>{const ra=find(a),rb=find(b);if(ra!==rb)parent.set(ra,rb)};
 const pts=[];const comps=sch.comps.map(c=>{const pins=pinsOf(c);pins.forEach(p=>{find(key(p));pts.push(p)});return {c,pins}});
 for(const w of sch.wires){uni(key([w.x1,w.y1]),key([w.x2,w.y2]));pts.push([w.x1,w.y1],[w.x2,w.y2])}
 const onSeg=(p,w)=>{const [x,y]=p;if(w.x1===w.x2&&x===w.x1&&y>Math.min(w.y1,w.y2)&&y<Math.max(w.y1,w.y2))return true;if(w.y1===w.y2&&y===w.y1&&x>Math.min(w.x1,w.x2)&&x<Math.max(w.x1,w.x2))return true;
  if(w.x1!==w.x2&&w.y1!==w.y2){const cr=(x-w.x1)*(w.y2-w.y1)-(y-w.y1)*(w.x2-w.x1);if(Math.abs(cr)<1e-6&&x>Math.min(w.x1,w.x2)&&x<Math.max(w.x1,w.x2))return true}return false};
 for(const p of pts)for(const w of sch.wires)if(onSeg(p,w))uni(key(p),key([w.x1,w.y1]));
 const gnd=comps.filter(k=>k.c.type==="ground");
 const nodeIdx=new Map();let n=0;const gr=new Set(gnd.map(k=>find(key(k.pins[0]))));
 const node=p=>{const r=find(key(p));if(gr.has(r))return -1;if(!nodeIdx.has(r))nodeIdx.set(r,n++);return nodeIdx.get(r)};
 const elems=comps.filter(k=>k.c.type!=="ground").map(k=>({c:k.c,nodes:k.pins.map(node)}));
 // connection count per point (for junction dots and dangling checks)
 const count=new Map();for(const p of pts){const r=find(key(p));count.set(r,(count.get(r)||0)+1)}
 return {elems,n,hasGround:gnd.length>0,count,rootOf:p=>find(key(p)),nodeOfPoint:node};
}

/* ---------- dense LU ---------- */
function lu(A){const n=A.length,P=[...Array(n).keys()];A=A.map(r=>Float64Array.from(r));
 for(let k=0;k<n;k++){let p=k,m=Math.abs(A[k][k]);for(let i=k+1;i<n;i++)if(Math.abs(A[i][k])>m){m=Math.abs(A[i][k]);p=i}
  if(m<1e-18)return null;if(p!==k){[A[k],A[p]]=[A[p],A[k]];[P[k],P[p]]=[P[p],P[k]]}
  const akk=A[k][k],rk=A[k];for(let i=k+1;i<n;i++){const ri=A[i],f=ri[k]/akk;if(f===0)continue;ri[k]=f;for(let j=k+1;j<n;j++)ri[j]-=f*rk[j]}}
 return {A,P}}
function luSolve(F,b){const {A,P}=F,n=b.length,x=new Float64Array(n);for(let i=0;i<n;i++)x[i]=b[P[i]];
 for(let i=0;i<n;i++){let s=x[i];const r=A[i];for(let j=0;j<i;j++)s-=r[j]*x[j];x[i]=s}
 for(let i=n-1;i>=0;i--){let s=x[i];const r=A[i];for(let j=i+1;j<n;j++)s-=r[j]*x[j];x[i]=s/r[i]}return x}

/* ---------- junction voltage limiting (SPICE pnjlim) ---------- */
function pnjlim(vnew,vold,vt,vcrit){if(vnew>vcrit&&Math.abs(vnew-vold)>2*vt){if(vold>0){const arg=1+(vnew-vold)/vt;vnew=arg>0?vold+vt*Math.log(arg):vcrit}else vnew=vt*Math.log(vnew/vt)}return vnew}

/* ---------- transient simulation ---------- */
function simulate(sch,opt){
 const T=+opt.stop,dt=+opt.step;
 if(!(T>0)||!(dt>0))return {ok:false,error:"Stop time and step size must be positive."};
 const steps=Math.ceil(T/dt-1e-9);if(steps>200000)return {ok:false,error:`Too many time steps (${steps.toLocaleString()}). Use a larger step size or a shorter stop time (at most 200 000 steps).`};
 if(!sch.comps.length)return {ok:false,error:"The sheet is empty. Add components from the library."};
 const NL=netlist(sch);
 if(!NL.hasGround)return {ok:false,error:"Add a Ground. Every circuit needs a reference point (0 V)."};
 // parse parameters
 const E=[];for(const e of NL.elems){const L=LIB[e.c.type],p={};
  for(const [k,lbl] of L.params){const v=val(e.c.p[k]);if(!isFinite(v))return {ok:false,error:`${e.c.name}: "${lbl}" is not a number.`,comp:e.c.id};p[k]=v}
  for(const [k,lbl] of [["R","Resistance"],["C","Capacitance"],["L","Inductance"],["n","Turns ratio"],["f","Frequency"]])if(k in p&&p[k]<=0&&!(e.c.type==="D"&&k==="n"&&p[k]>0))return {ok:false,error:`${e.c.name}: ${lbl} must be greater than zero.`,comp:e.c.id};
  E.push({...e,p,name:e.c.name})}
 const n=NL.n;let m=n;
 for(const e of E)if(["vdc","vac","vpulse","am","xfmr"].includes(e.c.type)){e.br=m++}
 const N=m;if(N===0)return {ok:false,error:"Nothing is connected to the circuit yet."};
 const nonlin=E.some(e=>["D","nmos","npn"].includes(e.c.type));
 const TR=!nonlin&&!E.some(e=>["sw","pwmsw","vpulse"].includes(e.c.type)); // trapezoidal rule when nothing switches; backward Euler otherwise (no numerical ringing)
 // state
 let x=new Float64Array(N);
 const st=E.map(e=>({v:0,i:0,vj1:0,vj2:0}));
 const V=(xv,k)=>k<0?0:xv[k];
 const swClosed=(e,t)=>{if(e.c.type==="sw"){const c0=e.p.closed>=0.5;return e.p.t>0&&t>=e.p.t?!c0:c0}const f=((t*e.p.f)%1+1)%1;return f<e.p.d/100-1e-12};
 const srcV=(e,t)=>e.c.type==="vdc"?e.p.V:e.c.type==="vac"?e.p.Vp*Math.sin(2*Math.PI*e.p.f*t+e.p.ph*Math.PI/180):(((t*e.p.f)%1)<e.p.d/100-1e-12?e.p.V2:e.p.V1);
 const GMIN=1e-12,RON=1e-3,ROFF=1e9;
 function build(t,xk){const A=[...Array(N)].map(()=>new Float64Array(N)),b=new Float64Array(N);
  const g=(a,c,G)=>{if(a>=0)A[a][a]+=G;if(c>=0)A[c][c]+=G;if(a>=0&&c>=0){A[a][c]-=G;A[c][a]-=G}};
  const cur=(a,c,I)=>{if(a>=0)b[a]-=I;if(c>=0)b[c]+=I}; // current I flowing from a to c through the element
  const vccs=(o1,o2,c1,c2,G)=>{const s=[[o1,c1,G],[o1,c2,-G],[o2,c1,-G],[o2,c2,G]];for(const [r,c,v] of s)if(r>=0&&c>=0)A[r][c]+=v};
  for(let i=0;i<n;i++)A[i][i]+=GMIN;
  E.forEach((e,j)=>{const [a,c,d,f]=e.nodes,s=st[j];
   switch(e.c.type){
    case "R":g(a,c,1/e.p.R);break;
    case "C":{if(TR){const G=2*e.p.C/dt;g(a,c,G);cur(a,c,-G*s.v-s.i)}else{const G=e.p.C/dt;g(a,c,G);cur(a,c,-G*s.v)}break}
    case "L":{if(TR){const G=dt/(2*e.p.L);g(a,c,G);cur(a,c,s.i+G*s.v)}else{const G=dt/e.p.L;g(a,c,G);cur(a,c,s.i)}break}
    case "sw":case "pwmsw":g(a,c,1/(swClosed(e,t)?RON:ROFF));break;
    case "idc":cur(a,c,e.p.I);break; // positive current flows out of terminal 1 into terminal 2 through the source: drives into terminal 2
    case "vdc":case "vac":case "vpulse":case "am":{const k=e.br,vs=e.c.type==="am"?0:srcV(e,t);
     // terminal 1 = + (positive), terminal 2 = −
     if(a>=0){A[a][k]+=1;A[k][a]+=1}if(c>=0){A[c][k]-=1;A[k][c]-=1}b[k]+=vs;break}
    case "xfmr":{const k=e.br,r=e.p.n;// pins: P+ a, P− c, S+ d, S− f ; vp = r·vs ; is = −r·ip
     if(a>=0){A[a][k]+=1;A[k][a]+=1}if(c>=0){A[c][k]-=1;A[k][c]-=1}if(d>=0){A[d][k]-=r;A[k][d]-=r}if(f>=0){A[f][k]+=r;A[k][f]+=r}break}
    case "D":{const nvt=e.p.n*VT,vcrit=nvt*Math.log(nvt/(Math.SQRT2*e.p.Is)),vd=pnjlim(V(xk,a)-V(xk,c),s.vj1,nvt,vcrit);s.vj1=vd;const ex=Math.exp(Math.min(vd/nvt,80)),Id=e.p.Is*(ex-1),gd=e.p.Is/nvt*ex+GMIN;g(a,c,gd);cur(a,c,Id-gd*vd);break}
    case "nmos":{let [gN,dN,sN]=e.nodes;let vds=V(xk,dN)-V(xk,sN);let flip=false;if(vds<0){[dN,sN]=[sN,dN];vds=-vds;flip=true}
     let vgs=V(xk,gN)-V(xk,sN);const vgo=flip?s.vj2:s.vj1;if(Math.abs(vgs-vgo)>3)vgs=vgo+Math.sign(vgs-vgo)*3;if(flip)s.vj2=vgs;else s.vj1=vgs;const vov=vgs-e.p.Vth,k=e.p.k,lam=e.p.lam;let Id=0,gm=0,gds=0;
     if(vov>0){if(vds<vov){Id=k*(vov*vds-vds*vds/2)*(1+lam*vds);gm=k*vds*(1+lam*vds);gds=k*(vov-vds)*(1+lam*vds)+k*(vov*vds-vds*vds/2)*lam}
      else{Id=k/2*vov*vov*(1+lam*vds);gm=k*vov*(1+lam*vds);gds=k/2*vov*vov*lam}}
     g(dN,sN,gds+GMIN);vccs(dN,sN,gN,sN,gm);cur(dN,sN,Id-gm*vgs-gds*vds);break}
    case "npn":{const [B,Cn,Em]=e.nodes,Is=e.p.Is,bF=e.p.beta,bR=1;const vcr=VT*Math.log(VT/(Math.SQRT2*Is)),vbe=pnjlim(V(xk,B)-V(xk,Em),s.vj1,VT,vcr),vbc=pnjlim(V(xk,B)-V(xk,Cn),s.vj2,VT,vcr);s.vj1=vbe;s.vj2=vbc;
     const ef=Math.exp(Math.min(vbe/VT,80)),er=Math.exp(Math.min(vbc/VT,80));
     const If=Is*(ef-1),Ir=Is*(er-1),gf=Is/VT*ef,gr=Is/VT*er;
     const Ic=If-Ir-Ir/bR,Ib=If/bF+Ir/bR;
     // linearise: Ic = Ic0 + dIc/dvbe·Δvbe + dIc/dvbc·Δvbc ; Ib likewise
     const dIc_be=gf,dIc_bc=-gr-gr/bR,dIb_be=gf/bF,dIb_bc=gr/bR;
     const Iceq=Ic-dIc_be*vbe-dIc_bc*vbc,Ibeq=Ib-dIb_be*vbe-dIb_bc*vbc;
     // currents into C and B (out of the node into the device): stamp as transconductances
     const add=(r,c,v)=>{if(r>=0&&c>=0)A[r][c]+=v};
     const stampCur=(node,dbe,dbc,eq)=>{ // current leaving 'node' into device = dbe·(vB−vE)+dbc·(vB−vC)+eq
      add(node,B,dbe+dbc);add(node,Em,-dbe);add(node,Cn,-dbc);if(node>=0)b[node]-=eq};
     stampCur(Cn,dIc_be,dIc_bc,Iceq);stampCur(B,dIb_be,dIb_bc,Ibeq);
     stampCur(Em,-(dIc_be+dIb_be),-(dIc_bc+dIb_bc),-(Iceq+Ibeq));
     g(B,Em,GMIN);g(B,Cn,GMIN);break}
   }});
  return {A,b}}
 // recording
 const meters=E.filter(e=>e.c.type==="vm"||e.c.type==="am");
 const keep=Math.max(1,Math.ceil((steps+1)/4000));
 const rec={t:[]},data=new Map(meters.map(e=>[e.c.id,[]])),acc=new Map(meters.map(e=>[e.c.id,{n:0,s:0,q:0,mn:Infinity,mx:-Infinity,last:0}]));
 const half=T/2;
 const read=(xv,e)=>e.c.type==="vm"?V(xv,e.nodes[0])-V(xv,e.nodes[1]):xv[e.br];
 const sample=(t,k,xv)=>{const take=k%keep===0||k===steps;if(take)rec.t.push(t);
  for(const e of meters){const v=read(xv,e);if(take)data.get(e.c.id).push(v);const a=acc.get(e.c.id);a.last=v;if(t>=half-1e-15&&k>0){a.n++;a.s+=v;a.q+=v*v}if(k>0){a.mn=Math.min(a.mn,v);a.mx=Math.max(a.mx,v)}}};
 sample(0,0,x);
 let cacheKey=null,cacheF=null,iterTotal=0;
 for(let k=1;k<=steps;k++){const t=Math.min(k*dt,T);
  if(!nonlin){const key=E.filter(e=>e.c.type==="sw"||e.c.type==="pwmsw").map(e=>swClosed(e,t)?1:0).join("");
   const {A,b}=build(t,x);if(key!==cacheKey||!cacheF){cacheF=lu(A);cacheKey=key;if(!cacheF)return singular()}
   x=luSolve(cacheF,b)}
  else{let xk=x.slice(),conv=false;
   for(let it=0;it<150;it++){iterTotal++;const {A,b}=build(t,xk);const F=lu(A);if(!F)return singular();let xn=luSolve(F,b);
    let dmax=0;for(let i=0;i<N;i++){const dd=Math.abs(xn[i]-xk[i]);const tol=(i<n?1e-6:1e-9)+1e-4*Math.abs(xn[i]);if(dd>tol&&dd/tol>dmax)dmax=dd/tol}
    xk=xn;if(dmax<=1){conv=true;break}}
   if(!conv)return {ok:false,error:`The circuit did not converge at t = ${t.toPrecision(3)} s. Try a smaller step size, or check for components connected in a way that cannot work (for example a voltage source shorted by a wire).`};
   x=xk}
  for(const v of x)if(!isFinite(v))return {ok:false,error:"The simulation became unstable. Check the circuit and use a smaller step size."};
  // update states
  E.forEach((e,j)=>{const s=st[j],[a,c]=e.nodes,v=V(x,a)-V(x,c);
   if(e.c.type==="C"){s.i=TR?2*e.p.C/dt*(v-s.v)-s.i:e.p.C/dt*(v-s.v);s.v=v}
   else if(e.c.type==="L"){s.i=TR?s.i+dt/(2*e.p.L)*(v+s.v):s.i+dt/e.p.L*v;s.v=v}});
  sample(t,k,x)}
 function singular(){return {ok:false,error:"The circuit cannot be solved: check for a loop made only of voltage sources and wires (a short circuit), an inductor directly across a voltage source with no resistance, or a part of the circuit with no path to Ground."}}
 const out={ok:true,t:rec.t,steps,nonlin,meters:{}};
 for(const e of meters){const a=acc.get(e.c.id);out.meters[e.c.id]={name:e.c.name,type:e.c.type,plot:Math.max(1,Math.min(4,Math.round(e.p.plot)||1)),data:data.get(e.c.id),mean:a.n?a.s/a.n:a.last,rms:a.n?Math.sqrt(a.q/a.n):Math.abs(a.last),min:a.mn,max:a.mx,last:a.last}}
 return out;
}
const api={LIB,simulate,netlist,pinsOf,rot,val,GRID};
if(typeof window!=="undefined")window.CS=api;if(typeof module!=="undefined")module.exports=api;
})();
