/* Hub Central Journey v1. Consent must be granted by the site's consent manager. */
(function () {
  'use strict';
  var settings = null, visitor = '', session = '', expires = 0, source = {}, paused = false;
  var cookieName = 'hc_journey_visitor';
  function uuid() { return crypto.randomUUID(); }
  function query() {
    var p = new URLSearchParams(location.search);
    return {source:p.get('utm_source')||'direct',medium:p.get('utm_medium')||'',campaign:p.get('utm_campaign')||'',content:p.get('utm_content')||'',term:p.get('utm_term')||'',publicationId:p.get('utm_content')||''};
  }
  function send(kind, extra) {
    if (!settings || !settings.consent || paused) return;
    if (Date.now() > expires) { session=uuid(); expires=Date.now()+30*60000;if(kind!=='session_started')send('session_started'); }
    expires=Date.now()+30*60000;
    try { sessionStorage.setItem('hc_journey_session',JSON.stringify({id:session,expires:expires})); } catch (_) { /* Session stays in memory. */ }
    var payload=Object.assign({id:uuid(),siteId:settings.siteId,visitorId:visitor,sessionId:session,consent:true,occurredAt:Date.now(),kind:kind,productId:settings.productId||'',path:location.pathname,referrer:document.referrer},source,extra||{});
    fetch(settings.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true,credentials:'omit'}).then(function(reply){
      if(reply.status===429){paused=true;setTimeout(function(){paused=false;},Math.max(60,Number(reply.headers.get('Retry-After'))||3600)*1000);}
    }).catch(function(){ /* Navigation stays available if analytics is offline. */ });
  }
  function init(options) {
    if (!options || options.consent !== true) return;
    var endpoint=new URL(options.endpoint);
    if(endpoint.protocol!=='https:' && endpoint.hostname!=='localhost' && endpoint.hostname!=='127.0.0.1')throw new Error('Use an HTTPS analytics endpoint.');
    settings=Object.assign({},options,{endpoint:endpoint.href});
    var saved='';
    try { saved=decodeURIComponent((document.cookie.split('; ').find(function(row){return row.indexOf(cookieName+'=')===0;})||'').split('=')[1]||''); } catch (_) {}
    visitor=/^[a-zA-Z0-9-]{1,160}$/.test(saved)?saved:uuid();
    document.cookie=cookieName+'='+encodeURIComponent(visitor)+'; Max-Age=2592000; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
    try { var previous=JSON.parse(sessionStorage.getItem('hc_journey_session')||'null');if(previous&&previous.expires>Date.now()){session=previous.id;expires=previous.expires;} } catch (_) {}
    if(!session){session=uuid();expires=Date.now()+30*60000;}
    source=query();
    // Opt-in, stable assignment on the same browser. No storage before consent.
    var pair=options.experiment;
    if(Array.isArray(pair)&&pair.length===2&&pair[0]!==pair[1]&&pair.every(function(id){
      return typeof id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(id);
    })){
      var seed=pair.join(':')+':'+visitor, hash=2166136261;
      for(var i=0;i<seed.length;i++)hash=Math.imul(hash^seed.charCodeAt(i),16777619);
      var index=hash>>>31;
      source.content=source.publicationId=pair[index];
      document.documentElement.dataset.hubVariant=index?'b':'a';
    }else delete document.documentElement.dataset.hubVariant;
    send('session_started');send('page_view');
    if(options.productId)send('product_view');
  }
  document.addEventListener('click',function(event){
    if(!settings||!settings.consent)return;
    var anchor=event.target.closest&&event.target.closest('a[href]');if(!anchor)return;
    var url;try{url=new URL(anchor.href);}catch(_){return;}
    if(url.origin===new URL(settings.endpoint).origin && /\/(checkout|pay)(\/|$)/.test(url.pathname)) {
      url.searchParams.set('hc_vid',visitor);url.searchParams.set('hc_sid',session);url.searchParams.set('hc_site',settings.siteId);url.searchParams.set('hc_consent','1');
      Object.keys(source).forEach(function(key){if(['source','medium','campaign','content','term'].includes(key)&&source[key]&&source[key]!=='direct')url.searchParams.set('utm_'+key,source[key]);});anchor.href=url.href;
      send('checkout_started');
    }
    if(anchor.hasAttribute('data-hub-track'))send(anchor.getAttribute('data-hub-track')||'link_click');
  });
  window.HubJourney={init:init,track:function(kind,extra){send(kind,extra);},revoke:function(){delete document.documentElement.dataset.hubVariant;settings=null;session='';visitor='';document.cookie=cookieName+'=; Max-Age=0; Path=/; SameSite=Lax';try{sessionStorage.removeItem('hc_journey_session');}catch(_){}},version:1};
})();
