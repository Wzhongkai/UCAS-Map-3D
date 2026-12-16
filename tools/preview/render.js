// Camera frustum in campus coordinates. Adjacent visible batches share one draw call.
const focal = 1/Math.tan(64*Math.PI/360);
function frustum(r,u,d,aspect,far) {
  const planes = [];
  function plane(axis,scale,offset=0) {
    const p=d.map((n,i)=>n+axis[i]*scale);
    planes.push([...p,offset-p[0]*center[0]-p[1]*center[1]-p[2]*center[2]]);
  }
  for (const sign of [-1,1]) {plane(r,sign*focal/aspect);plane(u,sign*focal)}
  plane(d,0);plane(d,-2,far);
  return (lo,hi)=>{
    for (const p of planes) {
      if (p[0]*(p[0]>0?hi[0]:lo[0])+p[1]*(p[1]>0?hi[1]:lo[1])+p[2]*(p[2]>0?hi[2]:lo[2])+p[3] < -.05) return false;
    }
    return true;
  };
}

function drawBatches(gl,item,visible) {
  let start=-1, stop=0;
  const flush=()=>{
    if(start>=0) gl.drawElements(gl.TRIANGLES,stop-start,gl.UNSIGNED_INT,start*4);
    start=-1;
  };
  for(const b of item.batches) {
    if(!visible(b.lo,b.hi)) {flush();continue}
    if(start<0)start=b.i;
    stop=b.stop;
  }
  flush();
}

// A full-screen sky drawn in WebGL is also present in a saved photo.
function makeSky(gl) {
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,
    '#version 300 es\nout vec2 ray;void main(){ray=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(ray,1.,1.); }'],
    [gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec2 ray;uniform vec3 forward,right,up;out vec4 pixel;'+
    'void main(){vec3 dir=normalize(forward+right*ray.x+up*ray.y);float h=clamp(dir.z,0.,1.);'+
    'vec3 sky=mix(vec3(.888,.922,.925),vec3(.32,.62,.853),pow(h,.52));'+
    'float sun=max(0.,dot(dir,normalize(vec3(-.44,-.37,.81))));'+
    'pixel=vec4(sky+vec3(1.,.87,.61)*(.22*pow(sun,16.)+.66*pow(sun,750.)),1.); }']]) {
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const loc=['forward','right','up'].map(k=>gl.getUniformLocation(program,k));
  return (r,u,d,aspect)=>{
    gl.useProgram(program);
    gl.uniform3fv(loc[0],d);gl.uniform3fv(loc[1],r.map(a=>a*aspect/focal));gl.uniform3fv(loc[2],u.map(a=>a/focal));
    gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
  };
}
