// Edit this list to add events. status: "open" | "soon" | "closed"
const EVENTS=[
  {title:"Let's Embark V",tag:"Entrepreneurship",date:"Date TBA",place:"Venue TBA",status:"soon",link:"#"},
  {title:"Event name (placeholder)",tag:"Workshop",date:"Date TBA",place:"Venue TBA",status:"open",link:"#"},
  {title:"Past event (placeholder)",tag:"Talk",date:"Date TBA",place:"Venue TBA",status:"closed",link:"#"}
];
const L={open:"Register now",soon:"Coming soon",closed:"Registration closed"};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
document.getElementById("eventsGrid").innerHTML=EVENTS.map(e=>`
  <div class="card"><span class="tag">${esc(e.tag)}</span><h3>${esc(e.title)}</h3>
  <div class="meta">📅 ${esc(e.date)}<br>📍 ${esc(e.place)}</div>
  <a class="btn ${e.status==="open"?"":"off"}" href="${esc(e.link)}">${L[e.status]}</a></div>`).join("");
