(()=>{
const host=document.querySelector('hn-catalogue')
if(!host||host.shadowRoot)return
const panel=host.attachShadow({mode:'open'})
panel.append(host.querySelector('#view').content.cloneNode(true))
const $=s=>panel.querySelector(s)
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d').replace(/[^a-z0-9]/g,'')
const fmt=n=>n.toLocaleString('vi-VN')
const size=12
const names={volts:'Điện áp',torque:'Mô-men siết tối đa',joules:'Năng lượng va đập',vendor:'Thương hiệu',diameter:'Kích thước ren',length:'Chiều dài',material:'Vật liệu / bề mặt',standard:'Tiêu chuẩn'}
const band=(n,a,b,u)=>n<a?'Dưới '+a+' '+u:n<=b?a+'–'+b+' '+u:'Trên '+b+' '+u
function value(p,v,k){
 const x=p[k]??v[k]
 if(x==null)return ''
 if(k==='torque')return band(x,100,500,'N·m')
 if(k==='joules')return band(x,2,5,'J')
 return x
}
const key=host.dataset.key,isPin=key==='may-pin'
const keys=isPin?['volts','torque','joules','vendor']:['diameter','length','material','standard']
let selected,page
const rows=[]
const known=new Set()
const progress=$('#progress')
function readRows(fragment,number){
 const block=fragment.querySelector('[data-page]')
 if(!block||Number(block.dataset.page)!==number)throw Error('Page mismatch')
 const batch=[]
 for(const element of block.children){
  const p=element.dataset
  if(known.has(p.id))throw Error('Repeated record')
  const variants=Array.from(element.children,node=>{
   const v=node.dataset
   const item={id:v.id,sku:v.sku,option:v.title,available:v.available!=='false'}
   if(p.metric==='yes'&&v.a&&v.b){
    item.diameter=v.a
    item.length=v.b+' mm'
    item.option=item.diameter+' × '+item.length
   }
   return item
  })
  if(variants.length)batch.push({id:p.id,title:p.name,handle:p.handle,vendor:p.brand,image:p.image,variants,...window.hnFacets?.[p.id]})
 }
 for(const p of batch){known.add(p.id);rows.push(p)}
 return block.dataset
}
function init(){
 $('#banner').innerHTML='<div class="cover"><img alt="" src="'+esc(host.dataset.cover)+'"><div><small>HÙNG NHI</small><h1>'+esc(host.dataset.label)+'</h1><p>Tìm sản phẩm theo tên hoặc mã hàng</p></div></div>'
 $('#scope').textContent=isPin?'Chỉ lọc theo thông số đã ghi rõ.':'Các tiêu chí kích thước phải khớp trên cùng một quy cách.'

 $('#filters').innerHTML=keys.map(k=>{
  const options=new Set()
  for(const p of rows)for(const v of p.variants){const x=value(p,v,k);if(x)options.add(x)}
  const score=x=>x.startsWith('Dưới')?-1:x.startsWith('Trên')?1e5:parseFloat(x.replace(/^M/,''))
  const sorted=Array.from(options).sort((a,b)=>score(a)-score(b)||a.localeCompare(b,'vi',{numeric:true}))
  return '<details open><summary>'+names[k]+'</summary><div class="options">'+sorted.map(x=>'<label><input type="checkbox" data-key="'+k+'" value="'+esc(x)+'">'+esc(x)+'<span></span></label>').join('')+'</div></details>'
 }).join('')
 $('#sort').value='default'
 reset()
}
function reset(){
 selected=Object.fromEntries(keys.map(k=>[k,new Set()]))
 $('#query').value=''
 update()
}
function update(keep=false){
 if(!keep)page=1
 const q=norm($('#query').value)
 const counts=Object.fromEntries(keys.map(k=>[k,new Map()]))
 const matches=[]
 for(const p of rows){
  const byTitle=norm(p.title).includes(q)
  const counted=Object.fromEntries(keys.map(k=>[k,new Set()]))
  const found=[]
  for(const v of p.variants){
   if(!byTitle&&!norm(v.sku).includes(q))continue
   const failed=keys.filter(k=>selected[k].size&&!selected[k].has(value(p,v,k)))
   if(!failed.length)found.push(v)
   // Count each parent once. Other facets must match this very same variant.
   if(failed.length<2)for(const k of failed.length?failed:keys)counted[k].add(value(p,v,k))
  }
  for(const k of keys)for(const x of counted[k])counts[k].set(x,1+(counts[k].get(x)||0))
  if(found.length)matches.push({p,found})
 }
 const sort=$('#sort').value
 if(sort!=='default')matches.sort((a,b)=>a.p.title.localeCompare(b.p.title,'vi',{numeric:true})*(sort==='asc'?1:-1))
 const active=[]
 for(const el of panel.querySelectorAll('#filters input')){
  const k=el.dataset.key,n=counts[k].get(el.value)||0
  el.checked=selected[k].has(el.value)
  el.disabled=!n&&!el.checked
  el.nextElementSibling.textContent=fmt(n)
  if(el.checked)active.push('<button data-key="'+k+'" value="'+esc(el.value)+'" aria-label="Bỏ lọc '+esc(el.value)+'">'+esc(el.value)+' ×</button>')
 }
 $('#selected').innerHTML=active.join('')
 $('#reset').disabled=!active.length&&!$('#query').value
 $('#count').textContent=fmt(matches.length)+' sản phẩm'+(isPin?'':' · '+fmt(matches.reduce((n,a)=>n+a.found.length,0))+' biến thể')
 $('#inGroup').textContent=isPin?' trong nhóm '+host.dataset.label:' trong nhóm '+host.dataset.label
 $('#filterToggle span').textContent='Bộ lọc'+(active.length?' ('+active.length+')':'')
 $('#showResults').textContent='Xem '+fmt(matches.length)+' sản phẩm'
 visible=matches.slice((page-1)*size,page*size)
 $('#results').innerHTML=visible.map(card).join('')||'<p class="empty">Không có sản phẩm phù hợp. <button id="clearEmpty">Xóa bộ lọc và tìm lại</button></p>'
 const pages=Math.ceil(matches.length/size)
 $('.pager').hidden=pages<2
 $('#page').textContent=page+' / '+pages
 $('#next').disabled=page>=pages
 $('#prev').disabled=page===1
}
$('#filters').onchange=({target:t})=>{selected[t.dataset.key][t.checked?'add':'delete'](t.value);update()}
$('#selected').onclick=({target:t})=>{if(t.dataset.key){selected[t.dataset.key].delete(t.value);update()}}
$('#query').oninput=$('#sort').onchange=()=>update()
$('#reset').onclick=reset
let visible=[]
function card({p,found},index){
 const specs=isPin?[p.volts,p.torque&&fmt(p.torque)+' N·m',p.joules&&fmt(p.joules)+' J']:[p.material,p.standard]
 const options=isPin&&found.length===1?'':'<select class="variant" aria-label="Quy cách">'+found.map(v=>'<option>'+esc(v.option||v.sku)+'</option>').join('')+'</select>'
 return `<article class="card" data-index="${index}">
  <a class="product" target="_blank" rel="noopener" href="https://hungnhi.com/products/${encodeURIComponent(p.handle)}">
   <img src="${esc(p.image)}" alt=""><strong>${esc(p.title)}</strong>
  </a>
  <div class="info">
   <div class="tags">${specs.filter(Boolean).map(x=>'<span class="spec">'+esc(x)+'</span>').join('')}</div>
   ${options}
   <div class="meta"><b>${esc(p.vendor)}</b><span class="sku">${esc(found[0].sku)}</span></div>
   <div class="actions">
    <div class="qty"><button data-step="-1" aria-label="Giảm số lượng">−</button>
    <input type="number" min="1" value="1" step="1" aria-label="Số lượng" inputmode="numeric">
    <button data-step="1" aria-label="Tăng số lượng">+</button></div>
    <button class="primary" ${found[0].available?"":"disabled"}>${found[0].available?"Thêm vào báo giá":"Tạm hết hàng"}</button>
   </div>
  </div>
 </article>`
}
function quantity(input,delta=0){
 const n=input.valueAsNumber
 input.value=Math.min(9999,Math.max(1,(Number.isSafeInteger(n)?n:1)+delta))
 return input.value
}
function choice(el){
 const {p,found}=visible[el.dataset.index]
 return {p,v:found[el.querySelector('.variant')?.selectedIndex??0]}
}
$('#results').onchange=({target:t})=>{
 if(t.matches('.qty input'))quantity(t)
 if(t.matches('.variant')){
  const el=t.closest('.card')
  const {v}=choice(el)
  el.querySelector('.sku').textContent=v.sku
  el.querySelector('.primary').disabled=!v.available
  el.querySelector('.primary').textContent=v.available?'Thêm vào báo giá':'Tạm hết hàng'
 }
}
$('#results').onclick=async({target:t})=>{
 if(t.id==='clearEmpty'){reset();return}
 const el=t.closest('.card')
 if(!el||!t.matches('button'))return
 const qty=quantity(el.querySelector('.qty input'),Number(t.dataset.step||0))
 if(!t.matches('.primary'))return
 const {p,v}=choice(el)
 if(!v.available||!v.id||!window.HNQ?.add)return
 t.disabled=true
 try{
  await window.HNQ.add(v.id,Number(qty))
  window.HNQ.toast('Đã thêm '+qty+' × '+esc(p.title)+' vào báo giá.')
  el.querySelector('.qty input').value=1
 }catch(error){
  window.HNQ.toast(esc(error.message||'Chưa thêm được sản phẩm.'),true)
 }finally{t.disabled=false}
}

const drawer=$('#drawer')
$('#filterToggle').onclick=()=>{
 drawer.prepend($('aside'))
 drawer.showModal()
 $('#closeFilters').focus()
}
$('#closeFilters').onclick=$('#showResults').onclick=()=>drawer.close()
drawer.onclose=()=>$('#catalogue').after($('aside'))
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()}
matchMedia('(max-width:850px)').onchange=e=>{if(!e.matches)drawer.close()}
$('#find').onclick=()=>{update();$('.tools').scrollIntoView({block:'start'})}
$('#query').onkeydown=e=>{if(e.key==='Enter')$('#find').click()}
for(const [id,delta] of [['#prev',-1],['#next',1]])$(id).onclick=()=>{page+=delta;update(true);$('.tools').scrollIntoView()}
async function loadProducts(){
 try{
  const meta=readRows(host.querySelector('#rows').content,1)
  init()
  if(+meta.pages<=1)return
  progress.hidden=false
  const inputs=['#query','#sort','#find','#filterToggle','#filters'].map($)
  inputs.forEach(el=>el.inert=true)
  $('.pager').hidden=true
  try{
   for(let n=2;n<=Number(meta.pages);n++){
    progress.textContent='Đang tải bộ lọc · '+fmt(rows.length)+' / '+fmt(+meta.count)+' sản phẩm'
    const url=new URL(host.dataset.url,location.origin)
    if(url.origin!==location.origin)throw Error('Invalid collection')
    url.search=new URLSearchParams({view:'hncatalog',page:n})
    const res=await fetch(url,{credentials:'same-origin',signal:AbortSignal.timeout(15000)})
    if(!res.ok)throw Error('Page unavailable')
    const fragment=document.createElement('template')
    fragment.innerHTML=await res.text()
    readRows(fragment.content,n)
   }
   if(rows.length!==+meta.count)throw Error('Collection changed')
   progress.hidden=true
  }finally{
   inputs.forEach(el=>el.inert=false)
   init()
  }
 }catch{
  progress.hidden=false
  progress.innerHTML='Chưa tải đủ dữ liệu. Bộ lọc chỉ áp dụng cho sản phẩm đã tải. <button>Tải lại</button>'
  progress.querySelector('button').onclick=()=>location.reload()
 }
}
loadProducts()


})()