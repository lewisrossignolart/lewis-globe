/* Photo form. The photo is re-encoded in the browser (drops EXIF/GPS, shrinks it). The Worker checks and scrubs it again. */
(function(){
  var CFG=window.GLOBE_CONFIG||{}, $=function(id){return document.getElementById(id)};
  var qs=new URLSearchParams(location.search), embed=qs.get('embed')==='1';
  if(embed){document.body.classList.add('embed');$('back').href='index.html?embed=1'}
  // Hide the globe link while the globe is not live. config HIDE_GLOBE_LINKS: true hides it; ?hideGlobe=1 forces hide, ?hideGlobe=0 forces show.
  var hg=qs.get('hideGlobe'), hideGlobe=hg==='1'?true:hg==='0'?false:CFG.HIDE_GLOBE_LINKS===true;
  if(hideGlobe&&$('back')){$('back').hidden=true;$('back').style.display='none'}
  var demo=!CFG.WORKER_URL; if(demo) $('demoBanner').hidden=false;
  var blob=null, MAX_IN=8*1024*1024, MAX_EDGE=1600;

  // Cloudflare Turnstile (spam check). Only loaded when a site key is set.
  if(CFG.TURNSTILE_SITEKEY){
    $('ts').setAttribute('data-sitekey',CFG.TURNSTILE_SITEKEY);
    var s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js';s.async=true;s.defer=true;document.head.appendChild(s);
  } else $('ts').hidden=true;

  function err(m){$('err').textContent=m||''}
  function toBlob(c,q){return new Promise(function(r){c.toBlob(r,'image/jpeg',q)})}

  $('photo').addEventListener('change',async function(){
    blob=null; err(''); $('pv').style.display='none';
    var f=this.files[0]; if(!f) return;
    if(f.size>MAX_IN){err('That photo is over 8 MB. Please pick a smaller one.');this.value='';return}
    try{
      var bmp=await createImageBitmap(f,{imageOrientation:'from-image'});
      var k=Math.min(1,MAX_EDGE/Math.max(bmp.width,bmp.height));
      var c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
      var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
      var b=await toBlob(c,0.85); if(b&&b.size>2.8*1024*1024) b=await toBlob(c,0.7);
      if(!b||b.size>2.9*1024*1024) throw new Error('big');
      if(c.width<300||c.height<300){err('That photo is a bit small. Please use one at least 300 pixels wide.');this.value='';return}
      blob=b; $('pv').src=URL.createObjectURL(b); $('pv').style.display='block';
    }catch(e){
      err('We could not open that photo here. If it is an iPhone HEIC photo, try choosing it again from Photos on your phone, where it converts automatically, or save it as JPG first.');
      this.value='';
    }
  });

  $('f').addEventListener('submit',async function(e){
    e.preventDefault(); err('');
    if(!blob) return err('Please add a photo.');
    if(!$('city').value.trim()||!$('country').value.trim()) return err('Please tell us your city and country.');
    if(/\d/.test($('city').value)) return err('Please give just the city name, not a street address.');
    if(!$('consent').checked) return err('Please tick the consent box.');
    var btn=$('send'); btn.disabled=true; btn.textContent='Sending…';
    try{
      if(demo){ await new Promise(function(r){setTimeout(r,600)}); $('okmsg').textContent='This is only a demo, so nothing was sent. In the live version, Lewis would get your photo to approve.'; }
      else{
        var fd=new FormData(this);                 // includes name, caption, city, country, email, honeypot, Turnstile token
        fd.set('consent','yes'); fd.set('photo',blob,'photo.jpg');
        var r=await fetch(CFG.WORKER_URL.replace(/\/$/,'')+'/api/submit',{method:'POST',body:fd});
        var j=await r.json().catch(function(){return{}});
        if(!r.ok||!j.ok) throw new Error(j.error||'Something went wrong. Please try again.');
      }
      this.style.display='none'; $('ok').style.display='block'; window.scrollTo(0,0);
    }catch(ex){ err(ex.message); btn.disabled=false; btn.textContent='Send my photo'; if(window.turnstile) try{turnstile.reset()}catch(_){} }
  });
})();
