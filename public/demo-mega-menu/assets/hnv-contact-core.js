(function(root){
'use strict';
function compose(fields,meta){
  var value=function(k){return String(fields[k]||'').trim();};
  return ['[Hùng Nhi] Yêu cầu tư vấn '+meta.code,'','THÔNG TIN KHÁCH HÀNG','Họ và tên: '+value('name'),'Công ty / Đơn vị: '+(value('company')||'Không cung cấp'),'Số điện thoại: '+value('phone'),'Email: '+value('email'),'','NỘI DUNG CẦN TƯ VẤN',value('message'),'','Nguồn gửi: '+meta.source,'Thời gian: '+meta.time].join('\n');
}
function validate(fields){
  if(String(fields.name||'').trim().length<2)return 'Vui lòng nhập họ và tên (ít nhất 2 ký tự).';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(fields.email||'').trim()))return 'Vui lòng nhập email hợp lệ.';
  if(!/^(\+?84|0)\d{8,10}$/.test(String(fields.phone||'').replace(/[\s.\-()]/g,'')))return 'Vui lòng kiểm tra số điện thoại liên hệ.';
  if(String(fields.message||'').trim().length<3)return 'Vui lòng mô tả nội dung cần tư vấn (ít nhất 3 ký tự).';
  return '';
}
root.HNVContact={compose:compose,validate:validate};
})(typeof window==='undefined'?globalThis:window);
