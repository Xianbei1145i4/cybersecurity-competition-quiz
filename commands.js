"use strict";
// Text-only comparison. This never invokes a shell or interprets a program.
window.CommandPractice = (function(){
  function tokens(raw){
    const parts=[];
    let word="", quote="";
    function end(){ if(word) parts.push(word); word=""; }
    const s=raw.trim().replace(/[“”]/g,'"').replace(/[‘’]/g,"'");
    for(let i=0;i<s.length;i++){
      const c=s[i];
      if(c==="\\" && quote!=="'"){
        if(i+1>=s.length) return null;
        word+=c+s[++i];
      }else if(quote){
        word+=c;
        if(c===quote) quote="";
      }else if(c==="'" || c==='"'){
        word+=c;
        quote=c;
      }else if(c==="\n" || c==="\r") return null;
      else if(/\s/.test(c)) end();
      else if("|&;<>".includes(c)){
        end();
        parts.push(s[i+1]===c?c+s[++i]:c);
      }else word+=c;
    }
    if(quote) return null;
    end();
    return parts;
  }
  // Only merge flags known to be independent switches on these commands.
  const switches={grep:/^-[rinE]+$/,ss:/^-[tulnp]+$/,sort:/^-[nr]+$/};
  function normalize(raw){
    const t=tokens(raw);
    if(!t) return null;
    const out=[];
    let cmd="";
    for(let i=0;i<t.length;i++){
      let w=t[i];
      if(!cmd) cmd=w;
      if(["|","&&",";","||"].includes(w)) cmd="";
      const flags=Object.hasOwn(switches,cmd) && switches[cmd];
      if(flags && flags.test(w)){
        let chars=w.slice(1);
        while(flags.test(t[i+1]||"")) chars+=t[++i].slice(1);
        w="-"+Array.from(new Set(chars)).sort().join("");
      }
      if(cmd==="head" && /^-(n)?\d+$/.test(w)){
        out.push("-n"); w=w.replace(/^-n?/,"");
      }
      if(/^"[^"$\x60]*"$/.test(w) && !/\\[\\"$]/.test(w)){
        const inner=w.slice(1,-1);
        if(!inner.includes("'")) w="'"+inner+"'";
      }
      out.push(w);
    }
    return out;
  }
  function check(raw,drill){
    const input=normalize(raw), target=normalize(drill.answer);
    if(!input) return {ok:false,msg:"请检查引号、换行和转义符是否完整。"};
    if(!input.length) return {ok:false,msg:"请先输入命令。"};
    if(!target || input.length!==target.length || input.some((v,i)=>v!==target[i])){
      const pos=target?.findIndex((v,i)=>v!==input[i]);
      const at=pos>=0 ? pos+1 : (target?.length||0)+1;
      return {ok:false,msg:"与参考写法不一致，请从第 "+at+" 个词或操作符附近核对参数、数值和顺序。其他等价写法可自行对照。"};
    }
    return {ok:true,msg:"✓ 与参考写法匹配，未执行命令。"};
  }
  return {check};
})();
