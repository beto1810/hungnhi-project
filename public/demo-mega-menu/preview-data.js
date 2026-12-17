// GitHub Pages has no Haravan endpoints. Keep this preview read-only outside this tab.
(()=>{
 const routes={'may-pin':'may-pin.html','bulong-oc-vit-1':'bulong-oc-vit-1.html'}
 const key='hn-preview:quote'
 let items=[]
 try{items=JSON.parse(sessionStorage.getItem(key)||'[]')}catch{}
 function lookup(id){
  const data=document.querySelector('hn-catalogue')?.querySelector('#rows')?.content
  const v=data?.querySelector('i[data-id="'+id+'"]')
  const p=v?.parentElement.dataset
  if(!p)return null
  return {variant_id:id,product_title:p.name,variant_title:v.dataset.title,sku:v.dataset.sku,image:p.image,url:'https://hungnhi.com/products/'+encodeURIComponent(p.handle),quantity:0}
 }
 async function request(url,body){
  const params=new URLSearchParams(body)
  const id=Number(params.get('id'))
  const quantity=Number(params.get('quantity'))
  let item=items.find(row=>row.variant_id===id)
  if(url==='/cart/add.js'){
   if(!item){
    item=lookup(id)
    if(!item)throw Error('Mã hàng chưa có trong dữ liệu xem thử.')
    items.push(item)
   }
   item.quantity+=quantity
  }else if(url==='/cart/change.js'&&item)item.quantity=quantity
  else if(url==='/cart/clear.js')items=[]
  else if(url!=='/cart.js')throw Error('Tính năng này cần dữ liệu từ cửa hàng.')
  items=items.filter(row=>row.quantity>0)
  try{sessionStorage.setItem(key,JSON.stringify(items))}catch{}
  return url==='/cart/add.js'?item:{item_count:items.reduce((sum,i)=>sum+i.quantity,0),items}
 }
 window.hnPreview={routes,request}
 const notice=()=>window.HNQ?.toast('Bản xem thử trên GitHub Pages không gửi yêu cầu.')
 document.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();notice()},true)
 document.addEventListener('click',e=>{
  const a=e.composedPath().find(node=>node.matches?.('a[href="/cart"]'))
  if(a&&a.closest('.hnq-mini,.hnq-toast')){e.preventDefault();e.stopImmediatePropagation();if(a.closest('.hnq-mini'))notice();else window.HNQ?.openMini()}
 },true)
})()
