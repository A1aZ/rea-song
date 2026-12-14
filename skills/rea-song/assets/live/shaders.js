const beamVS=`
varying vec2 st;varying float side;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 side=dot(normalize(normalMatrix*normal),normalize(-p.xyz));
 st=uv;gl_Position=projectionMatrix*p;
}`;
const beamFS=`
varying vec2 st;varying float side;uniform float gain;uniform vec3 hue;
void main(){
 float alpha=gain*pow(st.y,1.47)*pow(clamp(side,0.,1.),1.4);
 gl_FragColor=vec4(hue,alpha);
 #include <colorspace_fragment>
}`;
