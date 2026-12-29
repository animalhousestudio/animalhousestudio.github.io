import{G as _,a as D,D as X,f as $,M as G,a0 as nt,Z as it,h as rt,a2 as Y,S as V,B as g,j as lt,t as ct,P as ft,E as ht,ae as dt,au as vt,ak as pt,al as mt,a8 as ut,l as xt,q as j,V as gt,_ as yt,Q as wt}from"./soundtrack-C4y6alaU.js";import{a as bt}from"./firstPersonBody-edxe-Nbc.js";import{g as zt,E as Mt}from"./gameMenu-CSi1Phdb.js";const Z=Math.PI*2;function M(t,e,o){const a=zt(e);for(const i of e)i.dispose();const s=new G(a,o);return t.add(s),s}function p(t,e,o){return new Y(t,e,8,96).rotateX(-Math.PI/2).translate(0,o,0)}function kt(t){return new it(t.map(([e,o])=>new rt(e,o)),96)}function z(t,e,o,a){return Array.from({length:t},(s,i)=>e().translate(0,a,o).rotateY(Z*i/t))}function Pt(){return new V({toneMapped:!1,vertexShader:`
      varying vec3 n,eye;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        eye=-v.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*v;
      }`,fragmentShader:`
      varying vec3 n,eye;
      void main(){
        vec3 N=normalize(n),V=normalize(eye);
        vec3 R=reflect(-V,N);
        float edge=pow(1.-clamp(dot(N,V),0.,1.),2.);
        float arc=R.y+.14*sin(6.*R.x+2.*R.z)+.09*sin(11.*R.z);
        vec3 tint=mix(vec3(.016,.022,.104),vec3(.16,.095,.43),.5+.5*R.y);
        tint+=mix(vec3(.05,.89,1.),vec3(1.,.16,.65),.5+.49*R.x)*(.26+.74*edge)
          *(.25+.75*pow(.5+.5*cos(arc*12.),3.));
        tint+=vec3(.18,.75,1.)*edge;
        float shine=clamp(dot(R,normalize(vec3(-.44,.78,.46))),0.,1.);
        tint+=vec3(.95,.88,1.)*(pow(shine,85.)+.23*pow(shine,8.));
        gl_FragColor=vec4(tint,1.);
      }`})}function St(){const t=new _;t.name="Saucer";const e=new D({color:9544137,metalness:.55,roughness:.29,side:X}),o=new D({color:1315886,metalness:.42,roughness:.35,side:X}),a=new $({color:8060921,toneMapped:!1}),s=new $({color:16738234,toneMapped:!1});M(t,[kt([[.01,-.63],[1,-.58],[1.6,-.33],[2.98,-.1],[3,.01],[2.91,.08],[2.76,.12],[2.4,.24],[1.64,.42],[1.53,.54],[1.25,.57],[1.2,.72],[.01,.76]]),p(1.34,.04,.57),p(2.94,.035,.065),p(1.02,.08,.72),...z(24,()=>new g(.185,.062,.28).rotateX(.23),1.85,.38)],e),M(t,[p(1.52,.053,.52),p(2.16,.045,.3),p(2.79,.052,.11),p(2.99,.068,-.04),...z(48,()=>new g(.018,.014,.63).rotateX(.294),2.48,.22),...z(16,()=>new g(.26,.06,.12).rotateX(.28),2.52,.227)],o),M(t,[p(1.49,.025,.564),p(3.045,.027,-.04),...z(16,()=>new g(.2,.03,.067).rotateX(.28),2.52,.259)],a),M(t,[p(2.16,.021,.34),...z(24,()=>new g(.116,.018,.12).rotateX(.23),1.85,.418)],s);const i=new G(new nt(1,48,20,0,Z,0,Math.PI/2),Pt());i.position.y=.73,i.scale.set(1.02,.76,1.02),t.add(i);const n=z(6,()=>new Y(1,.018,5,24,Math.PI/2).scale(1,.76,1),0,.73);return M(t,n,o),t}function At(t){const e=new _;e.name="BoardingPier";const o=[];function a(n,l,r,h,x,S,v){const y=new g(h,x,S).translate(n,l,r),w=new lt(v),b=new Float32Array(y.attributes.position.count*3);for(let A=0;A<b.length;A+=3)w.toArray(b,A);y.setAttribute("color",new ct(b,3)),o.push(y)}const s=t.far-t.near,i=s/14;for(let n=0;n<14;n++){const l=t.near+i*(n+.5);a(0,-.038,l,t.halfWidth*2,.076,i-.012,[6574415,7756119,7362645,6442832,6902865][n%5]);for(const r of[-1,1])a(r*.415,.002,l,.022,.004,.022,3353145)}for(const n of[-1,1]){a(n*.415,-.124,(t.far+t.near)/2,.095,.115,s,3418937);for(const l of[t.near+.32,t.far-.22]){const r=n*(t.halfWidth+.03);a(r,-.21,l,.105,.76,.105,4995906),a(r,.104,l,.11,.036,.11,2695989)}}return M(e,o,new D({vertexColors:!0,roughness:.93})),e}const k=1.35,L=43,Ft=2.6,Nt=k+L+Ft,H=2400,W=54,U=128,u={halfWidth:.59,near:2.55,far:5.92,start:5.5};function It(t,e,o){return Math.abs(t)<=u.halfWidth-o&&e<=u.far-o&&(e>=u.near||Math.hypot(t,e)<2.94)}function jt(t,e){return e<u.near&&Math.hypot(t,e)<2.94}function Et(t,e){return e<u.near?-.27:0}function P(t){return t=Math.min(1,Math.max(0,t)),t*t*(3-2*t)}const C=H-U;function I(t,e=!1){const o=Math.max(0,Math.min(1,t/C)),a=e?0:P(t/105)*P((C-t)/380),s=t*.014+1.04*Math.sin(t*.006),i=P((t-700)/240)*P((1530-t)/230),n=t*.024,l=a*(44*Math.sin(s)+14*Math.sin(t*.029)+i*29*Math.cos(n)),r=1.22+(W-1.22)*o+a*(23*Math.sin(t*.019)+11*Math.sin(t*.038)+i*29*Math.sin(n));return{x:l,y:r,z:-t}}function _t(t,e=!1){const o=P(t/k),a=Math.max(0,Math.min(1,(t-k)/L)),s=16,i=Math.min(1,Math.max(0,t/k)),n=t<k?s*i*i:s+(C-s)*(a-.018*Math.sin(6*Math.PI*a)-.009*Math.sin(8*Math.PI*a)),l=I(n,e),r=I(n+13,e),h=I(n-13,e),x=r.x-2*l.x+h.x,S=e?0:-.255*Math.tanh(x*.48);return{...l,lift:o,t:a,distance:H-n,bank:S,reduced:e,yaw:Math.atan2(h.x-r.x,26),pitch:Math.atan2(r.y-h.y,Math.hypot(26,r.x-h.x)),impact:Math.max(0,t-k-L)}}function Ct(t,e){const o=Math.atan2(t.x,t.distance),a=Math.atan2(W-t.y,Math.hypot(t.distance,t.x)),s=t.reduced?0:P((t.distance-U)/(450/Math.min(1,e))),i=Math.min(1,e*.8);return{yaw:o+(t.yaw-o)*s*.48*i,pitch:a+(t.pitch-a)*s*.44,bank:t.bank*.68*s}}function Gt(){let t=0,e=0;return{rotate(o,a){t-=o*.0032,e=Math.max(-1.39,Math.min(1.39,e-a*.0032))},reset(){t=e=0},get yaw(){return t},get pitch(){return e}}}const Q=`
  const vec3 sun=vec3(0.,${W}.,-${H}.);
  const float radius=${U}.;
  const float tau=6.2831853;
  uniform float progress;
  // Iridescent pigment. The hottest yellows are reserved for the sun.
  vec3 pigment(float u){
    vec3 cyan=vec3(.035,.97,.91), blue=vec3(.08,.27,1.);
    vec3 violet=vec3(.53,.12,.98), pink=vec3(1.,.092,.54);
    float lagoon=smoothstep(.12,.22,progress)*(1.-smoothstep(.30,.39,progress));
    float bloom=smoothstep(.35,.47,progress)*(1.-smoothstep(.52,.63,progress));
    float jade=smoothstep(.58,.68,progress)*(1.-smoothstep(.71,.81,progress));
    float dusk=smoothstep(.76,.93,progress);
    cyan=mix(cyan,vec3(.23,1.,.62),lagoon);
    blue=mix(blue,vec3(.0,.58,.85),lagoon);
    violet=mix(violet,vec3(.17,.18,.72),lagoon);
    pink=mix(pink,vec3(.53,.98,.99),lagoon);
    blue=mix(blue,vec3(.66,.06,.86),bloom);
    cyan=mix(cyan,vec3(.36,.38,1.),bloom+dusk);
    violet=mix(violet,vec3(1.,.10,.4),bloom);
    pink=mix(pink,vec3(1.,.38,.26),bloom+dusk);
    cyan=mix(cyan,vec3(.59,1.,.17),jade);
    blue=mix(blue,vec3(.03,.81,.61),jade);
    violet=mix(violet,vec3(.13,.21,.94),jade);
    float h=fract(u)*5.;
    vec3 c=mix(cyan,blue,smoothstep(0.,1.,h));
    c=mix(c,violet,smoothstep(1.,2.,h));
    c=mix(c,pink,smoothstep(2.,3.,h));
    c=mix(c,vec3(.99,.31,.78),smoothstep(3.,3.55,h));
    c=mix(c,vec3(.32,.45,1.),smoothstep(3.55,4.,h));
    return mix(c,cyan,smoothstep(4.,5.,h));
  }
`,Bt=`
  float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float cloud(vec2 p){
    return .53*noise(p)+.28*noise(p*2.15+8.)+.13*noise(p*4.85)+.06*noise(p*10.4);
  }
`;function O(t,e,o=!1){const a=new G(new ft(2,2),new V({uniforms:t,depthWrite:!1,depthTest:!o,transparent:o,toneMapped:!1,vertexShader:`
      varying vec3 ray;
      varying vec2 uv0;
      void main(){
        uv0=uv;
        vec3 dir=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        ray=dir*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,fragmentShader:`varying vec3 ray; varying vec2 uv0;
    uniform float t,impact,aspect,calm;
    `+Q+Bt+e}));return a.frustumCulled=!1,a.renderOrder=999,a}function Rt(t,e){const o=O(e,`
    vec3 relief(vec3 dir){
      vec3 d=floor(dir*250.+.5)/250.;
      vec2 uv=d.xy;
      float travel=-cameraPosition.z*.006;
      float r=length(uv);
      vec2 radial=uv/max(r,.003);
      vec2 p=uv*3.4+cameraPosition.xy*.002;
      vec2 wave=vec2(sin(p.y*1.7+t*.18),cos(p.x*1.5-t*.24));
      vec2 flow=p+.46*wave+.19*radial+vec2(.11*travel,-.15*travel);
      float n=cloud(flow+vec2(d.z*2.,t*.11));
      float dist=log(.047+r);
      float trough=dist*2.7+n*5.+travel+t*.18;
      vec2 rot=vec2(cos(trough),sin(trough));
      float turn=dot(radial,rot);
      float folds=cloud(flow*1.75+1.6*vec2(n,turn*.34)+.18*rot);
      float ridge=dist*1.45+n*3.55+folds*2.15+.32*turn+travel*.54+t*.14;
      float band=fract(ridge);
      float stepLight=floor(7.*band)/7.;
      float glint=smoothstep(.86,.99,band);
      float inlay=1.-smoothstep(.007,.03,abs(band-.67));
      vec3 ink=vec3(.052,.027,.175);
      vec3 paint=pigment(.32*n+.21*ridge+.51*folds+.027*t);
      vec3 c=ink+paint*(.10+.56*stepLight*stepLight+.19*glint+.18*inlay);
      c+=vec3(.22,.15,.25)*glint+vec3(.045,.018,.11)*sin(ridge*16.);
      c+=pigment(folds*.6+.34)*.23*smoothstep(.52,.87,folds);
      return c;
    }

    vec3 solar(vec2 p,float r,float s,vec3 c){
      vec2 dir=p/max(.0001,r);
      float a=noise(dir*12.+.13*t);
      float b=noise(dir*32.+a+vec2(.19*t,-.13*t));
      float stream=.22+.78*noise(dir*66.+1.8*vec2(a,b)+r*.67-t*.32);
      float corona=max(0.,r-1.);
      float rays=exp(-corona*(1.9-1.28*a))*(.48+.38*b+.59*stream)*(1.-smoothstep(5.,7.,r));
      c=mix(c,vec3(.97,.19,.15),.62*rays);
      c+=vec3(.73,.19,.027)*rays+vec3(.68,.35,.08)*exp(-corona*5.);
      float flare=cloud(dir*5.+vec2(.12*t,-.19*t)+r*2.);
      float rim=1.+(.05+.13*s)*(flare-.48)+.018*(b-.5);
      c+=vec3(1.,.56,.11)*smoothstep(.52,.84,flare)*exp(-corona*3.);
      if(r<rim){
        vec2 uv=p*3.8;
        float cells=cloud(uv+vec2(t*.06,-t*.10));
        float plasma=cloud(uv*2.4+.98*sin(uv.yx+t*.47)+cells*2.-vec2(.11,.18)*t);
        float heat=.64*cells+.54*plasma+.09*noise(p*84.+t*.22)+.24*(1.-r*r);
        c=mix(vec3(1.,.22,.016),vec3(1.,.72,.055),smoothstep(.35,.68,heat));
        c=mix(c,vec3(1.,1.,.76),smoothstep(.55,.92,heat));
        c+=vec3(.09,.17,.23)*smoothstep(.52,.68,plasma);
      }
      return c+vec3(.61,.74,.43)*exp(-abs(r-rim)*49.);
    }

    void main(){
      vec3 d=normalize(ray);
      vec3 delta=sun-cameraPosition;
      vec3 light=normalize(delta);
      vec3 right=normalize(cross(light,vec3(0.,1.,0.)));
      vec3 v=vec3(dot(d,right),dot(d,cross(right,light)),dot(d,light));
      float s=radius/length(delta);
      float r=length(v.xy)/s;
      vec3 col=relief(v);
      if(v.z>0.){
        col+=vec3(.33,.041,.09)*exp(-3.2*length(v.xy));
        if(r<7.)col=solar(v.xy/s,r,s,col);
      }
      gl_FragColor=vec4(col,1.);
    }`),a=O(e,`
    void main(){
      vec2 p=(uv0-.5)*vec2(aspect,1.);
      float v=impact;
      vec2 cell=floor(p*82.);
      float n=hash(cell);
      float r=length(cell+.5)/82.;
      float wave=v*1.82-r+.16*(n-.5);
      vec3 col=mix(vec3(1.,.39,.09),vec3(1.,.99,.88),smoothstep(.0,.32,wave));
      float fall=smoothstep(.57,1.87,v+.21*(n-.5)-.16*r);
      col=mix(col,vec3(.45,.065,.37),smoothstep(.0,.84,fall));
      col*=1.-smoothstep(.33,1.,fall);
      float alpha=smoothstep(-.04,.11,wave)+smoothstep(.32,.68,v);
      if(calm>.5){col=vec3(0.);alpha=smoothstep(0.,1.4,v);}
      gl_FragColor=vec4(col,clamp(alpha,0.,1.));
    }`,!0);return a.visible=!1,t.add(o,a),a}function E(t,e,o,a){const s=new g,i=new pt;i.index=s.index,i.setAttribute("position",s.attributes.position),i.setAttribute("normal",s.attributes.normal),i.setAttribute("serial",new mt(Float32Array.from({length:o},(l,r)=>r),1)),i.instanceCount=o;const n=new G(i,new V({uniforms:e,toneMapped:!1,vertexShader:`
      ${Q}
      attribute float serial;
      uniform float t,calm;
      uniform sampler2D route;
      varying vec3 tint;
      varying vec2 tile;
      varying float energy;
      vec2 axis(float z){
        float index=clamp(128.-z*.5,0.,float(textureSize(route,0).x-2));
        int i=int(index);
        vec4 a=mix(texelFetch(route,ivec2(i,0),0),texelFetch(route,ivec2(i+1,0),0),fract(index));
        return mix(a.xy,a.zw,calm);
      }
      float band(float z,float start,float end){
        return smoothstep(start-65.,start,-z)*(1.-smoothstep(end,end+65.,-z));
      }
      float rnd(float n){
        vec3 p=fract(vec3(n)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      vec2 polar(float a){return vec2(cos(a),sin(a));}
      void main(){
        float id=serial,heat=0.;
        vec3 p,size,c;
        mat2 basis=mat2(1.);
        ${a}

        // Limit the bend of distant layers so the local terrain slides past
        // while the far ridges open out towards the solar horizon.
        float depth=cameraPosition.z-p.z;
        vec3 light=sun-cameraPosition;
        vec2 centre=cameraPosition.xy+light.xy*depth/(-light.z);
        vec2 offset=axis(p.z)-centre;
        p.xy+=centre+offset/(1.+length(offset)*.041);
        vec3 delta=p-cameraPosition;
        float d=max(.001,length(delta));
        float extent=.51*length(size);
        float fade=(1.-smoothstep(82.,139.,d))*smoothstep(2.,6.,d-extent);
        float halo=0.;
        if(depth>0.){
          // Distance to the exact cone tangent to the sun, in metres.
          float s=radius/length(light);
          float gap=length(cross(delta,normalize(light)))*sqrt(max(0.,1.-s*s))-s*dot(delta,normalize(light));
          halo=1.-smoothstep(0.,.21+.53*s,gap/d);
          fade*=smoothstep(.0,2.+.042*depth,gap-extent);
        }
        size*=fade;
        vec3 N=normal;
        tile=position.xy*(abs(N.z)) + position.zy*abs(N.x) + position.xz*abs(N.y);
        N.xy=basis*N.xy;
        float key=.52+.36*N.y+.17*N.z-.14*N.x;
        vec3 shade=vec3(.014,.007,.064)+c*(key+heat)+heat*.28;
        shade+=vec3(.21,.045,.12)*max(0.,-N.z)+vec3(.1,.18,.27)*heat;
        float haze=smoothstep(22.,132.,d);
        tint=mix(shade,vec3(.16,.049,.4)+.32*c,haze*.82);
        tint+=vec3(.95,.26,.12)*halo*halo;
        energy=heat;
        vec3 local=position*size;
        local.xy=basis*local.xy;
        gl_Position=projectionMatrix*viewMatrix*vec4(p+local,1.);
      }`,fragmentShader:`
      varying vec3 tint;
      varying vec2 tile;
      varying float energy;
      void main(){
        // A glassy bevel on the larger pixels only. Suppress subpixel lines.
        float edge=max(abs(tile.x),abs(tile.y));
        float pixel=max(fwidth(tile.x),fwidth(tile.y));
        float detail=1.-smoothstep(.014,.08,pixel);
        float bevel=smoothstep(.456,.497,edge)*detail;
        float rim=dot(tile,vec2(-.63,1.))*.55;
        vec3 c=tint*(1.+bevel*rim)+bevel*vec3(.038,.063,.12);
        // Inlaid squares on the brightest parts of the living filaments.
        float inset=(1.-smoothstep(.0,.04,abs(edge-.30)))*detail;
        c+=inset*energy*vec3(.64,.83,1.);
        gl_FragColor=vec4(c,1.);
      }`}));return n.frustumCulled=!1,t.add(n),n}function Tt(t,e){const o=Math.ceil(C/2)+256,a=new Float32Array(o*4);for(let n=0;n<o;n++){const l=(n-128)*2,r=I(l),h=I(l,!0);a.set([r.x,r.y,h.x,h.y],n*4)}const s=new ht(a,o,1,dt,vt);s.needsUpdate=!0,e.route={value:s},E(t,e,12096,`
    float x=(mod(id,56.)-27.5)*2.12;
    float side=2.*floor(id/6048.)-1.;
    float z=(mod(floor(id/56.),108.)-54.+floor(cameraPosition.z/2.65))*2.65;
    float canyon=band(z,310.,645.)+band(z,1380.,1640.);
    float twist=band(z,710.,1230.)+band(z,1810.,2130.);
    float h=sin(x*.14+.078*z+side*.79+t*.6)+.78*cos(x*.21-.102*z-t*.52+side);
    float swell=sin(z*.055+1.6*sin(.08*x+t*.37)+side*2.);
    float detail=cos(x*.41+.14*z+.65*h+t*.42);
    float wave=3.35*h+4.*swell+1.08*detail;
    float bank=smoothstep(10.,32.,abs(x));
    float terrace=bank*(10.+6.*sin(z*.122+x*.12)+canyon*(9.+5.*h));
    float height=mix(17.,29.+8.*swell,step(0.,side))+wave-terrace;
    float thickness=7.6+1.4*detail+bank*(4.+12.*canyon);
    // Complete turns keep the banks continuous on entry and exit.
    float angle=tau*(2.*smoothstep(660.,1200.,-z)-smoothstep(1740.,2150.,-z));
    angle=(1.-calm)*(angle+twist*.31*sin(t*.4)+.23*sin(.036*z+t*.35));
    vec2 column=polar(angle),up=vec2(-column.y,column.x);
    vec2 xy=x*column+side*(height+thickness*.5)*up;
    basis=mat2(column,up);
    p=vec3(xy,z);
    size=vec3(2.105,thickness,2.63);
    float phase=h*.11+swell*.17+detail*.042+.14*side+z*.0014+t*.024;
    float crest=pow(.5+.5*cos(wave*1.17-.08*z+t*1.35),8.);
    c=pigment(phase+.2*twist)*(.54+.24*detail+.13*swell+.26*crest);
    heat=.16*crest+.025;
  `).material.addEventListener("dispose",()=>s.dispose()),E(t,e,8512,`
    float colony=floor(id/532.)-8.+floor(-cameraPosition.z/20.);
    float arm=mod(floor(id/38.),14.),u=mod(id,38.)/37.;
    float side=mod(colony,2.)*2.-1.;
    float seed=rnd(colony+142.);
    float z=-colony*20.-10.;
    float phase=colony*2.08+t*.32;
    float jelly=band(z,410.,850.)+band(z,1430.,1820.);
    vec3 anchor=vec3(side*(18.+10.*seed),4.+11.*sin(colony*3.4),z);
    float turn=arm*tau/14.+phase;
    float a=turn+u*(1.9+1.25*seed)+.26*sin(7.*u-t*.82+phase);
    float r=1.+u*(12.+5.*seed)+1.8*sin(u*4.+t*.55);
    vec3 petals=vec3(r*polar(a),u*(5.*sin(turn*3.+phase)+3.*cos(u*5.-t*.72)));
    float bell=8.*sin(min(1.,u*2.3)*2.12)+.87*cos(t*1.55+u*5.);
    float drift=smoothstep(.35,1.,u);
    vec3 filaments=vec3(bell*cos(a)+drift*4.*cos(phase+u*7.),13.-u*31.+2.*sin(t+phase),
                        bell*sin(a)+drift*6.);
    p=anchor+mix(petals,filaments,jelly);
    p.x+=side*2.*sin(t*.72+u*4.);
    float pulse=pow(.5+.5*cos(u*18.-2.*t+phase),6.);
    float width=1.48-.94*u+.25*pulse;
    size=vec3(width*(1.-.42*drift*jelly),width,width+.24);
    c=pigment(.54*seed+arm*.009+.48*u-t*.039+z*.0015)*(.76+.28*sin(13.*u+phase));
    heat=.09+.26*pulse;
    if(u>.964){size*=1.35;heat=.46;}
  `),E(t,e,5520,`
    float arch=floor(id/230.)-12.+floor(-cameraPosition.z/13.);
    float strand=mod(floor(id/115.),2.);
    float z=-arch*13.-6.;
    float tunnel=band(z,680.,1170.)+band(z,1770.,2110.);
    float a=mod(id,115.)*tau/115.+.22*arch+t*.11;
    float iris=band(z,1730.,2160.);
    float wave=cos(5.*a+.23*arch+t*.57+iris*1.6*sin(a*3.+t*.4));
    float scallop=sin(a*3.+t*.42+arch*.38);
    float r=mix(33.+8.*scallop,17.+2.7*scallop,tunnel)+4.*wave+2.6*strand;
    r+=iris*(3.+4.*cos(8.*a+t*.93+arch*.47));
    p=vec3(polar(a)*r,z+4.*scallop+1.8*wave);
    float scale=mix(1.46,1.10,tunnel)*mix(1.,.51,strand);
    size=vec3(scale,scale,scale*(1.42+1.2*tunnel));
    c=pigment(.17*wave+arch*.031+.068*strand+.028*t);
    heat=.076+.26*strand+.19*pow(.5+.5*wave,5.);
  `),E(t,e,6*310,`
    float stream=floor(id/310.);
    float z=(mod(id,310.)-155.+floor(cameraPosition.z/.83))*.83;
    float a=stream*tau/6.+.037*z+.6*sin(z*.049+stream+t*.6);
    float r=12.+3.*sin(z*.097+t*.62+stream);
    float glow=.5+.5*cos(z*.24-t*3.+stream);
    p=vec3(polar(a)*r,z);
    size=vec3(.09,.09,.33)*(.73+.91*glow);
    c=pigment(stream*.27+z*.003+t*.07);
    heat=.23+.38*glow;
  `)}function Ht(t,e,o){const a=e.camera,s=new _;t.add(s),s.visible=!1;const i=bt(s,e),n=St(),l=At(u);n.position.y=-.63;const r=new ut(16764397,1.9);r.position.set(-5,9,3);const h=new xt(7465727,22,10);h.position.set(3,2,-1);const x=new _;x.add(l,n,r,h),s.add(x);const S=matchMedia("(prefers-reduced-motion: reduce)"),v=Object.fromEntries(["t","impact","aspect","progress","calm"].map(d=>[d,{value:0}])),y=Rt(s,v);Tt(s,v);const w=Gt(),b=new yt(0,0,0,"YXZ"),A=new wt,K=a.far,B=a.fov,J={speed:e.speed,groundHeightAt:e.groundHeightAt,horizontalBlocked:e.horizontalBlocked},q=[];let m="idle",F=0,N=0;function R(d){const c=j.radToDeg(2*Math.atan(.64/a.aspect)),f=j.lerp(j.clamp(c,B,108),B,d);a.fov!==f&&(a.fov=f,a.updateProjectionMatrix())}function tt(){m="pad",F=N=0,s.visible=x.visible=!0,y.visible=!1,v.impact.value=v.progress.value=0,a.far=1100,a.updateProjectionMatrix(),R(0),e.speed=3.35,e.horizontalBlocked=(d,c,f)=>(c.x=j.clamp(c.x,f-u.halfWidth,u.halfWidth-f),!It(c.x,c.z,f)),e.groundHeightAt=Et,e.setPosition(new gt(0,Mt,u.start)),e.velocity.set(0,0,0),e.yaw=Math.PI,e.pitch=-.21,e.updateCamera(),i.update(0,!0)}function et(){m="idle",Object.assign(e,J),s.visible=!1,a.far=K,a.fov=B,a.updateProjectionMatrix()}function at(){m="flight",w.reset(),e.velocity.set(0,0,0),window.dispatchEvent(new Event("clearinput")),i.update(0,!1),x.visible=!1}function ot(d){const c=S.matches;if(F+=d*(c?.12:1),v.t.value=F,v.aspect.value=a.aspect,v.calm.value=c?1:0,m==="pad"){if(R(0),e.update(d,q),i.update(d,!0),n.rotation.y=F*.14,n.position.y=-.63+.04*Math.sin(F*1.6),!jt(a.position.x,a.position.z))return;at(),d=0}if(m!=="flight"&&m!=="impact")return;N+=d;const f=_t(N,c);R(c?1:f.lift),v.progress.value=f.t;const T=Ct(f,a.aspect);a.position.set(f.x,f.y,f.z),a.rotation.set(T.pitch,T.yaw,T.bank,"YXZ"),b.set(w.pitch,w.yaw,0),a.quaternion.multiply(A.setFromEuler(b)),a.updateMatrixWorld(),f.impact>0&&(m="impact",y.visible=!0,v.impact.value=f.impact),N>=Nt&&(m="returning",o())}const st=i.ready.catch(d=>{throw s.removeFromParent(),s.traverse(c=>{c.geometry?.dispose(),c.material?.map?.dispose(),c.material?.dispose?.()}),d});return{start:tt,stop:et,update:ot,ready:st,look:w,get phase(){return m},get flight(){return N}}}export{Ht as createVoyage};
