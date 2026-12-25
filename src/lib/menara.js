// Logika Menara Koperasi, dipindah dari artefak. Aturan dan gambar di kanvas tidak diubah.
import img_kota from '../assets/menara/kota.webp';
import img_awan from '../assets/menara/awan.webp';
import img_bambu from '../assets/menara/bambu.webp';
import img_katrol from '../assets/menara/katrol.webp';
import img_tali from '../assets/menara/tali.webp';
import img_rumah0 from '../assets/menara/rumah0.webp';
import img_rumah1 from '../assets/menara/rumah1.webp';
import img_rumah2 from '../assets/menara/rumah2.webp';
import img_rumah3 from '../assets/menara/rumah3.webp';
import img_rumah4 from '../assets/menara/rumah4.webp';
import img_kait from '../assets/menara/kait.webp';
import img_bulan from '../assets/menara/bulan.webp';
import img_planet from '../assets/menara/planet.webp';
import img_batu from '../assets/menara/batu.webp';
import img_satelit from '../assets/menara/satelit.webp';
import img_ogin from '../assets/menara/ogin.svg';
import { bantu } from './tempo.js';

export function buatMenara(cv,ui){
const g=cv.getContext('2d');

const L=360,B=170,T=72;               // lebar dunia, lebar & tinggi lantai
const ASET={kota:img_kota,awan:img_awan,bambu:img_bambu,katrol:img_katrol,tali:img_tali,rumah0:img_rumah0,rumah1:img_rumah1,rumah2:img_rumah2,rumah3:img_rumah3,rumah4:img_rumah4,kait:img_kait,bulan:img_bulan,planet:img_planet,batu:img_batu,satelit:img_satelit,ogin:img_ogin};
const IMG={};for(const k in ASET){IMG[k]=new Image();IMG[k].src=ASET[k]}
const VARIAN=5;let berikut=0,tinggi=0,roket=null,roketDi=10,pola;
const FASE=[[0,'Kota'],[8,'Senja'],[15,'Malam'],[22,'Angkasa']];
const acakWarna=()=>berikut=(berikut+1+(Math.random()*(VARIAN-1)|0))%VARIAN;
let H=600,skala=1,menara,jatuh,runtuh,lantai=0,skor=0,nyawa=3,combo=0,goyang=0,kamera=0,waktu=0,aktif=false,pesan=null,jeda=0,suaraOn=true,audio,fase='Kota',raf=0,timerSelesai=0;

function ukur(){
  const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;
  cv.width=r.width*d;cv.height=r.height*d;skala=cv.width/L;H=cv.height/skala;
}
const ro=new ResizeObserver(ukur);ro.observe(cv);ukur();

const ayun=i=>Math.sin(waktu*1.7)*goyang*Math.min(i/8,1.6);
function derek(){
  const cepat=1.7+Math.min(lantai*.045,1.6);
  derek.fase+=derek.dt*cepat;
  return {x:L/2+Math.sin(derek.fase)*(L/2-B/2-8),y:88+Math.cos(derek.fase*2)*7};
}
derek.fase=0;derek.dt=0;
let kait={x:L/2,y:92};
// posisi layar: tanah ada di bawah, kamera naik mengikuti menara
const yLantai=i=>H-44-(i+1)*T+kamera;

function mulai(){
  menara=[];jatuh=runtuh=roket=null;tinggi=0;roketDi=10;berikut=0;lantai=skor=combo=goyang=kamera=0;nyawa=3;pesan=null;jeda=0;aktif=true;
  clearTimeout(timerSelesai);hud();
}
function hud(){ui.hud({lantai,skor,nyawa})}

function lepas(){
  if(!aktif||jatuh||jeda>0)return;
  jatuh={x:kait.x,y:kait.y+40,v:60,w:berikut};acakWarna();
  bunyi(300,.06);
}
function tulis(t){pesan={t,u:1.2};ui.pesan?.(t)}

function mendarat(){
  const n=menara.length,atas=menara[n-1];
  let x=jatuh.x;
  if(atas){
    const pusat=atas.x+ayun(n-1),beda=x-pusat;
    if(Math.abs(beda)>B*.42){runtuh={...jatuh,vx:Math.sign(beda)*110,a:0};jatuh=null;salah();return}
    if(Math.abs(beda)<7){x=pusat;combo++;goyang*=.6;tulis(combo>1?`PAS! x${combo}`:'PAS!');bunyi(660+combo*60,.15)}
    else{combo=0;goyang=Math.min(goyang+Math.abs(beda)*.22,34);bunyi(180,.09)}
  }else bunyi(180,.09);
  menara.push({x:x-ayun(n),w:jatuh.w});jatuh=null;
  lantai=menara.length;skor+=10+combo*15;jeda=.25;
  if(lantai>=roketDi){roket={u:0,arah:roketDi%20?1:-1};tulis(lantai>=22&&roketDi===20?'MENUJU ANGKASA!':'OGIN LEWAT!');roketDi+=10;bunyi(120,.8)}
  // terlalu miring: lantai paling atas tergelincir
  if(atas&&Math.abs(menara[n].x-menara[0].x)>B*.7){
    const b=menara.pop();lantai--;skor=Math.max(0,skor-10);
    runtuh={x:b.x+ayun(n),y:yLantai(n),v:0,w:b.w,vx:Math.sign(b.x-menara[0].x)*90,a:0};
    tulis('TERLALU MIRING!');salah();return;
  }
  hud();
}
function salah(){
  nyawa--;combo=0;jeda=.7;bunyi(90,.3);hud();
  if(nyawa<=0){aktif=false;timerSelesai=setTimeout(selesai,900)}
}
function selesai(){
  let r=0;try{r=+localStorage.getItem('rekorMenara')||0}catch(e){}
  const baru=skor>r;if(baru){r=skor;try{localStorage.setItem('rekorMenara',r)}catch(e){}}
  ui.selesai({baru,lantai,skor,rekor:r});
}
function bunyi(f,d){
  if(!suaraOn)return;
  try{
    audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();
    const o=audio.createOscillator(),v=audio.createGain();
    o.type='triangle';o.frequency.value=f;v.gain.setValueAtTime(.15,audio.currentTime);
    v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);
    o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+d);
  }catch(e){}
}

function kotak(x,y,w,h,isi,r=4){g.fillStyle=isi;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fill()}
function blok(x,y,w){g.drawImage(IMG['rumah'+w],x-B/2,y,B,T+1)}
function pengait(x,y){g.drawImage(IMG.kait,x-9,y-12,18,14)}

// warna langit per ketinggian: siang, senja, malam, angkasa
const LANGIT=[[0,[135,199,242],[214,238,251]],[9,[111,122,196],[255,190,140]],[16,[22,28,70],[84,72,138]],[24,[3,4,14],[20,22,52]]];
function warnaLangit(t,i){
  let k=0;while(k<LANGIT.length-2&&t>LANGIT[k+1][0])k++;
  const a=LANGIT[k],b=LANGIT[k+1],p=Math.max(0,Math.min((t-a[0])/(b[0]-a[0]),1));
  return `rgb(${a[i].map((v,j)=>Math.round(v+(b[i][j]-v)*p))})`;
}
const antara=(t,a,b)=>Math.max(0,Math.min((t-a)/(b-a),1));

// benda langit: bulan, planet, satelit dari gambar; Ogin terbang menggantikan roket
function benda(lukis,x,y,a,besar,putar=0){
  if(!a)return;
  g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(putar);g.scale(besar,besar);lukis();g.restore();
}
function tempel(img,w,x=0,y=0){
  if(!img.width)return;
  const h=w*img.height/img.width;g.drawImage(img,x-w/2,y-h/2,w,h);
}
function kerlip(x,y,r,fase){
  const s=r*(.55+.45*Math.sin(waktu*3+fase));
  g.fillStyle='#fde9b0';g.beginPath();
  g.moveTo(x,y-s);g.quadraticCurveTo(x,y,x+s,y);g.quadraticCurveTo(x,y,x,y+s);g.quadraticCurveTo(x,y,x-s,y);g.quadraticCurveTo(x,y,x,y-s);g.fill();
}
function lukisBulan(){
  g.save();g.rotate(Math.sin(waktu*.8)*.14);
  const napas=1+Math.sin(waktu*1.6)*.025;g.scale(napas,napas);tempel(IMG.bulan,46);
  g.restore();
  kerlip(-30,-16,6,0);kerlip(-34,10,4,2);kerlip(30,-24,4.5,4);
}
// planet melayang; batu kecil mengorbit di depan dan belakangnya
function lukisPlanet(){
  const batu=[0,1,2].map(i=>{const o=waktu*.8+i*2.1;return {x:Math.cos(o)*55,y:Math.sin(o)*17-Math.cos(o)*14,depan:Math.sin(o)>0,w:i?6:10}});
  batu.forEach(b=>{if(!b.depan)tempel(IMG.batu,b.w*.75,b.x,b.y)});
  g.save();g.rotate(Math.sin(waktu*.5)*.07);tempel(IMG.planet,88);g.restore();
  batu.forEach(b=>{if(b.depan)tempel(IMG.batu,b.w,b.x,b.y)});
}
// satelit: sinyal memancar dari kedua antena dan lampunya berkedip
function lukisSatelit(){
  const w=104,h=w*(IMG.satelit.height/IMG.satelit.width||.48);
  const antena=[[-.214,.255,2.45],[.193,-.296,-.6]];
  tempel(IMG.satelit,w);
  antena.forEach(([ax,ay,arah],n)=>{
    const x=ax*w,y=ay*h;
    for(let i=0;i<3;i++){
      const p=(waktu*.8+i/3+n*.15)%1;
      g.save();g.globalAlpha*=1-p;g.beginPath();g.arc(x,y,3+p*13,arah-.6,arah+.6);
      g.lineWidth=1.3;g.lineCap='round';g.strokeStyle='#e8f0f7';g.stroke();g.restore();
    }
    if((waktu*1.4+n*.5)%1<.4){g.fillStyle='#F45B69';g.beginPath();g.arc(x,y,1.9,0,Math.PI*2);g.fill()}
  });
}

// Ogin terbang: lintasan melengkung, badan mengikuti arah, api berkobar, asap tertinggal
function titikRoket(p){
  const u=Math.max(0,p),x=-60+u*(L+120);
  return {x:roket.arah>0?x:L-x,y:H*.82-H*.5*u-H*.34*u*u+Math.sin(u*Math.PI*5)*9};
}
function gambarRoket(){
  const p=roket.u/3.2,kini=titikRoket(p),depan=titikRoket(p+.01);
  const sudut=Math.atan2(depan.y-kini.y,depan.x-kini.x)+Math.PI/2+Math.sin(waktu*9)*.07;
  for(let i=14;i>0;i--){
    const q=p-i*.024;if(q<0)continue;
    const s=titikRoket(q),r=4+i*.9;
    g.fillStyle=`rgba(232,240,247,${.75-i*.048})`;
    g.beginPath();g.arc(s.x+Math.sin(i*2.4+waktu*3)*i*.6,s.y+26+Math.cos(i*1.7+waktu*2)*i*.5,r,0,Math.PI*2);g.fill();
  }
  g.save();g.translate(kini.x,kini.y);g.rotate(sudut);
  const api=Math.sin(waktu*37)*5+Math.sin(waktu*23)*3;
  for(const [w,t,c] of [[9,42,'#F45B69'],[6,32,'#f59e0b'],[3,23,'#fde9b0']]){
    g.fillStyle=c;g.beginPath();g.moveTo(-w,23);g.quadraticCurveTo(-w,34,0,t+api+10);g.quadraticCurveTo(w,34,w,23);g.fill();
  }
  tempel(IMG.ogin,58);
  g.restore();
}

function gambar(){
  g.setTransform(skala,0,0,skala,0,0);
  const t=tinggi,langit=g.createLinearGradient(0,0,0,H);
  langit.addColorStop(0,warnaLangit(t,1));langit.addColorStop(1,warnaLangit(t,2));
  g.fillStyle=langit;g.fillRect(0,0,L,H);

  // bintang, planet, satelit
  const bintang=antara(t,10,18);
  if(bintang){
    for(let i=0;i<70;i++){g.fillStyle=`rgba(255,255,255,${bintang*(.45+.4*Math.sin(waktu*2+i))})`;const u=i%9?1.5:3;g.fillRect(i*97%L,(i*137+kamera*.04)%H,u,u)}
  }
  const angkasa=antara(t,19,25);
  benda(lukisBulan,L-54,H*.21+Math.sin(waktu*.5)*3,antara(t,11,16),1.3);
  benda(lukisPlanet,66,H*.37+Math.sin(waktu*.7)*5,angkasa,1.3);
  benda(lukisSatelit,(waktu*14)%(L+160)-80,H*.55+Math.sin(waktu*1.3)*6,angkasa,1.3,Math.sin(waktu*.6)*.3);

  // awan dan kota dari gambar
  g.globalAlpha=1-antara(t,10,20);
  if(g.globalAlpha){
    for(let i=0;i<5;i++){
      const w=80+i*29%45,x=(i*149+waktu*7)%(L+w)-w,y=((i*181+kamera*.45)%(H+80))-20;
      if(y<H-230+kamera*.45)g.drawImage(IMG.awan,x,y,w,w*.51);
    }
  }
  g.globalAlpha=1;
  const hKota=L*631/900,yKota=H-hKota+kamera;
  if(yKota<H){
    g.drawImage(IMG.kota,0,yKota,L,hKota);
    const gelap=antara(t,5,16)*.45;
    if(gelap){g.fillStyle=`rgba(20,20,60,${gelap})`;g.fillRect(0,yKota+hKota*.45,L,hKota*.55)}
  }
  if(roket)gambarRoket();

  menara.forEach((b,i)=>{const y=yLantai(i);if(y<H&&y>-T)blok(b.x+ayun(i),y,b.w)});
  if(jatuh)blok(jatuh.x,jatuh.y,jatuh.w);
  if(runtuh){g.save();g.translate(runtuh.x,runtuh.y+T/2);g.rotate(runtuh.a);blok(0,-T/2,runtuh.w);g.restore()}

  // bambu, katrol, tali
  for(let x=-30;x<L;x+=96)g.drawImage(IMG.bambu,x,12,96.5,21);
  const gantung=aktif&&!jatuh&&jeda<=0,ujung=gantung?kait.y+30:kait.y;
  g.drawImage(IMG.tali,kait.x-4.5,30,9,ujung-30);
  g.drawImage(IMG.katrol,kait.x-14,11,28,28);
  if(gantung){pengait(kait.x,kait.y+40);blok(kait.x,kait.y+40,berikut)}

  if(pesan){
    g.globalAlpha=Math.min(pesan.u,1);g.font="600 16px 'Plus Jakarta Sans',system-ui";g.textAlign='center';g.textBaseline='middle';
    const w=g.measureText(pesan.t).width+32;
    kotak(L/2-w/2,H*.42-18,w,36,'#fff',8);g.strokeStyle='#e4e4e7';g.lineWidth=1;g.stroke();
    g.fillStyle='#09090b';g.fillText(pesan.t,L/2,H*.42);g.globalAlpha=1;
  }
}

function langkah(dt){
  waktu+=dt;derek.dt=dt;
  tinggi+=(lantai-tinggi)*Math.min(dt*2,1);
  if(roket&&(roket.u+=dt)>3.2)roket=null;
  const f=FASE.filter(f=>lantai>=f[0]).pop()[1];if(fase!==f){fase=f;ui.fase(f)}kait=derek();jeda-=dt;
  if(menara){
    // jaga puncak menara di bawah derek
    const target=Math.max(0,menara.length*T+50-(H-92-40-T-70));
    kamera+=(target-kamera)*Math.min(dt*5,1);
  }
  if(jatuh){
    jatuh.v+=1500*dt;jatuh.y+=jatuh.v*dt;
    const y=yLantai(menara.length);
    if(jatuh.y>=y){jatuh.y=y;mendarat()}
  }
  if(runtuh){runtuh.v+=1200*dt;runtuh.y+=runtuh.v*dt;runtuh.x+=runtuh.vx*dt;runtuh.a+=Math.sign(runtuh.vx)*3*dt;if(runtuh.y>H+T)runtuh=null}
  if(pesan&&(pesan.u-=dt)<=0)pesan=null;
}
menara=[];
let dulu=0;
function putar(ms){langkah(Math.min((ms-dulu)/1000,.033)*bantu.tempo);dulu=ms;gambar();raf=requestAnimationFrame(putar)}
raf=requestAnimationFrame(putar);

cv.addEventListener('pointerdown',lepas);
function tombol(e){
  if(e.code!=='Space'||!aktif||e.target.closest?.('button,a,input'))return;
  e.preventDefault();if(!e.repeat)lepas();
}
addEventListener('keydown',tombol);
return {
  mulai,lepas,
  suara(v){suaraOn=v},
  hancur(){cancelAnimationFrame(raf);clearTimeout(timerSelesai);ro.disconnect();cv.removeEventListener('pointerdown',lepas);removeEventListener('keydown',tombol);audio?.close()}
};
}
