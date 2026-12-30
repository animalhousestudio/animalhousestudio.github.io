import{G as A,b1 as O,g as w,Z as re,a0 as ce,M as k,B as C,S as q,P as fe,z as he,ad as de,at as pe,b2 as ue,aV as ve,aj as me,ak as xe,a7 as ge,k as ye,p as F,V as we,_ as be,Q as ze}from"./navigation-8k0jH7q2.js";import{a as Me}from"./firstPersonBody-5ecAUZlU.js";import{h as ke,E as Pe}from"./soundtrack-CfGbEi_0.js";function U(e){return new q({toneMapped:!1,defines:{DOME:e?1:0},vertexShader:`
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
      }`})}function Se(){const e=new A;e.name="Saucer";const a=new O(new w(0,-.64),new w(2.15,-.64),new w(3.02,-.16),new w(3.02,-.045)),o=new O(a.v3,new w(3.02,.12),new w(1.37,.69),new w(0,.69)),t=new re([...a.getPoints(14),...o.getPoints(28).slice(1)],128),s=new ce(1,80,32,0,Math.PI*2,0,Math.PI*.53),i=new k(s,U(!0));return i.position.y=.59,i.scale.set(1.02,.79,1.02),e.add(new k(t,U(!1)),i),e}function Fe(e){const a=new A;a.name="BoardingPier";const o=e.far-e.near,t=o/4,s=[];for(let l=0;l<4;l++)s.push(new C(e.halfWidth*2,.075,t-.008).translate(0,-.0375,e.near+t*(l+.5)));for(const l of[-1,1])s.push(new C(.07,.08,o).translate(l*.31,-.114,(e.far+e.near)/2));const i=ke(s);for(const l of s)l.dispose();const n=new q({uniforms:{join:{value:new w(e.near,t)}},vertexShader:`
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
      }`});return a.add(new k(i,n)),a}const b=1.35,B=43,je=2.6,Ae=b+B+je,N=4800,G=54,V=128,g={halfWidth:.43,near:4.95,far:5.92,start:5.5},Y=-.95;function Te(e,a,o){return Math.abs(e)<=g.halfWidth-o&&a<=g.far-o&&(a>=g.near||Q(e,a))}function Q(e,a){return a<g.near&&Math.hypot(e,Math.min(0,a-Y))<2.94}function qe(e,a){return a<g.near?-.27:0}function m(e){return e=Math.min(1,Math.max(0,e)),e*e*(3-2*e)}const T=N-V,X=[{depth:690,side:-1,height:12},{depth:1440,side:1,height:51},{depth:3310,side:-1,height:12},{depth:4340,side:1,height:56}],W=2272;function z(e,a=!1){const o=Math.max(0,Math.min(1,e/T)),t=e*W/T,s=a?0:1.92973*m(t/105)*m((W-t)/380),i=t*.014+1.04*Math.sin(t*.006),n=m((t-700)/240)*m((1530-t)/230),l=t*.024;let r=s*(44*Math.sin(i)+14*Math.sin(t*.029)+n*29*Math.cos(l)),c=1.22+(G-1.22)*o+s*(23*Math.sin(t*.019)+11*Math.sin(t*.038)+n*29*Math.sin(l));if(!a)for(const{depth:f,side:p,height:y}of X){const u=m(1-Math.abs(e-f)/300);r+=p*37*u,c+=(y-c)*.54*u}return{x:r,y:c,z:-e}}function Ie(e,a=!1){const o=m(e/b),t=Math.max(0,Math.min(1,(e-b)/B)),s=32,i=Math.min(1,Math.max(0,e/b)),n=e<b?s*i*i:s+(T-s)*(t-.018*Math.sin(6*Math.PI*t)-.009*Math.sin(8*Math.PI*t)),l=z(n,a),r=z(n+26,a),c=z(n-26,a),f=r.x-2*l.x+c.x,p=a?0:-.255*Math.tanh(f*.24);return{...l,lift:o,t,seconds:e,distance:N-n,bank:p,reduced:a,yaw:Math.atan2(c.x-r.x,52),pitch:Math.atan2(r.y-c.y,Math.hypot(52,r.x-c.x)),impact:Math.max(0,e-b-B)}}function Re(e,a){const o=Math.atan2(e.x,e.distance),t=Math.atan2(G-e.y,Math.hypot(e.distance,e.x)),s=e.reduced?0:m((e.distance-V)/(900/Math.min(1,a))),i=Math.min(1,a*.8);return{yaw:o+(e.yaw-o)*s*.48*i,pitch:t+(e.pitch-t)*s*.44,bank:e.bank*.68*s}}const E=[[0,0,0,0],[2.05,-.43,.17,.07],[3.05,.04,-.08,-.03],[4.25,.58,-.16,-.12],[6.25,.86,.05,-.04],[7.6,1.61,.01,-.05],[8.14,1.88,-.12,.04],[10.65,.08,-.17,.08],[11.65,-.2,.17,.08],[13.1,-1.08,.14,.12],[14.55,-1.65,-.06,.02],[15.05,-1.8,-.04,-.06],[17.6,-.08,-.18,-.08],[18.5,-.37,-.52,-.12],[22.1,0,.03,0],[25.8,.26,.45,.16],[27.2,.36,-.4,.02],[28.25,.06,-.12,-.05],[30,1.06,-.07,-.14],[32,1.5,.03,.01],[32.96,1.79,-.08,.09],[35.8,-.24,-.15,-.09],[37.15,-.32,-.22,-.06],[38.45,.31,.06,.08],[39,.29,-.1,.14],[40.25,-.11,-.03,-.05],[41.55,-.18,.01,-.09],[43.7,0,0,0]];function Ee(e,a){const o=Re(e,a);if(e.reduced)return o;const{seconds:t}=e,s=m(t/3)*m((43.7-t)/3);o.yaw*=1-.7*s,o.pitch*=1-.7*s,o.bank*=1-.64*s;for(let n=1;n<E.length;n++){const l=E[n-1],r=E[n];if(t>r[0])continue;const c=m((t-l[0])/(r[0]-l[0]));o.yaw+=l[1]+c*(r[1]-l[1]),o.pitch+=l[2]+c*(r[2]-l[2]),o.bank+=l[3]+c*(r[3]-l[3]);break}const i=m((t-18)/1.9)*m((27.4-t)/1.35);if(i>0){const n=z(-e.z+145);o.yaw+=i*(Math.atan2(e.x-n.x*.54,210)-o.yaw),o.pitch+=i*(Math.atan2(14+n.y*.54-e.y,210)-o.pitch)}return o}function _e(){let e=0,a=0;return{rotate(o,t){e-=o*.0032,a=Math.max(-1.39,Math.min(1.39,a-t*.0032))},reset(){e=a=0},get yaw(){return e},get pitch(){return a}}}const K=`
  const vec3 sun=vec3(0.,${G}.,-${N}.);
  const float radius=${V}.;
  const float tau=6.2831853;
  const vec3 mist=vec3(.984,.707,.785);
  const vec3 rose=vec3(.93,.527,.646);
  const vec3 shade=vec3(.305,.103,.188);
`,$e=`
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
`;function Z(e,a,o=!1){const t=new k(new fe(2,2),new q({uniforms:e,depthWrite:!1,depthTest:!o,transparent:o,toneMapped:!1,vertexShader:`
      varying vec3 ray;
      varying vec2 uv0;
      void main(){
        uv0=uv;
        vec3 dir=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        ray=dir*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,fragmentShader:`varying vec3 ray; varying vec2 uv0;
    uniform float t,impact,aspect,calm;
    `+K+$e+a}));return t.frustumCulled=!1,t.renderOrder=999,t}function Ce(e,a){const o=Z(a,`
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
    }`),t=Z(a,`
    void main(){
      float r=length((uv0-.5)*vec2(aspect,1.));
      float wave=impact-.27*r;
      float fall=smoothstep(.35,1.95,wave);
      vec3 col=mix(vec3(1.,.965,.94),vec3(.58,.176,.349),fall);
      col*=1.-smoothstep(.25,1.,fall);
      float alpha=smoothstep(-.05,.26,wave)+smoothstep(.32,.68,impact);
      if(calm>.5){col=vec3(0.);alpha=smoothstep(0.,1.4,impact);}
      gl_FragColor=vec4(col,clamp(alpha,0.,1.));
    }`,!0);return t.visible=!1,e.add(o,t),t}const _=30,$=8;function Be(){const e=[];for(let a=0;a<$*2;a++){const o=a<$?-1:1,t=a%$+.5;for(let s=0;s<_;s++){const i=s-(_-1)/2,n=i*(7+.064*i*i),l=7+.192*i*i,r=6.9+.048*t*t;e.push([o*t,n,i,o,l,r,27,s/_,Math.sin(i*.62),Math.cos(i*.62)])}}return e}function Ne({depth:e,height:a,side:o},t){return`vec4(${e}.,${a}.,${o}.,${t}.)`}const[Ge,Ve,De,He]=X.map(Ne),Le=`
  float copyId=mod(id,6.);
  float layer=mod(copyId,3.);
  float depth=-cameraPosition.z;
  vec4 stage=copyId<3. ? (depth<2000.?${Ge}:${De}) : (depth<2800.?${Ve}:${He});
  float side=stage.z,variant=stage.w;
  float clock=t*(1.-calm);
  float s=piece.w;
  float lane=abs(piece.x)+8.*layer;
  float row=piece.z;
  float phase=clock*.83+variant*2.7;
  float wave=sin(phase)*finish.y+cos(phase)*finish.x;
  float surge=sin(phase*.74+.86*abs(piece.x)+.49*row);
  if(variant<3.){
    float slope=lane*(6.9+.016*lane*lane);
    float pitch=extent.y+.048*(lane*lane-piece.x*piece.x);
    float y=piece.y;
    float x=s*slope;
    float bend=.015*x+.009*y+phase;
    // The hem carries on moving while a wave gathers in the middle.
    // Successive rows arrive out of phase and shear back into the terraces.
    float delay=1.5*row+s*lane*.97+8.*wave;
    float span=variant==0.?165.:135.;
    float progress=(depth-stage.x+delay)/span;
    float crest=(1.-calm)*(1.-smoothstep(.15,1.,abs(progress)));
    float core=1.-smoothstep(80.,181.,length(vec2(x,y)));
    float fold=crest*core;
    float undulation=sin(bend)*24.+wave*10.;
    vec2 weave=vec2(undulation+19.*sin(.029*y-phase),21.*cos(.023*x+.6*phase)+16.*surge);
    vec2 sheet=vec2(x,y)+weave*(1.-fold*.92);
    // Fold adjacent courses around a pair of empty wells. The same
    // displacement field continues across the creases and along the flanks.
    float lift=variant==1.?-6.:10.;
    float spacing=variant==2.?42.:36.;
    vec2 q=vec2(slope-spacing,y-lift);
    float shear=variant==1.?-.18:.26;
    q.y-=q.x*shear;
    float radius=length(q);
    float angle=atan(q.y,q.x);
    float turn=variant==0.?2.15:(variant==1.?-.55:2.72);
    float curl=(turn+progress*.8)*exp(-radius*.023);
    float edge=angle+curl;
    float teeth=cos(edge*(variant==1.?4.:7.)+phase*.8);
    float bore=variant==2.?22.*(1.+.09*teeth):24.;
    float r=sqrt(radius*radius+bore*bore);
    vec2 lip=r*polar(edge);
    if(variant==1.){
      // Square wells echo the neighbouring sponge. Twist successive
      // courses like the square arches at the entrance.
      vec2 facet=polar(angle+.46);
      float d=max(abs(facet.x),abs(facet.y));
      lip*=mix(1.,.92/d,1.-smoothstep(24.,74.,radius));
    }
    lip.y*=variant==0.?.72:.87;
    lip.y+=lip.x*shear;
    vec2 delta=lip-vec2(q.x,y-lift);
    sheet+=vec2(s*delta.x,delta.y)*fold;
    sheet.y+=fold*(.25*slope-10. + 8.*cos(.064*slope+variant));
    float pulse=ripple(-stage.x+side*x);
    float bed=31.*sin(.026*x+.012*y+phase*.73)+18.*wave+11.*surge+21.*pulse;
    float flute=variant==1.?cos(.24*(abs(x)+abs(y))-phase):cos(.179*r-edge*2.+phase);
    float ridge=13.*flute+22.*exp(-radius*.022)+6.*teeth;
    float reach=mix(bed,ridge+13.*sin(.042*y)+26.,fold);
    // Let the outgoing rows peel back at different speeds, like the
    // terraces above. At the second bend the whole course rolls on its side.
    float peel=4.*fold*(1.-fold);
    reach+=peel*(16.*surge+13.*sin(.41*row+phase));
    float bank=variant==1.?(.26*wave+.56*sin(.45*phase+.012*y)):.09*wave;
    bank*=1.-smoothstep(80.,275.,abs(y));
    if(variant==1.)sheet=(spin(bank)*vec3(sheet,0.)).xy;
    float seam=sin(.022*x+.015*y-clock*.6);
    float rock=extent.z+7.*seam+8.*surge;
    // Fixed world axes. The wall is connected to the terraces, never
    // billboarded towards the viewer.
    mat3 wall=tilt(-side*tau*.25);
    vec3 anchor=vec3(axis(-stage.x).x+side*282.,stage.y,-stage.x);
    p=anchor+wall*vec3(sheet,reach);
    basis=wall*spin(bank+mix(.13*wave,s*(curl+.24*teeth),fold))*tilt(.21*seam+fold*.32*sin(edge));
    size=vec3(pitch*.94,extent.x*.96,mix(rock,13.+3.*flute,fold));
    occlusion=mix(.08+.12*seam-.002*bed,.02-.17*flute-.12*teeth,fold);
    if(side>0.)occlusion+=.24+.12*core;
  }else{
    // At the last bend the same strips wrap around the course itself.
    // Three interleaving waves move from a square throat into a flower.
    float a=tau*(layer+(piece.x+8.)/16.)/3.;
    float u=extent.w;
    float z=-stage.x-row*12.;
    float wind=a+row*.069+phase*.24;
    float bloom=(1.-calm)*(.5+.5*cos(.32*row-phase));
    float flare=smoothstep(.22,.5,abs(u-.5));
    float radius=100.+25.*sin(a*3.+phase+u*5.)+12.*wave+flare*60.;
    float square=1./max(abs(cos(a)),abs(sin(a)));
    float petal=1.+.22*cos(6.*a-row*.35+phase);
    float braid=sin(3.*a+row*.29+phase+.53*ripple(z))*(1.-calm);
    float twist=sin(.18*row+phase*.6);
    z+=braid*25.;
    vec2 ring=polar(wind+.29*braid+flare*.85)*radius*mix(square,petal,bloom);
    ring*=1.+.25*braid*twist;
    p=vec3(axis(z)+ring,z);
    basis=spin(wind)*tilt(.54*wave);
    size=vec3(13.+5.*surge,12.5,10.+4.*bloom);
    occlusion=.12-.13*wave;
  }
`;function j(e,a,o,t,s=""){const i=new C,n=new me;n.index=i.index,n.setAttribute("position",i.attributes.position),n.setAttribute("normal",i.attributes.normal),n.setAttribute("serial",new xe(Float32Array.from({length:o},(r,c)=>c),1)),n.instanceCount=o;const l=new k(n,new q({uniforms:a,toneMapped:!1,vertexShader:`
      ${K}
      attribute float serial;
      ${s}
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
      // One ripple runs from the city through the sponges and into the
      // spiral. The approaching ship raises a second, shorter wave.
      float ripple(float z){
        float dz=z-cameraPosition.z;
        return (1.-calm)*(.52*sin(.019*z+t*1.12)+.48*cos(.022*dz)*(1.-smoothstep(80.,290.,abs(dz))));
      }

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
      }`}));return l.frustumCulled=!1,e.add(l),l}function Oe(e,a){const o=Math.ceil(T/4)+385,t=new Float32Array(o*4);for(let f=0;f<o;f++){const p=(f-192)*4,y=z(p),u=z(p,!0);t.set([y.x,y.y,u.x,u.y],f*4)}const s=new he(t,o,1,de,pe);s.needsUpdate=!0,a.route={value:s},j(e,a,12288,`
    float x=(mod(id,64.)-31.5)*16.;
    float side=2.*floor(id/6144.)-1.;
    float z=(mod(floor(id/64.),96.)-48.+floor(cameraPosition.z/16.))*16.;
    float h=sin(x*.024+.013*z+side*.79+t*.16)+.78*cos(x*.034-.018*z-t*.13+side);
    float swell=sin(z*.011+1.6*sin(.014*x+t*.12)+side*2.);
    float detail=cos(x*.061+.023*z+.65*h+t*.14);
    float city=band(z,300.,810.)+band(z,2810.,3720.);
    float plaza=band(z,-610.,150.);
    float pulse=ripple(z);
    float wave=26.*h+37.*swell+11.*detail+22.*pulse*cos(x*.029+side*.8);
    float tower=rnd(floor(x/32.)+813.*floor(z/32.));
    float terrace=202.+wave+city*(62.-floor(8.*tower)*18.)-plaza*72.;
    float sanctuary=band(z,430.,770.)+band(z,1120.,1610.)+band(z,3020.,3480.);
    terrace+=54.*sanctuary+89.*band(z,1840.,2700.);
    // Let the outer terraces slope down into the folded sides of the valley.
    float flank=smoothstep(115.,320.,abs(x-axis(z).x));
    terrace-=flank*sanctuary*(92.+34.*pulse);
    // A stepped echo of the portals in the city, mirrored overhead.
    float court=band(z,360.,930.)+band(z,2910.,3600.);
    float squares=max(abs(x),abs(mod(z+320.,640.)-320.));
    terrace+=court*(14.*floor(mod(squares/32.,5.))-36.);
    terrace-=band(z,1540.,1920.)*65.;
    float lane=abs(x-axis(z).x);
    float limit=side*(axis(z).y-26.)+57.-.45*lane;
    limit=max(limit,side*(axis(z).y-26.)+sanctuary*(100.+pulse*16.)-abs(lane-160.)*.13);
    terrace=max(terrace,limit);
    float level=terrace;
    float height=168.+city*120.;
    p=vec3(x,26.+side*(level+.5*height),z);
    size=vec3(15.85,height,15.85);
    occlusion=.14*smoothstep(118.,285.,level)+.12*(.5+side*position.y);
  `).material.addEventListener("dispose",()=>s.dispose()),j(e,a,24*400,`
    float row=floor(id/1600.)-3.+floor(-cameraPosition.z/360.);
    float arm=mod(floor(id/400.),4.);
    float z=-360.*row-145.-56.*arm;
    float seed=rnd(row*193.+arm*17.+29.);
    float region=band(z,250.,890.)+band(z,2600.,3700.);
    float a=arm*tau*.25+.25*sin(row*1.7);
    vec3 anchor=vec3((302.+48.*seed)*polar(a),z);
    anchor.y+=28.;
    float scale=12.+region*10.+seed*6.;
    if(arm==2. && (row==1.||row==8.||row==9.))anchor.x-=275.;
    if(arm==0. && (row==4.||row==11.||row==12.))anchor.x+=198.;
    vec3 coarse=cell(mod(floor(id/20.),20.));
    vec3 fine=cell(mod(id,20.));
    basis=spin(.51*row+seed+t*.058)*tilt(.4+seed+t*.085);
    // Thread the central hole of four sponges. Register each slice to the
    // flight line and turn successive layers around the opening.
    vec3 cellPos=coarse*3.+fine;
    if(arm==0. && (row==0.||row==3.||row==8.||row==10.)){
      float centre=row==0.?325.:(row==3.?1160.:(row==8.?2960.:3740.));
      scale=32.;
      float slice=-centre+cellPos.z*scale;
      float pulse=ripple(slice);
      float curl=cellPos.z*(row==3.?-.065:.054)+pulse*.29;
      basis=spin(.3*row+curl+.25*sin(t*.4+row)*(1.-calm));
      vec2 lattice=cellPos.xy*scale;
      lattice*=1.+.13*pulse*vec2(1.,-1.);
      p=vec3(axis(slice),slice)+basis*vec3(lattice,0.);
    }else{
      float open=.4*(1.-calm)*(.5+.5*ripple(z));
      if(arm==2. && row==2.)open=(1.-calm)*smoothstep(815.,1100.,-cameraPosition.z);
      vec3 cluster=anchor+basis*(coarse*scale*(3.+1.68*open));
      basis=basis*tilt(open*coarse.y*.89)*spin(open*coarse.z*1.04);
      p=cluster+basis*(fine*scale);
    }
    size=vec3(scale*.976);
    float depth=1.-max(0.,dot(normal,cellPos))*.25;
    occlusion=.055*(3.-dot(abs(fine),vec3(1.)))+.31*depth;
  `);const n=Be(),l=6*n.length,r=j(e,a,l+3072,`
    if(id<6.*maskSize){
      ${Le}
    }else{
      id-=6.*maskSize;
      float colony=floor(id/768.)-2.+floor((-cameraPosition.z+90.)/360.);
      float arm=mod(floor(id/48.),16.),u=mod(id,48.)/47.;
      float side=(colony==3.||colony==11.)?-1.:mod(colony,2.)*2.-1.;
      float seed=rnd(colony+142.);
      float z=-colony*360.-270.;
      float phase=colony*2.08+t*.113;
      float turn=arm*tau/16.+phase;
      float a=turn+u*(3.25+1.25*seed)+.26*sin(7.*u-t*.22+phase);
      float width=10.4-2.9*u+1.7*cos(16.*u-t*.73+phase);
      if(colony==2.||colony==4.||colony==5.||colony==6.||colony==7.||colony==10.||colony==12.){
        // The spiral grows from the open iris outwards and folds back in
        // depth. Sweep the entire throat along the curved path.
        if(colony==4.)z=-1790.;
        if(colony==10.)z=-3970.;
        if(colony==12.)z=-4520.;
        float pulse=ripple(z+u*115.);
        float fold=sin(u*6.+t*.42+turn*3.+pulse);
        float slice=z+u*115.+32.*fold;
        float aperture=48.+9.*sin(t*.66+colony)+u*(102.+17.*fold);
        float theta=a+u*(1.2+sin(phase))+.16*fold+.48*pulse;
        aperture+=pulse*u*18.*cos(4.*theta);
        basis=spin(theta)*tilt(fold*.57);
        p=vec3(axis(slice)+polar(theta)*aperture,slice);
        size=vec3(width*(1.15+.21*fold),width,width*1.32);
      }else{
        float jelly=band(z,3850.,4160.);
        float bloom=band(z,880.,1740.)+band(z,3680.,4280.);
        vec3 anchor=vec3(side*(235.+43.*seed+127.*(1.-bloom)),23.+65.*sin(colony*3.4),z);
        float r=16.+u*(128.+34.*seed)+6.*sin(u*4.+t*.22);
        vec3 petals=vec3(r*polar(a),u*(26.*sin(turn*3.+phase)+19.*cos(u*5.-t*.21)));
        float bell=62.*sin(min(1.,u*2.3)*2.12)+7.*cos(t*.41+u*5.);
        float drift=smoothstep(.35,1.,u);
        vec3 filaments=vec3(bell*cos(a)+drift*29.*cos(phase+u*7.),112.-u*248.+10.*sin(t*.4+phase),
                            bell*sin(a)+drift*34.);
        basis=tilt(-side*1.39+.19*sin(phase))*spin(.13*sin(phase));
        p=anchor+basis*mix(petals,filaments,jelly);
        p.x+=side*11.*sin(t*.26+u*4.);
        size=vec3(width*(.16+.84*bloom));
      }
      if(u>.964)size*=1.33;
      occlusion=.21*(1.-u)+.09*(.5+.5*cos(turn*3.+phase));
    }
  `,`attribute vec4 piece,extent;
     attribute vec2 finish;
     const float maskSize=${n.length}.;`),c=new ue(new Float32Array(r.geometry.instanceCount/6*10),10,6);for(let f=0;f<n.length;f++)c.array.set(n[f],10*f);for(const[f,p,y]of[["piece",4,0],["extent",4,4],["finish",2,8]])r.geometry.setAttribute(f,new ve(c,p,y));j(e,a,256*20,`
    float arch=floor(id/80.)-32.+floor(-cameraPosition.z/22.);
    float side=mod(floor(id/20.),4.);
    float z=-arch*22.-11.;
    float gate=band(z,-345.,238.);
    float helix=band(z,1790.,2720.);
    float tunnel=gate+helix;
    float angle=side*tau*.25;
    float u=mod(id,20.)-10.;
    if(tunnel>0.){
      // Offset the nave a little towards the axis of the pilot's loop.
      float twist=arch*.123+.24*sin(.26*arch+t*.22)+.27*ripple(z);
      float r=mix(76.+12.*sin(arch*.22+t*.25),82.+18.*cos(.38*arch+t*.15),helix);
      float stepSize=r*.1;
      // Fold the four sides into eight points, then return to the square.
      // The teeth move away from the hull as the inner turn tightens.
      float fold=band(z,2120.,2490.)*(1.-calm)*(.77+.23*ripple(z));
      float tooth=abs(abs(u)*.2-1.);
      float edge=r*(1.+fold*(.52*tooth-.12-.04*abs(u)));
      basis=spin(angle+(1.-calm)*twist);
      vec2 centre=mix(axis(z),vec2(0.,30.),helix*.17);
      p=vec3(centre,z)+basis*vec3(u*stepSize,edge,0.);
      size=vec3(stepSize*tunnel*(.992+.09*fold));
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
  `)}function Ye(e,a,o){const t=a.camera,s=new A;e.add(s),s.visible=!1;const i=Me(s,a),n=Se(),l=Fe(g),r=-.49;n.position.set(0,r,Y);const c=new ge(16773363,1.6);c.position.set(-5,9,3);const f=new ye(16765922,7,5);f.position.set(1.22,2.1,5.6);const p=new A;p.add(l,n,c,f),s.add(p);const y=matchMedia("(prefers-reduced-motion: reduce)"),u=Object.fromEntries(["t","impact","aspect","calm"].map(v=>[v,{value:0}])),D=Ce(s,u);Oe(s,u);const P=_e(),H=new be(0,0,0,"YXZ"),J=new ze,ee=t.far,L=t.fov,te={speed:a.speed,groundHeightAt:a.groundHeightAt,horizontalBlocked:a.horizontalBlocked},ae=[];let x="idle",S=0,M=0;function I(v){const h=F.radToDeg(2*Math.atan(.62/t.aspect)),d=F.lerp(F.clamp(h,96,116),L,v);t.fov!==d&&(t.fov=d,t.updateProjectionMatrix())}function oe(){x="pad",S=M=0,s.visible=p.visible=!0,D.visible=!1,u.impact.value=0,t.far=1100,t.updateProjectionMatrix(),I(0),a.speed=3.35,a.horizontalBlocked=(v,h,d)=>(h.x=F.clamp(h.x,d-g.halfWidth,g.halfWidth-d),!Te(h.x,h.z,d)),a.groundHeightAt=qe,a.setPosition(new we(0,Pe,g.start)),a.velocity.set(0,0,0),a.yaw=Math.PI,a.pitch=-.505,a.updateCamera(),i.update(0,!0)}function se(){x="idle",Object.assign(a,te),s.visible=!1,t.far=ee,t.fov=L,t.updateProjectionMatrix()}function ie(){x="flight",P.reset(),a.velocity.set(0,0,0),window.dispatchEvent(new Event("clearinput")),i.update(0,!1),p.visible=!1}function ne(v){const h=y.matches;if(S+=v*(h?.12:1),u.t.value=S,u.aspect.value=t.aspect,u.calm.value=h?1:0,x==="pad"){if(I(0),a.update(v,ae),i.update(v,!0),n.position.y=r+.026*Math.sin(S*.84),!Q(t.position.x,t.position.z))return;ie(),v=0}if(x!=="flight"&&x!=="impact")return;M+=v;const d=Ie(M,h);I(h?1:d.lift);const R=Ee(d,t.aspect);t.position.set(d.x,d.y,d.z),t.rotation.set(R.pitch,R.yaw,R.bank,"YXZ"),H.set(P.pitch,P.yaw,0),t.quaternion.multiply(J.setFromEuler(H)),t.updateMatrixWorld(),d.impact>0&&(x="impact",D.visible=!0,u.impact.value=d.impact),M>=Ae&&(x="returning",o())}const le=i.ready.catch(v=>{throw s.removeFromParent(),s.traverse(h=>{h.geometry?.dispose(),h.material?.map?.dispose(),h.material?.dispose?.()}),v});return{start:oe,stop:se,update:ne,ready:le,look:P,get phase(){return x},get flight(){return M}}}export{Ye as createVoyage};
