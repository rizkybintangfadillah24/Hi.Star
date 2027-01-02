precision highp float;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float clock;
uniform float approach;
uniform float flight;
uniform sampler2D grain;
const float pi = 3.14159265;

mat2 rotate(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
float noise(vec2 p){return texture2D(grain, (p+.5)/256.).r;}
float dust(vec2 p) {
  return .50*noise(p)+.26*noise(2.07*p)+.15*noise(4.14*p)+.09*noise(8.4*p);
}
vec3 stars(vec2 p, float density) {
  vec2 v=p*density, cell=floor(v);
  float seed=noise(cell);
  vec2 d=fract(v)-.16-.68*vec2(noise(cell+17.),noise(cell-36.));
  float point=dot(d,d);
  float lit=step(.89,seed)*(.66+.26*sin(60.*seed+clock*1.1));
  return mix(vec3(.63,.78,1.),vec3(1.,.81,.55),noise(cell+32.))*
    lit*(exp(-point*670.)+.06*exp(-point*37.));
}

// Sampel gas pada lintasan orbit, dengan laju yang berubah sesuai radius.
float matter(vec2 plane, float speed) {
  float radius=length(plane);
  if(radius<1.09 || radius>7.5) return 0.;
  vec2 orbit=rotate(-speed*inversesqrt(radius*radius*radius))*plane/radius;
  float stream=dot(orbit,vec2(6.4,5.3));
  float w=radius+.043*(noise(orbit*4.+radius*1.7)-.5)+.014*noise(orbit*17.+radius*7.);
  float thread=dust(vec2(w*14.,stream*.5+w*2.6));
  float hot=noise(vec2(w*48.+thread*2.,stream*1.5));
  float v=(.16+2.5*thread*thread)*(.60+hot*.7);
  float edge=smoothstep(1.09,1.46,radius)*exp(-.88*(radius-1.46));
  return v*edge*(1.-smoothstep(4.7,7.5,radius));
}
void main(){
  vec2 centered=gl_FragCoord.xy-.5*resolution;
  float dive=flight*flight*flight;
  float size=min(resolution.y*.193,resolution.x*.222);
  float zoom=(1.+approach*.57)*(1.+dive*5.8);
  vec2 uv=centered/(size*zoom);
  float r=length(uv), d=max(.0001,r);
  float roll=.165+.046*pointer.x+.015*sin(clock*.21)+dive*.5;
  vec2 v=rotate(-roll)*uv;
  vec2 dir=v/d;
  float radial=abs(r-1.);
  float horizon=smoothstep(.977,1.007,r);

  // Proyeksi bintang dengan pelensaan radial. Siluet inti tetap lingkaran.
  vec2 sky=uv*(1.-.92/(d*d))*zoom*.83+pointer*.059;
  vec2 delta=(centered-.5*resolution*pointer)/resolution.y;
  sky-=.76*delta*exp(-dot(delta,delta)*54.);
  // Panjangkan jejak bintang secara bertahap dari posisi yang telah dilensa.
  sky=rotate(-dive*.16) * sky/(1.+.64*dive);
  float cloud=dust(sky*.85+34.);
  float band=exp(-abs(sky.y-.37*sky.x+1.35*cloud)*1.15);
  vec3 col=vec3(.009,.017,.039)+vec3(.046,.092,.19)*cloud*cloud*(.38+band);
  col+=stars(sky+3.7,10.)+stars(sky*.85-pointer*.08,18.)*.57;
  if(flight>.01){
    float streaks=smoothstep(0.,.61,flight);
    vec3 trail=vec3(0.);
    for(int i=1;i<=5;i++){
      trail+=stars(sky*(1.-.05*streaks*float(i))+3.7,10.);
    }
    col+=trail*.38*streaks;
  }
  col*=horizon;

  // Kamera mengorbit bidang gas. Hanya bidang yang berubah inklinasinya.
  float pitch=.225+pointer.y*.057+.016*sin(clock*.28)+.035*approach;
  vec3 normal=vec3(0.,cos(pitch),sin(pitch));
  vec3 up=vec3(0.,sin(pitch),-cos(pitch));
  float distanceToEye=22.+pointer.x*1.25;
  vec3 eye=vec3(0.,0.,distanceToEye);
  float spin=clock*1.16+pointer.x*.6+flight*flight*3.9;
  float bend=1.-1./(d*d);
  vec2 rayUV=v*mix(1.,bend,smoothstep(-.13,.14,v.y));
  vec3 ray=vec3(rayUV,-distanceToEye);
  float t=-dot(eye,normal)/min(-.1,dot(normal,ray));
  vec3 hit=eye+ray*t;
  vec2 disk=vec2(hit.x,dot(hit,up));
  float front=1.-smoothstep(-.38,-.22,v.y);
  float gas=matter(disk,spin)*mix(horizon,1.,front);
  float second=matter(vec2(v.x,v.y/.105)*bend,-spin)*horizon;
  gas+=second*.67*smoothstep(-.02,.21,-v.y);
  float side=dir.x;
  float halo=exp(-radial*4.);
  float ring=.8*exp(-radial*78.)+1.34*exp(-radial*194.)+.37*exp(-abs(r-1.034)*96.);
  vec2 lightDir=normalize(rotate(pointer.x*1.74+pointer.y*1.06+clock*.26)*vec2(-1.,.18)+vec2(.001));
  float light=pow(max(0.,dot(dir,lightDir)),7.);
  float orbit=pow(max(0.,dot(dir,vec2(cos(clock*.53),sin(clock*.53)))),26.);
  float Doppler=1.-.24*side-.56*pointer.x*side;
  float glint=(.13+.81*light+.40*orbit);
  float shine=(.24+glint)*halo+.68*exp(-abs(v.y)*5.2-.47*abs(v.x));
  shine+=1.47*exp(-abs(v.y)*17.-abs(v.x)*.38)*smoothstep(1.,1.5,abs(v.x));
  float bloom=ring*(.68+.8*glint)+shine*(.67+.47*cloud);
  float energy=gas*(1.26+.58*glint)+bloom*mix(horizon,1.,front);
  energy*=max(.24,Doppler);
  vec3 color=vec3(1.)-exp(-energy*vec3(2.20,1.27,.675));
  col+=color*vec3(1.,.985,.966);
  col+=vec3(.5,.26,.113)*exp(-radial*22.)*(.56+glint);
  col+=vec3(.29,.18,.10)*exp(-radial*8.)*glint;
  // Jejak cahaya saat kamera melintasi inti.
  if (flight>.1){
    float p=smoothstep(.05,.78,flight);
    float a=atan(v.y,v.x+.00001);
    float beam=noise(vec2(floor(a*94.),1.));
    float rayDistance=length(centered)/resolution.y;
    float wave=fract(beam*63.+flight*1.75);
    float streak=exp(-abs(rayDistance-wave*wave)*8.);
    float arc=exp(-abs(r-1.)*5.)*p*1.8;
    col+=vec3(1.,.73,.40)*p*(.58*exp(-rayDistance*7.)+streak*pow(beam,9.)+arc*beam);
    col+=vec3(.37,.20,.082)*p*exp(-rayDistance*2.);
  }
  gl_FragColor=vec4(col,1.);
}
