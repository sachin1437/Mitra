(function(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
  var css = getComputedStyle(document.documentElement);
  function cvar(name, fallback){ var v = css.getPropertyValue(name).trim(); return v || fallback; }
  var COLORS = {
    emberCore: cvar("--ember-core", "#FFD3A0"),
    ember:     cvar("--ember",      "#FFB877"),
    emberDeep: cvar("--ember-deep", "#F0925A"),
    rose:      cvar("--rose",       "#E89BA8"),
    text:      cvar("--text",       "#F5ECE4")
  };
  function hexToRgb(hex){
    var h = hex.replace("#","");
    return { r: parseInt(h.substr(0,2),16), g: parseInt(h.substr(2,2),16), b: parseInt(h.substr(4,2),16) };
  }
  function init2D(canvas){
    var ctx = canvas.getContext("2d");
    function makeSprite(hex){
      var c = hexToRgb(hex);
      var s = document.createElement("canvas"); s.width = s.height = 64;
      var g = s.getContext("2d");
      var grad = g.createRadialGradient(32,32,0, 32,32,32);
      grad.addColorStop(0,  "rgba("+c.r+","+c.g+","+c.b+",1)");
      grad.addColorStop(.35,"rgba("+c.r+","+c.g+","+c.b+",.45)");
      grad.addColorStop(1,  "rgba("+c.r+","+c.g+","+c.b+",0)");
      g.fillStyle = grad; g.fillRect(0,0,64,64);
      return s;
    }
    var SPRITES = [makeSprite(COLORS.emberCore), makeSprite(COLORS.ember), makeSprite(COLORS.emberDeep), makeSprite(COLORS.rose)];
    var DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    var FOV = 320, DEPTH = 900;
    var W=0, H=0, CX=0, CY=0, particles = [];
    function newParticle(){
      return {
        x:(Math.random()*2-1)*W*.7, y:(Math.random()*2-1)*H*.7, z:Math.random()*DEPTH,
        r:1.4+Math.random()*2.6, v:.12+Math.random()*.4,
        sway:Math.random()*Math.PI*2, swaySpeed:.002+Math.random()*.004,
        sprite:SPRITES[Math.random()<.12 ? 3 : Math.floor(Math.random()*3)],
        tw:Math.random()*Math.PI*2
      };
    }
    function resize(){
      W = canvas.width  = Math.floor(innerWidth*DPR);
      H = canvas.height = Math.floor(innerHeight*DPR);
      canvas.style.width = innerWidth+"px"; canvas.style.height = innerHeight+"px";
      CX = W/2; CY = H*.42;
      var count = Math.min(90, Math.floor(innerWidth*innerHeight/14000));
      particles = []; for (var i=0;i<count;i++) particles.push(newParticle());
    }
    var running = false, raf = 0;
    function loop(){
      if (!running) return;
      raf = requestAnimationFrame(loop);
      ctx.clearRect(0,0,W,H);
      for (var i=0;i<particles.length;i++){
        var p = particles[i];
        p.z -= p.v; p.sway += p.swaySpeed; p.tw += .02;
        if (p.z <= 1){ var np = newParticle(); np.z = DEPTH; particles[i] = np; continue; }
        var scale = FOV/(FOV+p.z);
        var sx = CX + (p.x + Math.sin(p.sway)*26)*scale;
        var sy = CY + (p.y + Math.cos(p.sway*.8)*18)*scale;
        if (sx<-40||sx>W+40||sy<-40||sy>H+40) continue;
        var size = p.r*scale*7*DPR;
        var alpha = Math.min(.85, scale*1.1)*(.7+.3*Math.sin(p.tw));
        ctx.globalAlpha = alpha*.85;
        ctx.drawImage(p.sprite, sx-size/2, sy-size/2, size, size);
      }
      ctx.globalAlpha = 1;
    }
    function onVis(){ if (document.hidden){ cancelAnimationFrame(raf); } else if (running){ loop(); } }
    return {
      start: function(){
        if (running) return;
        running = true;
        resize();
        addEventListener("resize", resize, { passive:true });
        document.addEventListener("visibilitychange", onVis);
        loop();
        canvas.style.display = "";
      },
      stop: function(){
        running = false;
        cancelAnimationFrame(raf);
        removeEventListener("resize", resize);
        document.removeEventListener("visibilitychange", onVis);
        ctx.clearRect(0,0,W,H);
        canvas.style.display = "none";
      }
    };
  }
  var canvas2d = document.getElementById("space");
  var canvas3d = document.getElementById("space3d");
  var bg2d = init2D(canvas2d);
  bg2d.start();
  function webglSupported(){
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch(e){ return false; }
  }
  var looksLowEnd =
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
    (navigator.connection && /(^|-)2g/.test(navigator.connection.effectiveType || ""));
  if (!webglSupported() || looksLowEnd) return;
  function whenIdle(cb){
    if ("requestIdleCallback" in window) requestIdleCallback(cb, { timeout: 3000 });
    else setTimeout(cb, 1500);
  }
  function afterLoad(cb){
    if (document.readyState === "complete") whenIdle(cb);
    else addEventListener("load", function(){ whenIdle(cb); }, { once:true });
  }
  afterLoad(function(){
    import("three").then(init3D).catch(function(){});
  });
  function init3D(THREE){
    var renderer, scene, camera, disposed = false;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas3d, alpha: true, antialias: false, powerPreference: "low-power"
      });
    } catch(e){ return; }
    var DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(DPR);
    renderer.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, .1, 120);
    camera.position.set(0, 2, 18);
    function sizeIt(){
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth/innerHeight;
      camera.updateProjectionMatrix();
    }
    sizeIt();
    function glowTexture(hex, innerStop){
      var c = hexToRgb(hex);
      var cnv = document.createElement("canvas"); cnv.width = cnv.height = 128;
      var g = cnv.getContext("2d");
      var grad = g.createRadialGradient(64,64,0, 64,64,64);
      grad.addColorStop(0,  "rgba("+c.r+","+c.g+","+c.b+",1)");
      grad.addColorStop(innerStop || .3, "rgba("+c.r+","+c.g+","+c.b+",.42)");
      grad.addColorStop(1,  "rgba("+c.r+","+c.g+","+c.b+",0)");
      g.fillStyle = grad; g.fillRect(0,0,128,128);
      var tex = new THREE.CanvasTexture(cnv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }
    var orb = new THREE.Group();
    var orbLayers = [
      { tex: glowTexture(COLORS.emberCore, .18), scale: 5.5, op: .55 },
      { tex: glowTexture(COLORS.ember,     .28), scale: 9.5, op: .30 },
      { tex: glowTexture(COLORS.emberDeep, .35), scale: 15,  op: .16 },
      { tex: glowTexture(COLORS.rose,      .40), scale: 20,  op: .07 }
    ];
    var orbSprites = orbLayers.map(function(l){
      var m = new THREE.SpriteMaterial({ map: l.tex, transparent: true, opacity: l.op,
        blending: THREE.AdditiveBlending, depthWrite: false });
      var sp = new THREE.Sprite(m);
      sp.scale.set(l.scale, l.scale, 1);
      sp.userData.base = l.scale;
      orb.add(sp);
      return sp;
    });
    orb.position.set(0, 5.2, -6);
    scene.add(orb);
    function makeEmbers(count, hex, size, spread){
      var geo = new THREE.BufferGeometry();
      var pos = new Float32Array(count*3);
      var data = [];
      for (var i=0;i<count;i++){
        var x = (Math.random()*2-1)*spread.x;
        var y = -8 + Math.random()*20;
        var z = -2 - Math.random()*spread.z;
        pos[i*3]=x; pos[i*3+1]=y; pos[i*3+2]=z;
        data.push({
          v: .28 + Math.random()*.5,
          sway: Math.random()*Math.PI*2,
          swaySpeed: .18 + Math.random()*.3,
          baseX: x
        });
      }
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      var mat = new THREE.PointsMaterial({
        map: glowTexture(hex, .25), size: size, sizeAttenuation: true,
        transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false
      });
      var pts = new THREE.Points(geo, mat);
      pts.userData = { data: data, count: count };
      scene.add(pts);
      return pts;
    }
    var embersA = makeEmbers(60, COLORS.ember,     .45, { x: 14, z: 16 });
    var embersB = makeEmbers(40, COLORS.emberDeep, .6,  { x: 16, z: 24 });
    function makeStars(count, hex, size, minZ, maxZ, opacity){
      var geo = new THREE.BufferGeometry();
      var pos = new Float32Array(count*3);
      for (var i=0;i<count;i++){
        pos[i*3]   = (Math.random()*2-1)*45;
        pos[i*3+1] = (Math.random()*2-1)*30;
        pos[i*3+2] = -(minZ + Math.random()*(maxZ-minZ));
      }
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      var mat = new THREE.PointsMaterial({
        map: glowTexture(hex, .2), size: size, sizeAttenuation: true,
        transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false
      });
      var pts = new THREE.Points(geo, mat);
      scene.add(pts);
      return pts;
    }
    var starsNear = makeStars(90,  COLORS.text, .28, 18, 32, .35);
    var starsFar  = makeStars(130, COLORS.text, .2,  32, 60, .25);
    var clock = new THREE.Clock();
    var running = true, raf = 0;
    var probeFrames = 0, probeTime = 0, probeSkip = 60, probeDone = false;
    var PROBE_SAMPLE = 180;
    var MIN_FPS = 28;
    var twoDStopped = false;
    function teardown(){
      if (disposed) return;
      disposed = true; running = false;
      cancelAnimationFrame(raf);
      canvas3d.classList.remove("on");
      scene.traverse(function(o){
        if (o.material){ if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
        if (o.geometry) o.geometry.dispose();
      });
      renderer.dispose();
      if (twoDStopped) bg2d.start();
    }
    canvas3d.addEventListener("webglcontextlost", function(e){ e.preventDefault(); teardown(); }, false);
    function promote(){
      canvas3d.classList.add("on");
      setTimeout(function(){
        if (disposed) return;
        bg2d.stop();
        twoDStopped = true;
      }, 1500);
    }
    function onVis(){
      if (document.hidden){ running = false; cancelAnimationFrame(raf); }
      else if (!disposed){ running = true; clock.getDelta(); loop(); }
    }
    document.addEventListener("visibilitychange", onVis);
    addEventListener("resize", sizeIt, { passive:true });
    function loop(){
      if (!running || disposed) return;
      raf = requestAnimationFrame(loop);
      var dt = Math.min(clock.getDelta(), .05);
      var t = clock.elapsedTime;
      if (!probeDone){
        if (probeSkip > 0){ probeSkip--; }
        else {
          probeFrames++; probeTime += dt;
          if (probeFrames >= PROBE_SAMPLE){
            probeDone = true;
            var fps = probeFrames / probeTime;
            if (fps < MIN_FPS){ teardown(); return; }
            promote();
          }
        }
      }
      var breathe = 1 + .07 * Math.sin(t * (Math.PI*2/6.5));
      for (var i=0;i<orbSprites.length;i++){
        var sp = orbSprites[i];
        sp.scale.set(sp.userData.base*breathe, sp.userData.base*breathe, 1);
      }
      [embersA, embersB].forEach(function(sys){
        var posAttr = sys.geometry.getAttribute("position");
        var arr = posAttr.array, data = sys.userData.data;
        for (var i=0;i<sys.userData.count;i++){
          var d = data[i];
          d.sway += d.swaySpeed*dt;
          arr[i*3+1] += d.v*dt;
          arr[i*3]   = d.baseX + Math.sin(d.sway)*.8;
          if (arr[i*3+1] > 13){
            arr[i*3+1] = -9;
            d.baseX = (Math.random()*2-1)*15;
            arr[i*3] = d.baseX;
          }
        }
        posAttr.needsUpdate = true;
      });
      camera.position.x = Math.sin(t*.05)*.55;
      camera.position.y = 2 + Math.cos(t*.037)*.35;
      camera.lookAt(0, 4.2, -6);
      starsNear.material.opacity = .3 + .08*Math.sin(t*.7);
      starsFar.material.opacity  = .22 + .05*Math.sin(t*.53 + 1.7);
      renderer.render(scene, camera);
    }
    loop();
  }
})();

(function(){
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var box = document.getElementById("authbox");
  var screen = document.getElementById("authscreen");
  if (!box || !screen) return;
  screen.addEventListener("pointermove", function(e){
    if (screen.hidden) return;
    var rect = box.getBoundingClientRect();
    var dx = (e.clientX - rect.left - rect.width/2) / rect.width;
    var dy = (e.clientY - rect.top - rect.height/2) / rect.height;
    box.style.transform = "rotateY(" + (dx*5) + "deg) rotateX(" + (dy*-5) + "deg)";
  }, { passive:true });
  screen.addEventListener("pointerleave", function(){ box.style.transform = ""; }, { passive:true });
})();
