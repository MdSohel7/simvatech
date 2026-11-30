/* Shared helpers for SimvaTech tools: SI formatting and parsing, HTML escaping, self-test table */
window.ST={
 esc:s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),
 fmt(v,u){if(!isFinite(v))return"—";const a=Math.abs(v);const P=[[1e9,"G"],[1e6,"M"],[1e3,"k"],[1,""],[1e-3,"m"],[1e-6,"µ"],[1e-9,"n"]];
  for(const [f,p] of P){if(a>=f*0.9995||f===1e-9){const s=String(parseFloat((v/f).toPrecision(a===0?1:4)));return s+" "+p+u}}return v+" "+u},
 parse(s){s=String(s).trim().replace(/[Ωω]|ohm/gi,"").replace(",",".");if(!s)return null;
  const m=s.match(/^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*([pnuµmkKMG]?)\s*[A-Za-z]*$/);if(!m)return NaN;
  return parseFloat(m[1])*{p:1e-12,n:1e-9,u:1e-6,"µ":1e-6,m:1e-3,"":1,k:1e3,K:1e3,M:1e6,G:1e9}[m[2]]},
 /* rows: [{name, expected, got, unit, tol(relative)}] */
 selfTest(el,rows){let pass=0;const h=rows.map(r=>{const ok=typeof r.expected==="string"?r.expected===r.got:Math.abs(r.got-r.expected)<=Math.abs(r.expected)*(r.tol??1e-3)+(r.abs??0);if(ok)pass++;
  const show=x=>typeof x==="string"?ST.esc(x):ST.esc(Number(x).toPrecision(r.digits??4));
  return `<tr><td data-l="Check">${ST.esc(r.name)}</td><td class="num" data-l="Expected">${show(r.expected)} ${ST.esc(r.unit||"")}</td><td class="num" data-l="This tool">${show(r.got)} ${ST.esc(r.unit||"")}</td><td data-l="Result"><span class="${ok?"pass":"fail"}">${ok?"✓ match":"✗ differs"}</span></td></tr>`}).join("");
  el.innerHTML=`<p class="${pass===rows.length?"pass":"fail"}" style="margin:0 0 10px">${pass} of ${rows.length} checks passed</p><div class="scroll"><table class="stack"><thead><tr><th>Check</th><th class="num">Expected (source)</th><th class="num">This tool</th><th>Result</th></tr></thead><tbody>${h}</tbody></table></div>`}
};
