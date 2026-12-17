(function(){
'use strict';
var dialog=document.getElementById('hn-zalo-dialog');
if(!dialog||!dialog.showModal)return;
function isZaloLink(link){if(!link)return false;try{return new URL(link.href,location.href).hostname==='zalo.me';}catch(e){return false;}}
Array.from(document.querySelectorAll('a[href]')).forEach(function(link){if(isZaloLink(link))link.setAttribute('aria-haspopup','dialog');});
document.addEventListener('click',function(event){var link=event.target.closest('a[href]');if(!isZaloLink(link))return;event.preventDefault();dialog.showModal();});
dialog.querySelector('.hn-zalo-dialog__close').addEventListener('click',function(){dialog.close();});
dialog.addEventListener('click',function(event){if(event.target===dialog){var r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
})();
