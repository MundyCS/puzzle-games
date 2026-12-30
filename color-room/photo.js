// Turns a photo into a numbered picture, on this device. Same data shape as the files in pics/.
async function photoToPicture(src,want,minArea,step){
 const tick=async(p,t)=>{step(p,t);await new Promise(r=>setTimeout(r,16))};
 const w0=src.width,h0=src.height,k=Math.min(1,460/Math.max(w0,h0)),w=Math.max(8,Math.round(w0*k)),h=Math.max(8,Math.round(h0*k)),N=w*h;
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
 const px=g.getImageData(0,0,w,h).data;await tick(8,'Finding the colors');
 // to Lab
 let A=new Float32Array(N*3);const lin=new Float32Array(256).map((_,i)=>{i/=255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4}),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
 for(let i=0;i<N;i++){const r=lin[px[i*4]],G=lin[px[i*4+1]],b=lin[px[i*4+2]],X=f((.4124*r+.3576*G+.1805*b)/.95047),Y=f(.2126*r+.7152*G+.0722*b),Z=f((.0193*r+.1192*G+.9505*b)/1.08883);A[i*3]=116*Y-16;A[i*3+1]=500*(X-Y);A[i*3+2]=200*(Y-Z)}
 // smooth texture but keep edges
 for(let pass=0;pass<3;pass++){const B=new Float32Array(N*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,a=A[i*3],b=A[i*3+1],d=A[i*3+2];let s=0,p=0,q=0,r=0;
  for(let v=Math.max(0,y-2);v<=Math.min(h-1,y+2);v++)for(let u=Math.max(0,x-2);u<=Math.min(w-1,x+2);u++){const j=(v*w+u)*3,e=(A[j]-a)**2+(A[j+1]-b)**2+(A[j+2]-d)**2,m=1/(1+(e/90)**2);s+=m;p+=A[j]*m;q+=A[j+1]*m;r+=A[j+2]*m}
  B[i*3]=p/s;B[i*3+1]=q/s;B[i*3+2]=r/s}A=B;await tick(14+pass*7,'Finding the colors')}
 // k-means, seeded by farthest points so small bright colors get in
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,M=Math.min(N,7000),smp=new Float32Array(M*3);for(let i=0;i<M;i++){const j=Math.floor(rnd()*N)*3;smp.set(A.subarray(j,j+3),i*3)}
 const C=[[...smp.subarray(0,3)]],best=new Float32Array(M).fill(1e9);
 while(C.length<want){const l=C[C.length-1];let tot=0;for(let i=0;i<M;i++){const d=(smp[i*3]-l[0])**2+(smp[i*3+1]-l[1])**2+(smp[i*3+2]-l[2])**2;if(d<best[i])best[i]=d;tot+=best[i]}
  if(tot<1)break;let t=rnd()*tot,i=0;while(i<M-1&&(t-=best[i])>0)i++;C.push([...smp.subarray(i*3,i*3+3)])}
 const near=(a,b,d)=>{let m=1e9,n=0;for(let q=0;q<C.length;q++){const z=C[q],e=(z[0]-a)**2+(z[1]-b)**2+(z[2]-d)**2;if(e<m){m=e;n=q}}return n};
 for(let it=0;it<8;it++){const s=C.map(()=>[0,0,0,0]);for(let i=0;i<M;i++){const q=s[near(smp[i*3],smp[i*3+1],smp[i*3+2])];q[0]+=smp[i*3];q[1]+=smp[i*3+1];q[2]+=smp[i*3+2];q[3]++}s.forEach((q,i)=>{if(q[3])C[i]=[q[0]/q[3],q[1]/q[3],q[2]/q[3]]});await tick(36+it*2,'Finding the colors')}
 let L=new Int16Array(N);for(let i=0;i<N;i++)L[i]=near(A[i*3],A[i*3+1],A[i*3+2]);await tick(56,'Drawing the lines');
 // tidy ragged edges
 for(let pass=0;pass<3;pass++){const O=L.slice(),cnt=new Int8Array(C.length);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let b=L[y*w+x],m=0;const seen=[];for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const q=L[(y+v)*w+x+u];seen.push(q);if(++cnt[q]>m||(cnt[q]===m&&q===L[y*w+x])){m=cnt[q];b=q}}for(const q of seen)cnt[q]=0;if(m>=4)O[y*w+x]=b}L=O}
 // connected areas; fold away the ones too small to tap
 const id=new Int32Array(N),stack=new Int32Array(N);let comps;
 const label=()=>{id.fill(-1);comps=[];for(let s=0;s<N;s++)if(id[s]<0){const n=comps.length,l=L[s],p=[];let t=0;stack[t++]=s;id[s]=n;while(t){const i=stack[--t],x=i%w;p.push(i);for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<N&&id[j]<0&&L[j]===l){id[j]=n;stack[t++]=j}}comps.push(p)}};
 const dist=(a,b)=>(C[a][0]-C[b][0])**2+(C[a][1]-C[b][1])**2+(C[a][2]-C[b][2])**2;
 for(let min=minArea,round=0;round<14;round++){label();let hit=0;
  for(let n=0;n<comps.length;n++){const p=comps[n];if(p.length>=min)continue;const l=L[p[0]],nb={};for(const i of p){const x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<N&&L[j]!==l)nb[L[j]]=(nb[L[j]]||0)+1}
   let b=-1,m=1e9;for(const q in nb){const e=(dist(l,+q)+30)/nb[q]**.7;if(e<m){m=e;b=+q}}if(b>=0){for(const i of p)L[i]=b;hit++}}
  if(!hit){if(comps.length>1700){min*=1.4;continue}break}
  await tick(58+round*1.5,'Drawing the lines')}
 label();await tick(80,'Drawing the lines');
 // boundaries as shared chains, smoothed once so neighbours still fit together
 const W1=w+1,at=(x,y)=>x<0||y<0||x>=w||y>=h?-1:id[y*w+x],deg=new Uint8Array(W1*(h+1)),right=(x,y)=>x<w&&at(x,y-1)!==at(x,y),down=(x,y)=>y<h&&at(x-1,y)!==at(x,y);
 for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){if(right(x,y)){deg[y*W1+x]++;deg[y*W1+x+1]++}if(down(x,y)){deg[y*W1+x]++;deg[(y+1)*W1+x]++}}
 const usedR=new Uint8Array(W1*(h+1)),usedD=new Uint8Array(W1*(h+1)),half=comps.map(()=>[]),S=1000/w;
 const edge=(x,y,d)=>d===0?right(x,y)&&!usedR[y*W1+x]:d===1?down(x,y)&&!usedD[y*W1+x]:d===2?x>0&&right(x-1,y)&&!usedR[y*W1+x-1]:y>0&&down(x,y-1)&&!usedD[(y-1)*W1+x];
 const mark=(x,y,d)=>{if(d===0)usedR[y*W1+x]=1;else if(d===1)usedD[y*W1+x]=1;else if(d===2)usedR[y*W1+x-1]=1;else usedD[(y-1)*W1+x]=1};
 const DX=[1,0,-1,0],DY=[0,1,0,-1],sides=(x,y,d)=>d===0?[at(x,y-1),at(x,y)]:d===1?[at(x,y),at(x-1,y)]:d===2?[at(x-1,y),at(x-1,y-1)]:[at(x-1,y-1),at(x,y-1)];
 const corner=(x,y)=>(x===0||x===w)&&(y===0||y===h),node=(x,y)=>deg[y*W1+x]!==2||corner(x,y);
 const walk=(x,y,d)=>{const sd=sides(x,y,d),sx=x,sy=y;let P=[[x,y]];for(;;){mark(x,y,d);x+=DX[d];y+=DY[d];P.push([x,y]);if(node(x,y)||(x===sx&&y===sy))break;let e=-1;for(let q=0;q<4;q++)if(q!==(d+2)%4&&edge(x,y,q))e=q;if(e<0)break;d=e}
  const loop=!node(sx,sy)&&x===sx&&y===sy,rim=sd[0]<0||sd[1]<0,key=a=>a[0]+a[1]*W1,a=key(P[0]),b=key(P[P.length-1]);
  if(!rim){if(loop)P.pop();for(let it=0;it<4;it++){const n=P.length;P=P.map((p,i)=>!loop&&(i===0||i===n-1)?p:[0,1].map(t=>(P[(i+n-1)%n][t]+2*p[t]+P[(i+1)%n][t])/4))}if(loop)P.push(P[0])}
  P=thin(P,loop?.12:.16);
  if(sd[0]>=0)half[sd[0]].push({a,b,P,r:0});if(sd[1]>=0)half[sd[1]].push({a:b,b:a,P,r:1})};
 function thin(P,e){if(P.length<4)return P;const keep=new Uint8Array(P.length);keep[0]=keep[P.length-1]=1;const mid=P.length>>1,st=[[0,mid],[mid,P.length-1]];keep[mid]=1;while(st.length){const[s,t]=st.pop();let m=e,b=-1;const[ax,ay]=P[s],dx=P[t][0]-ax,dy=P[t][1]-ay,l=Math.hypot(dx,dy)||1;for(let i=s+1;i<t;i++){const d=Math.abs((P[i][0]-ax)*dy-(P[i][1]-ay)*dx)/l;if(d>m){m=d;b=i}}if(b>0){keep[b]=1;st.push([s,b],[b,t])}}return P.filter((_,i)=>keep[i])}
 for(let y=0;y<=h;y++)for(let x=0;x<=w;x++)if(deg[y*W1+x]&&node(x,y))for(let d=0;d<4;d++)if(edge(x,y,d))walk(x,y,d);
 for(let y=0;y<=h;y++)for(let x=0;x<=w;x++)for(let d=0;d<2;d++)if(edge(x,y,d))walk(x,y,d);
 await tick(90,'Adding the numbers');
 // distance to the nearest edge gives the best spot for each number
 const D=new Float32Array(N);const nb=(i,j,v)=>{if(j<0||id[j]!==id[i])return v-.5;return D[j]+v};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;D[i]=Math.min(nb(i,x?i-1:-1,1),nb(i,y?i-w:-1,1),nb(i,x&&y?i-w-1:-1,1.41),nb(i,y&&x<w-1?i-w+1:-1,1.41))}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;D[i]=Math.min(D[i],nb(i,x<w-1?i+1:-1,1),nb(i,y<h-1?i+w:-1,1),nb(i,x<w-1&&y<h-1?i+w+1:-1,1.41),nb(i,y<h-1&&x?i+w-1:-1,1.41))}
 // number the colors light to dark along a nearest-neighbour walk
 const used=[...new Set(comps.map(p=>L[p[0]]))],sum=C.map(()=>[0,0,0,0]);for(let i=0;i<N;i++){const s=sum[L[i]];for(let q=0;q<3;q++)s[q]+=px[i*4+q];s[3]++}
 let cur=used.reduce((a,b)=>C[a][0]>C[b][0]?a:b);const ord=[cur],left=new Set(used);left.delete(cur);while(left.size){let b,m=1e9;for(const q of left){const e=dist(cur,q);if(e<m){m=e;b=q}}ord.push(cur=b);left.delete(b)}
 const num=[];ord.forEach((q,i)=>num[q]=i);const enc=P=>{const o=[];let a=0,b=0;for(const p of P){const X=Math.round(p[0]*S*10),Y=Math.round(p[1]*S*10);o.push(X-a,Y-b);a=X;b=Y}return o};
 const r=comps.map((p,n)=>{const hs=half[n],loops=[],by={};hs.forEach(q=>(by[q.a]??=[]).push(q));for(const s of hs){if(s.u)continue;let q=s;const pts=[];while(q&&!q.u){q.u=1;const z=q.r?q.P.slice().reverse():q.P;pts.push(...(pts.length?z.slice(1):z));q=by[q.b]?.find(v=>!v.u)}if(pts.length>3)loops.push(enc(pts))}
  let b=p[0];for(const i of p)if(D[i]>D[b])b=i;return[num[L[p[0]]],+((b%w+.5)*S).toFixed(1),+(((b/w|0)+.5)*S).toFixed(1),+Math.max(1.2,D[b]*S*.92).toFixed(1),...loops]});
 step(100,'Done');
 return{w:1000,h:+(h*S).toFixed(1),pal:ord.map(q=>'#'+sum[q].slice(0,3).map(v=>Math.round(v/sum[q][3]).toString(16).padStart(2,'0')).join('')),r,ink:[]};
}
