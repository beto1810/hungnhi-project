(()=>{
const host=document.querySelector('hn-navigation')
if(!host||host.shadowRoot)return
const panel=host.attachShadow({mode:'open'})
panel.append(host.querySelector('template').content.cloneNode(true))
const qty=host.querySelector('[data-hnq-total-qty]')
const badge=panel.getElementById('cartCount')
function refresh(){badge.textContent=qty.textContent;badge.hidden=!Number(qty.textContent)}
new MutationObserver(refresh).observe(qty,{childList:true,characterData:true,subtree:true})
refresh()
const products=window.hnSearchIndex||[]
const {icons,brands,art,groups}=JSON.parse(host.querySelector('script').textContent)
const routes=window.hnPreview?.routes||{}
const $=s=>panel.querySelector(s)
const menu=$('#menu'), shade=$('#shade'), content=$('#content'), field=$('#query'), toggle=$('#toggle'), mob=$('#toggleMobile')
const small=matchMedia('(max-width:900px)')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ic=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>'
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^a-z0-9]/g,' ').replace(/\s+/g,' ').trim()
const cached=products.map(p=>norm(p.slice(0,3).join(' ')))
const leaves=[
 ['Máy pin',null,groups[0].items.find(c=>c.name==='Máy pin').url],
 ['Máy điện',/^máy (khoan|đục|mài|chà|siết|cưa|phay|bào|cắt) (điện|.*?(dùng điện|chạy điện))/i],
 ['Máy & Dụng cụ khí nén',/^(máy|súng) .*?(dùng hơi|khí nén|đục hơi)/i],
 ['Bộ máy & Combo',/^bộ (.*combo .*máy|.*món bao gồm máy|máy khoan|sản phẩm máy)/i],
 ['Máy nén khí & Bơm hơi',/^máy (nén khí|bơm (hơi|không khí))/i],
 ['Máy phát điện & Động cơ',/^((tổ )?máy ?phát điện|động cơ nổ)/i],
 ['Máy xây dựng',/^máy (đầm|xoa nền|trộn|rung ốp|buộc dây)/i],
 ['Máy vệ sinh',/^máy (hút bụi|thổi bụi|giặt thảm|quét rác|chà sàn|xịt rửa|phun xịt rửa|làm sạch)/i],
 ['Máy làm vườn',/^(máy (cắt (cỏ|tỉa|hàng|cành)|tỉa|xén|làm vườn|xới|phun thuốc|cưa (cành|xích|cắt cành)|băm)|kéo cắt cành)/i],
 ['Thiết bị đo lường & Kiểm tra',/^(máy (đo |dò |cân |laser|thủy bình|định vị|kiểm tra|quay kiểm tra|quét kim)|thước đo)/i],
 ['Thiết bị nâng hạ',/^(máy (tời|nâng)|kích |đội |pá lăng|bá lăng|hệ thống tời|bộ kích đội)/i],
 ['Quạt & Thiết bị làm mát',/^(quạt |máy làm mát)/i],
 ['Thiết bị gia dụng',/^(máy (lọc |nước nóng|sấy |xay |hút ẩm|làm sữa|sưởi|vắt cam)|nồi |bình (đun|thủy)|bếp |tủ sấy)/i],
 ['Thiết bị sửa chữa & Bảo dưỡng',/^((súng|bình|máy) bơm mỡ|máy (sạc bình|bôi trơn)|bộ kích bình)/i]
]
const types=[
 ['Máy khoan',/^máy khoan/i],['Máy siết & Vặn vít',/^máy (bắt|vặn|siết)/i],['Máy mài',/^máy mài/i],
 ['Máy cưa',/^máy cưa/i],['Máy cắt',/^máy cắt/i],['Máy đục',/^máy đục/i],
 ['Máy chà nhám',/^máy chà nhám/i],['Máy bào & Phay',/^máy (bào|phay)/i],['Máy bắn đinh',/bắn đinh/i],
 ['Máy nén khí',/^máy nén khí/i],['Máy bơm hơi',/^máy bơm (hơi|không khí)/i],['Máy phát điện',/phát điện/i],
 ['Động cơ',/động cơ nổ/i],['Máy đầm',/^máy đầm/i],['Máy trộn',/^máy trộn/i],
 ['Hút bụi',/hút bụi/i],['Xịt rửa',/xịt rửa/i],['Thổi bụi',/thổi bụi/i],['Cắt cỏ',/cắt cỏ/i],['Tỉa cây',/tỉa/i],
 ['Đo khoảng cách',/đo khoảng cách/i],['Cân mực',/cân mực/i],['Kích đội',/^(kích |đội |bộ kích đội)/i],
 ['Pa lăng',/^[pb]á lăng/i],['Tời',/ tời/i],['Quạt trần',/^quạt trần/i],['Quạt đứng',/^quạt đứng/i],
 ['Quạt hút',/^quạt hút/i],['Quạt treo',/^quạt treo/i],['Nồi cơm',/^nồi cơm/i],['Bếp từ',/^bếp từ/i],
 ['Lọc không khí',/lọc không khí/i],['Máy nước nóng',/máy nước nóng/i],['Sạc bình',/sạc bình/i],['Bơm mỡ',/bơm mỡ/i]
]
const samples=leaves.map(([,re],i)=>!re?[]:products.filter(([t])=>re.test(t)&&(i>1||!leaves[8][1].test(t))))
const demos=new Map(['may-pin','bulong-oc-vit-1'].map(key=>['https://hungnhi.com/collections/'+key,routes[key]||'/collections/'+key]))
function link(name,url,cls='entry'){
 const demo=demos.get(url)
 return '<a class="'+cls+'" href="'+esc(demo||url)+'"'+(demo?'':' target="_blank" rel="noopener"')+'>'+esc(name)+ic(demo?'ArrowRight':'ArrowUpRight')+'</a>'
}
const arrow=ic('ChevronRight')
const line=(i)=>leaves[i][2]?link(leaves[i][0],leaves[i][2]):'<button class="entry" data-leaf="'+i+'">'+leaves[i][0]+arrow+'</button>'
const closeButton='<button class="close" aria-label="Đóng danh mục">'+ic('X')+'</button>'
let active=0, state='category', timer, lastFocus
const clear=()=>{field.value='';$('#clear').hidden=true;$('.find kbd').hidden=false}
function openMenu(){
 if(menu.hidden)lastFocus=panel.activeElement
 menu.hidden=shade.hidden=false
 document.body.style.overflow='hidden'
 const main=document.querySelector('main');if(main)main.inert=true
 for(const el of [mob,toggle])el.setAttribute('aria-expanded','true')
 mob.innerHTML=ic('X');mob.setAttribute('aria-label','Đóng menu')
}
function closeMenu(){
 clearTimeout(timer);clear()
 menu.hidden=shade.hidden=true
 document.body.style.overflow=''
 const main=document.querySelector('main');if(main)main.inert=false
 for(const el of [mob,toggle])el.setAttribute('aria-expanded','false')
 mob.innerHTML=ic('Menu');mob.setAttribute('aria-label','Mở danh mục sản phẩm')
 if(menu.contains(panel.activeElement)||panel.activeElement===field)(lastFocus&&lastFocus!==document.body&&lastFocus!==field?lastFocus:(small.matches?mob:toggle)).focus()
}
function draw(title,inner,opts={}){
 openMenu();menu.classList.remove('root')
 menu.scrollTop=0
 const back=opts.back?'<button class="back" id="back">'+ic('ChevronLeft')+esc(opts.back)+'</button>':''
 const all=opts.url?link('Xem tất cả',opts.url,'all'):''
 content.innerHTML=back+'<div class="bar"><h2 tabindex="-1">'+esc(title)+'</h2><div class="flex">'+all+closeButton+'</div></div>'+inner
 $('#brands').hidden=!opts.showBrands
 for(const [i,b] of [...panel.querySelectorAll('.cat')].entries()){
   b.classList.toggle('active',i===active);b.setAttribute('aria-current',String(active===i))
 }
 if(opts.focus)content.querySelector('h2').focus({preventScroll:true})
}
function root(){
 clear();openMenu();state='root';menu.scrollTop=0;menu.classList.add('root')
}
function photoStrip(g){
 const total=g.photos.reduce((sum,p)=>sum+p.ratio,0)
 return '<div class="banner group-art" data-icon="'+esc(g.icon)+'" style="--total:'+total+'">'+
  g.photos.map(p=>'<span class="photo" style="--ratio:'+p.ratio+'"><img src="'+p.src+'" alt="'+esc(p.alt)+'" style="'+esc(p.style)+'"></span>').join('')+'</div>'
}
function category(i,focus=false){
 clearTimeout(timer);clear();state='category';active=i
 const g=groups[i]
 let html
 if(i===0){
  const titles=['Máy <br>công cụ','Máy <br>công nghiệp','Thiết bị <br>& gia dụng']
  html='<div class="columns">'+[[0,1,2,3],[4,5,6,7,8],[9,10,11,12,13]].map((items,j)=>
    '<div class="col"><div class="banner"><h3>'+titles[j]+'</h3><img alt="" src="'+art[j]+'"></div>'+items.map(line).join('')+'</div>').join('')+'</div>'
 } else{
  const rows=g.items.length?g.items.map(o=>link(o.name,o.url)).join(''):link('Xem sản phẩm trong nhóm',g.url)
  html=photoStrip(g)+
    '<div class="morelist group-links">'+rows+'</div>'
 }
 draw(g.name,html,{url:i && !g.items.length?null:g.url,showBrands:i===0,back:small.matches?'Tất cả danh mục':'',focus})
}
function productView(label,rows,kind,lead='',focus=true){
 clearTimeout(timer)
 state=kind;active=kind==='search'?-1:0
 const choices=kind==='sample'?types.filter(([,re])=>rows.some(r=>re.test(r[0]))):[]
 const filter=choices.length>1?'<div class="pills">'+['Tất cả',...choices.map(c=>c[0])].map((c,i)=>'<button data-choice="'+i+'">'+esc(c)+'</button>').join('')+'</div>':''
 const note=kind==='search'?'Tìm trong danh mục và sản phẩm Máy móc & Thiết bị':'Sản phẩm minh họa · Máy móc & Thiết bị'
 draw(label,lead+filter+'<p class="muted">'+note+'</p><div id="list"></div>',{back:kind==='search'?'Quay lại danh mục':groups[0].name,focus})
 let page=0, choice=0
 function update(){
  const set=choice?rows.filter(r=>choices[choice-1][1].test(r[0])):rows
  const count=Math.ceil(set.length/5)
  panel.querySelectorAll('[data-choice]').forEach((b,i)=>{b.classList.toggle('chosen',i===choice);b.setAttribute('aria-pressed',String(i===choice))})
  $('#list').innerHTML=set.slice(page*5,page*5+5).map(([title,vendor,sku,handle])=>
  '<a class="result" target="_blank" rel="noopener" href="https://hungnhi.com/products/'+encodeURIComponent(handle)+'"><div>'+esc(title)+'<small>'+esc([vendor,sku].filter(Boolean).join(' · '))+'</small></div>'+ic('ArrowUpRight')+'</a>').join('')+
  (count>1?'<div class="pager"><button data-step="-1" aria-label="Trang trước" '+(page===0?'disabled':'')+'>'+ic('ChevronLeft')+'</button> '+(page+1)+' / '+count+' <button data-step="1" aria-label="Trang sau" '+(page>=count-1?'disabled':'')+'>'+arrow+'</button></div>':'')+
  (!set.length?'<p style="padding:20px 0">Chưa tìm thấy máy phù hợp. Thử tên khác hoặc nhập mã hàng.</p>':'')
  menu.scrollTop=0
 }
 content.querySelectorAll('[data-choice]').forEach((b,i)=>b.onclick=()=>{choice=i;page=0;update()})
 $('#list').onclick=e=>{const b=e.target.closest('[data-step]');if(b&&!b.disabled){page+=Number(b.dataset.step);update();$('#list button:not(:disabled)')?.focus({preventScroll:true})}}
 update()
}
function search(){
 const q=norm(field.value)
 if(!field.value.trim()){category(0);return}
 $('#clear').hidden=false;$('.find kbd').hidden=true
 const words=q.split(' ').filter(Boolean),match=s=>words.length&&words.every(w=>s.includes(w))
 const found=products.filter((p,i)=>match(cached[i])).sort((a,b)=>Number(norm(b[2])===q)-Number(norm(a[2])===q))
 const hits=leaves.map(([n],i)=>match(norm(n))?line(i):'').filter(Boolean)
 for(const [i,g] of groups.entries()){
  if(match(norm(g.name)))hits.push(demos.has(g.url)?link(g.name,g.url):'<button class="entry" data-cat="'+i+'">'+esc(g.name)+arrow+'</button>')
  for(const c of g.items){
   if(!leaves.some(([, ,url])=>url===c.url)&&match(norm(c.name)))hits.push(link(c.name,c.url))
  }
 }
 productView('Kết quả tìm kiếm',found,'search',hits.length?'<div class="morelist" style="margin:0 0 20px">'+hits.join('')+'</div>':'',false)
}
function goBack(){
 if(state==='search' || state==='sample'||state==='brand')category(0,true)
 else if(small.matches&&state==='category')root()
 else closeMenu()
}
panel.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',ic(el.dataset.i)))
panel.querySelectorAll('header nav a').forEach(el=>{el.target='_blank';el.rel='noopener'})
$('#cats').innerHTML=groups.map((g,i)=>{
 const label=ic(g.icon)+'<span>'+esc(g.name)+'</span>'
 const demo=demos.get(g.url)
 if(!demo)return '<button class="cat" data-cat="'+i+'">'+label+arrow+'</button>'
 return '<div class="split-cat"><a class="cat" href="'+esc(demo)+'">'+label+'</a>'+
  '<button data-cat="'+i+'" aria-label="Xem danh mục con của '+esc(g.name)+'">'+arrow+'</button></div>'
}).join('')
$('.logos').innerHTML=brands.map(([n,src],i)=>'<button data-brand="'+i+'" title="Xem máy '+n+'"><img alt="'+n+'" src="'+src+'"></button>').join('')
panel.querySelectorAll('.cat').forEach((b,i)=>{
 const row=b.closest(".split-cat")||b
 row.onpointerenter=e=>{if(!small.matches&&e.pointerType==='mouse'&&state==='category'&&active!==i){clearTimeout(timer);timer=setTimeout(()=>category(i),200)}}
 row.onpointerleave=()=>clearTimeout(timer)
 b.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const n=(i+(e.key==='ArrowUp'?-1:1)+groups.length)%groups.length;category(n);panel.querySelectorAll('.cat')[n].focus()}
 if(e.key==='ArrowRight'){e.preventDefault();category(i);content.querySelector('.entry')?.focus()}}
})
menu.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.classList.contains('close'))return closeMenu()
 if(b.id==='back')return goBack()
 if('cat' in b.dataset)return category(+b.dataset.cat,true)
 if('leaf' in b.dataset){clear();const i=+b.dataset.leaf;return productView(leaves[i][0],samples[i],'sample')}
 if('brand' in b.dataset){const n=brands[+b.dataset.brand][0];productView(n,products.filter(p=>p[1]===n),'brand')}
}
toggle.insertAdjacentHTML('beforeend',ic('ChevronDown'))
toggle.onclick=()=>{
 clearTimeout(timer)
 if(small.matches&&(menu.hidden||state!=='root'))return root()
 menu.hidden?category(0):closeMenu()
}
toggle.onpointerenter=e=>{if(!small.matches&&menu.hidden&&e.pointerType==='mouse')timer=setTimeout(()=>category(0),280)}
toggle.onpointerleave=()=>clearTimeout(timer)
mob.onclick=()=>menu.hidden?root():closeMenu()

shade.onclick=closeMenu
$('.quote').onclick=e=>{if(window.HNQ?.openMini){e.preventDefault();closeMenu();window.HNQ.openMini()}}
field.oninput=search
field.onkeydown=e=>{if(e.key==='Enter')field.blur()}
field.onfocus=()=>clearTimeout(timer)
$('#clear').onclick=()=>{category(0);field.focus()}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!menu.hidden){e.preventDefault();closeMenu()}
 if(e.key==='/'&&!e.composedPath().some(n=>n.matches?.('input,select,textarea,[contenteditable]'))&&panel.activeElement!==field&&!e.metaKey&&!e.ctrlKey){e.preventDefault();field.focus()}
 if(e.key==='ArrowLeft'&&menu.contains(panel.activeElement)&&['brand','sample'].includes(state)){e.preventDefault();goBack()}
})
small.addEventListener('change',()=>{if(!menu.hidden&&['root','category'].includes(state))category(Math.max(active,0))})
document.querySelectorAll('[data-hn-open]').forEach(a=>a.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 window.scrollTo({top:0,behavior:'instant'})
 small.matches&&a.dataset.hnOpen==='root'?root():category(0,true)
}))
if(location.hash==='#menu')small.matches?root():category(0)
else closeMenu()
})()