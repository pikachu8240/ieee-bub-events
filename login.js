(function(){
const API_URL="https://script.google.com/macros/s/AKfycbx8ESENzpmuU-FabmwHLnXx8Qwu3W76n4QvmpziujP3zA1idlC8KG409lsGVzLMOZF52A/exec";
const EVENT_NAME="Let's Embark V";
const $=s=>document.querySelector(s);
const ar=()=>document.documentElement.lang==="ar";
const M={
 en:{hi:"Welcome",sending:"Checking…",bad:"Email or ticket code is wrong. Check both and try again.",locked:"Too many attempts. Try again in 10 minutes.",fail:"Something went wrong. Please try again.",
  role:{Leader:"Team leader",Member:"Team member",Solo:"Individual"},ev:"Event",code:"Ticket",team:"Team",members:"Members",univ:"University",track:"Track",pay:"Payment"},
 ar:{hi:"أهلا",sending:"جاري التحقق…",bad:"الإيميل أو كود التذكرة غلط. راجعهم وجرّب تاني.",locked:"محاولات كتير. جرّب بعد 10 دقايق.",fail:"حصلت مشكلة. جرّب تاني.",
  role:{Leader:"قائد الفريق",Member:"عضو في الفريق",Solo:"فرد"},ev:"الفعالية",code:"التذكرة",team:"الفريق",members:"الأعضاء",univ:"الجامعة",track:"المجال",pay:"الدفع"}
};
const form=$("#loginForm"),msg=$("#loginMsg"),box=$("#ticket");
let last=null;
function show(r){
  last=r;const m=M[ar()?"ar":"en"];
  $("#tWelcome").textContent=m.hi+" "+r.name.split(" ")[0];
  $("#tCode").textContent=r.ticket;
  $("#tEvent").textContent=r.event;
  const qr=qrcode(0,"M");qr.addData(r.ticket);qr.make();
  $("#qr").innerHTML=qr.createSvgTag({cellSize:6,margin:2,scalable:true});
  const rows=[[m.ev,r.event],[m.code,r.ticket],[m.univ,r.university],[m.track,r.track],[m.team,(r.teamName?r.teamName+" — ":"")+(m.role[r.role]||"")]];
  if(r.team&&r.team.length>1)rows.push([m.members,r.team.join("، ")]);
  rows.push([m.pay,r.payment]);
  const dl=$("#tInfo");dl.innerHTML="";
  rows.forEach(([k,v])=>{if(!v)return;const a=document.createElement("dt"),b=document.createElement("dd");a.textContent=k;b.textContent=v;dl.append(a,b)});
  form.hidden=true;box.hidden=false;
}
form.addEventListener("submit",async ev=>{
  ev.preventDefault();const m=M[ar()?"ar":"en"];msg.className="msg";
  if(form.elements.website.value)return;
  const email=form.elements.email.value.trim(),code=form.elements.code.value.trim();
  if(!email||!code){msg.className="msg err";msg.textContent=m.bad;return}
  $("#loginBtn").disabled=true;msg.textContent=m.sending;
  try{
    const r=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action:"login",event:EVENT_NAME,email,code})});
    const j=await r.json();
    if(j.ok){msg.textContent="";sessionStorage.setItem("tk",JSON.stringify(j));show(j)}
    else{msg.className="msg err";msg.textContent=j.error==="locked"?m.locked:m.bad}
  }catch(x){msg.className="msg err";msg.textContent=m.fail}
  $("#loginBtn").disabled=false;
});
$("#logoutBtn").addEventListener("click",()=>{sessionStorage.removeItem("tk");box.hidden=true;form.hidden=false;form.reset();last=null});
document.addEventListener("rendered",()=>{if(last)show(last)});
try{const s=JSON.parse(sessionStorage.getItem("tk")||"null");if(s&&s.ok)show(s)}catch(_){}
})();
