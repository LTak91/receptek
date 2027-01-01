// RECEPTKÖNYV webapp 4.2 – pizza, kamado smoker és konyhai receptek
// Két futási mód ugyanazzal a kóddal:
//   1) Claude-oldal: adatok a db-ben, képek az assets-ben, írni csak a tulajdonos/szerkesztő tud
//   2) nyilvános webcím: adatok a Drive-on (Api.gs), írni csak a szerkesztőkulccsal lehet
{
const API_ID='AKfycby6UlHxJozpAASIB3Owar8guwQGoC3OkohDSwx2td6j1KpvkuHA9AumsrFUMzPbHsTX';            // a közzétett Apps Script webalkalmazás azonosítója (…/macros/s/EZ/exec)
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CS={pizza:{teszta:'Tészta',szosz:'Szósz',feltet:'Feltét'},smoker:{hus:'Hús',rub:'Fűszerkeverék',szosz:'Szósz, pác',egyeb:'Egyéb'},konyha:{fo:'Fő hozzávaló',szosz:'Szósz, máz, pác',koret:'Köret',egyeb:'Egyéb'}};
const ADAG={pizza:4,smoker:1,konyha:2},ADAGE={pizza:'gombóc',smoker:'kg',konyha:'adag'},CSALAP={pizza:'teszta',smoker:'hus',konyha:'fo'};
const EGYS=['g','kg','ml','dl','l','ek','tk','kk','db','gerezd','csipet','ízlés szerint'];
let S={t:'pizza',ful:'fel',kat:'',be:0,sz:[],kedv:[],nez:'lista',id:null,q:'',n:0,w:0,f:null,l:[],ir:false,mod:'',kesz:false,hiba:'',pipa:{},tal:null,torol:false,ment:false}, tar=null;
const szam=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:0};
const menny=x=>{if(!x)return'';const t=x<2?100:x<20?10:1;return(Math.round(x*t)/t).toLocaleString('hu-HU',{maximumFractionDigits:2})};
let uzT;const uzen=s=>{const u=$('#uz');u.textContent=s;u.hidden=false;clearTimeout(uzT);uzT=setTimeout(()=>u.hidden=true,3500)};

// ------------------------------------------------ számítás
const tesztaG=r=>(r.hozz||[]).filter(h=>h.cs==='teszta').reduce((a,h)=>a+szam(h.m),0);
const alapW=r=>r.adag?tesztaG(r)/r.adag:0;
/** Egy hozzávaló átszámolt mennyisége: tészta a teljes tésztatömeggel, minden más a darabszámmal (vagy húsmennyiséggel) arányos. */
function szoroz(r,h,n,w){const k=n/(r.adag||1);return szam(h.m)*(r.tipus==='pizza'&&h.cs==='teszta'&&alapW(r)?k*w/alapW(r):k)}
function arany(r){const t=(r.hozz||[]).filter(h=>h.cs==='teszta'),g=re=>t.filter(h=>re.test(h.nev.toLowerCase())).reduce((a,h)=>a+szam(h.m),0),l=g(/liszt/);
  return l?{viz:g(/víz/)/l*100,so:g(/(^|\s)só/)/l*100}:null}

// ------------------------------------------------ jegyzet értelmezése
const EJ={'kg':'kg','dkg':'dkg','gramm':'g','gr':'g','g':'g','dl':'dl','cl':'cl','ml':'ml','liter':'l','l':'l','evőkanál':'ek','ek':'ek','teáskanál':'tk','tk':'tk','kávéskanál':'kk','kk':'kk','db':'db','darab':'db','gerezd':'gerezd','csipet':'csipet'};
const ER=Object.keys(EJ).sort((a,b)=>b.length-a.length).join('|'), SZ='(\\d+(?:[.,]\\d+)?|½|¼|¾)(?:\\s*[-–]\\s*\\d+(?:[.,]\\d+)?)?';
const R1=new RegExp('^'+SZ+'\\s*('+ER+')\\.?(?=\\s|$)\\s*(.+)$','i'), R2=new RegExp('^(.+?)\\s*[:–-]?\\s*'+SZ+'\\s*('+ER+')\\.?$','i');
function ertelmez(szoveg,tipus){
  const r=uj(tipus),sorok=szoveg.split(/\r?\n/).map(s=>s.replace(/^[\s•*✓☐☑▪◦\-–]+/,'').trim()).filter(Boolean);
  r.hozz=[];r.nev=(sorok.shift()||'').slice(0,90);const lep=[],meg=[];let sz='',cg='fo';
  const tort=s=>({'½':.5,'¼':.25,'¾':.75}[s]??szam(s));
  for(const s of sorok){
    if(/^(hozzávalók|tészta|feltét|szósz|rub|fűszerkeverék|pác|köret|máz|egyéb|fő hozzávaló)[^\d]{0,25}:?$/i.test(s)){sz='h';cg=/^(szósz|pác|máz)/i.test(s)?'szosz':/^köret/i.test(s)?'koret':/^egyéb/i.test(s)?'egyeb':'fo';continue}
    if(/^(elkészítés|lépések|menete|sütés)[^\d]{0,20}:?$/i.test(s)){sz='l';continue}
    if(/^(megjegyzés|jegyzet|tipp)[^\d]{0,15}:?$/i.test(s)){sz='m';continue}
    const a=sz!=='l'&&sz!=='m'&&s.length<70&&(R1.exec(s)||null),b=!a&&sz!=='l'&&sz!=='m'&&s.length<70&&R2.exec(s);
    if(a||b){let m=tort(a?a[1]:b[2]),e=EJ[(a?a[2]:b[3]).toLowerCase()],nev=a?a[3]:b[1];
      const te=tipus==='pizza'&&/liszt|víz|(^|\s)só(\s|$)|élesztő|cukor|maláta|kovász|olaj|biga|poolish/i.test(nev);
      if(e==='dkg'){m*=10;e='g'}if(e==='cl'){m*=10;e='ml'}
      if(te&&/^(kg|l)$/.test(e)){m*=1000;e='g'}if(te&&e==='dl'){m*=100;e='g'}if(te&&e==='ml')e='g';
      const suly=e==='g';
      r.hozz.push({cs:tipus==='konyha'?cg:tipus==='pizza'?(te&&suly?'teszta':'feltet'):(/^(kg)$/.test(e)||/hús|borda|oldalas|tarja|lapocka|csirke|szegy|marha|sertés/i.test(nev)?'hus':'rub'),nev:nev.trim(),m,e});
    }else if(!/^\d+\s*(db\s*)?(gombóc|pizza|cipó|adag)\S*$/i.test(s))(sz==='m'?meg:lep).push(s);
    const d=tipus!=='smoker'&&/(\d+)\s*(?:db\s*)?(?:gombóc|pizza|cipó|adag)/i.exec(s);if(d&&+d[1]>0&&+d[1]<100)r.adag=+d[1];
    const mh=/maghő\S*\D{0,25}(\d{2,3})/i.exec(s);if(mh)r.mag=mh[1]+' °C';
  }
  if(tipus==='smoker'){const h=r.hozz.find(x=>x.cs==='hus'&&x.e==='kg');if(h){r.adag=h.m;r.adagE='kg'}}
  r.lepesek=lep;r.jegyzet=meg.join('\n');return r}
const uj=t=>({id:'',tipus:t,nev:'',leiras:'',adag:ADAG[t],adagE:ADAGE[t],ho:'',ido:'',kel:'',mag:'',fa:'',hozz:[{cs:CSALAP[t],nev:'',m:'',e:t==='smoker'?'kg':'g'}],lepesek:[],jegyzet:'',forras:'',kep:null});

// ------------------------------------------------ rajzolt borító (ha nincs kép)
function rajz(r,hatter=true){
  let m=7;for(const c of r.nev||'x')m=(m*31+c.charCodeAt(0))%99991;const rnd=()=>(m=(m*7919+13)%99991)/99991;
  const u='g'+(++rajz.i),nev=((r.nev||'')+' '+(r.hozz||[]).map(h=>h.nev).join(' ')).toLowerCase();let o='';
  const kor=(R,f)=>{const a=rnd()*6.283,d=Math.sqrt(rnd())*R;return f(200+Math.cos(a)*d,200+Math.sin(a)*d,a*57)};
  const szet=(n,R,min,f)=>{const p=[];for(let k=0;k<400&&p.length<n;k++){const a=rnd()*6.283,d=Math.sqrt(rnd())*R,x=200+Math.cos(a)*d,y=200+Math.sin(a)*d;if(p.every(q=>Math.hypot(q[0]-x,q[1]-y)>min)){p.push([x,y]);o+=f(x,y,rnd()*360)}}};
  if(r.tipus==='pizza'){
    o+=`<circle cx="206" cy="212" r="152" fill="#0003"/><circle cx="200" cy="200" r="152" fill="url(#${u})"/>`;
    for(let i=0;i<26;i++){const a=rnd()*6.283,d=138+rnd()*9;o+=`<ellipse cx="${200+Math.cos(a)*d}" cy="${200+Math.sin(a)*d}" rx="${3+rnd()*8}" ry="${2+rnd()*4}" transform="rotate(${a*57+90} ${200+Math.cos(a)*d} ${200+Math.sin(a)*d})" fill="#5b2a12" opacity=".6"/>`}
    o+=`<circle cx="200" cy="200" r="124" fill="#b3230f"/><circle cx="196" cy="195" r="118" fill="#d23a1c"/>`;
    szet(13,98,42,(x,y,a)=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-23-4C-20-21 8-22 20-11 29 0 17 18 0 18-16 19-27 11-23-4Z" fill="#f6dfae"/><path d="M-17-5C-13-16 6-16 14-8 19 1 8 10-3 10-13 10-20 4-17-5Z" fill="#fff6e0"/></g>`);
    if(/szalámi|pepperoni|kolbász|sonka/.test(nev))szet(12,96,45,(x,y)=>`<circle cx="${x+1.5}" cy="${y+3}" r="18" fill="#0003"/><circle cx="${x}" cy="${y}" r="18" fill="#8d1a14"/><circle cx="${x-1}" cy="${y-1}" r="14.5" fill="#b92b20"/><circle cx="${x-5}" cy="${y-4}" r="2.4" fill="#e58871"/><circle cx="${x+5}" cy="${y+4}" r="2" fill="#e58871"/>`);
    if(/gomba/.test(nev))szet(9,92,48,(x,y,a)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M-15 0A15 13 0 0 1 15 0L5 1 4 13H-4L-5 1Z" fill="#e6d2b8" stroke="#8d6e50" stroke-width="2"/>`);
    if(!/szalámi|pepperoni/.test(nev)||/bazsalikom/.test(nev))szet(6,84,60,(x,y,a)=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-25 0C-13-17 13-17 25 0 13 17-13 17-25 0Z" fill="#24642f"/><path d="M-25 0C-13-17 13-17 25 0Z" fill="#3c8a45"/><path d="M-23 0H21" stroke="#a9d79b" stroke-width="1.6"/></g>`);
  }else if(r.tipus==='konyha'){
    o+=`<circle cx="206" cy="212" r="158" fill="#0004"/><circle cx="200" cy="200" r="158" fill="#e7e2d6"/><circle cx="200" cy="200" r="132" fill="url(#${u})"/><circle cx="200" cy="200" r="132" fill="none" stroke="#c9c2b2" stroke-width="3"/>`;
    o+='<ellipse cx="246" cy="242" rx="62" ry="44" fill="#cfc7b6"/><ellipse cx="244" cy="234" rx="60" ry="42" fill="#fffdf6"/>';
    for(let i=0;i<46;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*52,x=244+Math.cos(a)*d*1.1,y=232+Math.sin(a)*d*.75;o+=`<ellipse cx="${x}" cy="${y}" rx="5" ry="2" transform="rotate(${rnd()*180} ${x} ${y})" fill="#e9e2cf"/>`}
    o+='<path d="M96 150C96 116 138 100 178 110 220 120 232 160 214 196 198 230 150 242 120 226 100 214 96 178 96 150Z" fill="#6b300f"/><path d="M104 150C104 122 140 108 176 117 212 126 222 160 206 192 192 222 152 232 126 219 108 210 104 176 104 150Z" fill="#a9561f"/><path d="M122 140C134 126 158 122 178 128" stroke="#e3a45e" stroke-width="7" stroke-linecap="round" fill="none"/>';
    for(let i=0;i<22;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*40,x=154+Math.cos(a)*d,y=170+Math.sin(a)*d;o+=`<ellipse cx="${x}" cy="${y}" rx="3.6" ry="2" transform="rotate(${rnd()*180} ${x} ${y})" fill="#f7ecd0"/>`}
    o+='<path d="M104 268C94 298 126 318 152 304 170 294 164 266 142 258 126 252 108 254 104 268Z" fill="#2f7a3a"/><path d="M114 272C118 292 136 302 150 296" stroke="#b7dba5" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M236 214c6-10 16-12 24-8M262 228c4-8 12-10 20-6" stroke="#4d9a45" stroke-width="5" stroke-linecap="round" fill="none"/>';
  }else{
    o+=`<circle cx="206" cy="212" r="158" fill="#0004"/><circle cx="200" cy="200" r="158" fill="#103a2b"/><circle cx="200" cy="200" r="158" fill="none" stroke="#74FDC9" stroke-width="5"/><circle cx="200" cy="200" r="138" fill="url(#${u})"/>`;
    for(let i=0;i<24;i++)o+=kor(120,(x,y)=>`<circle cx="${x}" cy="${y}" r="${5+rnd()*11}" fill="${rnd()>.5?'#f07a2b':'#6d2410'}" opacity=".5"/>`);
    for(let i=-7;i<8;i++){const x=200+i*17,h=Math.sqrt(138*138-(i*17)**2);o+=`<path d="M${x} ${200-h}V${200+h}" stroke="#a9b3ae" stroke-width="4"/>`}
    o+='<path d="M64 200H336" stroke="#c4cdc8" stroke-width="6"/>';
    if(/borda|oldalas/.test((r.nev||'').toLowerCase())){for(const y of[118,212]){o+=`<g transform="translate(92 ${y}) rotate(-4)">`;for(let i=0;i<9;i++)o+=`<rect x="${11+i*22}" y="-9" width="10" height="92" rx="5" fill="#ecd9bb"/>`;o+='<rect y="4" width="216" height="68" rx="18" fill="#5c1c0e"/><rect y="2" width="216" height="60" rx="18" fill="#8b3016"/>';for(let i=0;i<8;i++)o+=`<path d="M${22+i*22+6} 8q-5 26 0 48" stroke="#5c1c0e" stroke-width="3" fill="none"/>`;o+='<path d="M16 12Q108 2 200 12" stroke="#d9713a" stroke-width="5" stroke-linecap="round" fill="none"/></g>'}}
    else if(/csirke/.test((r.nev||'').toLowerCase()))o+='<g stroke-linejoin="round"><path d="M136 262C108 292 118 316 138 306L172 276M264 262C292 292 282 316 262 306L228 276" fill="#a8531c" stroke="#7c3510" stroke-width="5"/><path d="M200 96C250 92 290 130 288 186 286 246 246 288 200 270 154 288 114 246 112 186 110 130 150 92 200 96Z" fill="#8d4214"/><path d="M200 92C246 90 281 128 279 180 277 234 242 272 200 256 158 272 123 234 121 180 119 128 154 90 200 92Z" fill="#c8722a"/><path d="M200 104V246" stroke="#8d4214" stroke-width="5"/><path d="M146 142C152 122 172 110 188 112M212 112C232 112 250 124 256 144" stroke="#f3b466" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M118 168C92 160 82 188 104 206L128 214M282 168C308 160 318 188 296 206L272 214" fill="#b9641f" stroke="#8d4214" stroke-width="4"/></g>';
    else{o+='<path d="M112 186C112 128 168 104 222 112 286 118 302 170 292 216 282 272 220 290 172 280 124 272 112 238 112 186Z" fill="#35120a"/><path d="M116 178C118 126 170 104 220 112 278 118 294 164 284 206 274 254 218 270 172 262 128 256 114 224 116 178Z" fill="#6a2712"/>';for(let i=0;i<46;i++)o+=kor(68,(x,y)=>`<circle cx="${x}" cy="${y-12}" r="${1.5+rnd()*3.5}" fill="${rnd()>.5?'#35120a':'#a8512a'}"/>`);o+='<path d="M140 150C156 128 190 122 224 128" stroke="#c9733e" stroke-width="8" stroke-linecap="round" fill="none"/>'}
  }
  const st=r.tipus==='konyha'?'<stop offset="0" stop-color="#fbf8f0"/><stop offset="1" stop-color="#ddd6c6"/>':r.tipus==='pizza'?'<stop offset=".8" stop-color="#e9b265"/><stop offset=".92" stop-color="#d9954a"/><stop offset="1" stop-color="#b56a2a"/>':'<stop offset="0" stop-color="#a83c14"/><stop offset="1" stop-color="#2a120b"/>';
  return`<svg viewBox="${hatter?'0 32 400 340':'0 0 400 400'}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><radialGradient id="${u}">${st}</radialGradient></defs>${o}</svg>`}
rajz.i=0;
const kepUrl=(k,w=1000)=>!k?'':k.t==='asset'&&/^[\w-]+$/.test(k.id)?'/_blob/'+k.id:k.t==='drive'&&/^[\w-]+$/.test(k.id)?`https://lh3.googleusercontent.com/d/${k.id}=w${w}`:k.t==='url'&&/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(k.url)?k.url:k.t==='helyi'?k.url:'';
const kep=(r,w)=>`<span class="kep">${kepUrl(r.kep)?`<img src="${esc(kepUrl(r.kep,w))}" alt="${esc(r.nev)}" loading="lazy">`:rajz(r)}</span>`;

// ------------------------------------------------ nézetek
const IK={fel:'<path d="M7 20h10M7 20v-7a4.2 4.2 0 1 1 1.3-8.100 4.3 4.3 0 0 1 7.400 0A4.2 4.2 0 1 1 17 13v7M7 16.5h10"/>',pizza:'<path d="M3.5 7.5C9 4 15 4 20.5 7.5L12 21z"/><path d="M5 10c4.5-2.5 9.5-2.5 14 0"/><circle cx="10.5" cy="13" r=".8"/><circle cx="13.3" cy="15.5" r=".8"/>',smoker:'<path d="M12 3c1 3.5 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0C6.5 11 8 9.5 9 8c.5 1.5 1.2 2.2 2 2.5C11.5 8 11 5.5 12 3z"/>',konyha:'<path d="M5 10h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M3 10h2M19 10h2M9 6c0-1.200 1.200-1.200 1.200-2.400M13.500 6c0-1.200 1.200-1.200 1.200-2.400"/>',kedv:'<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.100 1 5.8L12 16.9l-5.2 2.700 1-5.8L3.6 9.700l5.8-.8z"/>',plusz:'<path d="M12 5v14M5 12h14"/>',vissza:'<path d="M15 5l-7 7 7 7"/>',link:'<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>',szerk:'<path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/>',keres:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',szuro:'<path d="M3 6h11M18 6h3M3 12h3M10 12h11M3 18h11M18 18h3"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>'};
const ik=n=>`<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IK[n]}</svg>`;
/** Kategóriák a recept nevéből és a húsból; csak az jelenik meg, amelyikhez van recept. */
const KAT=[['tesztak','Pizzatészta','pizza',/tészta/,'🫓','Tésztaalapok, gombócra pontosan átszámolva.'],['pizzak','Pizza','pizza',/^(?!.*tészta)/,'🍕','Kész pizzák feltéttel és sütési adatokkal.'],['burger','Burger','smoker',/burger/,'🍔','Füstölt, majd pirított húspogácsák.'],['csirke','Csirke','smoker',/csirke|szárny/,'🍗','Csirke a kamadóból. A maghőmérséklet dönt, nem az idő.'],['sertes','Sertés','smoker',/pork|sertés|oldalas|tarja|lapocka|borda|malac/,'🥓','Lassan füstölt sertéshúsok.'],['marha','Marha','smoker',/marha|brisket|szegy|steak/,'🥩','Marhahús a kamadóból.'],['hal','Hal','smoker',/lazac|pisztráng|(^|\s)hal/,'🐟','Füstölt és sült halak.'],['konyhahal','Halételek','konyha',/tonhal|lazac|pisztráng|pontty|harcsa|(^|\s)hal/,'🐟','Serpenyőben, sütőben vagy wokban készült halételek.']];
const TIP={pizza:['Pizza','🍕'],smoker:['Kamado smoker','🔥'],konyha:['Konyha','🍳']};
const benne=(r,k)=>{const x=KAT.find(y=>y[0]===k);return!!x&&r.tipus===x[2]&&x[3].test((r.nev+(k==='marha'?' '+(r.hozz||[]).filter(h=>h.cs==='hus').map(h=>h.nev).join(' '):'')).toLowerCase())};
const rend=l=>[...l].sort((a,b)=>!!a.minta-!!b.minta||a.nev.localeCompare(b.nev,'hu',{numeric:true}));
const KDV='receptkonyv.kedvencek';try{S.kedv=JSON.parse(localStorage.getItem(KDV))||[]}catch{}
const kedvenc=r=>S.kedv.includes(r.id);
const akt=()=>S.l.find(r=>r.id===S.id);
const rovid=x=>String(x||'').split(/, |\(|\+/)[0].trim();
const adat=r=>`<span class="d">${[r.minta?'Minta':'',hianyok(r).length?'Hiányos':'',rovid(r.ido),r.tipus==='pizza'&&benne(r,'tesztak')?r.adag+' gombóc':rovid(r.ho)||(r.mag?'mag '+rovid(r.mag):'')].filter(Boolean).map(x=>`<span${x==='Hiányos'?' class="hi"':''}>${esc(x)}</span>`).join('')}</span>`;
const csillag=r=>`<button class="kor csil" data-a="kedvel" data-v="${esc(r.id)}" aria-pressed="${kedvenc(r)}" aria-label="${esc(r.nev)}: kedvenc">${ik('kedv')}</button>`;
/** Álló kártya a lapozható sorokba. */
const kartya=r=>`<article class="kar"><button class="nyit" data-a="nyit" data-v="${esc(r.id)}">${kep(r,700)}<h3>${esc(r.nev)}</h3>${adat(r)}</button>${csillag(r)}</article>`;
/** Fekvő kártya a listákba. */
const fekvo=r=>`<button class="fek" data-a="nyit" data-v="${esc(r.id)}">${kep(r,500)}<span class="sz"><h3>${esc(r.nev)}</h3><span class="le">${esc(r.leiras||r.jegyzet||(r.lepesek||[]).join(' '))}</span>${adat(r)}</span></button>`;
const listaK=l=>`<div class="w lis">${l.map(fekvo).join('')}</div>`;
const csempe=(a,v,ikon,c,be)=>`<button data-a="${a}" data-v="${v}" ${be===undefined?'':`aria-pressed="${be}"`}><i aria-hidden="true">${ikon}</i>${c}</button>`;
function rajzol(){document.body.dataset.nez=S.nez;
  app.innerHTML=(S.nez==='urlap'?urlap():S.nez==='beill'?beill():S.nez==='kulcs'?kulcs():S.nez==='hozzaad'?hozzaad():S.nez==='rend'?rendLap():S.nez==='naplo'&&akt()?naploUrlap():S.nez==='recept'&&akt()?recept(akt()):lista())+(['urlap','beill','kulcs','naplo'].includes(S.nez)?'':menu());
  S.nez==='lista'&&racs()}
const menu=()=>{const g=(a,v,i,c,be)=>`<button data-a="${a}" data-v="${v}" ${be?'aria-current="page"':''}>${ik(i)}<span>${c}</span></button>`,l=S.nez==='lista',t=S.ful==='gy'?KAT.find(k=>k[0]===S.kat)?.[2]:S.ful;
  return`<nav class="menu" aria-label="Fő menü">${g('ful','fel','fel','Receptek',l&&!TIP[t])}${g('ful','pizza','pizza','Pizza',l&&t==='pizza')}${g('ful','smoker','smoker','Smoker',l&&t==='smoker')}${g('ful','konyha','konyha','Konyha',l&&t==='konyha')}${S.ir?g('hozzaad','','plusz','Új recept',S.nez==='hozzaad'):''}</nav>`};
const fejlec=(c,j='')=>`<header class="w felso"><button class="kor" data-a="vissza" aria-label="Vissza">${ik('vissza')}</button><h1>${c}</h1>${j||'<span class="kor ures0"></span>'}</header>`;
function lista(){const h=S.hiba?`<p class="w hiba">${esc(S.hiba)}</p>`:'';
  if(S.ful==='gy')return'<div id="racs"></div>';
  if(S.ful==='keres')return`${fejlec('Keresés')}<div class="w"><label class="ker">${ik('keres')}<input id="q" type="search" placeholder="Recept vagy hozzávaló" aria-label="Keresés" value="${esc(S.q)}"></label></div>${h}<div id="racs"></div>`;
  if(TIP[S.ful])return`${fejlec(TIP[S.ful][0])}${h}<div id="racs"></div>`;
  return`<header class="w fej"><div class="eszk"><span class="pir"><button data-a="keresd" data-v="1" aria-label="Keresés">${ik('keres')}</button><button data-a="keresd" aria-label="Szűrés">${ik('szuro')}</button></span></div><h1>Receptek</h1><div class="valt"><button data-a="ful" data-v="fel" aria-pressed="${S.ful==='fel'}">Felfedezés</button><button data-a="ful" data-v="kedv" aria-pressed="${S.ful==='kedv'}">Kedvenceim</button></div></header>${h}${S.ir&&S.kesz&&S.ful==='fel'&&rendKell()?'<div class="w"><button class="rendk" data-a="rend"><b>Receptek rendbetétele</b><span>Változatok összevonása, minták törlése</span></button></div>':''}<div id="racs"></div>
${S.mod==='drive'&&S.ful==='fel'?`<p class="w lab">${S.ir?'<button class="b" data-a="ki">Kilépés a szerkesztésből</button>':'<button class="b" data-a="kulcs">Szerkesztő belépése</button>'}</p>`:''}`}
const sor=(cim,l,a,v)=>l.length?`<section class="sav"><div class="w savf"><h2>${cim}</h2>${a?`<button data-a="${a}" data-v="${v}" aria-label="Több: ${cim.replace(/<i.*?<\/i> ?/,'')}">Több</button>`:''}</div><div class="gor">${l.map(r=>kartya(r)).join('')}</div></section>`:'';
const ures=(c,t)=>`<div class="w ures"><h2>${c}</h2>${t?`<p>${t}</p>`:''}</div>`;
function racs(){const e=$('#racs');if(!e)return;const T=t=>rend(S.l.filter(r=>r.tipus===t)),van=t=>KAT.filter(k=>(!t||k[2]===t)&&S.l.some(r=>benne(r,k[0])));
  if(!S.kesz)return e.innerHTML=ures('Betöltés…');
  if(!S.l.length)return e.innerHTML=ures('Itt még nincs recept',S.ir?'Vegyél fel egyet az Új recept gombbal.':'A receptek hamarosan felkerülnek.')+(S.ir&&S.mod==='drive'?'<p class="w"><button class="b f" data-a="mintak">Kezdő receptek betöltése</button></p>':'');
  if(S.ful==='gy'){const k=KAT.find(x=>x[0]===S.kat),l=rend(S.l.filter(r=>benne(r,S.kat))),f=l.find(r=>r.kep)||l[0];
    return e.innerHTML=`<div class="gyuj"><div class="hero">${f?kep({...f,nev:k[1]+(f.kep?'':' '+f.nev)},1400):''}<div class="gomb"><button class="kor" data-a="vissza" aria-label="Vissza">${ik('vissza')}</button></div></div><div class="w gyf"><h1>${k[1]}</h1><p>${k[5]}</p></div>${l.length?listaK(l):ures('Itt még nincs recept')}</div>`}
  if(S.ful==='keres'){const q=S.q.toLowerCase().trim(),F={pizza:['Pizza',r=>r.tipus==='pizza'],smoker:['Smoker',r=>r.tipus==='smoker'],konyha:['Konyha',r=>r.tipus==='konyha'],kedv:['Kedvenceim',kedvenc],sajat:['Saját',r=>!r.minta],foto:['Fotóval',r=>r.kep]};
    const l=rend(S.l.filter(r=>(!q||(r.nev+' '+(r.hozz||[]).map(h=>h.nev).join(' ')).toLowerCase().includes(q))&&S.sz.every(k=>F[k][1](r))));
    return e.innerHTML=`<div class="gor chip" role="group" aria-label="Szűrők">${Object.entries(F).map(([k,[c]])=>`<button data-a="szuro" data-v="${k}" aria-pressed="${S.sz.includes(k)}">${c}</button>`).join('')}</div>`+(l.length?`<p class="w db">${l.length} recept</p>`+listaK(l):ures('Nincs találat','Próbálj rövidebb szót, vagy vegyél ki egy szűrőt.'))}
  if(S.ful==='kedv'){const l=rend(S.l.filter(kedvenc));return e.innerHTML=l.length?listaK(l):ures('Még nincs kedvenced','Koppints egy recepten a csillagra. A kedvencek ezen az eszközön maradnak meg.')}
  if(TIP[S.ful]){const l=T(S.ful),ks=van(S.ful),volt=new Set;
    const cs=`<div class="gor kat" role="group" aria-label="Kategória">${csempe('szur','',TIP[S.ful][1],'Mind',!S.kat)}${ks.map(k=>csempe('szur',k[0],k[4],k[1],S.kat===k[0])).join('')}</div>`;
    if(S.kat)return e.innerHTML=cs+listaK(l.filter(r=>benne(r,S.kat)));
    const sorok=ks.map(k=>{const x=l.filter(r=>benne(r,k[0])&&!volt.has(r.id));x.forEach(r=>volt.add(r.id));return sor(`<i aria-hidden="true">${k[4]}</i> ${k[1]}`,x,'kat',k[0])}).join('');
    return e.innerHTML=cs+sorok+sor('Egyéb',l.filter(r=>!volt.has(r.id)))}
  const P=T('pizza'),K=T('smoker'),Q=T('konyha');
  e.innerHTML=`<section class="sav"><div class="w"><h2>Kategóriák</h2></div><div class="gor kat">${van().map(k=>csempe('kat',k[0],k[4],k[1])).join('')}</div></section>
<section class="sav"><div class="w"><h2>Mit készítesz ma?</h2><div class="tipk">${[['pizza',P],['smoker',K],['konyha',Q]].filter(x=>x[1].length).map(([t,l])=>`<button data-a="ful" data-v="${t}">${kep(l.find(r=>r.kep)||l[0],700)}<b>${TIP[t][0]}</b><span class="d">${l.length} recept</span></button>`).join('')}</div></div></section>
${sor('<i aria-hidden="true">🍕</i> Pizza',P,'ful','pizza')}${sor('<i aria-hidden="true">🔥</i> Kamado smoker',K,'ful','smoker')}${sor('<i aria-hidden="true">🍳</i> Konyha',Q,'ful','konyha')}`}
/** Mi hiányzik a főzhető recepthez; magától eltűnik, ha kitöltöd. */
function hianyok(r){const h=(r.hozz||[]).filter(x=>x.nev),p=r.tipus==='pizza',l=[];if(r.minta)return l;
  if(p){const a=arany(r);if(a&&!a.so)l.push('só')}
  else{if(!h.length||h.some(x=>!szam(x.m)&&x.e!=='ízlés szerint'))l.push('mennyiségek');if(!r.ho)l.push('hőfok')}
  return l}
const MA=()=>{const d=new Date;return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const nap10=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')?d.replace(/-/g,'. ')+'.':'Dátum nélkül';
/** Legújabb elöl; azonos napon a később felvett van előbb. */
const naploRend=r=>(r.naplo||[]).map((x,i)=>({...x,i})).sort((a,b)=>(b.d||'').localeCompare(a.d||'')||b.i-a.i);
const csill=n=>n?`<span class="ert" role="img" aria-label="${n} csillag az 5-ből">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`:'';
function emlek(r){const x=naploRend(r).find(x=>x.valt&&!x.kesz);return x?`<section class="eml"><h2>Ezt változtatnám</h2><p>${esc(x.valt)}</p><div class="sor"><small>${nap10(x.d)}</small>${S.ir?`<button class="b" data-a="beepit" data-v="${esc(x.id)}" ${S.ment?'disabled':''}>Beépítettem</button>`:''}</div></section>`:''}
function naploLista(r){const l=naploRend(r);if(!l.length&&!S.ir)return'';
  return`<section><h2>Sütésnapló</h2>${S.ir?'<button class="b f uj" data-a="naplo">Új bejegyzés</button>':''}${l.length?`<div class="nap">${l.map(x=>`<article><header><b>${nap10(x.d)}</b>${csill(x.cs)}</header>${x.cim||x.menny?`<p class="hal">${esc([x.cim,x.menny].filter(Boolean).join(' · '))}</p>`:''}${x.kep?`<span class="kep"><img src="${esc(kepUrl(x.kep,900))}" alt="Fotó a sütésről" loading="lazy"></span>`:''}${x.valt?`<p><strong>Ezt változtatnám:</strong> ${esc(x.valt)}${x.kesz?' <em>Beépítve</em>':''}</p>`:''}${x.megj?`<p class="jegy">${esc(x.megj)}</p>`:''}${S.ir?`<button class="b kicsi" data-a="naplo" data-v="${esc(x.id)}">Szerkesztés</button>`:''}</article>`).join('')}</div>`:'<p class="hal">Még nincs bejegyzés. A következő sütés után egy perc alatt kitölthető.</p>'}</section>`}
function naploUrlap(){const x=S.nf,r=akt();return`<div class="w"><form id="naploF"><div class="sor"><button type="button" class="b" data-a="megse">Mégse</button></div><h1>${x.id?'Bejegyzés szerkesztése':'Új bejegyzés'}</h1><p class="hal">${esc(r.nev)}</p>
<div class="ket"><label>Dátum<input id="nd" data-n="d" type="date" max="${MA()}" value="${esc(x.d)}"></label><label>Mennyiség<input id="nm" data-n="menny" maxlength="60" value="${esc(x.menny)}"></label></div>
<div class="cst" role="group" aria-label="Értékelés">${[1,2,3,4,5].map(i=>`<button type="button" data-a="ertek" data-v="${i}" aria-pressed="${x.cs>=i}" aria-label="${i} csillag">★</button>`).join('')}</div>
<label>Mit változtatnál legközelebb?<textarea id="nv" data-n="valt" rows="3" maxlength="1000">${esc(x.valt)}</textarea></label>
<label>Megjegyzés, időpontok, hőfokok (nem kötelező)<textarea id="nj" data-n="megj" rows="4" maxlength="4000">${esc(x.megj)}</textarea></label>
<div class="sor" style="margin-top:16px"><label class="b fajl">${x.kep?'Másik fotó':'Fotó hozzáadása'}<input type="file" id="nfoto" accept="image/*"></label>${x.kep?'<button type="button" class="b" data-a="nkepki">Fotó törlése</button>':''}</div>${x.kep?`<span class="kep" style="margin-top:12px"><img src="${esc(kepUrl(x.kep,900))}" alt="Feltöltött fotó"></span>`:''}
<p class="kis">A naplót az is látja, akinek elküldöd a linket.</p><p class="hiba" id="fh"></p><div class="sor" style="margin-top:12px"><button class="b f" ${S.ment?'disabled':''}>${S.ment?'Mentés…':'Mentés'}</button>${x.id?`<button type="button" class="b" data-a="ntorol">${S.torol?'Biztosan törlöd?':'Bejegyzés törlése'}</button>`:''}</div></form></div>`}
/** Egyszeri rendbetétel: a változatok naplóbejegyzésként kerülnek az alapreceptbe, a minták törlődnek. */
const OSSZE=[{alap:'burger-2',nev:'Burger',tobbi:['burger-1']},{alap:'biga-6-gomboc',nev:'Biga tészta',tobbi:['biga-4-gomboc','biga-16-gomboc']}];
function rendTerv(){const R=id=>S.l.find(r=>r.id===id);return{o:OSSZE.map(o=>({...o,a:R(o.alap),t:o.tobbi.map(R).filter(Boolean)})).filter(o=>o.a&&o.t.length),m:S.l.filter(r=>r.minta)}}
const rendKell=()=>{const t=rendTerv();return t.o.length+t.m.length>0};
function osszevon(o){const a=JSON.parse(JSON.stringify(o.a)),lista=r=>(r.hozz||[]).filter(h=>h.nev).map(h=>`${h.nev}: ${szam(h.m)?menny(h.m)+' '+h.e:'nincs megadva'}`).join('\n'),burger=o.alap==='burger-2';
  const be=(r,kesz)=>({id:'valt-'+r.id,d:'',cim:'Korábbi változat: '+r.nev,menny:`${menny(r.adag)} ${r.adagE}`,cs:0,valt:burger?r.jegyzet||'':'',kesz,megj:[[r.ho,r.ido].filter(Boolean).join(', '),lista(r),(r.lepesek||[]).join('\n'),burger?'':r.jegyzet].filter(Boolean).join('\n\n'),kep:r.kep||null});
  const uj=o.t.map(r=>be(r,true));if(burger&&a.jegyzet){uj.push({...be(a,false),kep:null});a.jegyzet=''}
  a.naplo=uj.filter(x=>!(a.naplo||[]).some(y=>y.id===x.id)).concat(a.naplo||[]);a.nev=o.nev;return a}
function rendLap(){const t=rendTerv(),db=S.l.length-t.m.length-t.o.reduce((n,o)=>n+o.t.length,0);return`${fejlec('Receptek rendbetétele')}<div class="w rendl"><p>${S.l.length} receptből ${db} marad.</p>${t.o.map(o=>`<article><h2>${esc(o.nev)}</h2><p>Alap: ${esc(o.a.nev)}. Naplóbejegyzésként megmarad: ${esc(o.t.map(r=>r.nev).join('; '))}.</p></article>`).join('')}${t.m.length?`<article><h2>${t.m.length} mintarecept törlődik</h2><p>${esc(t.m.map(r=>r.nev).join(', '))}</p></article>`:''}<p class="hal">A törölt receptek sora megmarad a Drive-on lévő adattáblában, onnan visszaállíthatók.</p><p class="hiba" id="fh"></p><button class="b f" data-a="rendez" ${S.ment?'disabled':''}>${S.ment?'Folyamatban…':'Rendbetétel indítása'}</button></div>`}
const hozzaad=()=>`${fejlec('Új recept')}<div class="w hoza">${[['uj','pizza','pizza','Új pizzarecept'],['uj','smoker','smoker','Új smoker recept'],['uj','konyha','konyha','Új konyhai recept'],['beill','pizza','szerk','Pizza jegyzet beillesztése'],['beill','smoker','szerk','Smoker jegyzet beillesztése'],['beill','konyha','szerk','Konyhai jegyzet beillesztése']].map(x=>`<button data-a="${x[0]}" data-v="${x[1]}">${ik(x[2])}<span>${x[3]}</span></button>`).join('')}</div>`;
function recept(r){const p=r.tipus==='pizza';if(!S.n){S.n=r.adag||1;S.w=Math.round(alapW(r))||250}
  const t=[['Sütési hőfok',r.ho],['Sütési idő',r.ido],['Kelesztés',r.kel],['Maghőmérséklet',r.mag],['Füstölőfa',r.fa]].filter(x=>x[1]);
  return`<article class="resz"><div class="hero">${kep(r,1400)}<div class="gomb"><button class="kor" data-a="vissza" aria-label="Vissza">${ik('vissza')}</button><span></span>${S.ir?`<button class="kor" data-a="szerk" aria-label="Szerkesztés">${ik('szerk')}</button>`:''}${S.mod==='drive'?`<button class="kor" data-a="link" aria-label="Link megosztása">${ik('link')}</button>`:''}${csillag(r)}</div></div>
<div class="lap"><div class="fo"><h1>${esc(r.nev)}</h1>${r.leiras?`<p>${esc(r.leiras)}</p>`:''}${hianyok(r).length?`<p class="hi">Hiányzik: ${hianyok(r).join(', ')}</p>`:''}${t.length?`<dl class="teny">${t.map(x=>`<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>`:''}</div>
${emlek(r)}<section class="kalk"><h2>Mennyit készítesz?</h2><div class="ket"><div><label for="kn">${p?'Gombóc (db)':'Mennyiség ('+esc(r.adagE||'kg')+')'}</label><div class="lep"><button data-a="n" data-v="-1" aria-label="Kevesebb">−</button><input id="kn" inputmode="decimal" value="${menny(S.n)}"><button data-a="n" data-v="1" aria-label="Több">+</button></div></div>${p&&alapW(r)?`<div><label for="kw">Gombóc súlya (g)</label><div class="lep"><button data-a="w" data-v="-1" aria-label="Kisebb gombóc">−</button><input id="kw" inputmode="numeric" value="${S.w}"><button data-a="w" data-v="1" aria-label="Nagyobb gombóc">+</button></div></div>`:''}</div><p id="ossz"></p></section>
<section id="hozz" class="hozp"></section>
${(r.lepesek||[]).length?`<section><h2>Elkészítés</h2><ol class="lepes">${r.lepesek.map(l=>`<li><span>${esc(l)}</span></li>`).join('')}</ol></section>`:''}
${r.jegyzet?`<section><h2>Jegyzet</h2><p class="jegy">${esc(r.jegyzet)}</p></section>`:''}
${naploLista(r)}
<div class="kis">${r.forras?`<p>Forrás: ${/^https:\/\//.test(r.forras)?`<a href="${esc(r.forras)}">${esc(r.forras)}</a>`:esc(r.forras)}</p>`:''}${r.kep?.oldal&&/^https:\/\//.test(r.kep.oldal)?`<p>Kép: <a href="${esc(r.kep.oldal)}">${esc(r.kep.szerzo||'Wikimedia Commons')}</a>${r.kep.licenc?', '+esc(r.kep.licenc):''}</p>`:''}</div></div></article>`}
function hozzavalok(){const r=akt(),e=$('#hozz');if(!r||!e)return;const p=r.tipus==='pizza',a=p&&arany(r);
  $('#ossz').textContent=p&&alapW(r)?`${menny(S.n*S.w)} g tészta összesen${a&&a.viz?`, hidratáció ${Math.round(a.viz)}%, só ${menny(a.so)}%`:''}`:p?'A tészta grammban megadott hozzávalói nélkül csak a darabszám számolható át.':r.tipus==='konyha'?'A főzési idő nem arányos a mennyiséggel: a belső hőmérséklet és az állag dönt.':'A sütési idő nem arányos a súllyal: a maghőmérséklet dönt.';
  e.innerHTML='<h2>Hozzávalók</h2>'+Object.entries(CS[r.tipus]).map(([k,c])=>{const h=(r.hozz||[]).map((x,i)=>({...x,i})).filter(x=>x.cs===k&&x.nev);return h.length?`<p class="cs">${c}</p><ul class="hoz">${h.map(x=>`<li><label><input type="checkbox" id="p${x.i}" data-p="${x.i}" ${S.pipa[x.i]?'checked':''}><span>${esc(x.nev)}</span><b>${esc(menny(szoroz(r,x,S.n,S.w))+' '+(x.e||''))}</b></label></li>`).join('')}</ul>`:''}).join('')}
const mezo=(k,c,o='')=>`<label>${c}<input id="f-${k}" data-k="${k}" value="${esc(S.f[k])}" ${o}></label>`;
function urlap(){const f=S.f,p=f.tipus==='pizza';return`<div class="w"><form id="urlap"><div class="sor"><button type="button" class="b" data-a="megse">Mégse</button></div><h1>${f.id?'Recept szerkesztése':'Új recept'}</h1>
${kep(f,900)}<div class="sor" style="margin-top:12px"><label class="b fajl">Fotó feltöltése<input type="file" id="foto" accept="image/*"></label>${S.mod!=='claude'?'<button type="button" class="b" data-a="keres">Kép keresése a neten</button>':''}${f.kep?'<button type="button" class="b" data-a="kepki">Kép törlése</button>':''}</div>${S.tal?`<div class="tal">${S.tal.map((x,i)=>`<button type="button" data-a="valaszt" data-v="${i}"><img src="${esc(x.mini)}" alt="${esc(x.cim)}"><span>${esc(x.licenc)}</span></button>`).join('')||'<p>Nincs találat. Próbáld angol névvel.</p>'}</div>`:''}
<label>Típus<select id="f-tipus" data-k="tipus">${[['pizza','Pizza'],['smoker','Smoker'],['konyha','Konyha']].map(([v,c])=>`<option value="${v}" ${f.tipus===v?'selected':''}>${c}</option>`).join('')}</select></label>
${mezo('nev','Név','required maxlength="90"')}${mezo('leiras','Rövid leírás')}${mezo('adag',p?'Hány gombócra szól a recept?':f.tipus==='konyha'?'Hány adagra szól a recept?':'Mennyi húsra szól a recept?','inputmode="decimal"')}${p?'':mezo('adagE',f.tipus==='konyha'?'Egység (adag vagy db)':'Egység (kg vagy db)')}
${mezo('ho','Sütési hőfok')}${mezo('ido','Sütési idő')}${p?mezo('kel','Kelesztés'):mezo('mag','Maghőmérséklet')+(f.tipus==='smoker'?mezo('fa','Füstölőfa'):'')}
<h2>Hozzávalók</h2><p class="kis">${p?'A tészta hozzávalóit (a vizet is) grammban add meg: ebből számol a kalkulátor.':f.tipus==='konyha'?'A megadott adagszámhoz tartozó mennyiségeket írd be.':'A megadott húsmennyiséghez tartozó adagokat írd be.'}</p>
${f.hozz.map((h,i)=>`<div class="hs"><select id="hc${i}" data-h="${i}.cs" aria-label="Csoport">${Object.entries(CS[f.tipus]).map(([k,c])=>`<option value="${k}" ${h.cs===k?'selected':''}>${c}</option>`).join('')}</select><input id="hn${i}" data-h="${i}.nev" value="${esc(h.nev)}" placeholder="Hozzávaló" aria-label="Hozzávaló neve"><input id="hm${i}" data-h="${i}.m" value="${esc(h.m)}" inputmode="decimal" placeholder="0" aria-label="Mennyiség"><select id="he${i}" data-h="${i}.e" aria-label="Egység">${(h.cs==='teszta'?['g']:EGYS).map(e=>`<option ${h.e===e?'selected':''}>${e}</option>`).join('')}</select><button type="button" class="b" style="padding:0" data-a="hdel" data-v="${i}" aria-label="${esc(h.nev||'Sor')} törlése">×</button></div>`).join('')}
<button type="button" class="b" style="margin-top:12px" data-a="hadd">Hozzávaló hozzáadása</button>
<label>Elkészítés, soronként egy lépés<textarea id="f-lepesek" data-k="lepesek" rows="8">${esc(f.lepesek.join('\n'))}</textarea></label><label>Jegyzet<textarea id="f-jegyzet" data-k="jegyzet">${esc(f.jegyzet)}</textarea></label>${mezo('forras','Forrás (link vagy név)')}
<p class="hiba" id="fh"></p><div class="sor" style="margin-top:20px"><button class="b f" ${S.ment?'disabled':''}>${S.ment?'Mentés…':'Mentés'}</button>${f.id?`<button type="button" class="b" data-a="torol">${S.torol?'Biztosan törlöd?':'Recept törlése'}</button>`:''}</div></form></div>`}
const beill=()=>`<div class="w"><form id="beillF"><div class="sor"><button type="button" class="b" data-a="megse">Mégse</button></div><h1>Jegyzet beillesztése</h1><p>Másold ki egy recept szövegét a Jegyzetekből, és illeszd be ide. Az első sor lesz a név. Mentés előtt átnézheted.</p><label>A recept szövege<textarea id="bsz" rows="14" required>${esc(S.bsz||'')}</textarea></label><button class="b f" style="margin-top:16px">Recept felismerése</button></form></div>`;
const kulcs=()=>`<div class="w"><form id="kulcsF"><div class="sor"><button type="button" class="b" data-a="megse">Mégse</button></div><h1>Szerkesztő belépése</h1><label>Szerkesztőkulcs<input id="kul" type="password" autocomplete="off" required></label><p class="hiba" id="fh"></p><button class="b f" style="margin-top:16px">Belépés</button></form></div>`;

// ------------------------------------------------ adattárak
async function claudeTar(){const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db)return null;
  S.ir=(await user?.canEdit())??false;const as=S.ir?await claude.use('assets'):null;
  db.collection('receptek').onSnapshot(s=>{S.l=s.docs.map(d=>({...d.data(),id:d.id}));kesz()},()=>hibas('A recepteket nem sikerült betölteni.'));
  return{ment:r=>{const{id,...d}=r;return db.doc('receptek/'+id).set(JSON.parse(JSON.stringify(d)))},torol:id=>db.doc('receptek/'+id).delete(),kep:async b=>{if(!as)throw Error('A képfeltöltés itt nem érhető el.');return{t:'asset',id:(await as.upload(b)).id}}}}
const KK='receptkonyv.kulcs',tarolt=()=>{try{return localStorage.getItem(KK)||''}catch{return''}};
async function driveTar(){const url=`https://script.google.com/macros/s/${API_ID}/exec`;
  const hiv=async o=>{const v=await(await fetch(url,o?{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o)}:{})).json();if(!v.ok)throw Error(v.hiba||'Ismeretlen hiba');return v};
  const k=o=>hiv({...o,k:tarolt()}),tolt=async()=>{S.l=(await hiv()).receptek;kesz()};
  tolt().catch(()=>hibas('A recepteket nem sikerült betölteni. Ellenőrizd a netkapcsolatot.'));
  if(tarolt())k({a:'ping'}).then(()=>{S.ir=true;S.nez==='urlap'||frissit()},()=>{});
  return{ment:async r=>{await k({a:'ment',recept:r});await tolt()},torol:async id=>{await k({a:'torol',id});await tolt()},
    kep:async b=>{const s=await new Promise((j,n)=>{const f=new FileReader;f.onload=()=>j(f.result.split(',')[1]);f.onerror=n;f.readAsDataURL(b)});return{t:'drive',id:(await k({a:'kep',adat:s})).id}},
    belep:async x=>{await hiv({a:'ping',k:x});try{localStorage.setItem(KK,x)}catch{}S.ir=true}}}
async function probaTar(){S.ir=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);S.l=await(await fetch('receptek.json')).json();S.hiba=S.ir?'Próbaüzem: a változások nem mentődnek.':'Egyelőre csak mintareceptek láthatók.';setTimeout(kesz);
  return{ment:async r=>{S.l=S.l.filter(x=>x.id!==r.id).concat(r)},torol:async id=>{S.l=S.l.filter(x=>x.id!==id)},kep:async b=>({t:'helyi',url:URL.createObjectURL(b)})}}
function kesz(){S.kesz=true;if(S.mod!=='proba')S.hiba='';frissit()}
function hibas(s){S.kesz=true;S.hiba=s;frissit()}
function frissit(){if(S.nez==='lista'||S.nez==='recept'){rajzol();hozzavalok()}}

/** Szabad felhasználású képek keresése a Wikimedia Commonsban (szerző és licenc mentésével). */
async function kepKeres(q){const u='https://commons.wikimedia.org/w/api.php?'+new URLSearchParams({action:'query',generator:'search',gsrnamespace:6,gsrlimit:12,gsrsearch:q+' filetype:bitmap',prop:'imageinfo',iiprop:'url|extmetadata',iiextmetadatafilter:'Artist|LicenseShortName',iiurlwidth:960,format:'json',origin:'*'});
  const v=await(await fetch(u)).json();if(v.error)throw Error('túlterhelt');const sima=h=>new DOMParser().parseFromString(h||'','text/html').body.textContent.trim().slice(0,80);
  return Object.values(v.query?.pages||{}).sort((a,b)=>a.index-b.index).map(p=>{const i=p.imageinfo[0],m=i.extmetadata||{};return{cim:p.title,mini:i.thumburl.split("?")[0],url:i.thumburl.split("?")[0],oldal:i.descriptionurl,szerzo:sima(m.Artist?.value),licenc:sima(m.LicenseShortName?.value)}}).filter(x=>/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(x.url))}
async function kicsinyit(f){const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise((j,n)=>c.toBlob(x=>x?j(x):n(Error('kép')),'image/jpeg',.84))}

// ------------------------------------------------ műveletek
const HASH={fel:'receptek',kedv:'kedvenceim',keres:'kereses',pizza:'pizza',smoker:'smoker',konyha:'konyha'};
history.scrollRestoration='manual';
function ugras(nez,id=null){Object.assign(S,{nez,id,n:0,w:0,pipa:{},tal:null,torol:false});const h=nez==='recept'?'#r-'+id:S.ful==='gy'?'#k-'+S.kat:'#'+HASH[S.ful];if(location.hash!==h){history.replaceState({y:scrollY},'');history.pushState(null,'',h);S.be++}rajzol();hozzavalok();scrollTo(0,0)}
function cimbol(e){const h=location.hash,m=/^#r-([\w-]+)$/.exec(h),g=KAT.find(k=>'#k-'+k[0]===h);if(e)S.be=Math.max(0,S.be-1);
  if(g)Object.assign(S,{ful:'gy',kat:g[0]});else if(!m){const f=Object.keys(HASH).find(k=>'#'+HASH[k]===h)||'fel';if(f!==S.ful)Object.assign(S,{ful:f,kat:''})}
  if(TIP[S.ful])S.t=S.ful;Object.assign(S,{nez:m?'recept':'lista',id:m?m[1]:null,n:0,w:0,pipa:{}});rajzol();hozzavalok();scrollTo(0,e?.state?.y||0)}
addEventListener('popstate',cimbol);
const lepesKoz=()=>akt()?.tipus==='smoker'&&akt().adagE==='kg'?.5:1;
const M={
  ful(v){Object.assign(S,{ful:v,kat:'',q:''});if(TIP[v])S.t=v;ugras('lista')},
  kat(v){S.t=KAT.find(k=>k[0]===v)[2];Object.assign(S,{ful:'gy',kat:v,q:''});ugras('lista')},szur(v){S.kat=S.kat===v?'':v;racs()},
  keresd(v){Object.assign(S,{ful:'keres',kat:'',q:'',sz:[]});ugras('lista');if(v)$('#q').focus()},szuro(v){S.sz=S.sz.includes(v)?S.sz.filter(x=>x!==v):S.sz.concat(v);racs()},
  nyit(v){ugras('recept',v)},vissza(){if(S.nez==='hozzaad'||S.nez==='rend')return M.megse();if(S.be)return history.back();Object.assign(S,{ful:'fel',kat:''});ugras('lista')},hozzaad(){S.nez='hozzaad';rajzol();scrollTo(0,0)},
  kedvel(v){S.kedv=S.kedv.includes(v)?S.kedv.filter(x=>x!==v):S.kedv.concat(v);try{localStorage.setItem(KDV,JSON.stringify(S.kedv))}catch{}
    document.querySelectorAll('.csil').forEach(b=>b.dataset.v===v&&b.setAttribute('aria-pressed',S.kedv.includes(v)))},
  n(v){const l=lepesKoz();S.n=Math.max(l,Math.min(200,S.n+l*v));$('#kn').value=menny(S.n);hozzavalok()},
  w(v){S.w=Math.max(50,Math.min(2000,S.w+5*v));$('#kw').value=S.w;hozzavalok()},
  async mintak(){uzen('Receptek betöltése…');try{for(const r of await(await fetch('receptek.json')).json())await tar.ment(r);uzen('A receptek bekerültek.')}catch{uzen('A betöltés nem sikerült. Próbáld újra.')}},
  uj(v){S.t=v||S.t;S.f=uj(S.t);S.nez='urlap';S.tal=null;S.torol=false;rajzol();scrollTo(0,0)},
  szerk(){S.f=JSON.parse(JSON.stringify({...uj(akt().tipus),...akt()}));S.nez='urlap';S.tal=null;S.torol=false;rajzol();scrollTo(0,0)},
  beill(v){S.t=v||S.t;S.nez='beill';rajzol();scrollTo(0,0)},kulcs(){S.nez='kulcs';rajzol()},ki(){try{localStorage.removeItem(KK)}catch{}S.ir=false;rajzol()},
  naplo(v){const r=akt(),x=(r.naplo||[]).find(y=>y.id===v);S.nf=x?{...x}:{id:'',d:MA(),menny:`${menny(S.n)} ${r.adagE||''}`.trim(),cs:0,valt:'',megj:'',kep:null};S.nez='naplo';S.torol=false;rajzol();scrollTo(0,0)},
  ertek(v){S.nf.cs=S.nf.cs===+v?0:+v;document.querySelectorAll('.cst button').forEach((b,i)=>b.setAttribute('aria-pressed',i<S.nf.cs))},nkepki(){S.nf.kep=null;rajzol()},
  async ntorol(){if(!S.torol){S.torol=true;return rajzol()}naploMent((akt().naplo||[]).filter(x=>x.id!==S.nf.id),'Bejegyzés törölve.')},
  beepit(v){naploMent(akt().naplo.map(x=>x.id===v?{...x,kesz:true}:x),'Beépítettként jelölve.')},
  rend(){S.nez='rend';rajzol();scrollTo(0,0)},
  async rendez(){if(S.ment)return;S.ment=true;rajzol();try{const t=rendTerv();for(const o of t.o){const a=osszevon(o);await tar.ment(a);S.nez='rend';for(const r of o.t)await tar.torol(r.id)}for(const r of t.m)await tar.torol(r.id);S.ment=false;S.ful='fel';S.nez='lista';rajzol();scrollTo(0,0);uzen('Kész, a receptek rendben vannak.')}catch{S.ment=false;S.nez='rend';rajzol();$('#fh').textContent='Megszakadt. Ami elkészült, megmaradt; indítsd újra, onnan folytatja.'}},
  megse(){S.f=null;S.nf=null;S.tal=null;S.nez=S.id&&akt()?'recept':'lista';rajzol();hozzavalok()},
  hadd(){const u=S.f.hozz.at(-1),p=S.f.tipus==='pizza';S.f.hozz.push({cs:u?.cs||(p?'teszta':S.f.tipus==='konyha'?'fo':'rub'),nev:'',m:'',e:u?.e||'g'});rajzol();$('#hn'+(S.f.hozz.length-1)).focus()},
  hdel(v){S.f.hozz.splice(+v,1);rajzol()},kepki(){S.f.kep=null;rajzol()},
  async keres(){if(!S.f.nev)return uzen('Előbb add meg a recept nevét.');uzen('Képek keresése…');try{S.tal=await kepKeres(S.f.nev);if(S.nez==='urlap')rajzol()}catch{uzen('A képkereső most nem elérhető. Próbáld újra később.')}},
  valaszt(v){const x=S.tal[+v];S.f.kep={t:'url',url:x.url,oldal:x.oldal,szerzo:x.szerzo,licenc:x.licenc};S.tal=null;rajzol()},
  async torol(){if(!S.torol){S.torol=true;return rajzol()}try{await tar.torol(S.f.id);S.t=S.f.tipus;S.f=null;ugras('lista');uzen('Recept törölve.')}catch{uzen('A törlés nem sikerült.')}},
  async link(){try{await navigator.clipboard.writeText(location.href);uzen('Link kimásolva. Aki megnyitja, csak olvasni tudja.')}catch{uzen(location.href)}}};
async function naploMent(naplo,szoveg){if(S.ment)return;const r=JSON.parse(JSON.stringify({...akt(),naplo}));S.ment=true;rajzol();hozzavalok();
  try{await tar.ment(r);S.ment=false;S.nf=null;S.nez='recept';rajzol();hozzavalok();uzen(szoveg)}catch{S.ment=false;rajzol();hozzavalok();const h=$('#fh');h?h.textContent='A mentés nem sikerült. A beírt adatok megmaradtak, próbáld újra.':uzen('A mentés nem sikerült. Próbáld újra.')}}
app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)M[b.dataset.a](b.dataset.v)});
app.addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(t.id==='q'){S.q=t.value;racs()}else if(t.id==='bsz')S.bsz=t.value;
  else if(t.id==='kn'){const n=szam(t.value);if(n>0){S.n=Math.min(n,200);hozzavalok()}}else if(t.id==='kw'){const n=szam(t.value);if(n>0){S.w=Math.min(n,2000);hozzavalok()}}
  else if(d.p)S.pipa[d.p]=t.checked;
  else if(d.n&&S.nf)S.nf[d.n]=t.value;
  else if(d.k&&S.f)S.f[d.k]=d.k==='lepesek'?t.value.split('\n'):t.value;
  else if(d.h&&S.f){const[i,k]=d.h.split('.');S.f.hozz[i][k]=t.value}});
app.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
  if(d.k==='tipus'){const c=Object.keys(CS[S.f.tipus]);S.f.hozz.forEach(h=>{if(!c.includes(h.cs))h.cs=c.at(-1)});S.f.adagE=ADAGE[S.f.tipus];rajzol()}
  else if(d.h?.endsWith('.cs')){const h=S.f.hozz[d.h.split('.')[0]];if(h.cs==='teszta')h.e='g';rajzol()}
  else if(t.id==='nfoto'&&t.files[0]){const x=S.nf;uzen('Kép feltöltése…');try{x.kep=await tar.kep(await kicsinyit(t.files[0]));if(S.nf===x&&S.nez==='naplo')rajzol();uzen('Fotó feltöltve. A mentéssel kerül a naplóba.')}catch{uzen('A képet nem sikerült feltölteni.')}}
  else if(t.id==='foto'&&t.files[0]){const f=S.f;uzen('Kép feltöltése…');try{f.kep=await tar.kep(await kicsinyit(t.files[0]));if(S.f===f&&S.nez==='urlap')rajzol();uzen('Kép feltöltve. A mentéssel kerül a recepthez.')}catch(x){uzen(x.message&&x.message!=='kép'?x.message:'A képet nem sikerült feltölteni.')}}});
app.addEventListener('submit',async e=>{e.preventDefault();
  if(e.target.id==='beillF'){S.f=ertelmez($('#bsz').value,S.t);S.bsz='';S.nez='urlap';S.tal=null;rajzol();scrollTo(0,0);return uzen('Nézd át a felismert adatokat, majd mentsd el.')}
  if(e.target.id==='naploF'){const x={...S.nf,menny:S.nf.menny.trim(),valt:S.nf.valt.trim(),megj:S.nf.megj.trim()};if(x.kep?.t==='helyi'&&S.mod!=='proba')x.kep=null;
    const regi=(akt().naplo||[]).find(y=>y.id===x.id);if(regi&&regi.valt!==x.valt)x.kesz=false;
    return naploMent(regi?akt().naplo.map(y=>y.id===x.id?x:y):[...(akt().naplo||[]),{...x,id:'n'+Date.now().toString(36)}],'Bejegyzés elmentve.')}
  if(e.target.id==='kulcsF'){try{await tar.belep($('#kul').value.trim());S.nez='lista';rajzol();uzen('Szerkesztő mód bekapcsolva.')}catch{$('#fh').textContent='A kulcs nem jó, vagy nincs kapcsolat.'}return}
  const f=S.f,r=JSON.parse(JSON.stringify(f));r.nev=r.nev.trim();r.adag=szam(r.adag);
  if(!r.nev||!(r.adag>0)){$('#fh').textContent=!r.nev?'Adj nevet a receptnek.':'Add meg, hány gombócra, adagra vagy mennyi húsra szól a recept.';return}
  r.hozz=r.hozz.filter(h=>h.nev.trim()).map(h=>({cs:h.cs,nev:h.nev.trim(),m:szam(h.m),e:h.e==='ízlés szerint'&&szam(h.m)?'':h.e||(szam(h.m)?'g':'')}));r.lepesek=r.lepesek.map(s=>s.trim()).filter(Boolean);
  if(r.kep?.t==='helyi'&&S.mod!=='proba')r.kep=null;delete r.minta;
  if(!r.id)r.id=(r.nev.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'recept')+'-'+Date.now().toString(36);
  S.ment=true;rajzol();try{await tar.ment(r);S.ment=false;if(!S.l.some(x=>x.id===r.id))S.l=S.l.concat(r);S.f=null;S.t=r.tipus;ugras('recept',r.id);uzen('Recept elmentve.')}catch(x){S.ment=false;rajzol();$('#fh').textContent='A mentés nem sikerült. A beírt adatok megmaradtak, próbáld újra.'}});

async function indul(m){if(m?.nez)Object.assign(S,m);else cimbol();
  S.mod=API_ID?'drive':window.claude?.use?'claude':'proba';rajzol();hozzavalok();
  const ora=setTimeout(()=>S.kesz||hibas('A betöltés a szokásosnál tovább tart.'),12000);
  try{tar=await({claude:claudeTar,drive:driveTar,proba:probaTar}[S.mod])();if(!tar)hibas('A receptek megtekintéséhez jelentkezz be a Claude-ba.')}catch{hibas('A recepteket nem sikerült betölteni.')}
  if(S.kesz)clearTimeout(ora);frissit()}
window.claude?.hot?.snapshot?.(()=>({t:S.t,ful:S.ful,kat:S.kat,nez:S.nez==='kulcs'||S.nez==='rend'?'lista':S.nez==='naplo'?'recept':S.nez,id:S.id,q:S.q,n:S.n,w:S.w,f:S.f,pipa:S.pipa,bsz:S.bsz}));
window.__teszt={ertelmez,szoroz,alapW,arany};
window.claude?.hot?.ready?window.claude.hot.ready(indul):indul(window.claude?.hot?.data);
}
