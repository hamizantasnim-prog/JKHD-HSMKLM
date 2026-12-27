import {firebaseConfig} from "./firebase-config.js";
const V="https://www.gstatic.com/firebasejs/13.5.1/firebase-";
const {initializeApp}=await import(V+"app.js");
const A=await import(V+"auth.js"), F=await import(V+"firestore.js");
const app=initializeApp(firebaseConfig), auth=A.getAuth(app), db=F.getFirestore(app);
const $=s=>document.querySelector(s);
const col=c=>F.collection(db,"organizations","HSM_KULIM",c), ref=(c,id)=>F.doc(col(c),id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const toast=m=>{const t=$("#toast");t.textContent=m;t.className="on";setTimeout(()=>t.className="",3000)};

const ROLES={pengerusi:"Pengerusi JKHD (Hotel Manager)",he:"Halal Executive / Setiausaha",hr:"Pengurusan",dapur:"Kitchen",restoran:"F&B",purchasing:"Purchasing"};
const GROUP_LINK="https://chat.whatsapp.com/LyRNpvw6OMnJoIu8DrF6Ly";
const DAYS=["Isnin","Selasa","Rabu","Khamis","Jumaat","Sabtu","Ahad"];
const DEF={pengerusi:[],he:["ingredients","menus","employees","typhoid","announcements"],hr:["employees","typhoid"],dapur:["menus"],restoran:["menus"],purchasing:["ingredients"]};
const DEPT=["Kitchen","F&B / Restaurant","Housekeeping","Front Office","Maintenance","Administration","Purchasing & Store","Other"];
const ALL=Object.keys(ROLES), HE=["he"], HR=["he","hr"], PRIV=["he","hr","pengerusi"];
// medan: [kunci, label, jenis, pilihan]
const M={
 ingredients:{t:"Bahan Mentah",i:"🧂",r:ALL,w:HE,f:[["jenama","Jenama"],["nama","Nama bahan"],["pembekal","Pembekal"],["luput","Tarikh luput sijil","date"],["fail","Sijil halal (PDF/JPG/PNG)","file","sijil"]],exp:1},
 menus:{t:"Menu",i:"🍽️",r:ALL,w:HE,f:[["nama","Nama menu"],["jenis","Jenis","select",["Breakfast","Main Course","Western","Local Cuisine","Dessert","Beverage","Buffet","Other"]]]},
 employees:{t:"Pekerja",i:"👥",r:PRIV,w:HR,f:[["nama","Nama penuh"],["no","No. pekerja"],["jabatan","Jabatan","select",DEPT],["jawatan","Jawatan (cth: Chef, Steward, Waiter)"],["mula","Mula bekerja","date"],["latihan","Latihan halal","select",["Belum","Sudah"]],["status","Status","select",["Aktif","Tidak aktif"]]]},
 typhoid:{t:"Typhoid & Sijil Makanan",i:"💉",r:PRIV,w:HR,f:[["nama","Nama (Chef / Steward / Waiter)","staff"],["jenis","Jenis","select",["Suntikan Typhoid","Sijil Pengendalian Makanan"]],["suntik","Tarikh suntikan / kursus","date"],["luput","Tarikh tamat (jika ada)","date"],["klinik","Klinik / penganjur"],["fail","Bukti (PDF/JPG/PNG)","file","bukti"]],exp:1},
 tasks:{t:"Tugasan Mingguan",i:"✅",r:ALL,w:HE,f:[["tajuk","Tugasan"],["bahagian","Bahagian","select",["dapur","restoran"]],["hari","Siapkan sebelum / pada hari","select",DAYS],["terang","Penerangan","area"],["fail","Gambar semakan (isu yang dijumpai)","file","gambar"]]},
 announcements:{t:"Pengumuman",i:"📢",r:ALL,w:HE,f:[["tajuk","Tajuk"],["isi","Kandungan","area"],["tarikh","Tarikh","date"]]},
 users:{t:"Tetapan",i:"⚙️",r:HE,w:HE,f:[["nama","Nama penuh"],["login","Nama untuk login"],["pw","Kata laluan (min 6)","password"],["role","Jawatan","select",ALL],["izin","Boleh tambah / edit / padam","check",["ingredients","menus","employees","typhoid","announcements"]],["tel","Telefon"],["aktif","Status","select",["Aktif","Tidak aktif"]]]}
};
const can=k=>me.role=="he"||(k!="users"&&(me.izin||[]).includes(k));
const see=k=>M[k].r.includes(me.role)||can(k);
const mail=n=>n.toLowerCase().replace(/\s+/g,"")+"@jkhd.local";
async function newUser(name,pw){
 const t=initializeApp(firebaseConfig,"t"+Date.now()), a2=A.initializeAuth(t,{persistence:A.inMemoryPersistence});
 try{return (await A.createUserWithEmailAndPassword(a2,mail(name),pw)).user.uid}
 catch(e){if(e.code!="auth/email-already-in-use")throw e;return (await A.signInWithEmailAndPassword(a2,mail(name),pw)).user.uid}
}
let me, users=[], cur="home";
const days=d=>Math.round((new Date(d)-new Date(new Date().toLocaleDateString("en-CA")))/864e5);
const week=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return d.toLocaleDateString("en-CA")};
const late=x=>x.siap!=week()&&(new Date().getDay()+6)%7>=DAYS.indexOf(x.hari);
function taskCard(x,w){
 const done=x.siap==week(), seen=x.akui==week(), s=status("tasks",x);
 return `<article class="card" data-id="${x.id}"><em class="${s[0]}">${s[1]}</em>${seen?' <em class="green">Diakui Hotel Manager</em>':""}<h4>${esc(x.tajuk)}</h4><p>${esc(ROLES[x.bahagian])}, hari ${esc(x.hari)}</p><p>${esc(x.terang)}</p>${x.fail?'<div class="bar"><button class="btn ghost" data-a="img1">Lihat gambar semakan</button></div>':""}${done&&x.siapFoto?'<div class="bar"><button class="btn ghost" data-a="img2">Lihat gambar siap</button></div>':""}${done?`<p><small>Ditanda oleh ${esc(x.siapOleh)}</small></p>`:""}<div class="bar">${me.role==x.bahagian||me.role=="he"?`<button class="btn" data-a="tick">${done?"Batal siap":"📷 Upload gambar & Done"}</button>`:""}${me.role=="pengerusi"&&!seen?'<button class="btn" data-a="ack">Acknowledge</button>':""}${w?'<button class="btn ghost" data-a="edit">Edit</button><button class="btn ghost" data-a="del">Padam</button>':""}</div></article>`;
}
async function taskAct(a,x){
 if(a=="img1"||a=="img2"){
  const p=(await F.getDoc(ref("gambar",a=="img1"?x.fail:x.siapFoto))).data(), d=$("#dlg");
  d.innerHTML=`<img src="${esc(p.data)}" alt="Gambar tugasan" style="max-width:100%"><div class="bar"><button class="btn" id="no">Tutup</button></div>`;
  d.showModal();$("#no").onclick=()=>d.close();return;
 }
 const write=async o=>{await F.updateDoc(ref("tasks",x.id),{...o,updatedAt:F.serverTimestamp(),updatedBy:me.id});toast("Disimpan");show(cur)};
 if(a=="ack")return write({akui:week()});
 if(x.siap==week())return write({siap:""});
 const input=Object.assign(document.createElement("input"),{type:"file",accept:"image/jpeg,image/png",hidden:true});
 input.onchange=async()=>{
  try{toast("Memuat naik gambar...");const r=F.doc(col("gambar"));await F.setDoc(r,await pack(input.files[0]));await write({siap:week(),siapOleh:me.nama,siapFoto:r.id})}
  catch(err){toast("Gagal: "+err.message)}
  input.remove();
 };
 document.body.append(input);input.click();
}
function sendGroup(tasks){
 const msg="*Jawatankuasa Halal Dalaman*\nTugasan belum selesai:\n"+tasks.map((x,i)=>`${i+1}. ${x.tajuk} (${ROLES[x.bahagian]}, ${x.hari})`).join("\n");
 if(!GROUP_LINK)return open("https://wa.me/?text="+encodeURIComponent(msg),"_blank");
 navigator.clipboard.writeText(msg);toast("Mesej disalin. Paste dalam group.");open(GROUP_LINK,"_blank");
}
async function pending(v){
 const t=(await load("tasks")).filter(late);
 if(cur!="announcements"||!t.length)return;
 const d=document.createElement("div");
 d.innerHTML=`<h3>Tugasan belum selesai</h3>${["he","pengerusi"].includes(me.role)?'<div class="bar"><button class="btn" data-a="group">Hantar ke Group WhatsApp</button></div>':""}<div class="grid wide">${t.map(x=>taskCard(x)).join("")}</div><h3>Pengumuman</h3>`;
 d.onclick=async e=>{const a=e.target.dataset.a;if(!a)return;if(a=="group")return sendGroup(t);try{await taskAct(a,t.find(x=>x.id==e.target.closest("article").dataset.id))}catch(err){toast("Gagal: "+err.message)}};
 v.prepend(d);
}
function status(k,x){
 if(M[k].exp){ if(!x.luput&&x.suntik&&x.jenis=="Sijil Pengendalian Makanan") return ["green","Ada Sijil"];
  if(!x.luput||(k=="ingredients"&&!x.fail)) return ["grey",k=="ingredients"?"Belum Ada Sijil":"Tiada Rekod"];
  const n=days(x.luput); return n<0?["red","Tamat Tempoh"]:n<=90?["amber",`Hampir Tamat (${n} hari)`]:["green",`Sah (${n} hari)`]; }
 if(k=="tasks") return x.siap==week()?["green","Selesai"]:late(x)?["red","Belum Selesai"]:["amber","Perlu dibuat"];
}
const label=(f,v)=>f[2]=="check"?(v||[]).filter(k=>M[k]).map(k=>M[k].t).join(", "):f[2]=="user"?users.find(u=>u.id==v)?.nama||"-":["role","bahagian"].includes(f[0])?ROLES[v]:v;
async function load(k){
 let q=col(k);
 return (await F.getDocs(q)).docs.map(d=>({id:d.id,...d.data()}));
}
function nav(){
 $("#nav").innerHTML=[["home","🏠","Utama"],["company","🏢","Syarikat"],...Object.entries(M).filter(([k])=>see(k)).map(([k,m])=>[k,m.i,m.t])]
  .map(([k,i,t])=>`<button class="btn nav ${["home","company","tasks","announcements"].includes(k)?"":"more"} ${k==cur?"act":""}" data-k="${k}"><span>${i}</span>${t}</button>`).join("")+'<button class="btn nav lagi" id="lagi"><span>☰</span>Lagi</button>';
 $("#nav").classList.remove("open");$("#lagi").onclick=()=>$("#nav").classList.toggle("open");
}
async function show(k){
 cur=k;clearTimeout(slideTimer);nav();const v=$("#view");v.innerHTML='<div class="load"></div>';
 $("#title").textContent=k=="home"?"Dashboard":k=="company"?"Syarikat":M[k].t;
 try{ k=="home"?await home(v):k=="company"?company(v):await list(v,k); }catch(e){v.innerHTML=`<p class="card">Gagal muat data: ${esc(e.message)}</p>`}
}
// saat setiap slide, ikut panjang bacaan
const SECS=[5,12,15,14,14,9,9,22,14,22,24,21,32];
let slideTimer;
function company(v){
 v.innerHTML=`<div class="slides">${SECS.map((s,i)=>`<figure><img src="slide${i+1}.jpg" alt="Profil syarikat, slide ${i+1}" ${i>1?'loading="lazy"':""}></figure>`).join("")}</div>
 <div class="prog"><i></i></div><div class="bar ctl"><button class="btn ghost" id="prev" aria-label="Sebelum">◀</button><button class="btn" id="play"></button><button class="btn ghost" id="next" aria-label="Seterusnya">▶</button><span id="num"></span></div><p><small>Leret untuk tukar slide. Tekan slide untuk besarkan.</small></p>`;
 const box=v.querySelector(".slides"), figs=[...box.children], bar=v.querySelector(".prog i"), d=$("#dlg");
 let n=0, auto=true, wait;
 const go=i=>box.scrollTo({left:figs[(i+figs.length)%figs.length].offsetLeft,behavior:"smooth"});
 const mark=()=>{
  clearTimeout(slideTimer);
  figs.forEach((f,i)=>f.classList.toggle("on",i==n));
  $("#num").textContent=`${n+1} / ${figs.length}`;$("#play").textContent=auto?"⏸ Berhenti":"▶ Main";
  bar.style.animation="none";bar.offsetWidth;
  if(!auto)return;
  bar.style.animation=`grow ${SECS[n]}s linear forwards`;
  slideTimer=setTimeout(()=>box.isConnected&&(d.open?mark():go(n+1)),SECS[n]*1000);
 };
 box.onscroll=()=>{clearTimeout(wait);wait=setTimeout(()=>{if(!box.isConnected)return;const i=Math.round(box.scrollLeft/box.clientWidth);if(i!=n){n=i;mark()}},120)};
 $("#prev").onclick=()=>go(n-1);$("#next").onclick=()=>go(n+1);
 $("#play").onclick=()=>{auto=!auto;mark()};
 box.onclick=e=>{if(e.target.tagName!="IMG")return;d.innerHTML=`<div class="zoom"><img src="${e.target.src}" alt="Slide dibesarkan"></div><div class="bar"><button class="btn" id="no">Tutup</button></div>`;d.showModal();$("#no").onclick=()=>d.close()};
 mark();
}
async function home(v){
 const keys=["ingredients","menus","employees","typhoid","tasks","announcements"].filter(see);
 const D=Object.fromEntries(await Promise.all(keys.map(async k=>[k,await load(k)])));
 if(cur!="home")return;
 const alerts=["ingredients","typhoid","tasks"].flatMap(k=>(D[k]||[]).map(x=>[k,x,status(k,x)])).filter(a=>a[2][0]!="green");
 v.innerHTML=`<div class="grid">${[...(can("users")?[["users","Ahli JKHD",users.length]]:[]),...keys.map(k=>[k,M[k].t,D[k].length])].map(([k,t,n])=>`<button class="btn card stat" data-k="${k}"><b>${n}</b>${t}</button>`).join("")}</div>
 <h3>Perlu perhatian</h3>${alerts.map(([k,x,s])=>`<div class="card row"><span>${M[k].i} ${esc(x.jenama||"")} ${esc(x.nama||x.tajuk)}</span><em class="${s[0]}">${s[1]}</em></div>`).join("")||'<p class="card">Tiada isu buat masa ini.</p>'}
 ${(D.tasks||[]).some(late)?'<button class="btn" data-k="announcements">Lihat tugasan belum selesai</button>':""}
 <h3>Pengumuman terkini</h3>${(D.announcements||[]).sort((a,b)=>(b.tarikh||"").localeCompare(a.tarikh||"")).slice(0,3).map(x=>`<div class="card"><b>${esc(x.tajuk)}</b><p>${esc(x.isi)}</p></div>`).join("")||'<p class="card">Belum ada pengumuman.</p>'}`;
}
async function list(v,k){
 const m=M[k], data=await load(k), w=can(k);
 if(cur!=k)return;
 v.innerHTML=`<div class="bar"><input id="q" placeholder="Cari nama, jenama, status...">${w?'<button class="btn" id="add">+ Tambah</button>':""}<button class="btn ghost" id="csv">Muat turun CSV</button></div><div class="grid wide" id="rows"></div>`;
 const fs=m.f.filter(f=>!["file","password"].includes(f[2]));
 const draw=()=>{
  const q=$("#q").value.toLowerCase();
  $("#rows").innerHTML=data.map(x=>{
   const s=status(k,x), text=fs.map(f=>label(f,x[f[0]])).join(" ")+" "+(s?.[1]||"");
   if(!text.toLowerCase().includes(q))return "";
   const edit=w;
   if(k=="tasks")return taskCard(x,w);
   return `<article class="card" data-id="${x.id}">${s?`<em class="${s[0]}">${s[1]}</em>`:""}<h4>${esc(label(fs[0],x[fs[0][0]]))}</h4>${fs.slice(1).map(f=>x[f[0]]?`<p><small>${f[1]}</small><br>${esc(label(f,x[f[0]]))}</p>`:"").join("")}
   <div class="bar">${x.fail?'<button class="btn" data-a="file">Muat turun fail</button>':""}${k=="announcements"?'<button class="btn" data-a="wa">Kongsi WhatsApp</button>':""}${edit?'<button class="btn ghost" data-a="edit">Edit</button>':""}${w?'<button class="btn ghost" data-a="del">Padam</button>':""}</div></article>`}).join("")||'<p class="card">Tiada rekod.</p>';
 };
 draw();$("#q").oninput=draw;
 if(k=="announcements")await pending(v);
 if(w)$("#add").onclick=()=>form(k);
 $("#csv").onclick=()=>{
  const c=t=>`"${String(t??"").replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`;
  save(new Blob(["\ufeff"+[fs.map(f=>c(f[1])),...data.map(x=>fs.map(f=>c(label(f,x[f[0]]))))].map(r=>r.join(",")).join("\n")],{type:"text/csv"}),k+".csv");
 };
 $("#rows").onclick=async e=>{
  const a=e.target.dataset.a;if(!a)return;
  const x=data.find(d=>d.id==e.target.closest("article").dataset.id), fc=m.f.find(f=>f[2]=="file")?.[3];
  try{
   if(["tick","ack","img1","img2"].includes(a))await taskAct(a,x);
   if(a=="edit")await form(k,x);
   if(a=="wa")open("https://wa.me/?text="+encodeURIComponent(`*${x.tajuk}*\n${x.isi}\n\n– Jawatankuasa Halal Dalaman`),"_blank");
   if(a=="file"){const d=(await F.getDoc(ref(fc,x.fail))).data();save(await(await fetch(d.data)).blob(),d.name)}
   if(a=="del"&&k=="users"&&x.id==me.id)return toast("Tak boleh padam akaun sendiri");
   if(a=="del"&&confirm("Padam rekod ini?")){await F.deleteDoc(ref(k,x.id));if(x.fail)await F.deleteDoc(ref(fc,x.fail));if(x.siapFoto)await F.deleteDoc(ref("gambar",x.siapFoto));toast("Rekod dipadam");show(k)}
  }catch(err){toast("Gagal: "+err.message)}
 };
}
function save(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click()}
async function pack(file){
 if(!/^(application\/pdf|image\/(png|jpeg))$/.test(file.type))throw Error("PDF, JPG atau PNG sahaja");
 let blob=file;
 if(file.type!="application/pdf"){const i=await createImageBitmap(file),s=Math.min(1,1400/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=i.width*s;c.height=i.height*s;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.7))}
 if(blob.size>700000)throw Error("Fail terlalu besar (had 700KB)");
 const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});
 return {data,name:blob==file?file.name:file.name.replace(/\.\w+$/,".jpg")};
}
async function form(k,x){
 const m=M[k], d=$("#dlg");
 let staff=[];
 if(k=="typhoid"){staff=(await load("employees")).filter(p=>/chef|steward|waiter|waitress/i.test(p.jawatan)&&p.status!="Tidak aktif").map(p=>p.nama);if(x&&!staff.includes(x.nama))staff.push(x.nama);if(!staff.length)return toast("Tambah pekerja Chef / Steward / Waiter dahulu")}
 const fs=m.f.filter(f=>!(x&&["login","pw"].includes(f[0])));
 d.innerHTML=`<form><h3>${x?"Edit":"Tambah"} ${m.t}</h3>${fs.map(([n,l,t,o],i)=>{
  const val=esc(x?.[n]);
  const opts=t=="staff"?staff.map(z=>[z,z]):t=="select"?o.map(z=>[z,["role","bahagian"].includes(n)?ROLES[z]:z]):0;
  if(t=="check")return `<fieldset><legend>${l}</legend>${o.map(z=>`<label><input type="checkbox" name="${n}" value="${z}" ${x?.[n]?.includes(z)?"checked":""}> ${M[z].t}</label>`).join("")}</fieldset>`;
  return `<label>${l}${opts?`<select name="${n}">${opts.map(([a,b])=>`<option value="${esc(a)}" ${a==x?.[n]?"selected":""}>${esc(b)}</option>`).join("")}</select>`
   :t=="area"?`<textarea name="${n}">${val}</textarea>`
   :t=="file"?`<input name="${n}" type="file" accept=".pdf,.jpg,.jpeg,.png">`
   :`<input name="${n}" type="${t||"text"}" value="${val}" ${i==0||["login","pw"].includes(n)?"required":""}>`}</label>`}).join("")}
  <div class="bar"><button class="btn">Simpan</button><button type="button" class="btn ghost" id="no">Batal</button></div></form>`;
 d.showModal();$("#no").onclick=()=>d.close();
 const role=d.querySelector("[name=role]");
 if(role)role.onchange=()=>d.querySelectorAll("[name=izin]").forEach(c=>c.checked=DEF[role.value].includes(c.value));
 d.firstElementChild.onsubmit=async e=>{
  e.preventDefault();const b=e.submitter;b.disabled=true;
  try{
   const o=Object.fromEntries(new FormData(e.target)), f=o.fail; delete o.fail;
   if(f?.size){const fc=m.f.find(z=>z[2]=="file")[3],r=F.doc(col(fc));await F.setDoc(r,await pack(f));o.fail=r.id;if(x?.fail)await F.deleteDoc(ref(fc,x.fail))}
   let id=x?.id;
   if(k=="users"){
    o.izin=new FormData(e.target).getAll("izin");
    if(!x){id=await newUser(o.login,o.pw);delete o.pw;if(id==me.id)throw Error("Itu akaun awak sendiri")}
    if(id==me.id){o.role="he";o.aktif="Aktif"}
   }
   Object.assign(o,{updatedAt:F.serverTimestamp(),updatedBy:me.id});
   if(x)await F.updateDoc(ref(k,id),o);else await F.setDoc(id?ref(k,id):F.doc(col(k)),{...o,createdAt:F.serverTimestamp(),createdBy:me.id});
   if(k=="users")users=await load("users");
   d.close();toast("Disimpan");show(k);
  }catch(err){toast("Gagal: "+err.message);b.disabled=false}
 };
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(b)show(b.dataset.k)});
document.addEventListener("pointerdown",e=>{const b=e.target.closest(".btn");if(!b)return;const r=b.getBoundingClientRect(),s=document.createElement("s");s.style.left=e.clientX-r.left+"px";s.style.top=e.clientY-r.top+"px";b.append(s);setTimeout(()=>s.remove(),600)});
const theme=t=>{document.documentElement.dataset.theme=t;localStorage.theme=t};
theme(localStorage.theme||"dark");
$("#theme").onclick=()=>theme(localStorage.theme=="dark"?"light":"dark");
$("#login").onsubmit=e=>{e.preventDefault();A.signInWithEmailAndPassword(auth,$("#em").value.toLowerCase().replace(/\s+/g,"")+"@jkhd.local",$("#pw").value).catch(()=>toast("Nama atau kata laluan salah"))};
$("#forgot").onclick=()=>toast("Hubungi Halal Executive untuk reset kata laluan");
$("#out").onclick=()=>A.signOut(auth).then(()=>location.reload());
A.onAuthStateChanged(auth,async u=>{
 $("#login").hidden=!!u;$("#app").hidden=true;if(!u)return;
 try{
  const s=await F.getDoc(ref("users",u.uid));me={id:u.uid,...s.data()};
  if(me.aktif!="Aktif")throw Error("Akaun belum didaftarkan atau tidak aktif. UID: "+u.uid);
  users=await load("users");$("#who").textContent=`${me.nama}, ${ROLES[me.role]}. ${new Date().toLocaleDateString("ms-MY",{dateStyle:"full"})} · v6`;
  $("#app").hidden=false;show("home");
 }catch(e){$("#login").hidden=false;toast(e.message)}
});
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js");
