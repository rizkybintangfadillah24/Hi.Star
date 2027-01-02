attribute vec4 point;
uniform vec2 frame;
varying vec2 uv;
void main(){
  uv=point.zw;
  gl_Position=vec4(point.xy/frame*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}
