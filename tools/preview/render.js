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

// Cache the campus surface as seen from the sun. The sun's projection on
// the XY plane is a shear, so the depth value still represents height in metres.
// Reuse the same patch while walking, looking around, and taking pictures.
function makeSunlight(gl, items, main) {
  const side=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),matchMedia('(pointer:coarse)').matches?1536:3072);
  const tex=gl.createTexture(), fb=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT16,side,side);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR);
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const uniform=gl.getUniformLocation(main,'sunPatch');
  if(!ready){
    gl.deleteFramebuffer(fb);gl.deleteTexture(tex);
    // A shadow sampler needs a complete texture even if the shader skips it.
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT16,1,1);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    return ()=>gl.uniform4f(uniform,0,0,0,0);
  }
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,`#version 300 es
    precision highp float;
    layout(location=0) in uvec4 a;
    uniform vec3 origin, extent, area;
    void main(){
      vec3 p=origin+extent*(vec3(a.xyz)/65535.);
      vec2 xy=p.xy+vec2(.44,.37)/.81*p.z;
      gl_Position=vec4((xy-area.xy)*(2.*area.z),-p.z/256.,1.);
    }`],[gl.FRAGMENT_SHADER,'#version 300 es\nvoid main(){}']]){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return ()=>gl.uniform4f(uniform,0,0,0,0);
  const [origin,extent,area]=['origin','extent','area'].map(k=>gl.getUniformLocation(program,k));
  let cx=0,cy=0,width=0,withTrees;
  return (position,viewWidth,show,isolated)=>{
    if(isolated){gl.uniform4f(uniform,0,0,0,0);return}
    const span=viewWidth>690?2304:viewWidth>235?1024:480;
    const [x,y]=position;
    if(span!==width || withTrees!==show || Math.max(Math.abs(x-cx),Math.abs(y-cy))>.21*span){
      width=span;withTrees=show;
      // Snap origins to texel centres so a refresh does not shift the shadows.
      cx=Math.round(x*side/span)*span/side;
      cy=Math.round(y*side/span)*span/side;
      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.viewport(0,0,side,side);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(area,cx,cy,1/span);
      const visible=(lo,hi)=>hi[0]+hi[2]*.44/.81>=cx-span/2 && lo[0]+lo[2]*.44/.81<=cx+span/2 &&
         hi[1]+hi[2]*.37/.81>=cy-span/2 && lo[1]+lo[2]*.37/.81<=cy+span/2;
      for(const obj of items){
        if(!show && obj.file.includes('/trees-'))continue;
        if(!visible(obj.origin,obj.origin.map((v,i)=>v+obj.size[i])))continue;
        gl.uniform3fv(origin,obj.origin);gl.uniform3fv(extent,obj.size);
        drawBatches(gl,obj,visible);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(main);
    }
    gl.uniform4f(uniform,cx,cy,1/width,width/side);
  };
}
