const T={
 en:{home:"Home",events:"Events",about:"About",login:"Login",logout:"Logout",mybook:"My booking",tagline:"Season 2026 – 2027",era:"A new era begins",own:"We Own The Future",browse:"Browse Events",
  aboutT:"About us",aboutP:"IEEE Benha University Student Branch brings students together through technical events, workshops, and competitions. Season 2026–2027: Grow Beyond.",
  upT:"Upcoming Events",upP:"Pick an event and register in under a minute.",pastT:"Past Events",pastP:"A look back at what we have done.",none:"Past events will appear here.",copy:"© 2026 IEEE Benha University Student Branch",
  open:"Register now",soon:"Coming soon",closed:"Registration closed",tba:"TBA",lang:"English"},
 ar:{home:"الرئيسية",events:"الفعاليات",about:"من نحن",login:"تسجيل الدخول",logout:"تسجيل الخروج",mybook:"حجزي",tagline:"موسم 2026 – 2027",era:"عصر جديد يبدأ",own:"We Own The Future",browse:"تصفح الفعاليات",
  aboutT:"من نحن",aboutP:"الفرع الطلابي لـ IEEE جامعة بنها بيجمع الطلاب في فعاليات وورش ومسابقات تقنية. موسم 2026–2027: Grow Beyond.",
  upT:"الفعاليات القادمة",upP:"اختار الفعالية وسجّل في أقل من دقيقة.",pastT:"الفعاليات السابقة",pastP:"نظرة على اللي عملناه.",none:"الفعاليات السابقة هتظهر هنا.",copy:"© 2026 IEEE الفرع الطلابي لجامعة بنها",
  open:"سجّل الآن",soon:"قريبًا",closed:"التسجيل مقفول",tba:"يُعلن لاحقًا",lang:"العربية"}
};
// Edit this list to add events. status: "open" | "soon" | "closed"
const EVENTS=[
 {title:{en:"Let's Embark V",ar:"Let's Embark V"},tag:{en:"Entrepreneurship",ar:"ريادة أعمال"},status:"open",link:"events/lets-embark-v/"}
];
// Past events: add objects like the one above with status:"closed" and optional date/place {en,ar}
const PAST=[];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const root=document.documentElement;
let lang=localStorage.getItem("lang")||"en";
const LOGGED=!!sessionStorage.getItem("tk");
function card(e,t){return `<div class="card"><span class="tag">${esc(e.tag[lang])}</span><h3>${esc(e.title[lang])}</h3>
   ${e.date||e.place?`<div class="meta">${e.date?"📅 "+esc(e.date[lang]):""}${e.date&&e.place?"<br>":""}${e.place?"📍 "+esc(e.place[lang]):""}</div>`:""}
   ${LOGGED&&e.status==="open"?`<a class="btn" href="login.html">${t.mybook}</a>`:`<a class="btn ${e.status==="open"?"":"off"}" href="${esc(e.link||"#")}">${t[e.status]}</a>`}</div>`}
function render(){
  const t=T[lang];
  root.lang=lang;root.dir=lang==="ar"?"rtl":"ltr";
  document.querySelectorAll("[data-i]").forEach(el=>el.textContent=t[el.dataset.i]);
  document.getElementById("langLabel").textContent=t.lang;
  document.querySelectorAll("[data-lang-set]").forEach(b=>b.classList.toggle("sel",b.dataset.langSet===lang));
  document.querySelectorAll("[data-ar]").forEach(el=>{if(el.dataset.en===undefined)el.dataset.en=el.tagName==="INPUT"?"":el.innerHTML;el.innerHTML=lang==="ar"?el.dataset.ar:el.dataset.en});
  document.querySelectorAll("optgroup[data-ar-label]").forEach(o=>{if(!o.dataset.enLabel)o.dataset.enLabel=o.label;o.label=lang==="ar"?o.dataset.arLabel:o.dataset.enLabel});
  const pg=document.getElementById("pastGrid");
  if(pg)pg.innerHTML=PAST.length?PAST.map(e=>card(e,t)).join(""):`<div class="card empty">${t.none}</div>`;
  const g=document.getElementById("eventsGrid");
  if(g)g.innerHTML=EVENTS.map(e=>card(e,t)).join("");
  document.dispatchEvent(new Event("rendered"));
}
document.addEventListener("click",e=>{
  const dd=e.target.closest(".dd");
  document.querySelectorAll(".dd.open").forEach(d=>{if(d!==dd)d.classList.remove("open")});
  if(e.target.closest(".dd>button")){dd.classList.toggle("open");return}
  const ls=e.target.closest("[data-lang-set]");
  if(ls){lang=ls.dataset.langSet;localStorage.setItem("lang",lang);render()}
  if(ls)dd.classList.remove("open");
});
if(sessionStorage.getItem("tk")){document.querySelectorAll('a[href$="register.html"]').forEach(l=>{l.href=document.querySelector('nav a[href$="login.html"]').href;l.dataset.i="mybook";l.removeAttribute("data-ar")})}
// Logged in? Turn the "Login" tab into "Logout".
if(sessionStorage.getItem("tk")){document.querySelectorAll('nav a[href$="login.html"]').forEach(l=>{const u=l.href;l.dataset.i="logout";l.addEventListener("click",ev=>{ev.preventDefault();sessionStorage.removeItem("tk");location.href=u})})}

render();
