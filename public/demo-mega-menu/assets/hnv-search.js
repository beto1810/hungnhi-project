/* Product search shares the existing catalog UI and its title/SKU search logic. */
(function(){
'use strict';
var params=new URLSearchParams(location.search);
if(location.pathname==='/search'){
 var type=params.get('type'),query=(params.get('q')||'').trim();
 if((!type||type==='product')&&!params.has('view')&&!/^filter=/i.test(query)){
  var vendors={TOTAL:'total',WADFOW:'wadfow',ASAKI:'asaki',DCA:'dca-1',BOSCH:'bosch',MAKITA:'makita'};
  var vendor=query.match(/^vendor:\s*(.+)$/i);
  if(vendor&&vendors[vendor[1].toUpperCase()]){location.replace('/collections/'+vendors[vendor[1].toUpperCase()]);return;}
  var target=new URLSearchParams();target.set('focus','search');if(query)target.set('q',query);
  ['vendor','color','size','price','sort'].forEach(function(key){params.getAll(key).forEach(function(value){target.append(key,value);});});
  location.replace('/collections/all?'+target.toString());return;
 }
}
if(params.get('focus')==='search'){
 var input=document.querySelector('[data-hnq-search] input[name="q"]');
 if(input){if(params.has('q')&&!input.value)input.value=params.get('q');input.focus({preventScroll:true});input.closest('form').scrollIntoView({block:'center',behavior:'auto'});}
}
})();
