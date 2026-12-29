import{G as j,b1 as U,g as m,Y as se,$ as ne,M as b,B as T,S as E,P as re,z as ce,ac as le,as as de,ai as fe,aj as he,a6 as pe,k as ve,p as S,V as ue,Z as me,Q as xe}from"./navigation-BvbMnF99.js";import{a as ge}from"./firstPersonBody-D9BmnYm0.js";import{h as ye,E as we}from"./soundtrack-Blj_d_b5.js";function W(e){return new E({toneMapped:!1,defines:{DOME:e?1:0},vertexShader:`
      varying vec3 n,eye;
      varying float radial;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        eye=cameraPosition-p.xyz;
        n=(normalMatrix*normal)*mat3(viewMatrix);
        radial=length(position.xz);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,fragmentShader:`
      varying vec3 n,eye;
      varying float radial;
      void main(){
        vec3 N=normalize(n),V=normalize(eye);
        vec3 R=reflect(-V,N);
        float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
        vec3 light=normalize(vec3(-.46,.8,.42));
        float highlight=max(0.,dot(R,light));
        float value;
        #if DOME
          value=.068+.17*smoothstep(-.05,.86,R.y)+.38*edge;
          value+=.21*pow(highlight,9.)+.52*pow(highlight,150.);
          value+=.071*exp(-abs(R.y-.15+.07*sin(R.x*5.))*14.);
          value+=.085*smoothstep(.72,.96,R.y);
        #else
          float sky=smoothstep(-.28,.73,R.y);
          value=.077+.32*sky+.086*N.y+.24*edge;
          value+=.34*pow(max(0.,dot(R,normalize(vec3(-.66,.59,-.55)))),12.);
          value+=.21*pow(max(0.,dot(R,normalize(vec3(.82,.47,-.28)))),16.);
          value+=.14*smoothstep(.86,1.,R.y);
          value-=.12*exp(-abs(R.y-.36+.2*R.x)*5.);
          value+=.11*exp(-abs(R.y+.025)*12.);
          value*=.34+.66*smoothstep(1.,1.68,radial);
        #endif
        gl_FragColor=vec4(vec3(value),1.);
      }`})}function ze(){const e=new j;e.name="Saucer";const a=new U(new m(0,-.64),new m(2.15,-.64),new m(3.02,-.16),new m(3.02,-.045)),o=new U(a.v3,new m(3.02,.12),new m(1.37,.69),new m(0,.69)),t=new se([...a.getPoints(14),...o.getPoints(28).slice(1)],128),i=new ne(1,80,32,0,Math.PI*2,0,Math.PI*.53),s=new b(i,W(!0));return s.position.y=.59,s.scale.set(1.02,.79,1.02),e.add(new b(t,W(!1)),s),e}function be(e){const a=new j;a.name="BoardingPier";const o=e.far-e.near,t=o/4,i=[];for(let n=0;n<4;n++)i.push(new T(e.halfWidth*2,.075,t-.008).translate(0,-.0375,e.near+t*(n+.5)));for(const n of[-1,1])i.push(new T(.07,.08,o).translate(n*.31,-.114,(e.far+e.near)/2));const s=ye(i);for(const n of i)n.dispose();const r=new E({uniforms:{join:{value:new m(e.near,t)}},vertexShader:`
      varying vec3 pos;
      void main(){
        pos=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec3 pos;
      uniform vec2 join;
      void main(){
        float z=(pos.z-join.x)/join.y;
        vec2 p=vec2(pos.x,fract(z)-.5);
        float grain=z*32.+.36*sin(13.*p.x+z*4.)+.7*sin(6.*p.x+z*8.);
        float shade=.86+.06*sin(floor(z)*32.)+.046*sin(grain*4.)+.055*sin(grain);
        shade*=.67+.33*(1.-smoothstep(.43,.5,abs(p.y)));
        float nail=length(vec2(abs(p.x)-.31,p.y*join.y));
        shade*=.32+.68*smoothstep(.009,.013,nail);
        shade*=.53+.47*smoothstep(-.05,0.,pos.y);
        gl_FragColor=vec4(vec3(.55,.383,.393)*shade,1.);
      }`});return a.add(new b(s,r)),a}const y=1.35,I=43,Me=2.6,Pe=y+I+Me,N=4800,G=54,B=128,u={halfWidth:.43,near:4.95,far:5.92,start:5.5},O=-.95;function ke(e,a,o){return Math.abs(e)<=u.halfWidth-o&&a<=u.far-o&&(a>=u.near||$(e,a))}function $(e,a){return a<u.near&&Math.hypot(e,Math.min(0,a-O))<2.94}function Se(e,a){return a<u.near?-.27:0}function p(e){return e=Math.min(1,Math.max(0,e)),e*e*(3-2*e)}const A=N-B,q=2272;function z(e,a=!1){const o=Math.max(0,Math.min(1,e/A)),t=e*q/A,i=a?0:1.885*p(t/105)*p((q-t)/380),s=t*.014+1.04*Math.sin(t*.006),r=p((t-700)/240)*p((1530-t)/230),n=t*.024,c=i*(44*Math.sin(s)+14*Math.sin(t*.029)+r*29*Math.cos(n)),l=1.22+(G-1.22)*o+i*(23*Math.sin(t*.019)+11*Math.sin(t*.038)+r*29*Math.sin(n));return{x:c,y:l,z:-e}}function Fe(e,a=!1){const o=p(e/y),t=Math.max(0,Math.min(1,(e-y)/I)),i=32,s=Math.min(1,Math.max(0,e/y)),r=e<y?i*s*s:i+(A-i)*(t-.018*Math.sin(6*Math.PI*t)-.009*Math.sin(8*Math.PI*t)),n=z(r,a),c=z(r+26,a),l=z(r-26,a),M=c.x-2*n.x+l.x,g=a?0:-.255*Math.tanh(M*.24);return{...n,lift:o,t,seconds:e,distance:N-r,bank:g,reduced:a,yaw:Math.atan2(l.x-c.x,52),pitch:Math.atan2(c.y-l.y,Math.hypot(52,c.x-l.x)),impact:Math.max(0,e-y-I)}}function je(e,a){const o=Math.atan2(e.x,e.distance),t=Math.atan2(G-e.y,Math.hypot(e.distance,e.x)),i=e.reduced?0:p((e.distance-B)/(900/Math.min(1,a))),s=Math.min(1,a*.8);return{yaw:o+(e.yaw-o)*i*.48*s,pitch:t+(e.pitch-t)*i*.44,bank:e.bank*.68*i}}const C=[[0,0,0,0],[2,.13,-.04,.07],[5.1,.69,-.21,-.07],[7,1.48,.21,-.12],[8.6,1.82,.19,-.04],[13.1,-1.24,.05,.14],[15.3,-1.96,-.18,.06],[19.3,-.25,-.61,-.12],[22.1,0,.03,0],[25.8,.26,.45,.16],[29.7,1.23,.12,-.17],[33.3,1.89,-.03,-.12],[36,.38,-.55,.08],[39.2,-1.39,.13,.09],[40.3,-1.63,.18,.07],[43.7,0,0,0]];function Ae(e,a){const o=je(e,a);if(e.reduced)return o;const{seconds:t}=e,i=p(t/3)*p((43.7-t)/3);o.yaw*=1-.7*i,o.pitch*=1-.7*i,o.bank*=1-.64*i;for(let r=1;r<C.length;r++){const n=C[r-1],c=C[r];if(t>c[0])continue;const l=p((t-n[0])/(c[0]-n[0]));o.yaw+=n[1]+l*(c[1]-n[1]),o.pitch+=n[2]+l*(c[2]-n[2]),o.bank+=n[3]+l*(c[3]-n[3]);break}const s=p((t-18)/2.6)*p((27-t)/2.2);return o.yaw+=s*(Math.atan2(e.x,285)-o.yaw),o.pitch+=s*(Math.atan2(30-e.y,285)-o.pitch),o}function Ee(){let e=0,a=0;return{rotate(o,t){e-=o*.0032,a=Math.max(-1.39,Math.min(1.39,a-t*.0032))},reset(){e=a=0},get yaw(){return e},get pitch(){return a}}}const Y=`
  const vec3 sun=vec3(0.,${G}.,-${N}.);
  const float radius=${B}.;
  const float tau=6.2831853;
  const vec3 mist=vec3(.984,.707,.785);
  const vec3 rose=vec3(.93,.527,.646);
  const vec3 shade=vec3(.305,.103,.188);
`,Re=`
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
`;function L(e,a,o=!1){const t=new b(new re(2,2),new E({uniforms:e,depthWrite:!1,depthTest:!o,transparent:o,toneMapped:!1,vertexShader:`
      varying vec3 ray;
      varying vec2 uv0;
      void main(){
        uv0=uv;
        vec3 dir=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        ray=dir*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,fragmentShader:`varying vec3 ray; varying vec2 uv0;
    uniform float t,impact,aspect,calm;
    `+Y+Re+a}));return t.frustumCulled=!1,t.renderOrder=999,t}function _e(e,a){const o=L(a,`
    // The same square void recurs at three scales on the distant walls.
    // Fade the seams where the projected faces meet.
    vec3 horizon(vec3 dir){
      vec3 d=abs(dir);
      vec3 cube=dir/max(d.x,max(d.y,d.z));
      vec2 uv=d.x>max(d.y,d.z)?cube.zy:(d.y>d.z?cube.xz:cube.xy);
      float fade=1.-smoothstep(.72,1.,max(abs(uv.x),abs(uv.y)));
      vec2 p=uv*1.7+cameraPosition.xy*.00055;
      p.x+=.00032*cameraPosition.z;
      float shade0=0.;
      for(int i=0;i<3;i++){
        vec2 face=fract(p+.5)-.5;
        float edge=max(abs(face.x),abs(face.y));
        shade0+=step(edge,.16667)*(.62+face.x-face.y);
        p*=3.;
      }
      return mist-vec3(.035,.067,.053)*shade0*fade;
    }
    vec3 solar(vec2 p,float r,vec3 sky){
      float outside=max(0.,r-1.);
      float plume=cloud(p*.65+vec2(.017,-.022)*t);
      sky=mix(sky,vec3(1.,.875,.659),.43*exp(-outside*.89));
      sky+=vec3(.023,.043,.039)*exp(-outside*(3.7-2.*plume));
      float cells=cloud(p*3.+vec2(.025,-.03)*t);
      float heat=.94-.33*r*r+.52*(cells-.5)+.27*(plume-.5);
      vec3 disc=mix(vec3(1.,.493,.19),vec3(1.,.99,.806),smoothstep(.26,.89,heat));
      float w=max(.002,fwidth(r));
      return mix(disc,sky,smoothstep(1.-w,1.+w,r));
    }
    void main(){
      vec3 d=normalize(ray);
      vec3 delta=sun-cameraPosition;
      vec3 light=normalize(delta);
      vec3 right=normalize(cross(light,vec3(0.,1.,0.)));
      vec3 v=vec3(dot(d,right),dot(d,cross(right,light)),dot(d,light));
      vec2 uv=v.xy*length(delta)/radius;
      float r=length(uv);
      vec3 col=horizon(d);
      if(v.z>0. && r<8.)col=solar(uv,r,col);
      gl_FragColor=vec4(col,1.);
    }`),t=L(a,`
    void main(){
      float r=length((uv0-.5)*vec2(aspect,1.));
      float wave=impact-.27*r;
      float fall=smoothstep(.35,1.95,wave);
      vec3 col=mix(vec3(1.,.965,.94),vec3(.58,.176,.349),fall);
      col*=1.-smoothstep(.25,1.,fall);
      float alpha=smoothstep(-.05,.26,wave)+smoothstep(.32,.68,impact);
      if(calm>.5){col=vec3(0.);alpha=smoothstep(0.,1.4,impact);}
      gl_FragColor=vec4(col,clamp(alpha,0.,1.));
    }`,!0);return t.visible=!1,e.add(o,t),t}function F(e,a,o,t){const i=new T,s=new fe;s.index=i.index,s.setAttribute("position",i.attributes.position),s.setAttribute("normal",i.attributes.normal),s.setAttribute("serial",new he(Float32Array.from({length:o},(n,c)=>c),1)),s.instanceCount=o;const r=new b(s,new E({uniforms:a,toneMapped:!1,vertexShader:`
      ${Y}
      attribute float serial;
      uniform float t,calm;
      uniform sampler2D route;
      varying vec3 tint;
      varying vec2 tile;
      varying float exposure;
      vec2 axis(float z){
        float index=clamp(192.-z*.25,0.,float(textureSize(route,0).x-2));
        int i=int(index);
        vec4 a=mix(texelFetch(route,ivec2(i,0),0),texelFetch(route,ivec2(i+1,0),0),fract(index));
        return mix(a.xy,a.zw,calm);
      }
      float band(float z,float start,float end){
        return smoothstep(start-135.,start,-z)*(1.-smoothstep(end,end+135.,-z));
      }
      float rnd(float n){
        vec3 p=fract(vec3(n)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      vec2 polar(float a){return vec2(cos(a),sin(a));}

      mat3 spin(float a){
        float c=cos(a),s=sin(a);
        return mat3(c,s,0.,-s,c,0.,0.,0.,1.);
      }
      mat3 tilt(float a){
        float c=cos(a),s=sin(a);
        return mat3(c,0.,-s,0.,1.,0.,s,0.,c);
      }
      // The 20 retained cells of a 3x3x3 sponge, grouped by horizontal slice.
      vec3 cell(float i){
        float layer=floor(i/8.);
        float k=mod(i,8.);
        if(layer>1.5)return vec3(2.*mod(k,2.)-1.,2.*floor(k*.5)-1.,0.);
        float edge=floor(k*.5);
        vec2 p=vec2(1.,mod(k,2.)-1.);
        if(edge==1.)p=vec2(-p.y,p.x);
        if(edge==2.)p=-p;
        if(edge==3.)p=vec2(p.y,-p.x);
        return vec3(p,2.*layer-1.);
      }
      void main(){
        float id=serial,occlusion=0.;
        vec3 p,size;
        mat3 basis=mat3(1.);
        ${t}

        // All structures occupy fixed world positions, even at the edge of
        // the view. Their outer rows merge with the haze before recycling.
        vec3 delta=p-cameraPosition;
        float d=length(delta);
        vec3 gap=max(abs(delta*basis)-size*.5,vec3(0.));
        float nearFade=smoothstep(9.,25.,length(gap));
        float clearance=smoothstep(0.,105.,p.z-sun.z-radius);
        size*=nearFade*clearance;
        vec3 N=basis*normal;
        tile=position.xy*abs(normal.z)+position.zy*abs(normal.x)+position.xz*abs(normal.y);
        float light=dot(N,normalize(vec3(-.57,.82,.39)));
        float illumination=.44+.54*light+.13*N.y-occlusion;
        illumination+=.12*dot(position,vec3(-.6,.7,.25));
        vec3 surface=mix(shade,rose,smoothstep(-.17,.77,illumination));
        surface=mix(surface,vec3(1.,.844,.881),smoothstep(.59,1.22,illumination));
        exposure=1.-smoothstep(85.,620.,d);
        tint=mix(mist,surface,exposure);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+basis*(position*size),1.);
      }`,fragmentShader:`
      varying vec3 tint;
      varying vec2 tile;
      varying float exposure;
      void main(){
        // A hairline on the lit edges and soft contact shading near the joins.
        float edge=max(abs(tile.x),abs(tile.y));
        float pixel=max(fwidth(tile.x),fwidth(tile.y));
        float detail=1.-smoothstep(.022,.14,pixel);
        float bevel=smoothstep(.467,.5,edge);
        float light=dot(tile,vec2(-.52,.83));
        float groove=.046*smoothstep(.29,.5,edge);
        vec3 c=tint+exposure*detail*(bevel*(.21*light+.046)-groove);
        gl_FragColor=vec4(c,1.);
      }`}));return r.frustumCulled=!1,e.add(r),r}function Ce(e,a){const o=Math.ceil(A/4)+385,t=new Float32Array(o*4);for(let r=0;r<o;r++){const n=(r-192)*4,c=z(n),l=z(n,!0);t.set([c.x,c.y,l.x,l.y],r*4)}const i=new ce(t,o,1,le,de);i.needsUpdate=!0,a.route={value:i},F(e,a,12288,`
    float x=(mod(id,64.)-31.5)*16.;
    float side=2.*floor(id/6144.)-1.;
    float z=(mod(floor(id/64.),96.)-48.+floor(cameraPosition.z/16.))*16.;
    float h=sin(x*.024+.013*z+side*.79+t*.16)+.78*cos(x*.034-.018*z-t*.13+side);
    float swell=sin(z*.011+1.6*sin(.014*x+t*.12)+side*2.);
    float detail=cos(x*.061+.023*z+.65*h+t*.14);
    float city=band(z,300.,810.)+band(z,2810.,3720.);
    float plaza=band(z,-610.,150.);
    float wave=26.*h+37.*swell+11.*detail;
    float tower=rnd(floor(x/32.)+813.*floor(z/32.));
    float terrace=202.+wave+city*(62.-floor(8.*tower)*18.)-plaza*72.;
    float sanctuary=band(z,430.,770.)+band(z,1120.,1610.)+band(z,3020.,3480.);
    terrace+=54.*sanctuary+89.*band(z,1840.,2700.);
    // A stepped echo of the portals in the city, mirrored overhead.
    float court=band(z,360.,930.)+band(z,2910.,3600.);
    float squares=max(abs(x),abs(mod(z+320.,640.)-320.));
    terrace+=court*(14.*floor(mod(squares/32.,5.))-36.);
    terrace-=band(z,1540.,1920.)*65.;
    float lane=abs(x-axis(z).x);
    float limit=side*(axis(z).y-26.)+57.-.45*lane;
    terrace=max(terrace,limit);
    float level=terrace;
    float height=168.+city*120.;
    p=vec3(x,26.+side*(level+.5*height),z);
    size=vec3(15.85,height,15.85);
    occlusion=.14*smoothstep(118.,285.,level)+.12*(.5+side*position.y);
  `).material.addEventListener("dispose",()=>i.dispose()),F(e,a,24*400,`
    float row=floor(id/1600.)-3.+floor(-cameraPosition.z/360.);
    float arm=mod(floor(id/400.),4.);
    float z=-360.*row-145.-56.*arm;
    float seed=rnd(row*193.+arm*17.+29.);
    float region=band(z,250.,890.)+band(z,2600.,3700.);
    float a=arm*tau*.25+.25*sin(row*1.7);
    vec3 anchor=vec3((302.+48.*seed)*polar(a),z);
    anchor.y+=28.;
    float scale=12.+region*10.+seed*6.;
    if(arm==2. && row==9.)anchor.x-=170.;
    if(arm==2. && row==1.){anchor=vec3(-361.,13.,-623.);scale=24.;}
    if(arm==2. && row==8.){anchor=vec3(-385.,22.,-3265.);scale=24.;}
    // Clear the stage for the first corolla and the hanging garden.
    if(arm==0. && (row==3.||row==4.||row==10.||row==11.))anchor.x+=255.;
    vec3 coarse=cell(mod(floor(id/20.),20.));
    vec3 fine=cell(mod(id,20.));
    basis=spin(.51*row+seed+t*.058)*tilt(.4+seed+t*.085);
    if(arm==2. && row==1.)basis=spin(.18+t*.034)*tilt(-.97+t*.07);
    if(arm==2. && row==8.)basis=spin(-.41+t*.026)*tilt(1.46-t*.059);
    // The second sponge unfolds into twenty turning copies of itself.
    float open=0.;
    if(arm==2. && row==8.)open=(1.-calm)*smoothstep(3060.,3360.,-cameraPosition.z);
    vec3 cluster=anchor+basis*(coarse*scale*(3.+1.68*open));
    basis=basis*tilt(open*coarse.y*.89)*spin(open*coarse.z*1.04);
    p=cluster+basis*(fine*scale);
    size=vec3(scale*.976);
    vec3 cellPos=coarse*3.+fine;
    float depth=1.-max(0.,dot(normal,cellPos))*.25;
    occlusion=.055*(3.-dot(abs(fine),vec3(1.)))+.31*depth*(1.-.6*open);
  `),F(e,a,6144,`
    float colony=floor(id/768.)-4.+floor(-cameraPosition.z/230.);
    float arm=mod(floor(id/48.),16.),u=mod(id,48.)/47.;
    float side=mod(colony,2.)*2.-1.;
    float seed=rnd(colony+142.);
    float z=-colony*230.-98.;
    if(colony==5.)z=-1400.;
    if(colony==17.)z=-4180.;
    float phase=colony*2.08+t*.113;
    float jelly=band(z,1580.,2080.)+band(z,3850.,4160.);
    float bloom=band(z,880.,1740.)+band(z,3680.,4280.);
    vec3 anchor=vec3(side*(235.+43.*seed+127.*(1.-bloom)),23.+65.*sin(colony*3.4),z);
    if(colony==5.)anchor=vec3(300.,19.,z);
    if(colony==17.)anchor=vec3(295.,91.,z);
    float turn=arm*tau/16.+phase;
    float a=turn+u*(3.25+1.25*seed)+.26*sin(7.*u-t*.22+phase);
    float r=16.+u*(128.+34.*seed)+6.*sin(u*4.+t*.22);
    vec3 petals=vec3(r*polar(a),u*(26.*sin(turn*3.+phase)+19.*cos(u*5.-t*.21)));
    float bell=62.*sin(min(1.,u*2.3)*2.12)+7.*cos(t*.41+u*5.);
    float drift=smoothstep(.35,1.,u);
    vec3 filaments=vec3(bell*cos(a)+drift*29.*cos(phase+u*7.),112.-u*248.+10.*sin(t*.4+phase),
                        bell*sin(a)+drift*34.);
    basis=tilt(-side*1.39+.19*sin(phase))*spin(.13*sin(phase));
    p=anchor+basis*mix(petals,filaments,jelly);
    p.x+=side*11.*sin(t*.26+u*4.);
    float width=10.4-2.9*u+1.7*cos(16.*u-t*.73+phase);
    size=vec3(width*(.16+.84*bloom));
    if(u>.964)size*=1.33;
    occlusion=.21*(1.-u)+.09*(.5+.5*cos(turn*3.+phase));
  `),F(e,a,256*20,`
    float arch=floor(id/80.)-32.+floor(-cameraPosition.z/22.);
    float side=mod(floor(id/20.),4.);
    float z=-arch*22.-11.;
    float gate=band(z,-345.,238.);
    float helix=band(z,1790.,2720.);
    float tunnel=gate+helix;
    float angle=side*tau*.25;
    float u=mod(id,20.)-10.;
    if(tunnel>0.){
      // A helical nave surrounds the entire loop. The pilot crosses its
      // central axis, so the apparent direction of the spiral reverses.
      float twist=arch*.123+.24*sin(.26*arch+t*.22);
      float r=gate*(82.+12.*sin(arch*.22+t*.25))
        +helix*(176.+17.*cos(.38*arch+t*.15));
      float stepSize=r*.1;
      basis=spin(angle+(1.-calm)*twist);
      vec2 centre=mix(axis(z),vec2(0.,30.),helix);
      p=vec3(centre,z)+basis*vec3(u*stepSize,r,0.);
      size=vec3(stepSize*.992);
      occlusion=.09*(1.-cos(arch*.53));
    }else{
      // Four receding staircases twist around a shared vertical axis.
      float stair=angle+arch*.29;
      vec2 centre=vec2(0.,20.)+polar(stair)*(275.+9.*mod(arch,6.));
      basis=spin(stair);
      p=vec3(centre,z)+basis*vec3(u*7.,u*7.,u*7.);
      float stairs=band(z,900.,1020.)+band(z,3510.,3700.);
      size=vec3(10.*stairs);
    }
  `)}function Ge(e,a,o){const t=a.camera,i=new j;e.add(i),i.visible=!1;const s=ge(i,a),r=ze(),n=be(u),c=-.49;r.position.set(0,c,O);const l=new pe(16773363,1.6);l.position.set(-5,9,3);const M=new ve(16765922,7,5);M.position.set(1.22,2.1,5.6);const g=new j;g.add(n,r,l,M),i.add(g);const Z=matchMedia("(prefers-reduced-motion: reduce)"),x=Object.fromEntries(["t","impact","aspect","calm"].map(h=>[h,{value:0}])),V=_e(i,x);Ce(i,x);const P=Ee(),D=new me(0,0,0,"YXZ"),Q=new xe,X=t.far,H=t.fov,K={speed:a.speed,groundHeightAt:a.groundHeightAt,horizontalBlocked:a.horizontalBlocked},J=[];let v="idle",k=0,w=0;function R(h){const d=S.radToDeg(2*Math.atan(.62/t.aspect)),f=S.lerp(S.clamp(d,96,116),H,h);t.fov!==f&&(t.fov=f,t.updateProjectionMatrix())}function ee(){v="pad",k=w=0,i.visible=g.visible=!0,V.visible=!1,x.impact.value=0,t.far=1100,t.updateProjectionMatrix(),R(0),a.speed=3.35,a.horizontalBlocked=(h,d,f)=>(d.x=S.clamp(d.x,f-u.halfWidth,u.halfWidth-f),!ke(d.x,d.z,f)),a.groundHeightAt=Se,a.setPosition(new ue(0,we,u.start)),a.velocity.set(0,0,0),a.yaw=Math.PI,a.pitch=-.505,a.updateCamera(),s.update(0,!0)}function te(){v="idle",Object.assign(a,K),i.visible=!1,t.far=X,t.fov=H,t.updateProjectionMatrix()}function ae(){v="flight",P.reset(),a.velocity.set(0,0,0),window.dispatchEvent(new Event("clearinput")),s.update(0,!1),g.visible=!1}function oe(h){const d=Z.matches;if(k+=h*(d?.12:1),x.t.value=k,x.aspect.value=t.aspect,x.calm.value=d?1:0,v==="pad"){if(R(0),a.update(h,J),s.update(h,!0),r.position.y=c+.026*Math.sin(k*.84),!$(t.position.x,t.position.z))return;ae(),h=0}if(v!=="flight"&&v!=="impact")return;w+=h;const f=Fe(w,d);R(d?1:f.lift);const _=Ae(f,t.aspect);t.position.set(f.x,f.y,f.z),t.rotation.set(_.pitch,_.yaw,_.bank,"YXZ"),D.set(P.pitch,P.yaw,0),t.quaternion.multiply(Q.setFromEuler(D)),t.updateMatrixWorld(),f.impact>0&&(v="impact",V.visible=!0,x.impact.value=f.impact),w>=Pe&&(v="returning",o())}const ie=s.ready.catch(h=>{throw i.removeFromParent(),i.traverse(d=>{d.geometry?.dispose(),d.material?.map?.dispose(),d.material?.dispose?.()}),h});return{start:ee,stop:te,update:oe,ready:ie,look:P,get phase(){return v},get flight(){return w}}}export{Ge as createVoyage};
