// One find per 'kind': 1 pebble 2 shell 3 starfish 4 urchin 5 pearl 6 chrysalis 7 sea angel. 0 is a bubble.
float mat;
vec3 fib(vec3 p,float n){ // nearest of n evenly spread directions
  float best=9.;vec3 b=vec3(0);float ga=2.3999632;float ic=(1.-p.y)*n*.5;
  for(int k=-14;k<=14;k++){float i=floor(ic)+float(k);if(i<0.||i>=n)continue;float y=1.-(2.*i+1.)/n,r=sqrt(1.-y*y),a=i*ga;vec3 q=vec3(cos(a)*r,y,sin(a)*r);float d=dot(q-p,q-p);if(d<best){best=d;b=q;}}return b;}
float map(vec3 p){
  mat=0.;
  if(kind<1.5){p.xy*=rot(-.15);return (ell(p,vec3(.92,.6,.66))+.12*(ns(p*1.7+3.)-.5)+.012*fbm(p*14.))*.8;}
  if(kind<2.5){
    p.yz*=rot(.32);p.y+=.05;vec2 q=p.xy-vec2(0,-.8);float a=atan(q.x,q.y),r=length(q);float rib=cos(a*21.);
    float edge=1.62+.035*rib-.32*a*a;float dome=.44*sqrt(max(0.,1.-pow(r/edge-.42,2.)/.34))*smoothstep(1.35,.5,abs(a))+.03*rib*smoothstep(.1,.8,r)+.008*sin(r*46.+2.*fbm(p*3.));
    float d=max(r-edge,(abs(a)-1.02)*r*.8);d=max(d,p.z-dome);d=max(d,-(p.z+.05));
    vec3 e=p-vec3(0,-.72,.03);float ear=max(max(abs(e.x)-.42+.25*abs(e.y),abs(e.y)-.14),abs(e.z)-.06)-.02;
    return smin(d,ear,.06)*.5;}
  if(kind<3.5){
    p.yz*=rot(.45);float a=atan(p.x,p.y),s=6.2831853/5.;a=mod(a+s*.5,s)-s*.5;float r=length(p.xy);vec3 q=vec3(sin(a)*r,cos(a)*r,p.z);
    float t=clamp(q.y,0.,1.02);float w=mix(.31,.085,smoothstep(0.,1.02,t));vec3 c=q-vec3(.05*sin(t*3.)*0.,t,0);float d=length(c*vec3(1,1,1.45))-w;
    float bump=0.;vec2 g=vec2(abs(q.x),q.y)*11.;vec2 f=fract(g)-.5;bump=smoothstep(.36,.0,length(f))*.028*smoothstep(-.02,.12,p.z);
    float ridge=smoothstep(.05,.0,abs(q.x))*.018*smoothstep(0.,.1,p.z);return (d-bump-ridge-.01*fbm(p*18.))*.55;}
  if(kind<4.5){
    float r=length(p);vec3 n=p/r;float core=r-.46-.012*fbm(p*20.);if(r>1.25)return r-1.15;vec3 f=fib(n,230.);float len=.98+.14*sin(dot(f,vec3(31,17,23)));
    float t=clamp(dot(p,f),.4,len);float d=length(p-f*t)-mix(.032,.006,(t-.4)/(len-.4));if(d<core)mat=1.;return min(core,d)*.7;}
  if(kind<5.5){
    p.y+=.22;p.yz*=rot(-.1);vec3 q=p;float wob=.05*sin(atan(q.x,q.z)*7.)+.05*fbm(q*5.);
    float bowl=ell(q,vec3(1.,.5,.86)+wob);bowl=max(abs(bowl+.05)-.05,q.y-.04*sin(atan(q.x,q.z)*6.)-.02);bowl+=.02*sin(length(q.xz)*32.)*step(ell(q,vec3(.95,.45,.81)),.0)*0.;
    vec3 u=p-vec3(0,.02,-.72);u.yz*=rot(1.12);u-=vec3(0,0,.78);float lid=ell(u*vec3(1,-1,1),vec3(1.,.42,.84)+wob);lid=max(abs(lid+.05)-.05,-u.y-.0);
    float pr=length(p-vec3(0,.02,.12))-.33;float d=min(bowl,lid);d-=.014*fbm(p*9.);if(pr<d)mat=1.;return min(d,pr)*.55;}
  if(kind<6.5){
    float y=p.y;float t=(y+1.05)/1.8;float r=.5*pow(max(0.,sin(3.14159*clamp(pow(clamp(t,0.,1.),.78),0.,1.))),.62);
    r*=1.+.07*smoothstep(.62,.7,t)-.05*smoothstep(.7,.78,t);r+=.02*sin(y*30.)*smoothstep(.62,.72,t)*smoothstep(1.,.85,t);
    float a=atan(p.x,p.z);r+=.022*cos(a*2.+y*3.)*smoothstep(.7,.3,t)+.026*pow(abs(cos(a*2.5+y*1.9)),18.)*smoothstep(.65,.4,t);
    float d=max((length(p.xz)-r)*.6,abs(y+.15)-.9);float st=max(length(p.xz-vec2(.012*sin(y*20.),0))-.03-.03*smoothstep(.95,.72,y),abs(y-.97)-.27);if(st<d)mat=1.;
    return min(d,st)*.8;}
  // sea angel: a clear body with two wing lobes and a warm core
  p.xy*=rot(.12);float y=p.y;float w=.27*sqrt(max(.0,1.-pow((y+.12)/1.0,2.)))*(.62+.38*smoothstep(-1.,.2,y));float d=(length(p.xz)-w)*.6;d=max(d,abs(y+.12)-1.);
  d=smin(d,ell(p-vec3(0,.72,0),vec3(.2,.24,.2)),.1);
  vec3 q=vec3(abs(p.x),p.y-.36,p.z);d=smin(d,ell(q-vec3(.09,.6,0),vec3(.045,.17,.045)),.05);
  q.xy*=rot(.35);q.z+=.22*q.x*q.x;float wing=ell(q-vec3(.55,.0,0),vec3(.56,.27-.08*q.x,.05));return smin(d,wing,.08)*.55;}
vec3 nor(vec3 p){vec2 e=vec2(.0012,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
vec3 env(vec3 d){float s=max(0.,d.y);vec3 c=mix(vec3(.10,.24,.27),vec3(.42,.78,.82),smoothstep(-.3,.7,d.y));c+=vec3(1.5,1.45,1.3)*smoothstep(.45,.95,s)*(.35+caus(d.xz*3.));return c+vec3(.28,.22,.14)*smoothstep(0.,-.8,d.y);}
vec4 shade(vec2 uv){
  if(kind<.5){float r=length(uv)/.82;if(r>1.)return vec4(0);vec3 n=vec3(uv/.82,sqrt(1.-r*r));float f=pow(1.-n.z,2.6);vec3 c=mix(vec3(.75,.95,.97),vec3(1),f);float sp=smoothstep(.055,.0,length((uv-vec2(-.3,.38))*rot(.7)*vec2(1,2.1))-.09)+.5*smoothstep(.04,.0,length(uv-vec2(.36,-.4))-.04);return vec4(c,clamp(.08+.75*f+sp,0.,1.)*smoothstep(1.,.97,r));}
  vec3 ro=vec3(0,kind>4.5&&kind<5.5?1.9:kind<1.5?1.:.25,4.6),ta=vec3(0,kind>5.5&&kind<6.5?.08:0.,0);vec3 f=normalize(ta-ro),s=normalize(cross(f,vec3(0,1,0))),u=cross(s,f);
  vec3 rd=normalize(f*3.75+s*uv.x+u*uv.y);float t=2.8;float d;bool hit=false;for(int i=0;i<190;i++){d=map(ro+rd*t);if(d<.0008){hit=true;break;}t+=d;if(t>7.5)break;}
  if(!hit)return vec4(0);vec3 p=ro+rd*t;map(p);float m=mat;vec3 n=nor(p),l=normalize(vec3(-.5,.95,.6)),v=-rd,r=reflect(rd,n);
  float sh=1.,k=.03;for(int i=0;i<36;i++){float h=map(p+n*.01+l*k);sh=min(sh,10.*h/k);k+=clamp(h,.015,.12);if(sh<.01||k>2.2)break;}sh=clamp(sh,0.,1.);
  float ao=1.;for(int i=1;i<5;i++){float h=.05*float(i);ao-=(h-map(p+n*h))*(1.1/float(i));}ao=clamp(ao,.15,1.);
  vec3 c;float sp=.25,gl=30.,refl=.04,sss=.0,a=1.;
  if(kind<1.5){float b=fbm(p*3.);c=mix(vec3(.30,.33,.35),vec3(.60,.59,.55),b);c*=.72+.5*ns(p*60.);c=mix(c,vec3(.86,.84,.79),smoothstep(.035,.0,abs(dot(p,vec3(.45,.8,.1))-.18+.12*fbm(p*4.)-.02)));sp=.35;gl=22.;}
  else if(kind<2.5){vec3 q=p;q.yz*=rot(.32);float rr=length(q.xy-vec2(0,-.85));float b=.5+.5*sin(rr*13.+3.*fbm(q*2.5));c=mix(vec3(.93,.83,.72),vec3(.78,.42,.31),b*.75*smoothstep(.2,1.,rr));c*=.85+.25*fbm(q*22.);sp=.4;gl=45.;sss=.25;}
  else if(kind<3.5){c=mix(vec3(.62,.17,.07),vec3(.90,.42,.16),fbm(p*5.));vec3 q=p;q.yz*=rot(.45);float a5=atan(q.x,q.y),s5=6.2831853/5.;a5=mod(a5+s5*.5,s5)-s5*.5;float R=length(q.xy);vec2 g=vec2(abs(sin(a5)*R),cos(a5)*R)*11.;c=mix(c,vec3(.97,.80,.58),smoothstep(.27,.1,length(fract(g)-.5))*.8);sp=.18;gl=18.;sss=.3;}
  else if(kind<4.5){float R=length(p);c=m>.5?mix(vec3(.20,.06,.24),vec3(.55,.32,.62),smoothstep(.45,1.1,R)):vec3(.10,.03,.12);sp=.5;gl=40.;sss=.15;}
  else if(kind<5.5){if(m>.5){c=vec3(.93,.90,.87)+.09*cos(6.28*(dot(n,v)*.9+vec3(0,.33,.67)));sp=1.1;gl=130.;refl=.28;}
    else{float up=dot(n,vec3(0,1,0));vec3 na=vec3(.80,.80,.80)+.16*cos(6.28*(1.3*fbm(p*2.2)+dot(n,v)+vec3(0,.33,.67)));vec3 ou=mix(vec3(.24,.22,.19),vec3(.56,.51,.43),fbm(p*8.));float inn=step(ell(p+vec3(0,.22,0),vec3(.97,.47,.83)),.03);if(p.z<-.15&&p.y>.0)inn=smoothstep(-.1,.2,n.z);c=mix(ou,na,inn);sp=.3+.4*inn;gl=50.;refl=.03+.14*inn;}}
  else if(kind<6.5){if(m>.5)c=vec3(.10,.07,.05);else{float t2=(p.y+1.05)/1.8;float b=fbm(p*vec3(5,2.5,5));vec3 g=mix(vec3(.52,.24,.02),vec3(1.,.62,.13),b);g=mix(g,vec3(.36,.42,.10),.45*smoothstep(.5,.2,t2)*b);c=g*.5;refl=.62;sp=1.2;gl=70.;float band=smoothstep(.012,.0,abs(p.y-.17));c=mix(c,vec3(.12,.07,.02),band*.8);vec3 e=env(reflect(rd,normalize(n+.12*(vec3(ns(p*22.),ns(p*22.+5.),ns(p*22.+9.))-.5))));float df=max(0.,dot(n,l))*sh;vec3 o=c*(df*1.3+.25*ao)+e*e*g*vec3(1.35,.95,.7)*(.3+.7*ao)*(.45+.55*sh)+sp*vec3(1,.92,.7)*pow(max(0.,dot(r,l)),gl)*sh;return vec4(o,1);}}
  else{float fr=pow(1.-max(0.,dot(n,v)),1.6);c=mix(vec3(.62,.86,.93),vec3(.95,1,1),fr);float core=smoothstep(.20,.02,length((p.xy*rot(.12)-vec2(0,-.12))*vec2(1.3,.36)));c=mix(c,vec3(1.,.46,.20),core*.9);float hd=smoothstep(.17,.04,length(p.xy*rot(.12)-vec2(0,.72)));c=mix(c,vec3(1.,.55,.38),hd*.7);a=clamp(.42+.6*fr+core*.6+hd*.4,0.,1.);sp=.9;gl=60.;sss=.7;refl=.12;}
  float df=max(0.,dot(n,l));float ca=.75+.6*caus(p.xz*1.8+p.y*.4);vec3 o=c*(vec3(1.65,1.6,1.42)*df*sh*ca+vec3(.34,.50,.54)*ao*(.6+.4*n.y)+vec3(.20,.15,.09)*max(0.,-n.y)*ao+sss*vec3(.5,.45,.4)*(1.-.5*df));
  o+=env(r)*(refl+.5*refl*pow(1.-max(0.,dot(n,v)),4.))*ao+sp*vec3(1,.97,.88)*pow(max(0.,dot(r,l)),gl)*sh;return vec4(o,a);}
void main(){vec2 uv=(2.*(gl_FragCoord.xy+off)-res)/res.y*1.12;vec4 c=shade(uv);vec3 o=c.rgb;if(kind>.5){o=o*(kind>5.5&&kind<6.5?.8:kind>6.5?.8:kind<2.5?.56:.72);o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);o=pow(clamp(o,0.,1.),vec3(1./2.1));}gl_FragColor=vec4(o,c.a);}
