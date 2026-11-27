// DENZZCELL - versi lokal. Konfigurasi Firebase dapat ditambahkan di bagian bawah.
const $ = id => document.getElementById(id);
const rupiah = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n)||0);
const load = (k, fallback=[]) => { try{return JSON.parse(localStorage.getItem(k)) ?? fallback}catch{return fallback} };
const save = (k,v) => localStorage.setItem(k,JSON.stringify(v));
let transactions = load('dz_transactions');
let debts = load('dz_debts');
let settings = load('dz_settings',{store:'DENZZCELL',owner:''});

function showPage(id){
 document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));
 document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));
 render();
}
function applySettings(){
 $('storeTitle').textContent=settings.store||'DENZZCELL';
 $('welcomeTitle').textContent=settings.store||'DENZZCELL';
 $('namaToko').value=settings.store||'DENZZCELL';
 $('namaPemilik').value=settings.owner||'';
 document.title=(settings.store||'DENZZCELL')+' - Kasir Konter';
}
function render(){
 const today=new Date().toLocaleDateString('sv-SE');
 const todays=transactions.filter(t=>t.date.slice(0,10)===today);
 $('omzet').textContent=rupiah(todays.reduce((s,t)=>s+t.price,0));
 $('jumlahTransaksi').textContent=todays.length;
 $('laba').textContent=rupiah(todays.reduce((s,t)=>s+t.profit,0));
 $('piutang').textContent=rupiah(debts.reduce((s,d)=>s+d.remaining,0));
 const row=t=>`<div class="item"><div class="item-line"><div><strong>${esc(t.type)} • ${esc(t.customer||'Pelanggan')}</strong><small>${new Date(t.date).toLocaleString('id-ID')} · ${esc(t.method)}</small></div><b>${rupiah(t.price)}</b></div><small>${esc(t.note||'')}</small><div><button onclick="printReceipt(${Number(t.id)})">Cetak struk</button></div></div>`;
 $('recentList').innerHTML=transactions.length?transactions.slice(0,5).map(row).join(''):'Belum ada transaksi.';
 $('historyList').innerHTML=transactions.length?transactions.map(row).join(''):'Belum ada transaksi.';
 $('debtList').innerHTML=debts.length?debts.map((d,i)=>`<div class="item"><div class="item-line"><div><strong>${esc(d.name)}</strong><small>${esc(d.note||'')}</small></div><b>${rupiah(d.remaining)}</b></div><small>Hutang awal: ${rupiah(d.total)} · Terbayar: ${rupiah(d.paid)}</small><div class="two"><input id="pay-${i}" type="number" min="1" max="${d.remaining}" placeholder="Nominal pembayaran"><select id="method-${i}"><option>Cicil</option><option>Cash</option><option>Transfer</option></select></div><button onclick="payDebt(${i})">Catat pembayaran</button></div>`).join(''):'Belum ada data hutang.';
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
$('transactionForm').addEventListener('submit',e=>{
 e.preventDefault();
 const type=$('jenis').value, nominal=Number($('nominal').value), price=Number($('hargaJual').value), cost=Number($('modal').value||0);
 if(!type||nominal<=0||price<0||cost<0){alert('Periksa kembali jenis layanan dan nominal.');return;}
 const t={id:Date.now(),date:new Date().toISOString(),type,customer:$('pelanggan').value.trim(),note:$('tujuan').value.trim(),nominal,price,cost,profit:price-cost,method:$('metode').value};
 if(t.method==='Hutang'){debts.unshift({id:Date.now()+1,name:t.customer||'Pelanggan',note:'Transaksi '+type,total:price,paid:0,remaining:price});}
 transactions.unshift(t);save('dz_transactions',transactions);save('dz_debts',debts);
 e.target.reset();alert('Transaksi berhasil disimpan.');showPage('dashboard');
});
$('debtForm').addEventListener('submit',e=>{
 e.preventDefault();const total=Number($('jumlahHutang').value);
 if(total<=0){alert('Nominal hutang harus lebih dari 0.');return;}
 debts.unshift({id:Date.now(),name:$('namaHutang').value.trim(),note:$('ketHutang').value.trim(),total,paid:0,remaining:total});
 save('dz_debts',debts);e.target.reset();render();alert('Data hutang disimpan.');
});
function payDebt(i){
 const d=debts[i], amount=Number($('pay-'+i).value), method=$('method-'+i).value;
 if(!amount||amount<=0||amount>d.remaining){alert('Masukkan nominal pembayaran yang benar.');return;}
 d.paid+=amount;d.remaining-=amount;
 transactions.unshift({id:Date.now(),date:new Date().toISOString(),type:'Pembayaran hutang ('+method+')',customer:d.name,note:'Pembayaran hutang',nominal:amount,price:amount,cost:0,profit:0,method});
 debts=debts.filter(x=>x.remaining>0);save('dz_debts',debts);save('dz_transactions',transactions);render();
}
$('settingsForm').addEventListener('submit',e=>{
 e.preventDefault();settings={store:$('namaToko').value.trim()||'DENZZCELL',owner:$('namaPemilik').value.trim()};
 save('dz_settings',settings);applySettings();alert('Pengaturan toko disimpan.');
});

function printReceipt(id){
 const t=transactions.find(x=>x.id===id);
 if(!t){alert('Transaksi tidak ditemukan.');return;}
 const date=new Date(t.date).toLocaleString('id-ID');
 const store=esc(settings.store||'DENZZCELL');
 const receipt=`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Struk ${id}</title>
 <style>
 @page{size:58mm auto;margin:3mm}
 *{box-sizing:border-box}body{font-family:Arial,sans-serif;width:52mm;margin:0 auto;color:#000;font-size:11px}
 .center{text-align:center}.store{font-size:18px;font-weight:800;margin:2px 0 4px}
 .muted{font-size:10px}.line{border-top:1px dashed #000;margin:8px 0}
 .row{display:flex;justify-content:space-between;gap:6px;margin:5px 0}
 .total{font-size:14px;font-weight:bold}.thanks{margin-top:12px;font-weight:bold}
 </style></head><body>
 <div class="center"><div class="store">${store}</div><div class="muted">BUKTI PEMBELIAN</div></div>
 <div class="line"></div>
 <div>No: TRX-${String(id).slice(-8)}</div><div>${date}</div>
 <div class="line"></div>
 <div><b>${esc(t.type)}</b></div>
 ${t.customer?`<div>Pelanggan: ${esc(t.customer)}</div>`:''}
 ${t.note?`<div>Tujuan: ${esc(t.note)}</div>`:''}
 <div class="row"><span>Nominal</span><b>${rupiah(t.nominal)}</b></div>
 <div class="row total"><span>Total bayar</span><span>${rupiah(t.price)}</span></div>
 <div class="row"><span>Pembayaran</span><b>${esc(t.method)}</b></div>
 <div class="line"></div>
 <div class="center thanks">Terima kasih telah berbelanja</div>
 <div class="center muted">Simpan struk ini sebagai bukti transaksi</div>
 <script>window.onload=()=>{window.print();};<\/script>
 </body></html>`;
 const w=window.open('','_blank','width=420,height=650');
 if(!w){alert('Izinkan pop-up pada browser untuk mencetak struk.');return;}
 w.document.open();w.document.write(receipt);w.document.close();
}

function exportCSV(){
 const lines=[['Tanggal','Jenis','Pelanggan','Nominal','Harga jual','Modal','Laba','Pembayaran'],...transactions.map(t=>[t.date,t.type,t.customer,t.nominal,t.price,t.cost,t.profit,t.method])];
 const csv=lines.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='riwayat-denzzcell.csv';a.click();URL.revokeObjectURL(a.href);
}
function resetData(){if(confirm('Yakin ingin menghapus semua transaksi dan hutang di perangkat ini?')){transactions=[];debts=[];save('dz_transactions',transactions);save('dz_debts',debts);render();}}
applySettings();render();
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

// FIREBASE (opsional): isi konfigurasi dari Firebase Console dan integrasikan Firestore sebelum dipakai online.
// Jangan membagikan file konfigurasi yang berisi kredensial server atau private key.
