(function(){
'use strict';
var core=window.HNVContact;
if(!core)return;
function token(){
  var src=(window.shop&&window.shop.recaptcha_url)||'';
  if(!/render=/.test(src)){var script=Array.from(document.querySelectorAll('script[src*="recaptcha"]')).find(function(s){return /render=/.test(s.src);});src=script?script.src:'';}
  var m=src.match(/[?&]render=([^&]+)/),key=m&&m[1]!=='explicit'?decodeURIComponent(m[1]):'';
  if(!key||!window.grecaptcha||typeof window.grecaptcha.execute!=='function')return Promise.resolve('');
  return new Promise(function(resolve){var done=false,timer=setTimeout(function(){finish('');},8000);function finish(value){if(done)return;done=true;clearTimeout(timer);resolve(value||'');}try{window.grecaptcha.ready(function(){window.grecaptcha.execute(key,{action:'submit'}).then(finish,function(){finish('');});});}catch(e){finish('');}});
}
Array.from(document.querySelectorAll('.consultation-form form')).forEach(function(form){
  var status=form.querySelector('[data-hnv-form-status]'),button=form.querySelector('[type="submit"]');
  var field=function(name){return form.querySelector('[name="'+name+'"]');};
  var announce=function(message,error){if(status){status.textContent=message;status.setAttribute('role',error?'alert':'status');}};
  if(form.querySelector('[data-hnv-contact-posted]')){if(button)button.disabled=true;return;}
  form.noValidate=true;
  document.addEventListener('submit',function(event){
    if(event.target!==form)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(form.dataset.submitting==='true')return;
    var fields={name:field('contact[name]').value,email:field('contact[email]').value,phone:field('contact[phone]').value,company:field('hnv_company').value,message:field('contact[body]').value};
    var error=core.validate(fields);if(error){announce(error,true);return;}
    if(document.body.dataset.hnvPreview==='true'||document.body.dataset.hnvForms!=='true'){announce('Bản review: thông tin chưa được gửi. Liên hệ hungnhi0306@gmail.com để được hỗ trợ.',false);return;}
    var action=new URL(form.getAttribute('action')||'/contact',location.origin);
    if(action.origin!==location.origin){announce('Chưa gửi được yêu cầu: địa chỉ tiếp nhận không hợp lệ.',true);return;}
    form.dataset.submitting='true';form.setAttribute('aria-busy','true');if(button){button.disabled=true;button.textContent='Đang gửi yêu cầu…';}announce('Đang gửi yêu cầu, vui lòng chờ…',false);
    var controller=new AbortController(),timer=setTimeout(function(){controller.abort();},45000),success=false;
    token().then(function(value){
      if(controller.signal.aborted)throw new Error('timeout');
      var data=new URLSearchParams(new FormData(form));
      data.delete('hnv_company');
      data.set('contact[body]',core.compose(fields,{code:'HN-TV-'+Date.now(),source:location.origin+location.pathname,time:new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}));
      if(value)data.set('g-recaptcha-response',value);
      return fetch(action.href,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'},body:data.toString(),signal:controller.signal});
    }).then(function(response){return response.text().then(function(html){
      var parsed=new DOMParser().parseFromString(html,'text/html');
      if(!response.ok||!parsed.querySelector('[data-hnv-contact-posted], [data-hnq-posted]'))throw new Error('unconfirmed');
      success=true;announce('Hệ thống đã tiếp nhận yêu cầu tư vấn của bạn.',false);form.reset();
    });}).catch(function(){announce('Chưa xác nhận được yêu cầu đã gửi. Thông tin của bạn vẫn được giữ nguyên; vui lòng kiểm tra trước khi gửi lại hoặc liên hệ hungnhi0306@gmail.com.',true);}).finally(function(){clearTimeout(timer);delete form.dataset.submitting;form.removeAttribute('aria-busy');if(button){button.disabled=success;button.textContent=success?'Đã tiếp nhận yêu cầu':'Gửi yêu cầu tư vấn';}});
  },true);
});
})();
