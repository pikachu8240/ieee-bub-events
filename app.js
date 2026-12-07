const T={
 en:{home:"Home",events:"Events",about:"About",tagline:"Season 2026 – 2027",era:"A new era begins",own:"We Own The Future",browse:"Browse Events",
  aboutT:"About us",aboutP:"IEEE Benha University Student Branch brings students together through technical events, workshops, and competitions. Season 2026–2027: Grow Beyond.",
  upT:"Upcoming Events",upP:"Pick an event and register in under a minute.",copy:"© 2026 IEEE Benha University Student Branch",
  open:"Register now",soon:"Coming soon",closed:"Registration closed",tba:"TBA",th:{dark:"Dark",light:"Light",mono:"Black & white"},lang:"English"},
 ar:{home:"الرئيسية",events:"الفعاليات",about:"من نحن",tagline:"موسم 2026 – 2027",era:"عصر جديد يبدأ",own:"We Own The Future",browse:"تصفح الفعاليات",
  aboutT:"من نحن",aboutP:"الفرع الطلابي لـ IEEE جامعة بنها بيجمع الطلاب في فعاليات وورش ومسابقات تقنية. موسم 2026–2027: Grow Beyond.",
  upT:"الفعاليات القادمة",upP:"اختار الفعالية وسجّل في أقل من دقيقة.",copy:"© 2026 IEEE الفرع الطلابي لجامعة بنها",
  open:"سجّل الآن",soon:"قريبًا",closed:"التسجيل مقفول",tba:"يُعلن لاحقًا",th:{dark:"داكن",light:"فاتح",mono:"أبيض وأسود"},lang:"العربية"}
};
// Edit this list to add events. status: "open" | "soon" | "closed"
const EVENTS=[
 {title:{en:"Let's Embark V",ar:"Let's Embark V"},tag:{en:"Entrepreneurship",ar:"ريادة أعمال"},status:"soon",link:"#"},
 {title:{en:"Event name (placeholder)",ar:"اسم الفعالية (مؤقت)"},tag:{en:"Workshop",ar:"ورشة"},status:"open",link:"#"},
 {title:{en:"Past event (placeholder)",ar:"فعالية سابقة (مؤقت)"},tag:{en:"Talk",ar:"محاضرة"},status:"closed",link:"#"}
];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const root=document.documentElement;
let lang=localStorage.getItem("lang")||"en", theme=localStorage.getItem("theme")||"dark";
function render(){
  const t=T[lang];
  root.lang=lang;root.dir=lang==="ar"?"rtl":"ltr";root.dataset.theme=theme;
  document.querySelectorAll("[data-i]").forEach(el=>el.textContent=t[el.dataset.i]);
  document.getElementById("langLabel").textContent=t.lang;
  document.getElementById("themeLabel").textContent=t.th[theme];
  document.querySelectorAll("[data-theme-set]").forEach(b=>{b.textContent=t.th[b.dataset.themeSet];b.classList.toggle("sel",b.dataset.themeSet===theme)});
  document.querySelectorAll("[data-lang-set]").forEach(b=>b.classList.toggle("sel",b.dataset.langSet===lang));
  const g=document.getElementById("eventsGrid");
  if(g)g.innerHTML=EVENTS.map(e=>`<div class="card"><span class="tag">${esc(e.tag[lang])}</span><h3>${esc(e.title[lang])}</h3>
   <div class="meta">📅 ${esc(e.date?e.date[lang]:t.tba)}<br>📍 ${esc(e.place?e.place[lang]:t.tba)}</div>
   <a class="btn ${e.status==="open"?"":"off"}" href="${esc(e.link)}">${t[e.status]}</a></div>`).join("");
}
document.addEventListener("click",e=>{
  const dd=e.target.closest(".dd");
  document.querySelectorAll(".dd.open").forEach(d=>{if(d!==dd)d.classList.remove("open")});
  if(e.target.closest(".dd>button")){dd.classList.toggle("open");return}
  const ts=e.target.closest("[data-theme-set]"),ls=e.target.closest("[data-lang-set]");
  if(ts){theme=ts.dataset.themeSet;localStorage.setItem("theme",theme);render()}
  if(ls){lang=ls.dataset.langSet;localStorage.setItem("lang",lang);render()}
  if(ts||ls)dd.classList.remove("open");
});
if(!["dark","light","mono"].includes(theme))theme="dark";
render();
