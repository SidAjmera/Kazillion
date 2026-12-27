precision highp float;
uniform vec2 res; uniform vec2 off; uniform float kind;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k=length(p/r),g=length(p/(r*r));return k*(k-1.)/g;}
float caus(vec2 p){float v=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(1.+f*.55)+f*3.7;q+=1.1*vec2(ns(vec3(q*.9,f)),ns(vec3(q*.9+9.,f)));float n=abs(ns(vec3(q*1.6,f*4.))-.5)*2.;v+=pow(1.-n,7.);}return v/2.;}
