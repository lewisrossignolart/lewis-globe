/* Buyer Photo Globe (DRAFT). Data: data/pins.json. Library: globe.gl (MIT), loaded on demand. */
(function(){
  var qs=new URLSearchParams(location.search);
  if(qs.get('embed')==='1'){document.body.classList.add('embed');var ab=document.getElementById('addBtn');ab.href='submit.html?embed=1';ab.target='_self'}
  var $=function(id){return document.getElementById(id)};
  var INK='#211d1a', ACCENT='#c4452c';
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
        .showGlobe(true).showAtmosphere(true).atmosphereColor('#d9c9a8').atmosphereAltitude(0.12)
        .hexPolygonsData(land).hexPolygonResolution(3).hexPolygonMargin(0.35)
        .hexPolygonColor(function(){return '#8c7e66'})
        .pointsData(cities).pointLat('lat').pointLng('lng').pointAltitude(0.07).pointRadius(small?1.0:0.7)
        .pointColor(function(c){return c===active?INK:ACCENT}).pointResolution(10)
        .pointLabel(function(c){return '<div style="font:13px system-ui;padding:3px 8px;background:#211d1a;color:#fff;border-radius:6px">'+esc(c.city)+'</div>'})
        .onPointClick(function(c){select(c,true)})
        .ringsData([]).ringColor(function(){return function(t){return 'rgba(196,69,44,'+(1-t)+')'}})
        .ringMaxRadius(4).ringPropagationSpeed(2).ringRepeatPeriod(1100);
      var m=globe.globeMaterial(); m.color.set('#efe6d3'); m.emissive.set('#d8cbb0'); m.emissiveIntensity=0.55; m.shininess=0;
      var rd=globe.renderer(); rd.setPixelRatio(Math.min(window.devicePixelRatio||1,small?1.5:2));
      var ctl=globe.controls(); ctl.enableZoom=false; ctl.enablePan=false;
      ctl.autoRotate=!window.matchMedia('(prefers-reduced-motion:reduce)').matches; ctl.autoRotateSpeed=0.45;
      ctl.addEventListener('start',function(){ctl.autoRotate=false;clearTimeout(idleTimer);$('dragHint').classList.add('gone')});
      ctl.addEventListener('end',function(){resumeLater()});
      globe.pointOfView({lat:30,lng:-40,altitude:small?3.0:2.3});
      fit();
      new ResizeObserver(fit).observe($('globeWrap'));
      $('loading').classList.add('done');
      // pause when off-screen
      if('IntersectionObserver' in window) new IntersectionObserver(function(es){
        es[0].isIntersecting?globe.resumeAnimation():globe.pauseAnimation();
      }).observe($('globeWrap'));
    }).catch(function(){ $('loading').textContent='The globe could not load. Pick a city below instead.'; });
  }
  function fit(){var w=$('globeWrap');globe&&globe.width(w.clientWidth).height(w.clientHeight)}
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
    $('by').textContent=[p.display_name,p.print_title].filter(Boolean).join(' · ');
    var multi=c.photos.length>1; $('pager').hidden=!multi;
    if(multi) $('pageNum').textContent=(idx+1)+' of '+c.photos.length;
    var card=$('card'); card.style.animation='none'; void card.offsetWidth; card.style.animation='';
  }
  $('prev').onclick=function(){idx=(idx-1+active.photos.length)%active.photos.length;show()};
  $('next').onclick=function(){idx=(idx+1)%active.photos.length;show()};
})();
