// え の ぬりかた（ドットえ ふう: いろ を だんかい に わけて あみ で つなぐ）
(function () {
  const C = h => { const n = parseInt(h.slice(1), 16); return 'vec3(' + ((n >> 16) / 255).toFixed(3) + ',' + ((n >> 8 & 255) / 255).toFixed(3) + ',' + ((n & 255) / 255).toFixed(3) + ')'; };
  const HEAD = `#version 300 es
precision highp float;
`;
  const S = {};
  // T = いろの くみあわせ（ばめん ごと）
  S.build = function (T) {
  const COMMON = `
uniform vec3 uSun; uniform vec3 uCam; uniform float uT; uniform float uFog;
float bayer(vec2 p){ int x=int(mod(p.x,4.0)); int y=int(mod(p.y,4.0)); int i=x+y*4;
  float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[i]+0.5)/16.0; }
float qd(float v,float n){ float q=clamp(v,0.,1.)*(n-1.); float i=floor(q); float f=smoothstep(0.22,0.78,q-i);
  return (i+step(bayer(gl_FragCoord.xy),f))/(n-1.); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return s/0.9375; }
float qs(float v,float n){ float q=clamp(v,0.,1.)*(n-1.); float i=floor(q); float f=smoothstep(0.40,0.60,q-i);
  return (i+step(bayer(gl_FragCoord.xy),f))/(n-1.); }
float phash(vec2 i,float per){ return hash(vec2(mod(i.x,per),i.y)); }
float pvn(vec2 p,float per){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(phash(i,per),phash(i+vec2(1,0),per),f.x), mix(phash(i+vec2(0,1),per),phash(i+vec2(1,1),per),f.x), f.y); }
float pcell(vec2 p,float per){ vec2 i=floor(p), f=fract(p); float m=1.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=vec2(phash(i+g,per),phash(i+g+vec2(0.,57.),per)); m=min(m,length(g+o-f)); } return m; }
// まるい こぶの くも: X=まわり(0..1) el=たかさ F=こまかさ
float cbase(float X,float el,float F,float sd){ vec2 p=vec2(X*F,el*F/6.2831853+sd);
  return pvn(p*0.25+vec2(0.,sd),F*0.25)*0.62+pvn(p*0.5+vec2(0.,sd*2.),F*0.5)*0.38; }
float cden(float X,float el,float F,float sd){ vec2 p=vec2(X*F,el*F/6.2831853+sd);
  return cbase(X,el,F,sd)*0.95+(1.-pcell(p,F))*0.36+(1.-pcell(p*2.+vec2(0.,sd),F*2.))*0.15; }
vec3 ramp3(vec3 a,vec3 b,vec3 c,float v){ float t=qd(v,3.)*2.; return t<.5?a:(t<1.5?b:c); }
vec3 ramp4(vec3 a,vec3 b,vec3 c,vec3 d,float v){ float t=qd(v,4.)*3.; return t<.5?a:(t<1.5?b:(t<2.5?c:d)); }
vec3 ramp5(vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,float v){ float t=qd(v,5.)*4.; return t<.5?a:(t<1.5?b:(t<2.5?c:(t<3.5?d:e))); }
const vec3 HAZE=${C(T.haze[0])}; const vec3 HAZESUN=${C(T.haze[1])};
vec3 fog(vec3 col, vec3 wp){ vec3 d=wp-uCam; float dist=length(d); float f=1.-exp(-dist*uFog);
  float s=pow(max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSun.x,0.,uSun.z))),0.),3.);
  return mix(col, mix(HAZE,HAZESUN,s), qd(f,8.)*0.92); }
`;

  // ---- そら
  S.skyV = HEAD + `in vec2 aP; out vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,0.9999,1.); }`;
  S.skyF = HEAD + COMMON + `
in vec2 vP; out vec4 o; uniform vec3 uR,uU,uF; uniform vec2 uTan;
void main(){
  vec3 d=normalize(uF+vP.x*uTan.x*uR+vP.y*uTan.y*uU);
  float el=d.y;
  float sa=max(dot(normalize(d.xz),normalize(uSun.xz)),0.);
  vec3 c0=mix(${C(T.sky[0])},${C(T.sky[1])},sa*sa);
  vec3 c1=mix(${C(T.sky[2])},${C(T.sky[3])},sa*sa*sa);
  vec3 c2=${C(T.sky[4])}; vec3 c3=${C(T.sky[5])};
  vec3 col;
  float t=clamp(el,0.,1.);
  if(el<0.0) col=mix(HAZE,HAZESUN,sa*sa*sa);
  else if(t<0.16) col=mix(c0,c1,qs(t/0.16,4.));
  else if(t<0.55) col=mix(c1,c2,qs((t-0.16)/0.39,5.));
  else col=mix(c2,c3,qs((t-0.55)/0.45,3.));
  ${T.stars ? 'if(el>0.03){ vec2 sp=floor(d.xz/(el+0.25)*90.); if(hash(sp)>0.992) col=mix(col,vec3(1.,1.,0.92),0.5+0.5*step(0.5,hash(sp+3.))); }' : ''}
  // たいよう
  float ang=acos(clamp(dot(d,uSun),-1.,1.));
  if(ang<0.19) col=mix(col,${C(T.sun[0])},qs(1.-ang/0.19,3.)*0.7);
  if(ang<${(T.sunR||0.085).toFixed(3)}) col=${C(T.sun[1])};
  ${T.thick ? `
  { float X=atan(d.x,d.z)/6.2831853+uT*0.0004; float sx=sign(sin(atan(uSun.x,uSun.z)-atan(d.x,d.z)));
    vec2 up=normalize(vec2(sx*0.45,1.));
    for(int L=0;L<2;L++){
      float F=L==0?56.:30.; float c0=L==0?0.085:0.30; float wd=L==0?0.085:0.26; float sd=L==0?3.:11.;
      float bias=abs(el-c0)/wd; bias=bias*bias*0.30+(L==0?0.02:0.0);
      float dn=cden(X,el,F,sd)-0.80-bias;
      if(dn>-0.05 && el>0.004){
        if(dn<0.){ if(bayer(gl_FragCoord.xy)<(dn+0.05)/0.05*0.55) col=mix(col,${C(T.cloud[2])},L==0?0.55:1.); }
        else { vec2 o2=up*(L==0?0.022:0.045); float d2=cden(X+o2.x/6.2831853,el+o2.y,F,sd)-0.80-bias; float b1=cbase(X,el,F,sd), b2=cbase(X+o2.x*2.5/6.2831853,el+o2.y*2.5,F,sd);
          float lit=clamp(0.50+(b1-b2)*5.0+step(d2,0.0)*0.30-smoothstep(0.10,0.30,dn)*0.16+sa*0.08,0.,1.);
          vec3 cc=lit<0.30?${C(T.cloud[0])}:(lit<0.62?${C(T.cloud[1])}:${C(T.cloud[2])});
          if(lit>0.80 && sa>0.55 && dn<0.05) cc=${C(T.cloud[3])};
          if(dn<0.012) cc=mix(cc,${C(T.cloud[2])},0.6);
          col=L==0?mix(cc,mix(HAZE,HAZESUN,sa*sa),0.45):cc; }
      }
    }
  }
  if(false){` : `
  // くも（おおきな かたまり・ふちが あかるい）
  if(el>0.012){`}
    vec2 uv=d.xz/(el+0.13); uv.x*=0.6; uv+=vec2(uT*0.003,0.);
    float n=fbm(uv*0.42+3.7)*0.72+fbm(uv*1.9+8.1)*0.28;
    float fade=smoothstep(0.012,0.09,el);
    float th=0.50-smoothstep(0.25,0.9,el)*0.05;
    float dens=(n-th)*fade;
    if(dens>0.0){
      vec2 sd=normalize(uSun.xz)*0.5+vec2(0.,0.0);
      float n2=fbm((uv+sd*0.35)*0.42+3.7)*0.72+fbm((uv+sd*0.35)*1.9+8.1)*0.28;
      float edge=1.-smoothstep(0.0,0.10,dens);
      float lit=clamp(edge*0.55+(n-n2)*4.0+sa*0.30+0.12-el*0.35,0.,1.);
      col=ramp4(${C(T.cloud[0])},${C(T.cloud[1])},${C(T.cloud[2])},${C(T.cloud[3])},lit);
    } else {
      float st=fbm(vec2(uv.x*0.30,uv.y*2.4)+9.1);
      if(st>0.60 && el>0.05) col=mix(col,${C(T.cloud[4])},0.5*qs((st-0.60)*8.,3.));
    }
  }
  o=vec4(col,1.);
}`;

  // ---- じめん
  S.terV = HEAD + `in vec3 aP; in vec3 aN; uniform mat4 uVP; out vec3 vP; out vec3 vN;
void main(){ vP=aP; vN=aN; gl_Position=uVP*vec4(aP,1.); }`;
  S.terF = HEAD + COMMON + `
in vec3 vP; in vec3 vN; out vec4 o; uniform vec4 uRw; uniform float uStop; uniform vec4 uCity;
void main(){
  if(uCity.y>uCity.x && vP.x>uCity.x && vP.x<uCity.y && vP.z>uCity.z-8. && vP.z<uCity.w && vN.y>0.995){
    float zr=vP.z-uCity.z; vec3 c;
    if(zr<420.){ c=vnoise(vP.xz/11.)>0.5?${C('#8d8a97')}:${C('#827f8d')};
      if(mod(vP.x-uCity.x,34.)<1.3 && zr>24. && zr<262.) c=${C('#e2c24a')};
      if(zr<16.) c=mod(vP.x,24.)<12.?${C('#e2c24a')}:${C('#3a3946')};
      if(zr>268.&&zr<282.) c=${C('#44434f')}; }
    else { float rx=mod(vP.x-uCity.x,76.), rz=mod(zr-420.,76.);
      if(rx<16.||rz<16.){ c=${C('#40404e')};
        if(rx<16.&&rz>=16.&&abs(rx-8.)<0.8&&mod(vP.z,16.)<9.) c=${C('#e8e4d8')};
        if(rz<16.&&rx>=16.&&abs(rz-8.)<0.8&&mod(vP.x,16.)<9.) c=${C('#e8e4d8')}; }
      else c=vnoise(vP.xz/6.)>0.5?${C('#a29eab')}:${C('#96929f')}; }
    o=vec4(fog(c,vP),1.); return;
  }
  float rx=vP.x-uRw.x;
  if(uRw.w>0. && abs(rx)<uRw.w && vP.z>uRw.y && vP.z<uRw.z){
    float z=vP.z-uRw.y, ax=abs(rx);
    vec3 c=vnoise(vP.xz/7.)>0.55?${C('#44434f')}:${C('#3a3946')};
    vec3 W=${C('#f2f0e8')};
    if(ax<1.6 && mod(z,60.)<34. && z>70.) c=W;
    if(z>10.&&z<55.&& mod(ax,9.)<5. && ax<uRw.w-7.) c=W;
    if(z>150.&&z<450.&& ax>12.&&ax<27.&& mod(z-150.,100.)<46.) c=W;
    float sz=abs(vP.z-uStop);
    if(sz<30. && ax<uRw.w-8.){ c=mod(floor(vP.x/8.)+floor(vP.z/8.),2.)<1.?${C('#ffd23a')}:${C('#2c2b36')}; if(sz<4.) c=${C('#ff4a3a')}; }
    if(ax>uRw.w-3.5){ c=W; if(mod(z,80.)<7.) c=${C('#fff6a0')}; }
    if(z<6.) c=${C('#6adf7a')};
    o=vec4(mod(z,80.)<7.&&ax>uRw.w-3.5?c:fog(c,vP),1.); return;
  }
  vec3 N=normalize(vN); float h=vP.y;
  float n1=vnoise(vP.xz/140.), n2=vnoise(vP.xz/31.), n3=vnoise(vP.xz/9.);
  float l=dot(N,uSun)*.5+.5; l=l*0.9+N.y*0.12+(n2-.5)*.26+(n3-.5)*.14;
  float slope=1.-N.y; vec3 col;
  if(h<5.+n2*7.){ col=ramp3(${C(T.sand[0])},${C(T.sand[1])},${C(T.sand[2])},l+0.18); }
  else if(slope>0.27+n1*0.08 || h>470.+n1*120.){
    float st=sin(h*0.10+n1*6.)*.5+.5;
    col=ramp5(${C(T.rock[0])},${C(T.rock[1])},${C(T.rock[2])},${C(T.rock[3])},${C(T.rock[4])},l*0.85+st*0.22-0.05);
  } else {
    float dry=vnoise(vP.xz/460.+7.3);
    if(dry>0.60) col=ramp4(${C(T.dry[0])},${C(T.dry[1])},${C(T.dry[2])},${C(T.dry[3])},l);
    else col=ramp4(${C(T.grass[0])},${C(T.grass[1])},${C(T.grass[2])},${C(T.grass[3])},l);
  }
  o=vec4(fog(col,vP),1.);
}`;

  // ---- き
  S.treeV = HEAD + `in vec2 aC; in vec4 aI; in float aK; uniform mat4 uVP; uniform vec3 uR,uU; out vec3 vP; out vec2 vC; out float vK;
void main(){ vec3 c=aI.xyz+vec3(0.,aI.w*.62,0.); vec3 p=c+(uR*aC.x+uU*aC.y)*aI.w; vP=c; vC=aC; vK=aK; gl_Position=uVP*vec4(p,1.); }`;
  S.treeF = HEAD + COMMON + `
in vec3 vP; in vec2 vC; in float vK; out vec4 o; uniform vec3 uR,uU,uF;
void main(){
  float k=floor(vK); float v=fract(vK);
  float ang=atan(vC.y,vC.x);
  float r=length(vC)*(1.+0.05*sin(ang*4.+v*50.)+0.03*sin(ang*7.+v*23.));
  if(r>1.) discard;
  float nz=sqrt(max(0.,1.-r*r));
  vec3 N=normalize(uR*vC.x+uU*vC.y-uF*nz);
  float l=dot(N,uSun)*.30+.36+N.y*.46+(v-.5)*.16; vec3 col;
  if(k<.5) col=ramp4(${C(T.tree[0])},${C(T.tree[1])},${C(T.tree[2])},${C(T.tree[3])},l);
  else if(k<1.5) col=ramp4(${C(T.tree[4])},${C(T.tree[5])},${C(T.tree[6])},${C(T.tree[7])},l);
  else if(k<2.5) col=ramp4(${C(T.tree[8])},${C(T.tree[9])},${C(T.tree[10])},${C(T.tree[11])},l);
  else col=ramp4(${C(T.tree[12])},${C(T.tree[13])},${C(T.tree[14])},${C(T.tree[15])},l);
  o=vec4(fog(col,vP),1.);
}`;

  // ---- うみ
  S.seaV = HEAD + `in vec2 aP; uniform mat4 uVP; uniform vec3 uC; out vec3 vP;
void main(){ vP=vec3(aP.x+uC.x,0.,aP.y+uC.z); gl_Position=uVP*vec4(vP,1.); }`;
  S.seaF = HEAD + COMMON + `
in vec3 vP; out vec4 o; uniform sampler2D uH; uniform float uWorld;
void main(){
  vec2 uv=vP.xz/uWorld+.5; float d=120.;
  if(uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.) d=(0.5-texture(uH,uv).r)*240.;
  float w=vnoise(vP.xz/55.+vec2(uT*.20,uT*.13));
  float w2=vnoise(vP.xz/210.-vec2(uT*.05,0.));
  float shore=d-(sin(uT*1.2+w*6.3)*1.6+2.8);
  vec3 col;
  if(shore<0.) col=${C(T.foam)};
  else { float v=pow(clamp((d+(w-.5)*8.)/62.,0.,1.),0.45)*0.88+w2*0.15;
    col=ramp5(${C(T.sea[0])},${C(T.sea[1])},${C(T.sea[2])},${C(T.sea[3])},${C(T.sea[4])},v); }
  // きらめき
  vec3 V=normalize(uCam-vP);
  vec3 Nw=normalize(vec3((vnoise(vP.xz/38.+uT*.5)-.5)*.55,1.,(vnoise(vP.zx/38.-uT*.4)-.5)*.55));
  float sp=pow(max(dot(reflect(-V,Nw),uSun),0.),48.);
  float dist=length(uCam-vP);
  vec2 cs=vec2(22.,6.)*max(1.,dist/900.);
  float hs=hash(floor(vP.xz/cs)+floor(uT*2.5)*.37);
  if(hs>0.988-min(sp,1.)*0.30) col=mix(${C(T.glint[0])},${C(T.glint[1])},clamp(sp*2.,0.,1.));
  o=vec4(fog(col,vP),1.);
}`;

  // ---- ひこうき（ふちどり つき）
  S.jetV = HEAD + `in vec3 aP; in vec3 aN; in vec3 aS; in float aMat; uniform mat4 uVP,uM; uniform float uOut;
out vec3 vN; out vec3 vL; out float vMat; out vec3 vP;
void main(){ vec3 p=aP+aS*uOut; vec4 w=uM*vec4(p,1.); vP=w.xyz; vN=mat3(uM)*aN; vL=aP; vMat=aMat; gl_Position=uVP*w; }`;
  S.jetF = HEAD + COMMON + `
in vec3 vN; in vec3 vL; in float vMat; in vec3 vP; out vec4 o;
uniform float uOut; uniform vec3 uBodyA,uBodyB,uTip; uniform float uGlow;
void main(){
  if(uOut>0.){ o=vec4(${C('#1b1830')},1.); return; }
  vec3 N=normalize(vN); float l=dot(N,uSun)*.5+.5+N.y*.18; vec3 base; int m=int(vMat+.5);
  if(m==4){ o=vec4(mix(${C('#5a3a3a')},mix(${C('#ff9a3a')},${C('#fff3b0')},uGlow),0.45+uGlow*0.55),1.); return; }
  if(m==0){ float c=vnoise(vL.xz*0.55+vec2(3.1,7.7)); base=c>0.52?uBodyB:uBodyA; }
  else if(m==1) base=uTip; else if(m==2) base=${C('#27376a')}; else base=${C('#4b4a5e')};
  float t=qd(l,3.);
  vec3 col=t<0.25?base*vec3(0.50,0.47,0.66):(t<0.75?base:min(base*1.16+0.06,vec3(1.)));
  if(m==2 && N.y>0.55 && t>0.4) col=${C('#9fc4f0')};
  o=vec4(col,1.);
}`;

  // ---- けむり・ほのお・わ
  S.ptV = HEAD + `in vec2 aC; in vec4 aP; in vec4 aQ; uniform mat4 uVP; uniform vec3 uR,uU; out vec2 vC; out vec4 vQ;
void main(){ vC=aC; vQ=aQ; vec3 p=aP.xyz+(uR*aC.x+uU*aC.y)*aP.w; gl_Position=uVP*vec4(p,1.); }`;
  S.ptF = HEAD + COMMON + `
in vec2 vC; in vec4 vQ; out vec4 o;
void main(){
  float kind=vQ.x, a=vQ.y, seed=vQ.z, life=vQ.w;
  float ang=atan(vC.y,vC.x); float r=length(vC)*(1.+0.13*sin(ang*5.+seed*40.)+0.07*sin(ang*9.+seed*17.));
  float b=bayer(gl_FragCoord.xy);
  if(kind>3.5){ // くろい けむり
    if(r>1.) discard; if(b>a*(1.35-r*0.5)) discard;
    float s=vC.y*.5-vC.x*.2+.45-r*.2;
    o=vec4(ramp3(${C('#1c1826')},${C('#342e40')},${C('#575062')},s),1.);
  } else if(kind<.5){ // けむり
    if(r>1.) discard; if(b>a*(1.25-r*0.55)) discard;
    float s=vC.y*.55-vC.x*.25+.5-r*.2;
    o=vec4(ramp3(${C('#b9dccf')},${C('#e8f4ec')},${C('#ffffff')},s),1.);
  } else if(kind<1.5){ // ほのお
    if(r>1.) discard; if(b>a*1.3) discard;
    o=vec4(ramp4(${C('#c43c2c')},${C('#ff8a2c')},${C('#ffd34e')},${C('#fffad0')},(1.-r)*1.15-life*0.7+0.25),1.);
  } else if(kind>2.5){ // みちしるべ の わ
    float w=abs(length(vC)-0.92); if(w>0.07) discard;
    o=vec4(mod(floor(ang*5.1+uT*3.),2.)<1.?${C('#fff6a0')}:${C('#ffffff')},1.);
  } else { // わ
    float w=abs(r-0.86); if(w>0.09) discard; if(b>a*1.2) discard;
    o=vec4(mix(${C('#fff6c4')},${C('#ffffff')},step(0.5,b)),1.);
  }
}`;

  // ---- はこ（たてもの・コンテナ・ふね）
  S.boxV = HEAD + `in vec3 aP; in vec3 aN; in vec3 aI; in vec3 aS; in vec4 aC; uniform mat4 uVP;
out vec3 vP; out vec3 vL; out vec3 vN; out vec3 vS; out vec4 vC;
void main(){ vec3 w=aI+aP*aS; vP=w; vL=aP*aS; vN=aN; vS=aS; vC=aC; gl_Position=uVP*vec4(w,1.); }`;
  S.boxF = HEAD + COMMON + `
in vec3 vP; in vec3 vL; in vec3 vN; in vec3 vS; in vec4 vC; out vec4 o;
void main(){
  vec3 N=normalize(vN); vec3 base=vC.rgb; float st=vC.a; float dist=length(vP-uCam);
  vec3 lit=${C(T.lit ? T.lit[0] : '#fff0dc')}, shd=${C(T.lit ? T.lit[1] : '#7a6aa0')};
  vec3 col;
  if(N.y>0.5){ col=base*lit*0.92+0.05;
    vec2 e=vS.xz*0.5-abs(vL.xz); float m=min(e.x,e.y);
    if(st>0.5&&st<1.5){ col=base*lit*0.70; if(m<1.6) col=base*lit*1.05+0.04; }
    if(st>1.5 && mod(vL.x+vL.z*0.0,7.)<1.2) col*=0.82;
  } else {
    float sun=dot(N,normalize(vec3(uSun.x,0.,uSun.z)));
    float u=abs(N.x)>0.5?vL.z+vS.z*0.5:vL.x+vS.x*0.5; float v=vL.y;
    col=sun>0.15?base*lit:(sun>-0.5?base*mix(lit,shd,0.62):base*shd);
    if(v<5. && bayer(gl_FragCoord.xy)>v/5.+0.15) col*=0.80;
    if(st>0.5&&st<1.5 && dist<2600.){
      vec2 cu=vec2(floor(u/6.5),floor(v/6.)); vec2 fu=vec2(fract(u/6.5),fract(v/6.));
      float w=abs(N.x)>0.5?vS.z:vS.x;
      if(fu.x>0.22&&fu.x<0.78&&fu.y>0.30&&fu.y<0.78&&v<vS.y-2.5&&u>1.&&u<w-1.){
        float hsh=hash(cu+vec2(vC.r*91.,vC.g*47.+N.x*3.+N.z*7.));
        col=hsh>${(T.winLit == null ? 0.62 : T.winLit).toFixed(2)}?${C('#ffd88a')}:(sun>0.15?${C('#4a5c8c')}:${C('#2c3358')});
      }
    }
  }
  o=vec4(fog(col,vP),1.);
}`;

  // ---- せん
  S.lineV = HEAD + `in vec3 aP; uniform mat4 uVP; void main(){ gl_Position=uVP*vec4(aP,1.); }`;
  S.lineF = HEAD + `out vec4 o; uniform vec4 uCol; void main(){ o=uCol; }`;

  };

  window.S = S;
})();
