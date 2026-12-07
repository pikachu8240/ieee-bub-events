// Apps Script Web App URL (ends with /exec)
const API_URL="https://script.google.com/macros/s/AKfycbx8ESENzpmuU-FabmwHLnXx8Qwu3W76n4QvmpziujP3zA1idlC8KG409lsGVzLMOZF52A/exec";
const EVENT_NAME="Let's Embark V"; // must match a name in EVENTS in apps-script/Code.gs (one sheet tab per event)
const FEE=Number(new URLSearchParams(location.search).get("fee"))||100; // per person, EGP. Must match EVENTS fee in apps-script/Code.gs (the server uses its own value)
const MAX_TEAM=5; // must match MAX_TEAM in apps-script/Code.gs
const PAY_INFO={"InstaPay":"IPA / phone: to be announced","Vodafone Cash":"Number: to be announced"};

const M={
 en:{req:"Please fill in this field.",id:"Enter a valid 14-digit Egyptian national ID.",phone:"Phone must be 11 digits and start with 010, 011, 012 or 015.",email:"Enter a valid email like name@example.com.",name:"Enter the full name in letters only (at least two names).",facOther:"Enter the faculty name.",consent:"Please accept to continue.",
  teamName:"Enter your team name.",size:"Choose the team size.",dupIn:"This national ID is repeated in the form.",
  pay:"Choose a payment method.",ref:"Enter the reference number exactly as shown (6-30 letters/digits, no spaces).",rcpt:"Attach a screenshot of the receipt.",big:"Receipt must be an image.",
  sending:"Sending…",tk:"Your ticket code(s), save them to log in with your email:",ok:"You're registered! We'll contact you soon.",dup:"This national ID is already registered:",fail:"Something went wrong. Please try again.",nourl:"Registration isn't open yet.",
  cont:"Continue",submit:"Submit registration",step:"Step",of:"of",s_details:"Your details",s_team:"Team members",s_pay:"Payment",
  fee:"Fee per person:",total:"Total",egp:"EGP",member:"Member",pinfoT:"Transfer",pinfoTo:"to",pinfoThen:", then attach the receipt.",cash:"You will pay at the venue."},
 ar:{req:"من فضلك املا الحقل ده.",id:"اكتب رقم قومي مصري صحيح من 14 رقم.",phone:"الموبايل لازم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.",email:"اكتب بريد إلكتروني صحيح زي name@example.com.",name:"اكتب الاسم بالكامل بحروف فقط (اسمين على الأقل).",facOther:"اكتب اسم الكلية.",consent:"لازم توافق علشان تكمل.",
  teamName:"اكتب اسم الفريق.",size:"اختار عدد أفراد الفريق.",dupIn:"الرقم القومي ده مكرر في الفورم.",
  pay:"اختار طريقة الدفع.",ref:"اكتب رقم المرجع زي ما هو ظاهر (من 6 لـ 30 حرف أو رقم من غير مسافات).",rcpt:"ارفق صورة الإيصال.",big:"الإيصال لازم يكون صورة.",
  sending:"جاري الإرسال…",tk:"كود التذكرة (احفظه عشان تدخل بيه بالإيميل):",ok:"اتسجلت بنجاح! هنتواصل معاك قريب.",dup:"الرقم القومي ده متسجل قبل كده:",fail:"حصلت مشكلة. جرّب تاني.",nourl:"التسجيل لسه مفتحش.",
  cont:"متابعة",submit:"إرسال التسجيل",step:"الخطوة",of:"من",s_details:"بياناتك",s_team:"أعضاء الفريق",s_pay:"الدفع",
  fee:"الرسوم للفرد:",total:"الإجمالي",egp:"جنيه",member:"العضو",pinfoT:"حوّل",pinfoTo:"على",pinfoThen:"، وبعدها ارفق الإيصال.",cash:"هتدفع في المكان يوم الفعالية."}
};
const form=document.getElementById("regForm"),msg=document.getElementById("formMsg"),nextBtn=document.getElementById("nextBtn"),backBtn=document.getElementById("backBtn");
const L=()=>M[document.documentElement.lang==="ar"?"ar":"en"];
const toEn=s=>String(s||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const $=(s,r=document)=>r.querySelector(s);
const haveTeam=()=>form.elements.team.value==="I have a team";
const teamSize=()=>haveTeam()?Number(form.elements.teamSize.value)||0:1;
const stepList=()=>{const s=["details"];if(haveTeam())s.push("team");if(FEE>0)s.push("pay");return s};
let idx=0;

/* ---------- validation helpers ---------- */
const GOV=new Set([1,2,3,4,11,12,13,14,15,16,17,18,19,21,22,23,24,25,26,27,28,29,31,32,33,34,35,88]);
function validNID(s){
  if(!/^[23]\d{13}$/.test(s))return false;
  const y=(s[0]==="2"?1900:2000)+Number(s.slice(1,3)),mo=Number(s.slice(3,5)),da=Number(s.slice(5,7));
  const dt=new Date(y,mo-1,da);
  if(dt.getFullYear()!==y||dt.getMonth()!==mo-1||dt.getDate()!==da)return false;
  const now=new Date().getFullYear();if(y<1940||y>now-14)return false;
  return GOV.has(Number(s.slice(7,9)));
}
function validName(n){
  const w=n.trim().split(/\s+/);
  return w.length>=2&&/^[\p{L}][\p{L}\s'.\-]*$/u.test(n.trim())&&w.every(x=>x.replace(/[^\p{L}]/gu,"").length>=2&&!/^(\p{L})\1+$/u.test(x));
}
/* ---------- faculties (searchable list that follows the chosen university) ---------- */
const FAC=[["Engineering","الهندسة"],["Medicine","الطب البشري"],["Dentistry","طب الأسنان"],["Pharmacy","الصيدلة"],["Veterinary Medicine","الطب البيطري"],["Nursing","التمريض"],["Applied Medical Sciences","العلوم الطبية التطبيقية"],["Physical Therapy","العلاج الطبيعي"],["Science","العلوم"],["Computers and Information","الحاسبات والمعلومات"],["Computers and Artificial Intelligence","الحاسبات والذكاء الاصطناعي"],["Agriculture","الزراعة"],["Commerce","التجارة"],["Business Administration","إدارة الأعمال"],["Economics and Political Science","الاقتصاد والعلوم السياسية"],["Law","الحقوق"],["Arts","الآداب"],["Languages and Translation (Al-Alsun)","الألسن"],["Education","التربية"],["Specific Education","التربية النوعية"],["Early Childhood Education","التربية للطفولة المبكرة"],["Physical Education","التربية الرياضية"],["Fine Arts","الفنون الجميلة"],["Applied Arts","الفنون التطبيقية"],["Mass Communication","الإعلام"],["Tourism and Hotels","السياحة والفنادق"],["Archaeology","الآثار"],["Social Work","الخدمة الاجتماعية"],["Dar Al-Ulum","دار العلوم"],["Urban and Regional Planning","التخطيط العمراني"],["Industrial Education","التعليم الصناعي"],["Technology and Development","التكنولوجيا والتنمية"],["Petroleum and Mining Engineering","هندسة البترول والتعدين"],["Other","أخرى"]];
const FAC_BENHA=[["Engineering - Shoubra","الهندسة بشبرا"],["Engineering - Benha","الهندسة ببنها"],["Medicine","الطب البشري"],["Veterinary Medicine (Moshtohor)","الطب البيطري (مشتهر)"],["Agriculture (Moshtohor)","الزراعة (مشتهر)"],["Science","العلوم"],["Computers and Artificial Intelligence","الحاسبات والذكاء الاصطناعي"],["Arts","الآداب"],["Commerce","التجارة"],["Law","الحقوق"],["Education","التربية"],["Specific Education","التربية النوعية"],["Nursing","التمريض"],["Applied Medical Sciences","العلوم الطبية التطبيقية"],["Physical Education","التربية الرياضية"],["Fine Arts","الفنون الجميلة"],["Applied Arts","الفنون التطبيقية"],["Other","أخرى"]];
const FAC_AZHAR=[["Medicine (Boys)","الطب (بنين)"],["Medicine (Girls)","الطب (بنات)"],["Engineering","الهندسة"],["Science","العلوم"],["Pharmacy","الصيدلة"],["Dentistry","طب الأسنان"],["Agriculture","الزراعة"],["Commerce","التجارة"],["Sharia and Law","الشريعة والقانون"],["Usul Al-Din","أصول الدين"],["Arabic Language","اللغة العربية"],["Islamic and Arabic Studies","الدراسات الإسلامية والعربية"],["Education","التربية"],["Languages and Translation","اللغات والترجمة"],["Nursing","التمريض"],["Other","أخرى"]];
function facFor(u){return u==="Benha University"?FAC_BENHA:u==="Al-Azhar University"?FAC_AZHAR:FAC}
function setFaculties(univSel,facSel){
  const keep=facSel.value;
  facSel.innerHTML='<option value="" data-ar="اختار الكلية">Select faculty</option>'+facFor(univSel.value).map(([e,a])=>`<option value="${e.replace(/&/g,"&amp;")}" data-ar="${a}">${e}</option>`).join("");
  facSel.value=[...facSel.options].some(o=>o.value===keep)?keep:"";
  const ui2=ui.find(u=>u.sel===facSel);
  if(typeof render==="function")render();else if(ui2)ui2.build();
}
function facOtherToggle(facSel,oth){oth.hidden=facSel.value!=="Other";if(oth.hidden){const i=oth.querySelector("input");if(i)i.value=""}}
const bad=el=>{if(el)el.classList.add("bad")};
function person(get){ // returns {v, e:[[el,msg]]}
  const m=L(),e=[],v={};
  ["name","nationalId","phone","email","university","faculty"].forEach(k=>{const el=get(k);v[k]=(el.value||"").trim();if(k==="nationalId"||k==="phone")v[k]=toEn(v[k]).replace(/\D/g,"");if(k==="email")v[k]=v[k].toLowerCase()});
  v.name=v.name.replace(/\s+/g," ");
  if(!validName(v.name))e.push([get("name"),m.name]);
  if(!validNID(v.nationalId))e.push([get("nationalId"),m.id]);
  if(!/^01[0125]\d{8}$/.test(v.phone))e.push([get("phone"),m.phone]);
  if(!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(v.email))e.push([get("email"),m.email]);
  if(!v.university)e.push([get("university"),m.req]);
  if(!v.faculty)e.push([get("faculty"),m.req]);
  else if(v.faculty==="Other"){
    const o=(get("facultyOther").value||"").trim();
    if(o.replace(/[^\p{L}]/gu,"").length<3)e.push([get("facultyOther"),m.facOther]);else v.faculty=o;
  }
  return {v,e};
}
const leaderGet=k=>form.elements[k];
const memberEls=()=>[...document.querySelectorAll("#members .member")];
const memberGet=blk=>k=>blk.querySelector('[data-k="'+k+'"]');

function validate(step){
  const m=L(),errs=[];
  clearErrs();
  if(step==="details"){
    const p=person(leaderGet);errs.push(...p.e);
    ["level","track","role","member","team"].forEach(k=>{if(!form.elements[k].value)errs.push([form.elements[k],m.req])});
    if(haveTeam()){
      if(!form.elements.teamName.value.trim())errs.push([form.elements.teamName,m.teamName]);
      if(!form.elements.teamSize.value)errs.push([form.elements.teamSize,m.size]);
    }
  }
  if(step==="team"){
    const ids=[toEn(form.elements.nationalId.value).replace(/\D/g,"")];
    memberEls().forEach(b=>{
      const p=person(memberGet(b));errs.push(...p.e);
      if(ids.includes(p.v.nationalId))errs.push([memberGet(b)("nationalId"),m.dupIn]);
      ids.push(p.v.nationalId);
    });
  }
  if(step==="pay"){
    const pm=form.elements.payMethod.value;
    if(!pm)errs.push([form.elements.payMethod,m.pay]);
    else if(pm!=="Cash at venue"){
      if(!/^[A-Za-z0-9]{6,30}$/.test((form.elements.payRef.value||"").replace(/\s+/g,"")))errs.push([form.elements.payRef,m.ref]);
      else if(!form.elements.receipt.files[0])errs.push([form.elements.receipt,m.rcpt]);
      else if(!/^image\//.test(form.elements.receipt.files[0].type))errs.push([form.elements.receipt,m.big]);
    }
  }
  if(step===stepList().slice(-1)[0]&&!form.elements.consent.checked)errs.push([form.elements.consent,m.consent]);
  return errs;
}
function clearErrs(){document.querySelectorAll(".ferr").forEach(x=>x.remove());document.querySelectorAll(".bad").forEach(x=>x.classList.remove("bad"))}
function showErrors(errs){
  errs.forEach(([el,t])=>{
    bad(el);
    const host=el.closest(".fld")||el.closest(".chk")||el.parentElement;
    if(host&&!host.querySelector(".ferr")){const s=document.createElement("small");s.className="ferr";s.textContent=t;host.appendChild(s)}
  });
  msg.className="msg err";msg.textContent=errs.length>1?(document.documentElement.lang==="ar"?"في "+errs.length+" حقول محتاجة تصحيح.":errs.length+" fields need your attention."):errs[0][1];
  const f=errs[0][0];if(f&&f.scrollIntoView)f.scrollIntoView({block:"center",behavior:"smooth"});
  if(f&&f.focus)setTimeout(()=>f.focus({preventScroll:true}),250);
}

/* ---------- steps UI ---------- */
function buildMembers(){
  const need=Math.max(0,teamSize()-1),box=$("#members"),cur=memberEls();
  while(cur.length>need){cur.pop().remove()}
  while(memberEls().length<need){
    const n=document.getElementById("memberTpl").content.cloneNode(true);
    n.querySelector(".mnum").textContent=memberEls().length+2;
    box.appendChild(n);
    const blk=box.lastElementChild;
    blk.querySelectorAll("select").forEach(enhance);
    wireFaculty(blk.querySelector('[data-k="university"]'),blk.querySelector('[data-k="faculty"]'),blk.querySelector("[data-fo]"));
  }
  if(typeof render==="function")render();
}
function payTotals(){
  const t=L(),n=teamSize();
  $("#payFee").textContent=t.fee+" "+FEE+" "+t.egp+(n>1?" × "+n+" = "+t.total+": "+(FEE*n)+" "+t.egp:"");
  const m=form.elements.payMethod.value;
  $("#payInfo").textContent=m&&m!=="Cash at venue"?t.pinfoT+" "+(FEE*n)+" "+t.egp+" "+t.pinfoTo+" "+PAY_INFO[m]+t.pinfoThen:(m==="Cash at venue"?t.cash:"");
  $("#payProof").hidden=!(m&&m!=="Cash at venue");$("#refHelp").hidden=$("#payProof").hidden;
}
function paint(){
  const list=stepList(),cur=list[Math.min(idx,list.length-1)],t=L();
  document.querySelectorAll(".step").forEach(s=>s.hidden=s.dataset.step!==cur);
  $("#steps").innerHTML=list.map((s,i)=>`<span class="pill${i===idx?" on":""}${i<idx?" done":""}"><b>${i+1}</b> ${t["s_"+s]}</span>`).join("");
  const last=idx>=list.length-1;
  nextBtn.textContent=last?t.submit:t.cont;
  $("#consentRow").hidden=!last;
  backBtn.hidden=idx===0;
  backBtn.textContent=document.documentElement.lang==="ar"?"رجوع":"Back";
  if(cur==="pay")payTotals();
}
document.addEventListener("rendered",paint);
form.elements.team.addEventListener("change",()=>{$("#teamFields").hidden=!haveTeam();paint()});
form.elements.payMethod.addEventListener("change",payTotals);
backBtn.addEventListener("click",()=>{if(idx>0){idx--;msg.textContent="";paint();window.scrollTo({top:0,behavior:"smooth"})}});

form.addEventListener("submit",async ev=>{
  ev.preventDefault();msg.className="msg";msg.textContent="";
  const list=stepList(),cur=list[idx],errs=validate(cur);
  if(errs.length)return showErrors(errs);
  if(idx<list.length-1){
    idx++;
    if(list[idx]==="team")buildMembers();
    paint();window.scrollTo({top:0,behavior:"smooth"});return;
  }
  await send();
});

async function send(){
  if(form.elements.website.value)return; // honeypot
  if(!API_URL){msg.className="msg err";msg.textContent=L().nourl;return}
  const lead=person(leaderGet).v;
  const d={...lead,level:form.elements.level.value,track:form.elements.track.value,role:form.elements.role.value,member:form.elements.member.value,team:form.elements.team.value,
    teamName:haveTeam()?form.elements.teamName.value.trim():"",teamSize:teamSize(),lang:document.documentElement.lang,event:EVENT_NAME};
  d.members=haveTeam()?memberEls().map(b=>person(memberGet(b)).v):[];
  if(FEE>0){d.payMethod=form.elements.payMethod.value;d.payRef=(form.elements.payRef.value||"").replace(/\s+/g,"")}
  nextBtn.disabled=true;msg.textContent=L().sending;
  try{
    if(FEE>0&&d.payMethod!=="Cash at venue")d.receiptData=await shrink(form.elements.receipt.files[0]);
    const r=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(d)});
    const j=await r.json();
    if(j.ok){msg.className="msg ok";msg.textContent=L().ok+(j.tickets?" "+L().tk+" "+j.tickets.map((c,i)=>(i?(d.members[i-1].name+": "):"")+c).join(" · "):"");form.reset();document.querySelectorAll("#members .member").forEach(b=>b.remove());$("#teamFields").hidden=true;form.querySelectorAll("select").forEach(s=>s.dispatchEvent(new Event("change")));document.dispatchEvent(new Event("rendered"));idx=0;paint()}
    else if(j.error==="duplicate"){msg.className="msg err";msg.textContent=L().dup+" "+(j.id||"")}
    else if(j.error==="payment"){msg.className="msg err";msg.textContent=L().pay}
    else throw new Error(j.error);
  }catch(x){msg.className="msg err";msg.textContent=L().fail}
  nextBtn.disabled=false;
}

/* ---------- receipt image shrink ---------- */
function shrink(file){return new Promise((res,rej)=>{
  const fr=new FileReader();fr.onerror=rej;
  fr.onload=()=>{const img=new Image();img.onerror=rej;img.onload=()=>{
    const s=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement("canvas");
    c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    let q=.78,out=c.toDataURL("image/jpeg",q);while(out.length>900000&&q>.3){q-=.12;out=c.toDataURL("image/jpeg",q)}
    res(out.split(",")[1])};img.src=fr.result};
  fr.readAsDataURL(file)})}

/* ---------- custom dropdowns (rounded glass menus) ---------- */
const ui=[];
function closeAll(){ui.forEach(u=>u.close())}
function enhance(sel){
  const btn=document.createElement("div");btn.className="cs-btn";btn.tabIndex=0;btn.setAttribute("role","combobox");
  const menu=document.createElement("div");menu.className="cs-menu";
  sel.after(btn);btn.after(menu);sel.style.display="none";
  const many=sel.options.length>14;
  let search=null;
  if(many){search=document.createElement("input");search.type="text";search.className="cs-search";search.autocomplete="off";menu.appendChild(search)}
  const list=document.createElement("div");list.className="cs-list";menu.appendChild(list);
  function build(){
    list.innerHTML="";
    if(search)search.placeholder=document.documentElement.lang==="ar"?"ابحث…":"Search…";
    [...sel.children].forEach(ch=>{
      if(ch.tagName==="OPTGROUP"){const g=document.createElement("div");g.className="cs-group";g.textContent=ch.label;list.appendChild(g);[...ch.children].forEach(add)}
      else add(ch);
    });
    sync();
  }
  function add(o){
    if(!o.value)return;
    const d=document.createElement("div");d.className="cs-item";d.setAttribute("role","option");d.dataset.v=o.value;d.textContent=o.textContent;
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
  function filter(q){q=q.trim().toLowerCase();let g=null;
    [...list.children].forEach(c=>{if(c.classList.contains("cs-group")){g=c;c.style.display="none"}else{const m=!q||c.textContent.toLowerCase().includes(q);c.style.display=m?"":"none";if(m&&g)g.style.display=""}})}
  btn.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();menu.classList.contains("open")?close():open()});
  btn.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "||e.key==="ArrowDown"){e.preventDefault();open()}if(e.key==="Escape")close()});
  menu.addEventListener("click",e=>{e.preventDefault();e.stopPropagation()});
  if(search){search.addEventListener("input",()=>filter(search.value));search.addEventListener("keydown",e=>{if(e.key==="Escape"){close();btn.focus()}})}
  form.addEventListener("reset",()=>setTimeout(sync,0));
  sel.addEventListener("change",sync);
  build();
  ui.push({build,close,sel,btn,menu});
}
document.querySelectorAll("form select").forEach(enhance);
document.addEventListener("click",closeAll);
document.addEventListener("rendered",()=>{for(let i=ui.length-1;i>=0;i--){if(!document.body.contains(ui[i].sel)){ui[i].menu.remove();ui[i].btn.remove();ui.splice(i,1)}else ui[i].build()}});
/* faculty follows university */
function wireFaculty(univSel,facSel,oth){
  univSel.addEventListener("change",()=>{setFaculties(univSel,facSel);facOtherToggle(facSel,oth)});
  facSel.addEventListener("change",()=>facOtherToggle(facSel,oth));
  setFaculties(univSel,facSel);
}
wireFaculty(form.elements.university,form.elements.faculty,$("#facOtherL"));
paint();

document.addEventListener("input",e=>{const h=e.target.closest&&e.target.closest(".fld");if(h){const s=h.querySelector(".ferr");if(s)s.remove();e.target.classList.remove("bad")}});
