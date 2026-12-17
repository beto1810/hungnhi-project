(function(){
'use strict';
var $=function(s,r){return(r||document).querySelector(s);}, $$=function(s,r){return Array.from((r||document).querySelectorAll(s));};
var header=$('.site-header'),mobile=$('.mobile-menu'),nav=$('.site-header nav');
var productTrigger=$('.hnv-products-trigger'),productMenu=$('#hnv-product-menu');
function setProductMenu(open,restoreFocus){if(!productTrigger||!productMenu)return;productMenu.hidden=!open;productTrigger.setAttribute('aria-expanded',String(open));if(restoreFocus)productTrigger.focus();}
function closeHeaderNavigation(restoreFocus){setProductMenu(false,false);if(nav)nav.classList.remove('nav-open');if(mobile){mobile.setAttribute('aria-expanded','false');mobile.setAttribute('aria-label','Mở menu');if(restoreFocus)mobile.focus();}}
if(productTrigger&&productMenu)productTrigger.addEventListener('click',function(){setProductMenu(productMenu.hidden,false);});
if(mobile&&nav)mobile.addEventListener('click',function(){var open=mobile.getAttribute('aria-expanded')!=='true';if(!open){closeHeaderNavigation(false);return;}mobile.setAttribute('aria-expanded','true');mobile.setAttribute('aria-label','Đóng menu');nav.classList.add('nav-open');});
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(productMenu&&!productMenu.hidden){setProductMenu(false,true);}else if(nav&&nav.classList.contains('nav-open')){closeHeaderNavigation(true);}});
document.addEventListener('pointerdown',function(e){if(header&&!header.contains(e.target))closeHeaderNavigation(false);});
if(header)header.addEventListener('click',function(e){if(e.target.closest('a'))closeHeaderNavigation(false);});
$$('[data-hnv-scroll]').forEach(function(b){b.addEventListener('click',function(){var el=document.getElementById(b.dataset.hnvScroll);if(el)el.scrollIntoView({behavior:'smooth'});});});
var gallery=$('.hero-gallery');if(gallery){var imgs=$$('.hero-gallery-image',gallery),dots=$$('.hero-gallery-dot',gallery),index=0,timer;
function show(n){index=(n+imgs.length)%imgs.length;gallery.dataset.activeSlide=index;imgs.forEach(function(im,i){im.classList.toggle('is-active',i===index);im.setAttribute('aria-hidden',String(i!==index));});dots.forEach(function(d,i){d.classList.toggle('is-active',i===index);d.setAttribute('aria-current',i===index?'true':'false');});}
function schedule(){clearInterval(timer);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(function(){show(index+1);},3000);}
dots.forEach(function(d,i){d.addEventListener('click',function(){show(i);schedule();});});
var prev=$('[aria-label="Ảnh cửa hàng trước"]',gallery),next=$('[aria-label="Ảnh cửa hàng tiếp theo"]',gallery);
if(prev)prev.addEventListener('click',function(){show(index-1);schedule();});if(next)next.addEventListener('click',function(){show(index+1);schedule();});gallery.addEventListener('mouseenter',function(){clearInterval(timer);});gallery.addEventListener('mouseleave',schedule);schedule();}
var productGallery=$('[data-hnv-gallery]');
if(productGallery){var thumbs=$$('[data-hnv-image]',productGallery),active=0,dialog=$('dialog',productGallery),main=$('#hnv-main-image'),large=$('[data-hnv-large-image]',productGallery);
function imageShow(n){if(!thumbs.length)return;active=(n+thumbs.length)%thumbs.length;var url=thumbs[active].dataset.hnvImage;main.src=url;if(large)large.src=url;thumbs.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===active));b.classList.toggle('is-active',i===active);});$$('[data-hnv-image-count]',productGallery).forEach(function(c){c.textContent=(active+1)+' / '+thumbs.length;});}
thumbs.forEach(function(b,i){b.addEventListener('click',function(){imageShow(i);});});
$$('[data-hnv-prev]',productGallery).forEach(function(b){b.addEventListener('click',function(){imageShow(active-1);});});$$('[data-hnv-next]',productGallery).forEach(function(b){b.addEventListener('click',function(){imageShow(active+1);});});
productGallery.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){e.preventDefault();imageShow(active-1);}if(e.key==='ArrowRight'){e.preventDefault();imageShow(active+1);}});
var expand=$('[data-hnv-expand]',productGallery),close=$('[data-hnv-close]',productGallery);if(expand&&dialog)expand.addEventListener('click',function(){dialog.showModal();});if(close)close.addEventListener('click',function(){dialog.close();});if(dialog)dialog.addEventListener('click',function(e){if(e.target===dialog)dialog.close();});}
var variant=$('[data-hnv-variant]');if(variant)variant.addEventListener('change',function(){var opt=variant.selectedOptions[0];if(!opt)return;var detail=variant.closest('.product-detail-grid');$$('[data-hnq-sku]',detail).concat($$('.detail-breadcrumb [data-hnq-sku]')).forEach(function(el){el.textContent=opt.dataset.sku||'';});$$('[data-hnv-spec-variant]').forEach(function(el){el.hidden=el.dataset.hnvSpecVariant!==variant.value;});});
})();
