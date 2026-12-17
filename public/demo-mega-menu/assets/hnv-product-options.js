(function () {
  'use strict';
  function node(tag, text, parent) { var el = document.createElement(tag); if (text != null) el.textContent = text; if (parent) parent.appendChild(el); return el; }
  function field(parent, label, index) { var box = node('div', null, parent); var lab = node('label', label, box); var select = node('select', null, box); select.id = 'hnv-option-' + index; lab.htmlFor = select.id; return select; }
  function number(value) { return Number(String(value).replace(',', '.').replace(/[^\d.-]/g, '')); }
  document.querySelectorAll('[data-hnv-options]').forEach(function (root) {
    var native = root.querySelector('[data-hnv-variant]'), fields = root.querySelector('[data-hnv-option-fields]');
    var names = Array.from(root.querySelectorAll('[data-hnv-option-name]')).map(function (el) { return el.dataset.hnvOptionName; });
    var variants = Array.from(native.options).map(function (option) {
      return {id: option.value, title: option.dataset.title || option.textContent, available: option.dataset.available === 'true', options: [option.dataset.option1, option.dataset.option2, option.dataset.option3].filter(function (value) { return value != null && value !== ''; })};
    });
    if (variants.length < 2 && (!names.length || /mặc định|default title/i.test(variants[0] && variants[0].title))) { root.hidden = true; return; }
    function values(v) { return v.options || [v.option1, v.option2, v.option3].filter(function (x) { return x != null; }); }
    var initial = variants.find(function (v) { return String(v.id) === native.value; }) || variants[0];
    var selects = names.map(function (name, index) {
      var select = field(fields, typeof name === 'string' ? name : name.name, index);
      Array.from(new Set(variants.map(function (v) { return values(v)[index]; }))).forEach(function (value) { var option = node('option', value, select); option.value = value; });
      select.value = values(initial)[index];
      select.addEventListener('change', function () { update(index); }); return select;
    });
    native.hidden = true;
    var table = document.getElementById('hnv-variant-specs');
    var rows = table ? Array.from(table.querySelectorAll('tbody tr')).map(function (tr) { return Array.from(tr.cells).map(function (td) { return td.textContent.trim(); }); }) : [];
    if (table) table.hidden = true;
    function update(changed) {
      selects.forEach(function (select, index) {
        if (index <= changed) return;
        var possible = variants.filter(function (v) { return selects.slice(0, index).every(function (s, i) { return values(v)[i] === s.value; }); });
        Array.from(select.options).forEach(function (o) { o.disabled = !possible.some(function (v) { return values(v)[index] === o.value; }); });
        if (!possible.some(function (v) { return values(v)[index] === select.value; }) && possible.length) select.value = values(possible[0])[index];
      });
      var v = variants.find(function (v) { return selects.every(function (s, i) { return values(v)[i] === s.value; }); });
      native.value = v ? String(v.id) : '';
      native.dispatchEvent(new Event('change', {bubbles: true}));
      var button = document.querySelector('.detail-actions [data-hnq-add]');
      if (button) { button.disabled = !v || !v.available; var text = button.querySelector('.hnq-add__txt'); if (text) text.textContent = !v ? 'Chưa có quy cách này' : v.available ? 'Thêm vào yêu cầu báo giá' : 'Tạm hết hàng'; }
      var out = root.querySelector('[data-hnv-dimensions]'); out.replaceChildren();
      if (!v || !rows.length) return;
      var chosen = values(v).map(number);
      var row = rows.find(function (r) { return number(r[0]) === chosen[0] && (selects.length < 2 || number(r[r.length - 1]) === chosen[1]); });
      if (!row) { node('p', 'Thông số đang được bổ sung cho quy cách này.', out); return; }
      node('h3', 'Kích thước theo quy cách đã chọn', out);
      var dl = node('dl', null, out), labels = row.length === 3 ? ['Đường kính D', 'Chiều dài phần xoắn l', 'Chiều dài tổng L'] : ['Đường kính D', 'Chiều dài tổng L'];
      row.forEach(function (value, i) { node('dt', labels[i], dl); node('dd', value + ' mm', dl); });
    }
    update(-1);
  });
  document.querySelectorAll('[data-hnv-quote-fields]').forEach(function (root) {
    var fields = JSON.parse(root.dataset.hnvQuoteFields), form = node('form', null, root);
    node('h2', 'Chọn quy cách', form);
    var selects = fields.map(function (f, i) { var s = field(form, f.label, 'quote-' + i); s.required = true; var blank = node('option', f.placeholder, s); blank.value = ''; fields[i].options.forEach(function (v) { var o = node('option', v, s); o.value = v; }); return s; });
    node('p', 'Hùng Nhi cần xác nhận tổ hợp thực tế trước khi báo giá.', form);
    var label = node('label', 'Số lượng', form), qty = node('input', null, form); qty.id = 'hnv-draft-qty'; label.htmlFor = qty.id; qty.type = 'number'; qty.min = 1; qty.max = 9999; qty.step = 1; qty.value = 1; qty.required = true;
    var submit = node('button', 'Xem bản nháp báo giá', form); submit.type = 'submit'; submit.className = 'button';
    var out = node('section', null, root); out.tabIndex = -1; out.hidden = true;
    form.addEventListener('input', function () { out.hidden = true; });
    form.addEventListener('submit', function (e) { e.preventDefault(); if (!form.reportValidity() || !fields.every(function (f, i) { return f.options.includes(selects[i].value); })) return; out.replaceChildren(); node('h3', 'Bản nháp báo giá', out); var status = node('p', 'Đây là bản xem thử. Chưa gửi yêu cầu.', out); status.setAttribute('role', 'status'); var dl = node('dl', null, out); fields.forEach(function (f, i) { node('dt', f.label, dl); node('dd', selects[i].value, dl); }); node('dt', 'Số lượng', dl); node('dd', qty.value, dl); out.hidden = false; out.focus(); });
  });
})();
