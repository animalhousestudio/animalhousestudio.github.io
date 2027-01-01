import{G as j,ba as B,C as U,M as G,f as v,D as F,a0 as I,an as K,i as P,T as L,c as O,K as V,S as W,b as X}from"./navigation-DIUYqt1t.js";import{o as d,w as Y,s as q,b as H,S as g}from"./match-CPL2e_5g.js";import{z as A}from"./main-BgciYprg.js";import"./index-Bu_UMxBt.js";import"./soundtrack-LNzOgCLv.js";import"./firstPersonBody-DrC9ElZm.js";function te(T){const s=new j;s.userData.collisionDisabled=!0,s.name="ColosseumDiorama",s.position.y=1.293,s.scale.set(.0157,.0157,.01225),T.add(s);const o=A(),M=Math.PI*2;for(let t=0;t<4;t++){const e=26.84-t*.82,a=1.43-t*.36;o.shape(new B(e-.84,e,52).rotateX(-Math.PI/2).translate(0,a,0),t%2?15719357:12756103),o.shape(new U(e-.84,e-.84,.4,52,1,!0).translate(0,a-.2,0),10783344)}o.drum(14993560,0,.03,0,23.56,.23,23.56,52),o.drum(5479833,0,.265,0,d.rx,.04,d.rx,40,d.rz/d.rx),o.drum(15386764,0,.31,0,d.plaza,.03,d.plaza,32);for(const{x:t,z:e,w:a,d:u,h:r,kind:k}of Y)if(k==="palm"){o.drum(7950386,t,0,e,.39,r,.21,6);for(let l=0;l<10;l++){const p=M*l/10+e,R=3+l%3*.51,y=(z,D,_)=>[t+z*Math.cos(p)-D*Math.sin(p),_,e+z*Math.sin(p)+D*Math.cos(p)];o.face(l%2?6657097:5271864,[t,r,e],y(2,.54,r+.8),y(R,0,r-.68+l%2),y(2,-.54,r+.8))}}else o.box(k==="house"?12950389:12226926,t,.28+r/2,e,a,r,u),o.box(16773072,t,r+.34,e,a+.14,.19,u+.14);o.drum(7819836,0,2.85,0,1.1,1.43,.68);const E=new G(o.finish(),new v({side:F,vertexColors:!0}));s.add(E);const f=A();f.drum(16777215,0,.34,0,.51,1.24,.6,8),f.drum(4538681,0,1.58,0,.49,.82,.41,8),f.box(4538681,-.29,1.32,.82,.36,.33,1.44);const n=new I(f.finish(),new v({vertexColors:!0}),8),i=new I(new K(.35,0),new v,64),C=[new P(58367),new P(16722006)];for(const t of[n,i])t.frustumCulled=!1,s.add(t);const h=new L().load(q,t=>{const e=document.createElement("canvas");e.width=768,e.height=192;const a=e.getContext("2d");a&&(a.drawImage(t.image,0,0,e.width,e.height),t.image=e)});h.colorSpace=O;const c=new G(new V(28.1,60,28,0,M,0,Math.PI/2),new W({transparent:!0,depthWrite:!1,uniforms:{sky:{value:h}},vertexShader:`
        varying vec2 tex;
        varying vec3 n,eye;
        void main(){
          tex=uv;
          vec4 view=modelViewMatrix*vec4(position,1.);
          n=normalMatrix*normal;
          eye=-view.xyz;
          gl_Position=projectionMatrix*view;
        }`,fragmentShader:`
        uniform sampler2D sky;
        varying vec2 tex;
        varying vec3 n,eye;
        void main(){
          vec3 skyColor=texture2D(sky,tex).rgb;
          float facing=clamp(dot(normalize(n),normalize(eye)),0.,1.);
          float edge=pow(1.-facing,2.);
          float rim=1.-smoothstep(.0,.21,facing);
          float clouds=smoothstep(.35,.91,skyColor.r);
          vec3 tint=mix(skyColor*vec3(.85,1.08,1.32),vec3(.75,.92,1.),rim);
          float alpha=.075+.7*edge+.27*clouds+.38*rim;
          gl_FragColor=vec4(tint,min(.94,alpha));
          #include <colorspace_fragment>
        }`}));c.scale.y=1.04,c.position.y=.2,s.add(c);const x=H(),w=new X;let m=0,b=!1;function S(){let t=0;for(const e of x.players)e.away||(w.makeRotationY(Math.PI-e.yaw).setPosition(e.x,-e.depth,e.z),n.setMatrixAt(t,w),n.setColorAt(t++,C[e.team]));n.count=t,i.count=x.balls.length,x.balls.forEach((e,a)=>{i.setMatrixAt(a,w.makeTranslation(e.x,e.y+.23,e.z)),i.setColorAt(a,C[e.team])});for(const e of[n,i])e.count&&(e.instanceMatrix.needsUpdate=e.instanceColor.needsUpdate=!0);b=!0}return{update(t,e,a,u){if(s.visible=t,!!t&&(c.visible=!u,b||S(),!a&&(m+=Math.min(.1,e),!(m<g*3)))){for(c.rotation.y+=m*.06;m>=g;)x.tick(),m-=g;S()}},hit:t=>t.intersectObject(c,!1)[0],dispose(){n.dispose(),i.dispose(),h.dispose()}}}export{te as diorama};
