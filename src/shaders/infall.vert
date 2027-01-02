attribute vec4 point;
uniform mediump vec2 frame;
varying mediump vec2 uv;
void main(){
  uv=point.zw;
  gl_Position=vec4(point.xy/frame*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}
