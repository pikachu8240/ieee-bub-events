(function(){
const API_URL="https://script.google.com/macros/s/AKfycbx8ESENzpmuU-FabmwHLnXx8Qwu3W76n4QvmpziujP3zA1idlC8KG409lsGVzLMOZF52A/exec";
const EVENT_NAME="Let's Embark V";
const $=s=>document.querySelector(s);
const ar=()=>document.documentElement.lang==="ar";
const M={
 en:{hi:"Welcome",tk:"Event ticket",ver:"VERIFIED",sub:"Your account for IEEE BUB events.",booked:"Booked",date:"Date",place:"Place",tba:"To be announced",sending:"Checking…",bad:"Email or ticket code is wrong. Check both and try again.",locked:"Too many attempts. Try again in 10 minutes.",fail:"Something went wrong. Please try again.",
  role:{Leader:"Team leader",Member:"Team member",Solo:"Individual"},ev:"Event",code:"Ticket",team:"Team",members:"Members",univ:"University",track:"Track",pay:"Payment"},
 ar:{hi:"أهلا",tk:"تذكرة الفعالية",ver:"VERIFIED",sub:"حسابك في فعاليات IEEE BUB.",booked:"محجوز",date:"التاريخ",place:"المكان",tba:"يُعلن لاحقًا",sending:"جاري التحقق…",bad:"الإيميل أو كود التذكرة غلط. راجعهم وجرّب تاني.",locked:"محاولات كتير. جرّب بعد 10 دقايق.",fail:"حصلت مشكلة. جرّب تاني.",
  role:{Leader:"قائد الفريق",Member:"عضو في الفريق",Solo:"فرد"},ev:"الفعالية",code:"التذكرة",team:"الفريق",members:"الأعضاء",univ:"الجامعة",track:"المجال",pay:"الدفع"}
};
const form=$("#loginForm"),msg=$("#loginMsg");
let last=null,view="home";
function setView(v){view=v;const w=document.querySelector("#portal").closest(".wrap");if(w)w.style.maxWidth=v==="up"?"1100px":"560px";$("#viewUp").hidden=v!=="up";$("#viewPast").hidden=v!=="past";document.querySelector(".pcards").hidden=v!=="home"}
function show(r){
  last=r;const m=M[ar()?"ar":"en"];
  $("#loginHead").hidden=true;form.hidden=true;$("#portal").hidden=false;
  $("#pWelcome").textContent=m.hi+" "+r.name.split(" ")[0];
  $("#pSub").textContent=m.sub;
  $("#upName").textContent=r.event;$("#upState").textContent=m.booked;$("#pastN").textContent="0";
  const esc=v=>String(v==null?"":v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const qr=qrcode(0,"M");qr.addData(r.ticket);qr.make();
  const team=(r.teamName?r.teamName+" · ":"")+(m.role[r.role]||"");
  const f=[[m.date,r.date||m.tba],[m.place,r.venue||m.tba],[m.track,r.track],[m.univ,r.university],[m.team,team]].filter(x=>x[1]);
  $("#tk").innerHTML='<div class="m"><div class="tp"><img class="l" src="assets/ieee-white.png" alt="IEEE Benha Student Branch"><img class="g" src="assets/grow-white.png" alt="Grow Beyond"></div>'+
   '<div class="ch">'+esc(r.kind||"")+(r.kind?" · ":"")+m.tk+'</div><h4>'+esc(r.event)+'</h4><div class="nm">'+esc(r.name)+'</div>'+
   '<div class="gr">'+f.map(x=>'<div><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></div>').join("")+'</div></div>'+
   '<div class="st"><div class="q">'+qr.createSvgTag({cellSize:4,margin:0,scalable:true})+'</div><div class="td">'+esc(r.ticket)+'</div><div class="ok">● '+m.ver+'</div></div>';
  setView(view);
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
    if(j.ok){msg.textContent="";sessionStorage.setItem("tk",JSON.stringify(j));location.reload()}
    else{msg.className="msg err";msg.textContent=j.error==="locked"?m.locked:m.bad}
  }catch(x){msg.className="msg err";msg.textContent=m.fail}
  $("#loginBtn").disabled=false;
});
$("#goUp").addEventListener("click",()=>setView("up"));$("#goPast").addEventListener("click",()=>setView("past"));$("#back1").addEventListener("click",()=>setView("home"));$("#back2").addEventListener("click",()=>setView("home"));
document.addEventListener("rendered",()=>{if(last)show(last)});
try{const s=JSON.parse(sessionStorage.getItem("tk")||"null");if(s&&s.ok)show(s)}catch(_){}
})();
