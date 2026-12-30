(function(root) {
  "use strict";
  const {pair,verify,example}=root.AddressDesk;

  // Two columns separated by a tab, one row per invoice. Retain whitespace.
  function review(text) {
    if (typeof text !== "string" || !text.length) throw Error("Paste two columns or try the example.");
    if (text.length > 20000) throw Error("Too much text. Check up to 50 rows at once.");
    const lines=text.replace(/\r\n/g,"\n").replace(/\n$/,"").split("\n");
    if (lines.length>50) throw Error("Check up to 50 rows at once.");
    const rows=lines.map(line=>{
      const columns=line.split("\t");
      if (columns.length!==2) return {type:"columns"};
      const [source,to]=columns;
      return {source,to,type:pair(source,to)};
    });
    return rows.map(({source,to,type},i)=>{
      const repeated=[],other=[],swap=[];
      if (verify(to)) {
        rows.forEach((r,j)=>{
          if (i===j) return;
          if (r.to===to) repeated.push(j+1);
          if (r.source===to && source!==to) {
            other.push(j+1);
            if (r.to===source && verify(source)) swap.push(j+1);
          }
        });
      }
      return {row:i+1,type,repeated,other,swap,review:type!=="match" || repeated.length>0};
    });
  }
  function sample(){
    const a=example(0), b=example(1);
    return review(a+"\t"+b+"\n"+b+"\t"+a);
  }
  if(typeof module==="object" && module.exports) {module.exports={review,sample};return;}
  const $=id=>document.getElementById(id);
  function reset(){
    $("list").value="";
    hide();
  }
  function hide(){
    $("swap").disabled=Boolean($("list").value);
    $("rows").replaceChildren();
    $("tally").textContent="";
  }
  const descriptions={
    match:"Same text and format passes.",
    different:"Both pass, but the destination changed.",
    invalid:"Format failed. Check both complete values and whitespace.",
    columns:"Expected exactly two columns separated by a tab.",
    wallet:"Public wallet format. Confirm the requested route."
  };
  function render(demo){
    hide();
    let results;
    try {results=demo?sample():review($("list").value);}
    catch(e){$("tally").textContent=e.message;return;}
    const count=results.filter(item=>item.review).length;
    $("tally").textContent=(demo?"Example · ":"")+count+" of "+results.length+" rows need review";
    for(const result of results){
      const item=document.createElement("li");
      const notes=[descriptions[result.type]];
      if(result.swap.length)notes.push("Swapped with row "+result.swap.join(", ")+".");
      else if(result.other.length)notes.push("Matches the reference on row "+result.other.join(", ")+".");
      if(result.repeated.length)notes.push("Destination repeated on row "+result.repeated.join(", ")+".");
      item.textContent=notes.join(" ");
      item.classList.toggle("red",result.review);
      $("rows").append(item);
    }
  }
  function openList() {
    $("group").open=true;
    $("group").scrollIntoView({block:"start"});
  }
  // A visitor may follow the fragment before this script finishes downloading.
  $("jump").onclick=openList;
  if (location.hash==="#group") openList();
  addEventListener("hashchange",()=>{if(location.hash==="#group")openList();});
  $("list").oninput=hide;
  $("audit").onclick=()=>render(false);
  $("swap").onclick=()=>{reset();render(true);};
  $("erase").onclick=()=>{reset();$("list").focus();};
  $("group").addEventListener("toggle",()=>{if(!$("group").open)reset();});
  for(const id of ["compare","practice"])$(id).addEventListener("click",reset);
  addEventListener("pageshow",reset);
  addEventListener("pagehide",reset);
  $("group").removeAttribute("inert");
})(globalThis);
