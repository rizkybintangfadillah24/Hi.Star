precision mediump float;
uniform sampler2D picture;
uniform mediump vec2 frame;
uniform float phase,opacity,core;
varying mediump vec2 uv;
void main(){
  vec2 v=(gl_FragCoord.xy-.5*frame)/max(1.,core);
  float r=length(v);
  float tide=smoothstep(.16,.88,phase);
  float light=exp(-abs(r-1.15)*1.85)*tide;
  vec2 bend=(uv-.5)*(.012*light);
  vec3 color=texture2D(picture,uv).rgb;
  color.r=texture2D(picture,uv+bend).r;
  color.b=texture2D(picture,uv-bend).b;
  color=mix(color,vec3(1.,.68,.32),light*.55)+vec3(.4,.24,.09)*light;
  float edge=1.-smoothstep(.005,.027,length(max(abs(uv-.5)-.475,0.)));
  float mask=mix(1.,smoothstep(.61,1.1,r),tide)*opacity*edge;
  gl_FragColor=vec4(color*mask,mask);
}
