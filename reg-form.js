// Paste the Apps Script Web App URL (ends with /exec) here after deploying apps-script/Code.gs
const API_URL="https://script.google.com/macros/s/AKfycbx8ESENzpmuU-FabmwHLnXx8Qwu3W76n4QvmpziujP3zA1idlC8KG409lsGVzLMOZF52A/exec";
const FEE=Number(new URLSearchParams(location.search).get("fee"))||0; // 0 = free event. Preview: register.html?fee=150
const PAY_INFO={"InstaPay":"IPA / phone: to be announced","Vodafone Cash":"Number: to be announced","Cash at venue":""};
const EVENT_NAME="Let's Embark 5"; // must match a name in ALLOWED_EVENTS in apps-script/Code.gs (one sheet tab per event)
const M={
 en:{req:"Please fill in this field.",id:"National ID must be exactly 14 digits.",phone:"Enter a valid Egyptian mobile number (11 digits).",email:"Enter a valid email.",name:"Enter your full name.",consent:"Please accept to continue.",
  pay:"Choose a payment method.",ref:"Enter the transaction number.",rcpt:"Attach a screenshot of the receipt.",big:"Receipt must be an image.",sending:"Sending…",ok:"You're registered! We'll contact you soon.",dup:"This national ID is already registered.",fail:"Something went wrong. Please try again.",nourl:"Registration isn't open yet."},
 ar:{req:"من فضلك املا الحقل ده.",id:"الرقم القومي لازم يكون 14 رقم بالظبط.",phone:"اكتب رقم موبايل مصري صحيح (11 رقم).",email:"اكتب بريد إلكتروني صحيح.",name:"اكتب اسمك بالكامل.",consent:"لازم توافق علشان تكمل.",
  pay:"اختار طريقة الدفع.",ref:"اكتب رقم العملية.",rcpt:"ارفق صورة الإيصال.",big:"الإيصال لازم يكون صورة.",sending:"جاري الإرسال…",ok:"اتسجلت بنجاح! هنتواصل معاك قريب.",dup:"الرقم القومي ده متسجل قبل كده.",fail:"حصلت مشكلة. جرّب تاني.",nourl:"التسجيل لسه مفتحش."}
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
  if(FEE>0){
    if(!d.payMethod)e.payMethod=m.pay;
    else if(d.payMethod!=="Cash at venue"){
      if((d.payRef||"").trim().length<4)e.payRef=m.ref;
      else if(!form.receipt.files[0])e.receipt=m.rcpt;
      else if(!/^image\//.test(form.receipt.files[0].type))e.receipt=m.big;
    }
  }
  if(!form.consent.checked)e.consent=m.consent;
  return e;
}
form.addEventListener("submit",async ev=>{
  ev.preventDefault();msg.className="msg";msg.textContent="";
  form.querySelectorAll(".bad").forEach(x=>x.classList.remove("bad"));
  const d=Object.fromEntries(new FormData(form));
  ["nationalId","phone"].forEach(k=>d[k]=toEn(String(d[k]||"")).replace(/\D/g,""));
  d.name=(d.name||"").trim();d.email=(d.email||"").trim().toLowerCase();
  if(FEE>0){d.payRef=(d.payRef||"").trim();delete d.receipt}
  const err=check(d),keys=Object.keys(err);
  if(keys.length){keys.forEach(k=>form.elements[k]&&form.elements[k].classList.add("bad"));msg.className="msg err";msg.textContent=err[keys[0]];(form.elements[keys[0]]||form).focus();return}
  if(d.website)return; // honeypot
  if(!API_URL){msg.className="msg err";msg.textContent=L().nourl;return}
  btn.disabled=true;msg.textContent=L().sending;
  try{
    let receiptData="";
    if(FEE>0&&d.payMethod!=="Cash at venue")receiptData=await shrink(form.receipt.files[0]);
    const r=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({...d,receiptData,event:EVENT_NAME,lang:document.documentElement.lang})});
    const j=await r.json();
    if(j.ok){msg.className="msg ok";msg.textContent=L().ok;form.reset()}
    else if(j.error==="payment"){msg.className="msg err";msg.textContent=L().pay}
    else if(j.error==="duplicate"){msg.className="msg err";msg.textContent=L().dup;form.elements.nationalId.classList.add("bad")}
    else throw new Error(j.error)
  }catch(x){msg.className="msg err";msg.textContent=L().fail}
  btn.disabled=false;
});

/* Custom dropdowns: rounded glass menus that follow the site design (native menus can't be styled) */
(function(){
  const sels=[...document.querySelectorAll("form .fld select")];
  const ui=sels.map(sel=>{
    const btn=document.createElement("div");btn.className="cs-btn";btn.tabIndex=0;btn.setAttribute("role","combobox");
    const menu=document.createElement("div");menu.className="cs-menu";
    sel.after(btn);btn.after(menu);sel.style.display="none";
    const many=sel.options.length>14;
    let search=null;
    if(many){search=document.createElement("input");search.type="text";search.className="cs-search";search.autocomplete="off";menu.appendChild(search)}
    const list=document.createElement("div");list.className="cs-list";menu.appendChild(list);
    function build(){
      list.innerHTML="";
      const lang=document.documentElement.lang;
      if(search)search.placeholder=lang==="ar"?"ابحث…":"Search…";
      [...sel.children].forEach(ch=>{
        if(ch.tagName==="OPTGROUP"){const g=document.createElement("div");g.className="cs-group";g.textContent=ch.label;list.appendChild(g);[...ch.children].forEach(o=>add(o))}
        else add(ch);
      });
      sync();
    }
    function add(o){
      if(!o.value)return;
      const d=document.createElement("div");d.className="cs-item";d.setAttribute("role","option");d.dataset.v=o.value;d.textContent=o.textContent;
      if(o.value===sel.value)d.classList.add("sel");
      d.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();sel.value=o.value;sel.classList.remove("bad");close();sync();sel.dispatchEvent(new Event("change",{bubbles:true}))});
      list.appendChild(d);
    }
    function sync(){
      const o=sel.options[sel.selectedIndex];
      btn.textContent=o&&o.value?o.textContent:sel.options[0].textContent;
      btn.classList.toggle("ph",!(o&&o.value));
      list.querySelectorAll(".cs-item").forEach(i=>i.classList.toggle("sel",i.dataset.v===sel.value));
    }
    function open(){closeAll();menu.classList.add("open");btn.setAttribute("aria-expanded","true");
      const rect=btn.getBoundingClientRect();menu.classList.toggle("up",window.innerHeight-rect.bottom<300&&rect.top>window.innerHeight-rect.bottom);
      if(search){search.value="";filter("");setTimeout(()=>search.focus({preventScroll:true}),0)}
      const s=list.querySelector(".sel");if(s)s.scrollIntoView({block:"center"})}
    function close(){menu.classList.remove("open");btn.setAttribute("aria-expanded","false")}
    function filter(q){q=q.trim().toLowerCase();let g=null,any=false;
      [...list.children].forEach(c=>{if(c.classList.contains("cs-group")){g=c;c.style.display="none";c._n=0}else{const m=!q||c.textContent.toLowerCase().includes(q);c.style.display=m?"":"none";if(m&&g){g.style.display="";any=true}}})}
    btn.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();menu.classList.contains("open")?close():open()});
    btn.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "||e.key==="ArrowDown"){e.preventDefault();open()}if(e.key==="Escape")close()});
    menu.addEventListener("click",e=>{e.preventDefault();e.stopPropagation()});
    if(search){search.addEventListener("input",()=>filter(search.value));search.addEventListener("keydown",e=>{if(e.key==="Escape"){close();btn.focus()}})}
    form.addEventListener("reset",()=>setTimeout(sync,0));
    build();
    return {build,close};
  });
  function closeAll(){ui.forEach(u=>u.close())}
  document.addEventListener("click",closeAll);
  document.addEventListener("rendered",()=>ui.forEach(u=>u.build()));
})();

/* Payment section: only for events with a fee */
(function(){
  const box=document.getElementById("payBox");if(!box||FEE<=0)return;
  box.hidden=false;
  const info=document.getElementById("payInfo"),proof=document.getElementById("payProof"),sel=form.elements.payMethod;
  function upd(){
    const ar=document.documentElement.lang==="ar";
    document.getElementById("payFee").textContent=(ar?"رسوم التسجيل: ":"Registration fee: ")+FEE+(ar?" جنيه":" EGP");
    const m=sel.value;
    info.textContent=m&&m!=="Cash at venue"?(ar?"حوّل ":"Transfer ")+FEE+(ar?" جنيه على ":" EGP to ")+PAY_INFO[m]+(ar?"، وبعدها ارفق الإيصال.":", then attach the receipt."):(m==="Cash at venue"?(ar?"هتدفع في المكان يوم الفعالية.":"You will pay at the venue."):"");
    proof.hidden=!(m&&m!=="Cash at venue");
  }
  sel.addEventListener("change",upd);document.addEventListener("rendered",upd);upd();
})();
function shrink(file){return new Promise((res,rej)=>{
  const fr=new FileReader();fr.onerror=rej;
  fr.onload=()=>{const img=new Image();img.onerror=rej;img.onload=()=>{
    const s=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement("canvas");
    c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    let q=.78,out=c.toDataURL("image/jpeg",q);while(out.length>900000&&q>.3){q-=.12;out=c.toDataURL("image/jpeg",q)}
    res(out.split(",")[1])};img.src=fr.result};
  fr.readAsDataURL(file)})}
