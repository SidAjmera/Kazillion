// The sea floor in shallow, sunlit water, looking slightly up towards the surface.
float gm;
float ground(vec2 p){float n=fbm(vec3(p*.22,1.));float rp=sin(p.y*5.5+2.6*ns(vec3(p*.8,2.))+1.2*ns(vec3(p*2.,5.))+p.x*.7);return -1.5+.75*n+.028*rp*(.4+.9*ns(vec3(p*.6,8.)));}
float rocks(vec3 p){float d=9.;
  d=min(d,ell(p-vec3(-5.6,-1.0,10.5),vec3(2.7,1.7,1.9)));d=min(d,ell(p-vec3(-8.4,-.5,14.),vec3(3.,2.8,2.4)));d=min(d,ell(p-vec3(7.6,-1.,13.),vec3(3.3,1.9,2.2)));d=min(d,ell(p-vec3(10.5,-.2,17.),vec3(3.2,3.4,2.5)));d=min(d,ell(p-vec3(2.2,-1.2,20.),vec3(3.4,1.4,2.)));d=min(d,ell(p-vec3(-1.6,-1.25,8.8),vec3(.6,.36,.5)));
  return d-.85*(fbm(p*.9)-.42)-.2*(fbm(p*3.6)-.45);}
float kelp(vec3 p){float d=9.;for(int i=0;i<9;i++){float f=float(i);vec3 b=vec3(i<5?-6.8+f*.75:6.+(f-5.)*1.05,-1.4,i<5?9.4+2.2*sin(f*2.3):11.+1.8*sin(f*3.1));vec3 q=p-b;if(abs(q.x)>1.6||abs(q.z)>1.6){d=min(d,length(max(abs(q.xz)-1.2,0.))+.2);continue;}
  float H=5.+2.2*sin(f*1.7);float y=clamp(q.y,0.,H);q.x-=.42*sin(y*.8+f*1.9)+.14*y*.6;q.z-=.25*cos(y*.7+f);float st=length(vec3(q.x,q.y-y,q.z))-.03;
  float c=.42,id=floor(q.y/c);vec3 w=vec3(q.x,q.y-(id+.5)*c,q.z);float sd=mod(id,2.)*2.-1.;w.xz*=rot(id*1.3+f);w.x*=sd;w.xy*=rot(-.55);w.x-=.42;float lf=q.y>.3&&q.y<H?ell(w,vec3(.42,.085,.022+.012*sin(w.x*22.))):9.;if(q.y>.3&&q.y<H)lf=min(lf,.2);d=min(d,min(st,lf));}return d;}
float map(vec3 p){float g=(p.y-ground(p.xz))*.75,r=rocks(p)*.6,k=kelp(p)*.45;gm=0.;float d=g;if(r<d){d=r;gm=1.;}if(k<d){d=k;gm=2.;}return d;}
vec3 nor(vec3 p,float e){return normalize(vec3(map(p+vec3(e,0,0))-map(p-vec3(e,0,0)),map(p+vec3(0,e,0))-map(p-vec3(0,e,0)),map(p+vec3(0,0,e))-map(p-vec3(0,0,e))));}
void main(){
  vec2 uv=(2.*(gl_FragCoord.xy+off)-res)/res.y;vec3 ro=vec3(0,-.05,0),rd=normalize(vec3(uv.x,uv.y+.12,1.75));vec3 l=normalize(vec3(.32,1.,.42));
  float up=clamp(uv.y*.5+.5,0.,1.);vec3 wc=mix(vec3(.035,.30,.36),vec3(.16,.62,.66),smoothstep(.1,1.,up));float glow=exp(-2.2*length(uv-vec2(.55,1.25)));wc+=vec3(.75,.82,.70)*glow;
  float t=.6;bool hit=false;for(int i=0;i<230;i++){vec3 p=ro+rd*t;float d=map(p);if(d<.0012*t){hit=true;break;}t+=d;if(t>42.||p.y>4.2)break;}
  vec3 c=wc;float top=rd.y>0.?4.2/rd.y:99.;
  if(hit&&t<min(42.,top)){vec3 p=ro+rd*t;map(p);float m=gm;vec3 n=nor(p,.0015*t);vec3 a;float sp=0.;
    if(m<.5){float g=ns(p*70.)*.5+ns(p*160.)*.5;a=mix(vec3(.60,.50,.36),vec3(.86,.78,.62),fbm(p*1.6))*(.78+.4*g);a=mix(a,vec3(.33,.27,.21),smoothstep(.80,.86,ns(p*vec3(34,34,34)))*.6);}
    else if(m<1.5){float f=fbm(p*3.);a=mix(vec3(.13,.12,.10),vec3(.42,.37,.28),f);a=mix(a,vec3(.42,.22,.27),smoothstep(.5,.66,fbm(p*1.7+9.))*.7);a=mix(a,vec3(.22,.30,.10),smoothstep(.45,.7,fbm(p*2.6+3.))*smoothstep(.1,.8,n.y)*.9);a*=.6+.7*ns(p*24.);}
    else{a=mix(vec3(.20,.22,.04),vec3(.42,.38,.09),ns(p*6.));sp=.25;}
    float sh=1.,k=.05;for(int i=0;i<34;i++){float h=map(p+n*.02+l*k);sh=min(sh,9.*h/k);k+=clamp(h,.05,.4);if(sh<.02||k>7.)break;}sh=clamp(sh,0.,1.);
    float ao=1.;for(int i=1;i<5;i++){float h=.09*float(i);ao-=(h-map(p+n*h))*(.9/float(i));}ao=clamp(ao,.2,1.);
    float ca=caus(p.xz*1.15+p.y*.35);float df=max(0.,dot(n,l));float tr=m>1.5?.55*max(0.,dot(rd,l)+.3):0.;
    c=a*(vec3(2.1,2.05,1.75)*(df*sh*(.42+1.25*ca)+tr)+vec3(.20,.46,.50)*ao*(.55+.45*n.y));c+=sp*pow(max(0.,dot(reflect(rd,n),l)),24.)*sh;
    vec3 ab=exp(-t*vec3(.125,.040,.036));c=mix(wc*(1.-ab)+c*ab,wc,smoothstep(20.,42.,t));}
  else if(rd.y>0.&&top<70.){vec3 p=ro+rd*top;vec2 q=p.xz*.55;float e=.05;float w=fbm(vec3(q,0.)),wx=fbm(vec3(q+vec2(e,0),0.))-w,wy=fbm(vec3(q+vec2(0,e),0.))-w;vec3 n=normalize(vec3(-wx*7.,-1.,-wy*7.));vec3 r=refract(rd,n,1.33);float sky=length(r)>.1?1.:0.;vec3 s=mix(wc*.95,vec3(.70,.93,.95),sky*.7);s+=vec3(1.6,1.5,1.2)*pow(max(0.,dot(length(r)>.1?normalize(r):rd,normalize(vec3(.3,.62,.75)))),22.);s+=.35*caus(q*1.6)*vec3(.8,.95,.9);c=mix(wc,s,exp(-top*.085));}
  vec2 sun=vec2(.55,1.7);vec2 dv=uv-sun;float an=atan(dv.x,-dv.y);float ray=.55*ns(vec3(an*17.,1.,3.))+.45*ns(vec3(an*41.,2.,7.));ray=smoothstep(.42,.95,ray)*smoothstep(-1.1,1.,uv.y);c+=vec3(.42,.50,.42)*ray*.42*min(1.,t/9.);
  for(int i=0;i<3;i++){float s=22.+float(i)*17.;vec2 g=uv*s+float(i)*5.3,id=floor(g);float h=h1(vec3(id,float(i)));if(h>.93){vec2 o=fract(g)-.5-.3*(vec2(h1(vec3(id,3.)),h1(vec3(id,6.)))-.5);c+=.16*smoothstep(.16,.0,length(o))*vec3(.8,1,.95);}}
  c*=.60;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.1));gl_FragColor=vec4(c+(h1(vec3(gl_FragCoord.xy,1.))-.5)/160.,1);}
