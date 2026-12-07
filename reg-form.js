// Paste the Apps Script Web App URL (ends with /exec) here after deploying apps-script/Code.gs
const API_URL="https://script.google.com/macros/s/AKfycbx8ESENzpmuU-FabmwHLnXx8Qwu3W76n4QvmpziujP3zA1idlC8KG409lsGVzLMOZF52A/exec";
const EVENT_NAME="Let's Embark V"; // must match a name in ALLOWED_EVENTS in apps-script/Code.gs (one sheet tab per event)
const M={
 en:{req:"Please fill in this field.",id:"National ID must be exactly 14 digits.",phone:"Enter a valid Egyptian mobile number (11 digits).",email:"Enter a valid email.",name:"Enter your full name.",consent:"Please accept to continue.",
  sending:"Sending…",ok:"You're registered! We'll contact you soon.",dup:"This national ID is already registered.",fail:"Something went wrong. Please try again.",nourl:"Registration isn't open yet."},
 ar:{req:"من فضلك املا الحقل ده.",id:"الرقم القومي لازم يكون 14 رقم بالظبط.",phone:"اكتب رقم موبايل مصري صحيح (11 رقم).",email:"اكتب بريد إلكتروني صحيح.",name:"اكتب اسمك بالكامل.",consent:"لازم توافق علشان تكمل.",
  sending:"جاري الإرسال…",ok:"اتسجلت بنجاح! هنتواصل معاك قريب.",dup:"الرقم القومي ده متسجل قبل كده.",fail:"حصلت مشكلة. جرّب تاني.",nourl:"التسجيل لسه مفتحش."}
};
const form=document.getElementById("regForm"),msg=document.getElementById("formMsg"),btn=document.getElementById("sendBtn");
const L=()=>M[document.documentElement.lang==="ar"?"ar":"en"];
const toEn=s=>s.replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));
function check(d){
  const m=L(),e={};
  Object.entries({name:"name",university:"university",faculty:"faculty",level:"level",track:"track",role:"role",team:"team",member:"member"}).forEach(([k])=>{if(!d[k])e[k]=m.req});
  if(d.name&&d.name.trim().split(/\s+/).length<2)e.name=m.name;
  if(!/^[23]\d{13}$/.test(d.nationalId))e.nationalId=m.id;
  if(!/^01[0125]\d{8}$/.test(d.phone))e.phone=m.phone;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email))e.email=m.email;
  if(!form.consent.checked)e.consent=m.consent;
  return e;
}
form.addEventListener("submit",async ev=>{
  ev.preventDefault();msg.className="msg";msg.textContent="";
  form.querySelectorAll(".bad").forEach(x=>x.classList.remove("bad"));
  const d=Object.fromEntries(new FormData(form));
  ["nationalId","phone"].forEach(k=>d[k]=toEn(String(d[k]||"")).replace(/\D/g,""));
  d.name=(d.name||"").trim();d.email=(d.email||"").trim().toLowerCase();
  const err=check(d),keys=Object.keys(err);
  if(keys.length){keys.forEach(k=>form.elements[k]&&form.elements[k].classList.add("bad"));msg.className="msg err";msg.textContent=err[keys[0]];(form.elements[keys[0]]||form).focus();return}
  if(d.website)return; // honeypot
  if(!API_URL){msg.className="msg err";msg.textContent=L().nourl;return}
  btn.disabled=true;msg.textContent=L().sending;
  try{
    const r=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({...d,event:EVENT_NAME,lang:document.documentElement.lang})});
    const j=await r.json();
    if(j.ok){msg.className="msg ok";msg.textContent=L().ok;form.reset()}
    else if(j.error==="duplicate"){msg.className="msg err";msg.textContent=L().dup;form.elements.nationalId.classList.add("bad")}
    else throw new Error(j.error)
  }catch(x){msg.className="msg err";msg.textContent=L().fail}
  btn.disabled=false;
});
