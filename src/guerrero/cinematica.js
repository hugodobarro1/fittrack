// La cuenta atrás en tres planos: 3 los ojos, 2 el reojo, 1 «Atrévete». Dibuja cualquier instante `t` (ms) en orden; dura lo mismo que la de ahora.
import { deCifra, pinta, llena, vierte, TONOS } from "../lib/brocha.js";
// Lo que puede cambiar de un nivel a otro, si su `capas.json` lo trae: brillo de los ojos, piel de la rendija y dónde caen los ojos en el 3 y en el 1
const SUYO={brillo:"#6cc8ff",piel:"#c58571",ojos3:[31,97],ojos1:[[47,167],[109,182]]};
// y en `estilo`: sitio de los dibujos del 2 (d) y del 1 (u), colores del fondo, la banda, las rayas y las brasas, `encima` (el 2 delante del pelo) y `corte` (colores del tajo final, de fuera a dentro)
export const T3=1250,T2=1050,T1=1350,TOTAL=T3+T2+T1;
// El dibujo está pensado en 384x832. `EX` y `EY` es lo que la pantalla enseña de más a cada lado; `MX` y `MY`, lo que se dibuja de más para que el temblor no destape el borde.
let D=2,EX=0,EY=0,MX=40,MY=40,ax=14,ay2=14;
const W=384,H=832,AW=128,AH=278,NEG=["#ffffff","#ffffff","#f1ece8","#d9cfca"],aj=x=>Math.max(0,Math.min(1,x));
const az=(s)=>()=>{s|=0;s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
let R=az(5);
const lz=(w,h)=>{const o=document.createElement("canvas");o.width=w;o.height=h;const y=o.getContext("2d");y.imageSmoothingEnabled=false;return[o,y]};
const hoja=()=>{const[o,y]=lz(Math.ceil((W+2*MX)*D),Math.ceil((H+2*MY)*D));y.setTransform(D,0,0,D,MX*D,MY*D);return[o,y]};
const pega=(y,o,X=0,Y=0)=>y.drawImage(o,X-MX,Y-MY,o.width/D,o.height/D),lleno=(y,c)=>{y.fillStyle=c;y.fillRect(-MX,-MY,W+2*MX,H+2*MY)};
export const FRASES=["LA ÚLTIMA VEZ, 20 KILOS","¿ESO ERA TODO?","ATRÉVETE"];
// Lienzo para una pantalla de w x h: más ancha de 0,6 se queda en columna
export function mide(w,h,dpr=1){const an=Math.min(w,h*.6),k=Math.min(an/W,h/H),d=Math.min(2,dpr)*k;return{k,D:d,EX:(an/k-W)/2,EY:(h/k-H)/2,ancho:Math.round(an),pw:Math.round(an*Math.min(2,dpr)),ph:Math.round(h*Math.min(2,dpr))}}
const borra=(o,y)=>{y.save();y.setTransform(1,0,0,1,0,0);y.clearRect(0,0,o.width,o.height);y.restore()};
const tri=(y,p,c)=>{const Y=p.map(q=>q[1]);y.fillStyle=c;for(let j=Math.max(-40,Math.floor(Math.min(...Y)));j<=Math.min(340,Math.max(...Y));j++){const k=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if((a[1]<=j+.5)!==(b[1]<=j+.5))k.push(a[0]+(j+.5-a[1])/(b[1]-a[1])*(b[0]-a[0]))}k.sort((a,b)=>a-b);for(let i=0;i+1<k.length;i+=2){const l=Math.round(k[i]),r=Math.round(k[i+1]);if(r>l)y.fillRect(l,j,r-l,1)}}};
const rayos=(y,cx,cy,r0,n,g,c,R,L=700)=>{for(let k=0;k<n;k++){const a=(k+R()*.8)/n*6.283,r=r0*(.85+R()*.5),w=g*(.3+R());tri(y,[[cx+Math.cos(a)*r,cy+Math.sin(a)*r*1.25],[cx+Math.cos(a-w)*L,cy+Math.sin(a-w)*L],[cx+Math.cos(a+w)*L,cy+Math.sin(a+w)*L]],c)}};
export async function monta({medida=mide(384,832,2),frases=FRASES,quieta=false,capas:JU,src=n=>"planos/"+n+".png"}={}){
  const C={d:[-38,68],u:[-20,15],fondo:"#e8322b",rayo:"#0b0b0b",vel:["#8f1f1a","#3a1110"],banda:"#e8322b",tinta:"#0b0b0b",corte:["#fff"],tonos:TONOS,uno:NEG,oscuro:"#5c1512",brasa:["#ff6f58","#ff4433","#e03029","#ffd0a0"],c2:[86,120,206],c1:[50,98,176],...JU.estilo},{brillo,piel,ojos3,ojos1}={...SUYO,...JU};
  const TT=C.tonos;({D,EX,EY}=medida);MX=EX+40;MY=EY+40;ax=Math.ceil(MX/3);ay2=Math.ceil(MY/3);const PW=medida.pw,PH=medida.ph;
  const I={};const pon=n=>new Promise((r,x)=>{const i=new Image();i.onload=()=>{I[n]=i;r()};i.onerror=()=>x(new Error(n));i.src=src(n)});
  await Promise.all(["t0","t1","t2","t3","d0","d1","u0","u1","u2","uo",...JU.t.map((_,i)=>"tm"+i),...JU.d.map((_,i)=>"dm"+i),...JU.u.flatMap((_,i)=>["um"+i,"uk"+i])].map(pon));
  // capas de pintura hechas una vez
  const banda=(Y,al,s,o,inc=-.05)=>llena(Array.from({length:90},(_,i)=>{const t=i/89;const a=Math.max(al*.9,MX+12),b=Math.max(al,MX+12);return[-a+t*(W+a+b),Y+(t-.5)*W*inc*2]}),al/2,s,o);
  const tajo=[.2,.62,1].map(k=>[118,103].map(a=>llena(Array.from({length:90},(_,i)=>{const t=i/89;return[-190+t*(W+400),540+(.5-t)*46]}),a*k+(a>110?(1-k)*6:0),5,{huecos:0})));
  const b2=banda(738,104,3),b1=banda(786,82,11);
  // fondos: pocos dibujos que se turnan
  const f3=[0,1,2].map(k=>{const[o,y]=lz(AW+2*ax,AH+2*ay2);y.translate(ax,ay2);rayos(y,64,178,70+k*7,54,.018,C.oscuro,az(8+k),320);return o});
  const f1=[0,1,2,3].map(k=>{const[o,y]=lz(AW+2*ax,AH+2*ay2);y.fillStyle=C.fondo;y.fillRect(0,0,o.width,o.height);y.translate(ax,ay2);rayos(y,70,150,40+k*5,60,.026,C.rayo,az(21+k),420);return o});
  const g=az(31),vel=Array.from({length:64},()=>({y:g()*AH,l:34+g()*95,g:1+g()*3,x:g()*260,v:.34+g()*.5,r:0,c:g()<.3?C.vel[0]:C.vel[1]}));
  // cifras, ya pintadas del todo o a medias
  const cif={3:[3,W/2-4,218,372,C.tonos,-.04],2:[2,...C.c2,C.dos||C.tonos,-.04],1:[1,...C.c1,C.uno,-.02]};
  for(const n in cif){const c=cif[n],[o,y]=hoja();cif[n]={c,o,y,pr:0};}
  const [bo,by]=hoja(),[to,ty]=hoja(),bor={};
  const pintaCifra=(n,p)=>{const q=cif[n];if(p<=q.pr)return q.o;const[k,cx,cy,al,ton,rot]=q.c,e=al/150;q.y.save();q.y.translate(cx,cy);q.y.rotate(rot);pinta(q.y,deCifra(k),-50*e,-70*e,e,ton,q.pr,p>=1?1.01:p);q.y.restore();q.pr=p;
    if(p>=1&&(n==1||C.encima)){const[o1,z1]=hoja();bor[n]=o1;if(n==1){q.y.clearRect(-MX,192,W+2*MX,H+MY);q.y.clearRect(-MX,-MY,W+2*MX,MY+16)}z1.setTransform(1,0,0,1,0,0);for(const r of[2,4,6])for(let i=0;i<20;i++)z1.drawImage(q.o,Math.cos(i/20*6.283)*r*D,Math.sin(i/20*6.283)*r*D);z1.globalCompositeOperation="source-in";z1.fillStyle="#0b0b0b";z1.fillRect(0,0,o1.width,o1.height);z1.globalCompositeOperation="source-over";z1.drawImage(q.o,0,0)}
    return q.o};
  const texto=(x,t,Y,col,max,alto,z=1)=>{x.save();x.translate(W/2,Y);x.rotate(-.05);x.scale(z,z);x.font='italic 900 100px "Barlow Condensed"';const s=Math.min(W*max/x.measureText(t).width,alto/78);x.font=`italic 900 ${100*s}px "Barlow Condensed"`;x.textAlign="center";x.textBaseline="middle";x.fillStyle=col;x.fillText(t,0,3);x.restore()};
  const secas={},seca=(k,f)=>{if(!secas[k]){const[o,y]=hoja();f(y);secas[k]=o}return secas[k]};
  const barrida=(y,d,col,pr)=>{y.save();y.beginPath();const X=pr*(W+300);y.moveTo(-MX-9,-MY);y.lineTo(X+MX*2,-MY);y.lineTo(X+MX*2-220,H+MY);y.lineTo(-MX-9,H+MY);y.clip();vierte(y,d,col);y.restore()};
  // un dibujo en píxel con sus mechones: cada fila se corre entera, de la raíz (quieta) a la punta
  const [ao,ay]=lz(200,370);
  // cada mechón entero toma posiciones sueltas (a medias pasos, 12 por segundo): sale lanzado con el golpe y luego lo lleva el viento
  const dibujo=(base,j,pre,paso,golpe)=>{ay.clearRect(0,0,200,370);ay.drawImage(I[base],0,0);JU[j].forEach(([r,t,amp,lo=-1,hi=1],i)=>{const m=I[pre+i],w=m.width,v=Math.sin(paso*.95-i*.8+.6)*.8+golpe,p=Math.max(lo,Math.min(hi,Math.round(v*2)/2)),al=Math.abs(p)*amp*.3,ar=t<r;if(ar)ay.drawImage(m,0,r,w,m.height-r,0,r,w,m.height-r);else ay.drawImage(m,0,0,w,r,0,0,w,r);
    if(ar)for(let y=r-1;y>=0&&y>t-14;y--){const k=(r-y)/(r-t),q=Math.pow(Math.min(1.1,k),1.5);ay.drawImage(m,0,y,w,1,Math.round(amp*p*q),y+Math.round(al*q*q),w,1)}
    for(let y=r;y<m.height&&y<t+14;y++){const k=(y-r)/(t-r),q=Math.pow(Math.min(1.1,k),1.5);ay.drawImage(m,0,y,w,1,Math.round(amp*p*q),y-Math.round(al*q*q),w,1)}});return ao};
  const [co,cy]=lz(AW+2*ax,AH+2*ay2);cy.translate(ax,ay2);
  // pone una capa de píxel en pantalla: la cámara la mueve o la acerca entera, nunca la deforma
  const camara=(x,o,ox,oy,z,cx,cz,dx=0,dy=0)=>{x.save();x.imageSmoothingEnabled=false;x.translate(cx*3+dx,cz*3+dy);x.scale(z,z);x.translate(-cx*3,-cz*3);x.drawImage(o,ox*3,oy*3,o.width*3,o.height*3);x.restore()};
  const destello=(x,X,Y,r,g,col="#fff")=>{x.fillStyle=col;for(let i=-r;i<=r;i++){const w=Math.max(1,Math.round(g*(1-Math.abs(i)/r)**2));x.fillRect((X+i)*3,Math.round(Y-w/2)*3,3,w*3)}for(let i=-Math.round(r*.55);i<=r*.55;i++){const w=Math.max(1,Math.round(g*.8*(1-Math.abs(i)/(r*.55))**2));x.fillRect(Math.round(X-w/2)*3,(Y+i)*3,w*3,3)}};
  let tem=0,gotas=[],hechos={},foto=null,[fo,fy]=lz(PW,PH),sonidos=[];
  const una=(k,f)=>{if(!hechos[k]){hechos[k]=1;f()}};
  const gota=(X,Y,v,a,c)=>{const q=v*(.25+R());gotas.push({x:X,y:Y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-90,v:0,d:260+R()*360,s:1+R()*R()*9,c:c||TT[1+(R()*3|0)]})};
  const salpica=(n,N,v,c)=>{const[k,cx,cy2,al]=cif[n].c,e=al/150,tr=deCifra(k);for(let i=0;i<N;i++){const s=tr[R()*tr.length|0],X=cx+(s.p[0][0]-50)*e,Y=cy2+(s.p[0][1]-70)*e;gota(X,Y,v,Math.atan2(Y-cy2,X-cx)+(R()-.5)*1.1,c)}};
  const golpeCifra=(x,n,u,ini,fin,dx,dy)=>{if(u<ini)return;const p=aj((u-ini)/(fin-ini)),o=pintaCifra(n,Math.pow(p,.8)),g=u-fin,[,cx,cy2]=cif[n].c;
    if(p>=1)una("c"+n,()=>{tem=Math.max(tem,20);salpica(n,34,760,n==1||n==2&&C.dos?"#fff":0);sonidos.push([n,0])});
    const z=g<0?1.22:g<50?1.22-.3*g/50:g<130?.92+.08*(g-50)/80:1;x.save();x.translate(cx+dx,cy2+dy);x.scale(z,z);x.translate(-cx,-cy2);pega(x,p>=1&&bor[n]?bor[n]:o);x.restore()};
  const pasoDe=(t,fps)=>Math.floor(t/1000*fps+1e-6);
  const golpeTexto=(x,u,ini,tx,Y,col,max,alto,k,dx,dy)=>{if(u<ini)return;const g=u-ini,z=g<34?2.1:g<67?1.45:g<100?.94:1;if(g>=67)una(k,()=>{tem=Math.max(tem,13)});x.save();x.translate(dx,dy);texto(x,tx,Y,col,max,alto,z);x.restore()};
  // el plano anterior sale partido en dos por el tajo
  const partido=(x,g,dur,cor=["#fff"])=>{if(g>=dur)return;const s=Math.pow(g/dur,.6),A=-.62,L=W+H+2*MY;for(const l of[-1,1]){x.save();x.translate(W/2-l*s*s*W*.35,H/2+l*s*H*.82);x.rotate(A+l*s*.22);x.beginPath();x.rect(-L,l<0?-L:0,L*2,L);x.clip();x.rotate(-A);x.drawImage(fo,-W/2-EX,-H/2-EY,W+2*EX,H+2*EY);x.restore()}
    if(s<.62)cor.forEach((c,i)=>{const w=(11+(cor.length-1-i)*13)*(1-s/.62);x.save();x.translate(W/2,H/2);x.rotate(A);x.fillStyle=c;x.beginPath();x.moveTo(-L,0);x.lineTo(0,-w/2);x.lineTo(L,0);x.lineTo(0,w/2);if(cor.length>1)x.fill();else x.fillRect(-L,-w/2,L*2,w);x.restore()})};
  const guarda=(c)=>{fy.save();fy.setTransform(1,0,0,1,0,0);fy.clearRect(0,0,PW,PH);fy.drawImage(c,0,0);fy.restore()};

  const br=az(77),bra=Array.from({length:46},()=>({x:br()*200,y:br()*300,v:.05+br()*.13,s:br()<.25?3:br()<.6?2:1,f:br()*6.3,c:C.brasa[br()*4|0]}));
  const brasas=(x,u,de)=>{if(u<de)return;const g=u-de,q=pasoDe(u,30)/30*1000;for(const b of bra){const X=Math.round(((b.x+q*b.v*.9)%200+200)%200-36),Y=Math.round(((b.y-q*b.v*1.25)%310+310)%310-16+Math.sin(q*.006+b.f)*3);if(g<260&&(b.f/6.3)*260>g)continue;if(Y>228&&Y<262)continue;x.fillStyle=b.c;x.fillRect(X*3,Y*3,b.s*3,Math.max(1,b.s-1)*3);if(b.s>1){x.fillStyle=C.vel[0];x.fillRect((X-b.s)*3,(Y+b.s-1)*3,b.s*3,3)}}};
  const plano3=(x,u,dx,dy)=>{
    lleno(x,"#0b0b0b");
    camara(x,f3[pasoDe(u,12)%3],-ax,-ay2,1+u*.00006,64,178,dx*.4,dy*.4);
    golpeCifra(x,3,u,30,300,dx,dy);
    // el tajo de brocha: primero cruza, luego se abre
    const k=u<150?0:u<195?1:2,pr=aj(u/120);
    x.save();x.translate(dx,dy);
    if(pr<1){borra(bo,by);by.save();by.beginPath();const X=pr*(W+160);by.rect(-MX,0,X+MX*2,H);by.clip();vierte(by,tajo[k][0],C.tonos[0]);by.restore();pega(x,bo)}else pega(x,seca("f"+k,y=>vierte(y,tajo[k][0],C.tonos[0])));
    if(u>=150){borra(bo,by);pega(by,seca("h"+k,y=>vierte(y,tajo[k][1],"#000")));by.globalCompositeOperation="source-in";
      const ab=u<470?2:u<512?1:u<800?0:3,z=u<470?1:u<800?1.04:u<817?1.07:u<1030?1.1:u<1047?1.14:1.17;const d=dibujo("t"+ab,"t","tm",pasoDe(u,12),u>470&&u<560?1:u>800&&u<880?-1:0);
      borra(to,ty);ty.save();ty.imageSmoothingEnabled=false;ty.translate(64*3,181*3);ty.scale(z,z);ty.translate(-64*3,-181*3);ty.fillStyle=piel;ty.fillRect(-MX-60,0,W+2*MX+120,H);ty.drawImage(d,-32*3,95*3,600,1110);
      if(ab===0){una("ojos",()=>{tem=22;sonidos.push([3,1])});const g=u-512;if(g<150){const s=g<40?1:g<90?.7:.35;for(const X of ojos3)destello(ty,X,181,Math.round(30*s),Math.round(9*s))}}
      if(ab===3){una('aprieta',()=>{tem=11;sonidos.push([3,2])});if(u>=1030)una('mas',()=>{tem=9;sonidos.push([3,2])})}ty.restore();pega(by,to);by.globalCompositeOperation="source-over";pega(x,bo)}
    x.restore();
    golpeTexto(x,u,290,frases[0],722,"#fff",.88,58,"x3",dx,dy);if(!quieta)brasas(x,u,512)};

  const plano2=(x,u,dx,dy)=>{
    lleno(x,"#0b0b0b");
    const ve=u<140?2.6:1;cy.clearRect(-ax,-ay2,co.width,co.height);const q=pasoDe(u,30)*1000/30;for(const l of vel){const X=((l.x-q*l.v*(l.c===C.vel[0]?1.5:1)*.8)%260+260)%260-100,L=l.l*ve;tri(cy,[[X,l.y],[X+L*.7,l.y-l.g/2-L*.05],[X+L,l.y-L*.07],[X+L*.7,l.y+l.g/2-L*.05]],l.c)}
    camara(x,co,-ax,-ay2,1,64,139,dx*.5,dy*.5);
    if(!C.encima)golpeCifra(x,2,u,60,300,dx,dy);
    // entra de lado, de golpe
    const e=u<34?96:u<67?34:u<100?-7:u<134?2:0,des=u<430?1:0,d=dibujo("d"+des,"d","dm",pasoDe(u,12),u<180?1:u<300?-.8:u>=430&&u<520?.7:0),z=1+aj(u/T2)*.075;
        if(e>6)for(const[k,a]of[[1,C.banda],[.5,C.oscuro]]){const[s,sy]=silueta(d,a);camara(x,s,C.d[0]+e+Math.round(e*k*.7),C.d[1],z,70,150,dx,dy)}
    camara(x,d,C.d[0]+e,C.d[1],z,70,150,dx,dy);
    if(C.encima)golpeCifra(x,2,u,60,300,dx,dy);
    if(!des)una("mira",()=>{tem=15;sonidos.push([2,1])});
    if(u>=70){const pr=aj((u-70)/90);let o=bo;if(pr<1){borra(bo,by);barrida(by,b2,C.banda,pr)}else o=seca("b2",y=>vierte(y,b2,C.banda));x.fillStyle="#0b0b0b";x.fillRect(-MX,776,W+2*MX,H);pega(x,o,dx,dy)}
    golpeTexto(x,u,270,frases[1],738,C.tinta,.9,58,"x2",dx,dy)};
  const [so,sy0]=lz(200,370);const silueta=(d,c)=>{sy0.globalCompositeOperation="source-over";sy0.clearRect(0,0,200,370);sy0.drawImage(d,0,0);sy0.globalCompositeOperation="source-in";sy0.fillStyle=c;sy0.fillRect(0,0,200,370);return[so,sy0]};

  const plano1=(x,u,dx,dy)=>{
    const osc=u<330,fl=u>=330&&u<380;
    camara(x,f1[pasoDe(u,osc?24:15)%4],-ax,-ay2,1.06,70,150,dx*.5,dy*.5);
    if(u<34){lleno(x,"#0b0b0b")}
    // se te echa encima
    const z=u<67?.82:u<100?.86:u<134?1.02:u<167?1.34:u<200?1.22:u<234?1.1:1.05+aj((u-234)/1116)*.05,d=dibujo(osc?"u1":fl?"u2":"u0","u",osc?"uk":"um",pasoDe(u,12),u<134?-.9:u<234?1:u<330?-.4:u<470?1:0);
    const baja=z<1?24+EY:0;camara(x,d,C.u[0],C.u[1],z,64,170,dx,dy+baja);
    if(u>=134)una("encima",()=>{tem=26;sonidos.push([1,1])});
    // se encienden los ojos
    if(u>=300&&u<330)camara(x,I.uo,C.u[0],C.u[1],z,64,170,dx,dy);
    if(fl)una("fuego",()=>{tem=38;sonidos.push([1,2])});
    if(u>=300&&u<520){const s=u<330?.6:u<390?1.25:u<450?.7:.35;x.save();x.translate(64*3+dx,170*3+dy);x.scale(z,z);x.translate(-64*3,-170*3);for(const[X,Y]of ojos1){destello(x,X,Y,Math.round(46*s),Math.round(9*s),brillo);destello(x,X,Y,Math.round(30*s),Math.round(5*s),"#fff")}x.restore()}
    golpeCifra(x,1,u,130,330,dx,dy);
    if(u>=400){const pr=aj((u-400)/100);let o=bo;if(pr<1){borra(bo,by);barrida(by,b1,"#0b0b0b",pr)}else o=seca("b1",y=>vierte(y,b1,"#0b0b0b"));pega(x,o,dx,dy)}
    golpeTexto(x,u,480,frases[2],786,"#fff",.82,54,"x1",dx,dy);
    if(u>560)tem=Math.max(tem,1.6+aj((u-800)/350)*4)};

  const SAL=200;
  let puesto=0;
  return(x,t,dt)=>{
    if(quieta){const n=t<T3?3:t<T3+T2?2:1;if(n===puesto)return[];puesto=n;tem=0;gotas=[];x.setTransform(D,0,0,D,EX*D,EY*D);lleno(x,"#0b0b0b");n===3?plano3(x,700,0,0):n===2?plano2(x,900,0,0):plano1(x,900,0,0);sonidos=[];return[[n,0]]}
    tem=tem<.4?0:tem*Math.pow(.004,dt/260);
    const q=()=>Math.round((R()-.5)*2*tem/1.5)*1.5,dx=q(),dy=q();if((t>=T3&&!hechos.t2)||(t>=TOTAL-SAL&&!hechos.fin))guarda(x.canvas);
    x.setTransform(D,0,0,D,EX*D,EY*D);x.clearRect(-MX,-MY,W+2*MX,H+2*MY);
    if(t<T3)plano3(x,t,dx,dy);
    else if(t<T3+T2){una("t2",()=>{gotas=[];tem=14});plano2(x,t-T3,dx,dy);partido(x,t-T3,190)}
    else if(t<TOTAL-SAL){una("t1",()=>{gotas=[];tem=0});plano1(x,t-T3-T2,dx,dy)}
    else{una("fin",()=>{gotas=[];sonidos.push([1,3])});partido(x,t-TOTAL+SAL,SAL,C.corte)}
    gotas=gotas.filter(p=>(p.v+=dt)<p.d);x.lineCap="round";
    for(const p of gotas){p.vy+=1.5*dt;p.x+=p.vx*dt/1000;p.y+=p.vy*dt/1000;x.strokeStyle=p.c;x.lineWidth=p.s*(1-p.v/p.d*.6);x.beginPath();x.moveTo(p.x+dx,p.y+dy);x.lineTo(p.x-p.vx*.022+dx,p.y-p.vy*.022+dy);x.stroke()}
    const s=sonidos;sonidos=[];return s}}
