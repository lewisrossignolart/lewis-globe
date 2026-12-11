/* Buyer Photo Globe. Data: data/pins.json. Library: globe.gl (MIT), loaded on demand. */
(function(){
  var qs=new URLSearchParams(location.search);
  if(qs.get('embed')==='1'||document.documentElement.classList.contains('embed')){document.documentElement.classList.add('embed');var ab=document.getElementById('addBtn');ab.href='submit.html?embed=1';ab.target='_self'}
  var $=function(id){return document.getElementById(id)};
  var INK='#0D0B0B', ACCENT='#C1110C', LAND='#6A6359';
  if(window.INLINE&&window.INLINE['submit.html']){var a=document.getElementById('addBtn');a.href=URL.createObjectURL(new Blob([window.INLINE['submit.html']],{type:'text/html'}))}
  var esc=function(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var cities=[], active=null, idx=0, globe=null, idleTimer=null;

  function getJSON(u){return (window.INLINE&&window.INLINE[u])?Promise.resolve(window.INLINE[u]):fetch(u).then(function(r){return r.json()})}
  function loadScript(src){if(window.Globe)return Promise.resolve();return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
  function webgl(){try{var c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}

  getJSON('data/pins.json').then(function(d){
    var pins=d.pins||[];
    if(pins.some(function(p){return p.example})) $('exampleBanner').hidden=false;
    // group photos by city
    var map={};
    pins.forEach(function(p){
      var k=p.city+'|'+p.country;
      (map[k]=map[k]||{key:k,city:p.city,region:p.region,country:p.country,lat:p.lat,lng:p.lng,photos:[]}).photos.push(p);
    });
    cities=Object.keys(map).map(function(k){return map[k]});
    var nCountries=new Set(cities.map(function(c){return c.country})).size;
    $('counter').innerHTML="Lewis's art lives in <b>"+cities.length+"</b> cities across <b>"+nCountries+"</b> countries";
    buildChips();
    initGlobe();
  }).catch(function(){ $('loading').textContent='Could not load the photos.'; });

  function buildChips(){
    var nav=$('cities');
    cities.forEach(function(c){
      var b=document.createElement('button');b.type='button';b.textContent=c.city;b.dataset.key=c.key;
      b.onclick=function(){select(c,true)};nav.appendChild(b);
    });
  }

  function initGlobe(){
    if(!webgl()){ $('globeWrap').style.display='none'; return; }
    var small=window.matchMedia('(max-width:820px)').matches;
    Promise.all([loadScript('vendor/globe.gl.min.js'),getJSON('data/countries.geojson')]).then(function(r){
      var land=r[1].features;
      var el=$('globe');
      globe=Globe()(el)
        .backgroundColor('rgba(0,0,0,0)')
        .showGlobe(true).showAtmosphere(false)
        .hexPolygonsData(land).hexPolygonResolution(3).hexPolygonMargin(0.35)
        .hexPolygonColor(function(){return LAND})
        .pointsData(cities).pointLat('lat').pointLng('lng').pointAltitude(0.07).pointRadius(small?1.0:0.7)
        .pointColor(function(c){return c===active?INK:ACCENT}).pointResolution(10)
        .pointLabel(function(c){return '<div class="tip">'+esc(c.city)+'</div>'})
        .onPointClick(function(c){select(c,true)})
        .ringsData([]).ringColor(function(){return function(t){return 'rgba(193,17,12,'+(1-t)+')'}})
        .ringMaxRadius(4).ringPropagationSpeed(2).ringRepeatPeriod(1100);
      // The sphere itself is invisible (writes depth only) so the page's paper shows through; it just hides the far side of the land dots.
      var m=globe.globeMaterial(); m.colorWrite=false; m.needsUpdate=true;
      var rd=globe.renderer(); rd.setPixelRatio(Math.min(window.devicePixelRatio||1,small?1.5:2));
      var ctl=globe.controls(); ctl.enableZoom=false; ctl.enablePan=false;
      ctl.autoRotate=!window.matchMedia('(prefers-reduced-motion:reduce)').matches; ctl.autoRotateSpeed=0.45;
      ctl.addEventListener('change',limb);
      ctl.addEventListener('start',function(){ctl.autoRotate=false;clearTimeout(idleTimer);$('dragHint').classList.add('gone')});
      ctl.addEventListener('end',function(){resumeLater()});
      globe.pointOfView({lat:30,lng:-40,altitude:small?3.0:2.3});
      fit(); limb();
      new ResizeObserver(fit).observe($('globeWrap'));
      $('loading').classList.add('done');
      // pause when off-screen
      if('IntersectionObserver' in window) new IntersectionObserver(function(es){
        es[0].isIntersecting?globe.resumeAnimation():globe.pauseAnimation();
      }).observe($('globeWrap'));
    }).catch(function(){ $('loading').textContent='The globe could not load. Pick a city below instead.'; });
  }
  function fit(){var w=$('globeWrap');globe&&globe.width(w.clientWidth).height(w.clientHeight);limb()}
  // Hand-drawn ink outline around the globe (two slightly wobbly loops), sized to match the 3D sphere's edge on screen.
  function loop(ph,off,start){var d='',n=140,tot=Math.PI*2+0.22;for(var i=0;i<=n;i++){var t=start+tot*i/n,r=100+off+0.9*Math.sin(3*t+ph)+0.7*Math.sin(7*t+2*ph)+0.4*Math.sin(13*t+ph);d+=(i?'L':'M')+(r*Math.cos(t)).toFixed(2)+' '+(r*Math.sin(t)).toFixed(2)}return d}
  var limbDrawn=false;
  function limb(){
    var s=$('limb'); if(!s||!globe) return;
    if(!limbDrawn){$('limbA').setAttribute('d',loop(0.6,0,-1.2));$('limbB').setAttribute('d',loop(2.4,0.7,1.7));limbDrawn=true}
    var cam=globe.camera(), h=globe.height(), dist=cam.position.length(); if(!h||dist<=100) return;
    var rpx=(h/2)*Math.tan(Math.asin(100/dist))/Math.tan(cam.fov*Math.PI/360), size=rpx*2.2;
    s.style.width=s.style.height=size+'px'; s.style.margin=(-size/2)+'px 0 0 '+(-size/2)+'px'; s.style.visibility='visible';
  }
  function resumeLater(){clearTimeout(idleTimer);idleTimer=setTimeout(function(){
    if(globe&&!active&&!window.matchMedia('(prefers-reduced-motion:reduce)').matches) globe.controls().autoRotate=true},4000)}

  function select(c,fly){
    active=c; idx=0;
    document.querySelectorAll('.cities button').forEach(function(b){b.classList.toggle('on',b.dataset.key===c.key)});
    if(globe){
      globe.controls().autoRotate=false; clearTimeout(idleTimer);
      $('dragHint').classList.add('gone');
      globe.pointColor(globe.pointColor()); // refresh colours
      globe.ringsData([c]).ringLat('lat').ringLng('lng');
      if(fly) globe.pointOfView({lat:c.lat,lng:c.lng,altitude:window.matchMedia('(max-width:820px)').matches?2.4:1.9},900);
    }
    show();
    if(window.matchMedia('(max-width:820px)').matches) $('panel').scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  function show(){
    var c=active,p=c.photos[idx];
    $('empty').hidden=true;$('card').hidden=false;
    var img=$('photo'); img.src=p.photo; img.alt=(p.example?'Example placeholder: ':'')+'Art in a home in '+c.city;
    $('exTag').hidden=!p.example;
    $('place').textContent=[c.city,c.region,c.country].filter(Boolean).join(', ');
    $('caption').textContent=p.caption||'';
    $('by').textContent=[p.display_name,p.print_title].filter(Boolean).join(' - ');
    var multi=c.photos.length>1; $('pager').hidden=!multi;
    if(multi) $('pageNum').textContent=(idx+1)+' of '+c.photos.length;
    var card=$('card'); card.style.animation='none'; void card.offsetWidth; card.style.animation='';
  }
  $('prev').onclick=function(){idx=(idx-1+active.photos.length)%active.photos.length;show()};
  $('next').onclick=function(){idx=(idx+1)%active.photos.length;show()};
})();
