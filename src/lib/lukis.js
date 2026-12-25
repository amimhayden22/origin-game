// Gambar bawaan puzzle, sama persis dengan artefak (digambar dengan canvas).
export function lukis(jenis){
  const c=document.createElement('canvas');c.width=c.height=600;
  const g=c.getContext('2d');
  const oval=(x,y,rx,ry,w,r=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,r,0,Math.PI*2);g.fillStyle=w;g.fill();g.lineWidth=7;g.strokeStyle='#3b2a1c';g.stroke()};
  const t=[['#8fd8ee','#4fae57','#f0d48a','#6b4a2f'],['#ffc9a3','#7b9e4a','#f4a54a','#c66a22'],['#b9c8ff','#3f8f7a','#f4f1ea','#4a4a55']][jenis];
  g.fillStyle=t[0];g.fillRect(0,0,600,600);
  g.fillStyle='#fff';[[90,90],[130,75],[170,95],[450,140],[490,125]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,35,0,7);g.fill()});
  oval(530,60,36,36,'#ffd84d');
  oval(100,560,330,200,t[1]);oval(510,590,310,190,t[1]);
  oval(300,520,130,120,t[2]);                       // badan
  oval(235,585,55,35,t[3]);oval(365,585,55,35,t[3]);
  if(jenis===0){oval(150,270,60,135,t[3],.5);oval(450,270,60,135,t[3],-.5)}
  else{const h=jenis===1?70:130;[[-1,185],[1,415]].forEach(([s,x])=>{g.beginPath();g.moveTo(x-70,230);g.lineTo(x+s*40,h);g.lineTo(x+70,230);g.closePath();g.fillStyle=t[3];g.fill();g.stroke()})}
  if(jenis===2){oval(235,110,32,110,t[2],-.1);oval(365,110,32,110,t[2],.1)}
  oval(300,290,170,155,t[2]);                        // kepala
  oval(365,255,55,62,t[3],-.4);
  [235,365].forEach(x=>{oval(x,265,17,27,'#222');g.fillStyle='#fff';g.beginPath();g.arc(x+5,255,7,0,7);g.fill()});
  oval(300,365,85,60,'#fff6e2');oval(300,338,35,24,'#2b1d14');
  oval(300,408,24,28,'#ff7b8a');
  g.beginPath();g.moveTo(300,362);g.lineTo(300,385);g.moveTo(250,375);g.quadraticCurveTo(275,405,300,385);g.quadraticCurveTo(325,405,350,375);g.stroke();
  oval(300,470,28,28,'#ffd84d');
  return c;
}
