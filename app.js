
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const baca=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const tulis=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let sesi=baca('sesi'),DB=baca('db',{umum:[],khitan:[],obat:[]}),hal='dash',sibuk=false;
document.querySelectorAll('.logo').forEach(i=>i.src=LOGO);
const toast=m=>{$('#toast').textContent=m;setTimeout(()=>$('#toast').textContent='',4000)};
const run=(fn,...a)=>window.google&&google.script?new Promise((ok,no)=>google.script.run.withSuccessHandler(ok).withFailureHandler(no)[fn](...a)):fetch(API_URL,{method:'POST',body:JSON.stringify({fn,args:a})}).then(r=>r.json()).catch(()=>{throw new Error('Network')}).then(r=>{if(!r.ok)throw new Error(r.error);return r.data});
const api=(aksi,d)=>run('api',sesi.token,aksi,d);
function gagal(e){if(/SESI/.test(e.message))return keluar(true);toast(e.message.replace('Error: ',''))}
async function masuk(){try{sesi=await run('login',$('#role').value,$('#pw').value);tulis('sesi',sesi);$('#pw').value='';mulai()}catch(e){gagal(e)}}
function keluar(simpan){sesi=null;tulis('sesi',null);tulis('db',null);tulis('riwayat',null);DB={umum:[],khitan:[],obat:[]};$('#app').hidden=true;$('#login').hidden=false}
function mulai(){$('#login').hidden=true;$('#app').hidden=false;$('#who').textContent=sesi.role.toUpperCase();buka(hal);sinkron()}
let dimuat=0;
async function muat(){document.body.classList.add('memuat');try{DB=await api('data');dimuat=Date.now();tulis('db',DB);if(!$('#isi canvas,#isi .surat,#cariTabel:focus,#cariPasien:focus,#cariUmum:focus,#antrean,#fj,#struk,#pindai,#fe,#fo,#fs')&&[...document.querySelectorAll('#isi form input:not([name=tanggal]),#isi form select:not([name=ket])')].every(i=>i.type==='radio'?!i.checked||!i.value:!i.value))buka(hal)}catch(e){gagal(e)}finally{document.body.classList.remove('memuat')}}
// Antrean offline: data disimpan di HP lalu dikirim saat online
async function sinkron(paksa){
  let terkirim=0;
  const info=()=>$('#net').textContent=(navigator.onLine?'🟢 Online':'🔴 Offline')+' · antrean '+baca('q',[]).length;
  info();if(!sesi||sibuk||!navigator.onLine)return;sibuk=true;
  let q=baca('q',[]);
  while(q.length){try{const h=await api(q[0].aksi,q[0].d);toast(h.nama?'PDF tersimpan di Drive: '+h.nama:h)}catch(e){
      if(!e.message||/SESI|Network|Lock|Koneksi/i.test(e.message)){gagal(e);break}
      tulis('ditolak',baca('ditolak',[]).concat(q[0]));alert('Ditolak: '+q[0].d.nama+' - '+e.message)}
    terkirim++;q=baca('q',[]).slice(1);tulis('q',q);info()}
  sibuk=false;if(sesi&&(paksa||terkirim||Date.now()-dimuat>3e5))muat();
}
addEventListener('online',sinkron);addEventListener('offline',sinkron);setInterval(sinkron,60000);
const F={umum:'nama*,alamat,jk:Jenis kelamin,umur,keluhan,tanggal*:date,td:Tekanan darah,nadi,rr:Respirasi,suhu,bb:Berat badan,lab,medis:Diagnosa medis,kep:Diagnosa keperawatan,bidan:Diagnosa kebidanan,tglacuan:Tanggal:date,bayar:Pemasukan:number,hp:No handphone:tel',
khitan:'nama*,nik,alamat,umur,tanggal*:date,metode:Metode sunat,alergi:Alergi obat,bb:Berat badan,paket:Paket,hp:No WhatsApp:tel'};
const input=s=>s.split(',').map(x=>{let[k,l,t]=x.split(':');if(['date','tel','number'].includes(l)){t=l;l=''}const w=k.endsWith('*');k=k.replace('*','');return `<label>${l||k.toUpperCase()}<input name="${k}" type="${t||'text'}" ${w?'required':''}></label>`}).join('');
const opsi=(n,label,a)=>`<label>${label}<select name="${n}">${a.map(v=>`<option value="${v}">${v||'-'}</option>`).join('')}</select></label>`;
const DOSIS=['','1x1','1x1/2','2x1','2x1/2','3x1','3x1/2','4x1','4x1/2','1x2','2x2','3x2'];
const labelObat=o=>`${o.namaobat} · ${o.jenis} (sisa ${o.sisastok})`;
const barisObat=()=>`<div class="obat"><div class="cari"><label>Obat<input type="search" placeholder="Ketik nama obat..." autocomplete="off" onfocus="cariObat(this)" oninput="ketikObat(this)" onkeydown="tombolObat(event,this)" onblur="tutupObat(this)"></label><input type="hidden" name="o"><div class="hasil" hidden onmousedown="event.preventDefault()"></div></div><label>Jumlah<input name="q" type="number" min="1"></label>${opsi('d','Dosis',DOSIS)}<button type="button" title="Hapus" onclick="hapusObat(this)">×</button></div>`;
function cariObat(i){const c=i.closest('.cari'),box=c.querySelector('.hasil'),dipilih=c.querySelector('[name=o]').value;
  const kata=dipilih?[]:i.value.toLowerCase().split(/\s+/).filter(Boolean);
  const hasil=DB.obat.filter(o=>kata.every(k=>(o.namaobat+' '+o.jenis).toLowerCase().includes(k)));
  box.innerHTML=hasil.map(o=>`<button type="button" data-n="${esc(o.namaobat)}" data-j="${esc(o.jenis)}" onclick="pilihObat(this)" ${sisaObat(o)<=0?'disabled style="color:#C0392B;cursor:not-allowed"':''}>${esc(o.namaobat+' · '+o.jenis)} ${sisaObat(o)<=0?'<b>(KOSONG)</b>':'(sisa '+sisaObat(o)+')'}</button>`).join('')||'<p>Obat tidak ditemukan</p>';box.hidden=false}
function ketikObat(i){const c=i.closest('.cari'),t=i.value.trim().toLowerCase(),m=DB.obat.filter(x=>x.namaobat.trim().toLowerCase()===t),o=m.length===1?m[0]:null;
  const kosong=o&&sisaObat(o)<=0;c.querySelector('[name=o]').value=o&&!kosong?o.namaobat+'\t'+o.jenis:'';i.setCustomValidity(kosong?'Stok obat kosong, pilih obat lain':t&&!o?'Pilih obat dari daftar':'');ketStok(c.closest('.obat'),kosong?o:null);
  cariObat(i);if(o)c.querySelector('.hasil').hidden=false}
function pilihObat(b){const c=b.closest('.cari'),i=c.querySelector('input[type=search]'),o=DB.obat.find(x=>x.namaobat===b.dataset.n&&x.jenis===b.dataset.j);
  if(sisaObat(o)<=0)return toast('Stok '+o.namaobat+' kosong, pilih obat lain');c.querySelector('[name=o]').value=o.namaobat+'\t'+o.jenis;i.value=labelObat(o);i.setCustomValidity('');c.querySelector('.hasil').hidden=true;ketStok(c.closest('.obat'))}
function tombolObat(e,i){const box=i.closest('.cari').querySelector('.hasil');
  if(e.key==='Enter'){e.preventDefault();const b=box.querySelector('button');if(!box.hidden&&b&&i.value.trim())pilihObat(b)}
  if(e.key==='Escape'){e.preventDefault();box.hidden=true}}
function tutupObat(i){i.closest('.cari').querySelector('.hasil').hidden=true}
const obatRow=()=>`<div class="full"><div id="resep">${barisObat()}</div><button type="button" onclick="$('#resep').insertAdjacentHTML('beforeend',barisObat())">+ Tambah obat</button></div>`;
function hapusObat(b){const r=b.parentElement;if($('#resep').children.length>1)r.remove();else r.querySelectorAll('input,select').forEach(i=>{i.value='';i.setCustomValidity('')})}
let dm='',dr=6,di=-1;
function dasbor(){
  const own=sesi.role==='owner',g=(DB.grafik||[]).slice(-dr),M={umum:'Pasien umum',khitan:'Pasien khitan'};if(own)M.pemasukan='Penghasilan';
  if(!M[dm])dm=own?'pemasukan':'umum';
  const fm=v=>(dm==='pemasukan'?'Rp ':'')+(v||0).toLocaleString('id-ID'),bl=s=>new Date(s+'-15').toLocaleDateString('id-ID',{month:'short',year:'2-digit'});
  if(!g.length){$('#stat').innerHTML='';return $('#isi').innerHTML='<div class="card">Data grafik belum ada. Buka saat online, dan pastikan Kode.gs terbaru sudah di-deploy.</div>'}
  if(di<0||di>=g.length)di=g.length-1;
  const x=g[di],lalu=g[di-1],max=Math.max(1,...g.map(o=>o[dm]||0));
  const naik=k=>{if(!lalu)return '';const s=x[k]-lalu[k];return `<small>${s>0?'▲':s<0?'▼':'•'} ${Math.abs(s).toLocaleString('id-ID')} dari bulan sebelumnya</small>`};
  $('#stat').innerHTML=Object.keys(M).reverse().map(k=>`<div>${M[k]} · ${bl(x.bln)}<b>${k==='pemasukan'?'Rp ':''}${(x[k]||0).toLocaleString('id-ID')}</b>${naik(k)}</div>`).join('');
  const tot=k=>g.reduce((a,o)=>a+(o[k]||0),0),u=tot('umum'),kh=tot('khitan'),pu=u+kh?Math.round(u/(u+kh)*100):0;
  $('#isi').innerHTML=`<div class="chips">${Object.keys(M).map(k=>`<button class="pil ${k===dm?'on':''}" onclick="dm='${k}';dasbor()">${M[k]}</button>`).join('')}<i style="flex:1"></i>${[3,6,12].map(n=>`<button class="pil ${n===dr?'on':''}" onclick="dr=${n};di=-1;dasbor()">${n} bln</button>`).join('')}</div>
  <div class="card"><b>${M[dm]}</b> · total ${dr} bulan: ${fm(tot(dm))}<p>${bl(x.bln)}: <b>${fm(x[dm])}</b></p><div class="graf">${g.map((o,i)=>`<button class="${i===di?'on':''}" aria-label="${bl(o.bln)} ${fm(o[dm])}" onclick="di=${i};dasbor()"><i style="height:${(o[dm]||0)/max*150}px"></i><small>${bl(o.bln)}</small></button>`).join('')}</div><small>Ketuk batang untuk melihat rincian bulan.</small></div>
  <div class="card donatbox"><div class="donat" style="background:${u+kh?`conic-gradient(var(--d) ${pu}%,var(--g) 0)`:'var(--bg)'}"><span>${u+kh}<small>kunjungan</small></span></div><div><p>🟦 Umum: <b>${u}</b> (${pu}%)</p><p>🟩 Khitan: <b>${kh}</b> (${u+kh?100-pu:0}%)</p></div></div>`;
}
const statusWa=v=>{if(!v)return '<br><span class="wa">Status WA: -</span>';const ok=String(v).trim().toUpperCase()==='TERKIRIM';return `<br><span class="wa ${ok?'ok':'no'}">Status WA: ${ok?'Terkirim':'Tidak terkirim'}</span>`};
const kartu=(p,r)=>{const id=esc(r.id||'row:'+r._row);return `<div class="card"><b>${esc(r.nama)}</b> · ${esc(r.tanggalkunjungan)}<br>${esc((p==='umum'?[r.diagnosamedis,r.diagnosakebidanan,r.resep]:[r.metodesunat,r.obatyangdiberikan,r.statuswa&&'WA: '+r.statuswa]).filter(Boolean).join(' · '))}${p==='umum'?tandaKunjungan(r)+statusWa(r.statuswa):''}${tandaConsent(p,r)}${p==='umum'?`<br><button data-id="${id}" onclick="consentUmum(DB.umum.find(x=>(x.id||'row:'+x._row)===this.dataset.id))">Informed consent</button>`:''}${p==='khitan'?`<br><select data-id="${id}" onchange="status(this)">${['Belum sunat','Sudah sunat'].map(v=>`<option ${String(r.keterangan).toLowerCase()===v.toLowerCase()?'selected':''}>${v}</option>`).join('')}</select><button data-id="${id}" onclick="beri(this.dataset.id)">Beri obat</button> <button data-id="${id}" onclick="consent(DB.khitan.find(x=>(x.id||'row:'+x._row)===this.dataset.id))">Informed consent</button>`:''}<br><button data-id="${id}" onclick="strukKartu('${p}',this.dataset.id)">🖨️ Cetak struk</button>${tombolEdit(p,id)}${tombolHapus(p,id,r)}</div>`};
const antre=(aksi,d)=>{d.uid=Date.now()+'-'+Math.random().toString(36).slice(2);try{localStorage.setItem('q',JSON.stringify(baca('q',[]).concat({aksi,d})))}catch(e){alert('Memori HP penuh, data BELUM tersimpan. Online-kan dulu atau kurangi foto.');return false}catatStruk(aksi,d);toast('Masuk antrean kirim');sinkron()};
const ambilObat=f=>{const x=new FormData(f),q=x.getAll('q'),d=x.getAll('d');return x.getAll('o').map((v,i)=>{const[nama,jenis]=v.split('\t');return{nama,jenis,qty:q[i]||1,dosis:d[i]}}).filter(o=>o.nama)};
function beri(id){$('#isi').innerHTML=`<form id="fo">${obatRow()}<button>Simpan obat</button><button type="button" onclick="buka('khitan')">Batal</button></form>`;
  $('#fo').onsubmit=e=>{e.preventDefault();antre('beriobat',{id,nama:id,obat:ambilObat(e.target)});buka('khitan')}}
function status(el){if(el.value==='Sudah sunat'&&!confirm('Tandai sudah sunat dan kirim WA?'))return buka('khitan');antre('status',{id:el.dataset.id,ket:el.value,nama:el.dataset.id})}
const kecil=async f=>{const i=await createImageBitmap(f),s=Math.min(1,800/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.7)};
function pilihKb(){const kb=$('[name=bidan]').value,i=$('[name=tglacuan]'),l=i.parentElement;l.hidden=!kb;
  l.firstChild.textContent=kb==='HPHT'?'Tanggal HPHT':'Tanggal pelayanan KB';
  i.value=kb&&kb!=='HPHT'?$('[name=tanggal]').value:'';i.required=!!kb;hitung()}
function hitung(){const el=$('#hitung'),kb=$('[name=bidan]').value,v=$('[name=tglacuan]').value;if(!kb||!v)return el.textContent='';
  const d=new Date(v+'T12:00:00'),tambah=n=>{const t=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(t,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))};
  if(kb==='HPHT'){const m=d.getMonth();d.setTime(new Date(d.getFullYear()+(m<3?0:1),m+(m<3?9:-3),d.getDate()+7,12).getTime())}
  else if(kb==='KB 3 bulan'){tambah(3);d.setDate(d.getDate()-7)}else tambah(kb==='IUD'?60:kb==='Implant'?36:1);
  el.innerHTML=(kb==='HPHT'?'Taksiran persalinan: ':'Kunjungan ulang: ')+'<b>'+d.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+'</b>'}
function pilihan(n,list){const i=$(`#isi [name=${n}]`);if(!i)return;
  i.parentElement.outerHTML=`<label>${i.parentElement.firstChild.textContent}<select name="${n}" required>${['',...list].map(v=>`<option value="${v}">${v||'- pilih -'}</option>`).join('')}</select></label>`}
const ADA=['ADA','TIDAK ADA'];
async function hapusDataObat(row){const o=DB.obat.find(x=>x._row===row);if(!o)return;
  if(!navigator.onLine||baca('q',[]).length)return toast('Hapus obat perlu online dan antrean 0');
  if(!confirm('Hapus obat '+o.namaobat+' ('+o.jenis+')?'))return;
  try{toast(await api('obathapus',{uid:'HO-'+Date.now(),row,nama:o.namaobat,jenis:o.jenis||''}));await muat();if($('#isi .tabel'))cariTabel()}catch(e){gagal(e)}}
function editObat(row){const o=DB.obat.find(x=>x._row===row);
  $('#isi').innerHTML=`<form id="fe">${input('nama*:Nama obat,jenis:Jenis,awal:Stok awal:number,keluar:Stok keluar:number,harga:Harga satuan:number')}<button>Simpan perubahan</button><button type="button" onclick="buka('obat')">Batal</button></form><p>Sisa stok = stok awal dikurangi stok keluar. Kosongkan <b>Stok awal</b> untuk membuat stok habis (0). Kalau stok awal lebih kecil dari stok keluar, stok keluar direset ke 0.</p>`;
  const f=$('#fe');f.nama.value=o.namaobat;f.jenis.value=o.jenis;f.awal.value=o.stokawal;f.keluar.value=o.stokkeluar||0;f.harga.value=o.hargasatuan?angka(o.hargasatuan):'';pilihJenis(f,o.jenis);
  f.onsubmit=e=>{e.preventDefault();antre('obatedit',{...Object.fromEntries(new FormData(f)),row,lama:o.namaobat});buka('obat')}}
let kataObat='';
function cariTabel(){tombolSaring();kataObat=$('#cariTabel').value;const t=kataObat.trim().toLowerCase(),kata=t.split(/\s+/).filter(Boolean),baris=document.querySelectorAll('.tabel tbody tr');
  let n=0;DB.obat.forEach((o,i)=>{const ada=kata.every(k=>(o.namaobat+' '+o.jenis).toLowerCase().includes(k))&&SARING[filterObat][1](sisaObat(o));baris[i].hidden=!ada;if(ada)n++});
  const sama=DB.obat.filter(o=>o.namaobat.trim().toLowerCase()===t);
  $('#infoCari').textContent=!t?'':sama.length?'Nama ini sudah ada, jenis: '+sama.map(o=>o.jenis||'-').join(', ')+'. Tambahkan hanya jika jenisnya berbeda.':n?n+' obat mirip ditemukan.':'Belum ada obat itu, silakan tambahkan lewat form di atas.'}
let kataPasien='';
function cariPasien(){kataPasien=$('#cariPasien').value;const kata=kataPasien.toLowerCase().split(/\s+/).filter(Boolean);
  let n=0;document.querySelectorAll('#isi .card').forEach((c,i)=>{const ada=kata.every(k=>String(DB.khitan[i].nama).toLowerCase().includes(k));c.hidden=!ada;if(ada)n++});
  $('#infoPasien').textContent=kata.length&&!n?'Nama pasien tidak ditemukan.':''}
// Pasien umum lama: cari, isi otomatis, dan hitung kunjungan
let kataUmum='';
const SERING=3; // mulai kunjungan ke-3 ditandai pasien sering
const rapi=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const tombolPasien=(p,i)=>`<button type="button" data-i="${i}" onclick="pilihPasien(+this.dataset.i)">${esc(p.nama)} · ${esc(p.alamat||'alamat kosong')} (${p.jumlah}x periksa)</button>`;
const catatan=p=>`${p.jumlah>=SERING?'⭐ Pasien sering':'Pasien lama'}: sudah ${p.jumlah}x periksa, ini kunjungan ke-${p.jumlah+1}.<br>Terakhir ${esc(p.terakhir||'-')}${p.diagnosa?' · '+esc(p.diagnosa):''}`;
function saringUmum(){const kata=kataUmum.toLowerCase().split(/\s+/).filter(Boolean);
  document.querySelectorAll('#isi > .card').forEach((c,i)=>{const r=DB.umum[i];c.hidden=!kata.every(k=>(r.nama+' '+r.alamat).toLowerCase().includes(k))})}
function cariUmum(){const i=$('#cariUmum'),box=$('#hasilUmum');kataUmum=i.value;saringUmum();
  const kata=kataUmum.toLowerCase().split(/\s+/).filter(Boolean);if(!kata.length)return box.hidden=true;
  box.innerHTML=(DB.pasien||[]).map((p,n)=>[p,n]).filter(([p])=>kata.every(k=>(p.nama+' '+(p.alamat||'')).toLowerCase().includes(k))).slice(0,20).map(([p,n])=>tombolPasien(p,n)).join('')||'<p>Belum ada, isi sebagai pasien baru</p>';box.hidden=false}
function isiPasien(p,timpa){const f=$('#fu');['nama','alamat','jk','umur','hp'].forEach(n=>{let v=p[n]||'';if(n==='hp'&&v[0]==='8')v='0'+v;if(timpa||!f.elements[n].value)f.elements[n].value=v});
  $('#catatan').innerHTML=catatan(p);$('#catatan').hidden=false;isiEpisode()}
function pilihPasien(n){const p=DB.pasien[n];isiPasien(p,true);kataUmum=(p.nama+' '+(p.alamat||'')).trim();$('#cariUmum').value=kataUmum;$('#hasilUmum').hidden=true;saringUmum()}
function cekPasien(){isiEpisode();const f=$('#fu'),nama=rapi(f.elements.nama.value),alamat=rapi(f.elements.alamat.value),el=$('#catatan');
  const sama=(DB.pasien||[]).filter(p=>nama&&rapi(p.nama)===nama),pas=sama.find(p=>rapi(p.alamat)===alamat);
  if(pas)return isiPasien(pas,false);
  el.hidden=!sama.length;el.innerHTML=sama.length?'Nama ini sudah pernah periksa. Ketuk jika orangnya sama:<div class="hasil" style="position:static">'+sama.map(p=>tombolPasien(p,DB.pasien.indexOf(p))).join('')+'</div>':''}
const tandaKunjungan=r=>{const p=(DB.pasien||[]).find(x=>x.k===r.kunci);return p?`<br><span class="wa">Kunjungan ke-${r.ke}</span>${p.jumlah>=SERING?' <span class="wa ok">⭐ Pasien sering ('+p.jumlah+'x)</span>':''}`:''};
function buka(p){tambahanStok.clear();matikanKamera();hal=p;
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
  $('#judul').textContent={dash:'Dashboard',umum:'Kunjungan Pasien Umum',khitan:'Kunjungan Khitan',obat:'Informasi Obat',set:'Pengaturan',jual:'Penjualan Farmasi'}[p];
  const hari=new Date().toLocaleDateString('en-CA'),n=a=>a.filter(x=>String(x.tanggalkunjungan).includes(hari)).length;
  $('#stat').innerHTML=`<div>Umum hari ini<b>${n(DB.umum)}</b></div><div>Khitan hari ini<b>${n(DB.khitan)}</b></div><div>Stok ≤ 10<b>${DB.obat.filter(o=>+o.sisastok<=10).length}</b></div>`;
  if(p==='dash')return dasbor();
  if(p==='jual')return halJual();
  if(p==='obat'){const K={id:'ID',namaobat:'NAMA OBAT',jenis:'JENIS',stokawal:'STOK AWAL',stokkeluar:'STOK KELUAR',sisastok:'SISA STOK',hargasatuan:'HARGA SATUAN',totalharga:'TOTAL HARGA'};
    $('#isi').innerHTML=`<p><button type="button" onclick="pindaiObat()">📷 Scan QR / barcode obat</button></p><div id="wadahPindai"></div><form id="fb" onsubmit="simpan(event)"><input type="hidden" name="qr">${input('nama*:Nama obat,jenis:Jenis,awal:Stok awal:number,harga:Harga satuan:number')}<button class="full">Tambah obat</button></form><p><button type="button" onclick="daftarBelanja()">🖨️ Cetak daftar belanja</button></p><label>Cari obat<input id="cariTabel" type="search" placeholder="Ketik nama atau jenis obat..." autocomplete="off" value="${esc(kataObat)}" oninput="cariTabel()"></label><p id="saringStok"></p><p id="infoCari"></p><div class="gulir"><table class="tabel"><thead><tr>${Object.values(K).map(t=>`<th>${t}</th>`).join('')}<th></th></tr></thead><tbody>${DB.obat.map(o=>`<tr class="${+o.sisastok<=10?'tipis':''}">${Object.keys(K).map(k=>`<td>${esc(o[k])}${k==='namaobat'&&sisaObat(o)<=0?' <span class="wa no">KOSONG</span>':''}</td>`).join('')}<td style="white-space:nowrap"><button type="button" onclick="tambahStokObat(${o._row})">+ Stok</button> ${sesi.role==='owner'?`<button onclick="editObat(${o._row})">Edit</button> <button style="background:#c0392b" onclick="hapusDataObat(${o._row})">Hapus</button>`:''}</td></tr>`).join('')||'<tr><td colspan="9">Belum ada obat</td></tr>'}</tbody></table></div>`;pilihJenis($('#fb'),'');return cariTabel()}
  if(p==='set'){$('#isi').innerHTML=`<form id="fs" onsubmit="atur(event)"><label class="full">Token Fonnte<input name="fonnte" type="text" autocomplete="off" spellcheck="false" placeholder="Memuat token..." disabled></label><label class="full">Sandi Owner baru<input name="pw" type="password"></label><label class="full">Sandi Karyawan baru<input name="pwk" type="password"></label><button>Simpan</button></form><p>Kosongkan kolom token lalu Simpan untuk menghapusnya.</p>`;return muatToken()}
  $('#isi').innerHTML=(p==='umum'?`<div class="cari"><label>Cari pasien lama<input id="cariUmum" type="search" placeholder="Ketik nama atau alamat..." autocomplete="off" value="${esc(kataUmum)}" oninput="cariUmum()"></label><div class="hasil" id="hasilUmum" hidden></div></div>`:'')+`<form ${p==='umum'?'id="fu" ':''}onsubmit="simpan(event)">${p==='umum'?'<p class="full card" id="catatan" hidden></p>':''}${input(F[p])}${p==='umum'?panelLuka:opsi('ket','Keterangan',['Belum sunat','Sudah sunat'])+'<label>Foto<input type="file" name="gambar" accept="image/*"></label><a class="full" target="_blank" href="https://docs.google.com/forms/d/e/1FAIpQLSeThtsTlJfP8I2YNTpm6Z1WtQo6QhD9PfG176NjyG8VMPezOQ/viewform">Buka Google Form pendaftaran</a>'}${obatRow()}<button class="full">Simpan</button></form>`+(p==='khitan'?`<label>Cari nama pasien<input id="cariPasien" type="search" placeholder="Ketik nama pasien..." autocomplete="off" value="${esc(kataPasien)}" oninput="cariPasien()"></label><p id="infoPasien"></p>`:'')+DB[p].map(r=>kartu(p,r)).join('');
  const t=$('[name=tanggal]');if(t)t.value=hari;
  if(p==='khitan'){pilihan('metode',['Metode Smart Molding','Gelotin','Metode Alisklamp','Metode Top Sealler','Metode Cetak Lainnya']);pilihan('alergi',ADA);
    pilihan('paket',['Paket Hemat Klasik','Paket Silver','Paket Gold','Paket Sultan','Paket Super Sultan','Paket Perbaikan','Paket Massal']);cariPasien()}
  const jk=$('#isi [name=jk]');if(jk)jk.parentElement.outerHTML=opsi('jk','Jenis kelamin',['','Laki-laki','Perempuan']);
  const bd=$('[name=bidan]');if(bd){bd.parentElement.outerHTML=opsi('bidan','Diagnosa kebidanan',['','KB 1 bulan','KB 3 bulan','IUD','Implant','HPHT']);
    const a=$('[name=tglacuan]').parentElement;a.hidden=true;a.insertAdjacentHTML('afterend','<p class="full" id="hitung"></p>');
    $('[name=bidan]').onchange=pilihKb;$('[name=tglacuan]').oninput=t.oninput=hitung}
  if(p==='umum'){$('#fu').elements.nama.onchange=$('#fu').elements.alamat.onchange=cekPasien;saringUmum();rapikanUmum();$('#fu').appendChild(tombolTahan($('#fu')))}
}
async function simpan(e){e.preventDefault();const form=e.target,d=Object.fromEntries(new FormData(form));
  if(d.gambar&&d.gambar.size)d.foto=await kecil(d.gambar);delete d.gambar;
  d.obat=ambilObat(form);const tahan=form.dataset.tahan;delete form.dataset.tahan;if(tahan)d.obatTulis=obatDiketik(form);else if(hal!=='obat'&&!cekStok(form,d)){if(form.id==='fu')$('#stokKosong').appendChild(tombolTahan(form));return}if(d.lk){d.luka=await ambilLuka();if(!d.luka)return}delete d.lk;if(tahan){if(!simpanTahan(d))return;form.reset();kataUmum='';buka('umum');return}if(hal==='khitan')d.id='KH-'+Date.now();if(antre(hal==='obat'?'obatbaru':hal,d)===false)return;form.reset();if(hal==='umum')kataUmum='';
  if(hal==='khitan')consent({id:d.id,nama:d.nama,alamat:d.alamat,alergiobat:d.alergi,metodesunat:d.metode});else buka(hal)}
async function muatToken(){const i=$('#fs [name=fonnte]');if(sesi.role!=='owner'){i.placeholder='Khusus Owner';return}
  try{i.value=await api('token');i.disabled=false;i.placeholder='Belum ada token'}catch(x){i.placeholder='Gagal memuat token, buka ulang menu ini saat online';gagal(x)}}
async function atur(e){e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));if(!f.fonnte.disabled)d.ubahToken=true;
  try{toast(await api('setting',d));f.pw.value=f.pwk.value=''}catch(x){gagal(x)}}
function consent(k){
  const id=k.id||'row:'+k._row;
  $('#judul').textContent='Informed Consent';
  $('#isi').innerHTML=`<p>Pasien: <b>${esc(k.nama)}</b></p><form id="fc">${input('keluarga*:Nama keluarga,kerja*:Pekerjaan,hub*:Hubungan dengan pasien,lahir*:Tanggal lahir:date,darah*:Riwayat pendarahan lama,bawaan*:Riwayat penyakit bawaan,organ*:Kelainan organ vital,saksi*:Nama saksi,operator*:Operator sunat')}<div class="full surat"><style>.ttd3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center}.ttd3 canvas{height:auto}@media(max-width:600px){.ttd3{grid-template-columns:1fr}}</style><div id="naskah"></div><div class="ttd3">${[['Pernyataan','keluarga'],['Saksi','saksi'],['Operator Sunat','operator']].map(([n,f])=>`<div><b>TTD ${n}</b><canvas width="600" height="260"></canvas><div data-nama="${f}">-</div><button type="button" class="hapus">Hapus TTD</button></div>`).join('')}</div></div><button>Simpan surat</button><button type="button" onclick="buka('khitan')">Nanti saja</button></form>`;
  ['darah','bawaan','organ'].forEach(n=>pilihan(n,ADA));pilihan('hub',['AYAH','IBU','KAKEK','NENEK','ADIK','SAUDARA']);
  const isiNaskah=()=>{const d=Object.fromEntries(new FormData($('#fc')));$('#naskah').innerHTML=naskahSurat(k,d);document.querySelectorAll('[data-nama]').forEach(e=>e.textContent=d[e.dataset.nama]||'-')};
  $('#fc').oninput=$('#fc').onchange=isiNaskah;isiNaskah();
  const cv=[...document.querySelectorAll('canvas')];
  cv.forEach(c=>{const g=c.getContext('2d');g.lineWidth=5;g.lineCap='round';const xy=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);g.beginPath();g.moveTo(...xy(e))};c.onpointermove=e=>{if(e.buttons){g.lineTo(...xy(e));g.stroke();c.isi=1}};
    c.parentElement.querySelector('.hapus').onclick=()=>{g.clearRect(0,0,c.width,c.height);c.isi=0}});
  $('#fc').onsubmit=e=>{e.preventDefault();if(cv.some(c=>!c.isi))return toast('Ketiga TTD wajib diisi');
    const d=Object.fromEntries(new FormData(e.target));d.id=id;d.nama=k.nama;cv.forEach((c,i)=>d['ttd'+(i+1)]=c.toDataURL());
    antre('consent',d);tampilSurat(k,d)};
}
function naskahSurat(k,d){
  const b=(l,v)=>`<tr><td>${l}</td><td>: ${esc(v||'-')}</td></tr>`,tb=r=>`<table>${r}</table>`;
  return `<h3>SURAT PERSETUJUAN TINDAKAN MEDIS</h3><p class="tengah">Nomor : 503/15781/SIPP.494/Dinkes/2022<br>JL.Raya Pakenjeng Desa Pakenjeng Kec.Pamulihan</p><hr><p>Saya Yang Bertanda tangan dibawah ini :</p>${tb(b('Nama',d.keluarga)+b('Alamat',k.alamat)+b('Pekerjaan',d.kerja)+b('Hubungan dengan Pasien',d.hub))}<br>${tb(b('Nama Pasien',k.nama)+b('Tanggal Lahir',d.lahir?new Date(d.lahir+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}):'')+b('Alamat',k.alamat))}<p><b>RIWAYAT MEDIS</b></p>${tb(b('Riwayat alergi obat-obatan',k.alergiobat||'Tidak ada')+b('Riwayat Pendarahan lama',d.darah)+b('Riwayat penyakit bawaan',d.bawaan)+b('Kelainan Pada organ vital',d.organ))}<p><b>METODE SUNAT</b></p>${tb(b('Metode',k.metodesunat))}<p>Dengan ini menyatakan memberikan persetujuan tindakan medis berupa khitan atau sunat<br>kepada : <b>${esc(k.nama)}</b><br>saya memahami perlunya dan manfaat dari tindakan khitan/sunat termasuk resiko dan komplikasi dari tindakan sesuai dengan yang dijelaskan kepada saya dan bersedia tidak menuntut/menggugat operator akibat tindakan resiko yang mungkin ditimbulkan.<br>Demikian surat ini saya/kami tanda tangani dan memberikan persetujuan tanpa adanya paksaan dari manapun</p><p>yang membuat<br>Garut, ${new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}</p>`;
}
function tampilSurat(k,d){
  const ttd=(j,img,n)=>`<div><b>${j}</b><br><img src="${img}"><br>${esc(n)}</div>`;
  const html=`<div class="surat">${naskahSurat(k,d)}<div class="ttd">${ttd('Pernyataan',d.ttd1,d.keluarga)}${ttd('Saksi',d.ttd2,d.saksi)}${ttd('Operator Sunat',d.ttd3,d.operator)}</div></div>`;
  let c=$('#cetak');if(!c){c=document.createElement('div');c.id='cetak';document.body.appendChild(c)}c.innerHTML=html;
  $('#isi').innerHTML=`<p><button onclick="window.print()">🖨️ Cetak</button> <button onclick="buka('khitan')">Selesai</button></p>${html}`;
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>buka(b.dataset.p));
setInterval(()=>$('#jam').textContent=new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}),1000);
// ===== BARU: PERAWATAN LUKA =====
const JENIS=['Luka Post Operasi','Luka Diabetes Mellitus (DM)','Luka Trauma / Kecelakaan','Luka Bakar','Luka Dekubitus','Luka Infeksi / Abses','Luka Kronis','Luka Lainnya'];
const KONDISI=['Nekrotik / jaringan mati','Terdapat pus / nanah','Eksudat banyak','Eksudat sedang','Eksudat sedikit','Jaringan granulasi','Luka mulai membaik','Luka bersih / kering','Luka menutup','Kondisi lainnya'];
const panelLuka='<div class="full"><label>PERAWATAN LUKA<select name="lk" onchange="pilihLuka(this.value)"><option value="">Tidak</option><option value="Ya">Ya</option></select></label><div id="luka"></div></div>';
const pil=(f,label,a)=>`<label>${label}<select data-f="${f}" onchange="aturLuka(this)" required>${a.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`;
const isian=(f,label,attr='')=>`<label>${label}<input data-f="${f}" ${attr}></label>`;
const blokLuka=()=>`<div class="card lk"><div style="display:grid;gap:8px"><label>Episode<select data-f="tipe" onchange="aturLuka(this)"><option value="baru">Luka baru</option><option value="lama">Luka lama</option></select></label><label hidden>Pilih luka lama<select data-f="id" onchange="aturLuka(this)"></select></label>
${pil('jenis','Jenis luka',[['','- pilih -'],...JENIS.map(v=>[v,v])])}${isian('lokasi','Lokasi luka','list="lokasi" required')}
<div><label>Kondisi luka</label><div class="chips">${KONDISI.map(v=>`<label><input type="checkbox" value="${v}"><span>${v}</span></label>`).join('')}</div></div>
${isian('catatan','Catatan kondisi / evaluasi')}${isian('foto','Foto luka','type="file" accept="image/*"')}
${pil('interval','Kontrol berikutnya',[['','- pilih -'],...[1,2,3,4].map(n=>[n,n+' hari']),['manual','Manual (pilih tanggal)'],['selesai','Luka selesai, tanpa kontrol']])}
<label hidden>Tanggal kontrol<input data-f="tanggal" type="date" onchange="aturLuka(this)"></label><p class="info"></p>
<button type="button" onclick="this.closest('.lk').remove()">Hapus luka ini</button></div></div>`;
function pilihLuka(v){$('#luka').innerHTML=v?`${isian('petugas','Nama petugas','name="petugas" required')}<datalist id="lokasi">${['Kaki kanan','Kaki kiri','Telapak kaki','Tumit','Tangan','Perut','Punggung'].map(x=>`<option value="${x}">`).join('')}</datalist><div id="daftarLuka"></div><button type="button" onclick="tambahLuka()">+ Tambah luka</button>`:'';if(v)tambahLuka()}
function tambahLuka(){$('#daftarLuka').insertAdjacentHTML('beforeend',blokLuka());isiEpisode()}
function isiEpisode(){const f=$('#fu');if(!f)return;const k=rapi(f.elements.nama.value)+'|'+rapi(f.elements.alamat.value),a=(DB.luka||[]).filter(x=>x.k===k);
  document.querySelectorAll('.lk [data-f=id]').forEach(s=>{const v=s.value;s.innerHTML=(a.length?'<option value="">- pilih luka -</option>':'')+a.map(x=>`<option value="${esc(x.id)}">${esc(x.jenis+' · '+x.lokasi)} (${esc(x.rm)}, kontrol ${esc(x.kontrol)})</option>`).join('')+`<option value="-">${a.length?'Tidak ada di daftar':'Belum ada catatan'}, isi manual</option>`;if(a.some(x=>x.id===v))s.value=v;aturLuka(s)})}
function aturLuka(el){const b=el.closest('.lk'),g=f=>b.querySelector(`[data-f=${f}]`);
  const lama=g('tipe').value==='lama',id=g('id'),pakai=lama&&id.value&&id.value!=='-';id.parentElement.hidden=!lama;id.required=lama;
  ['jenis','lokasi'].forEach(f=>{g(f).parentElement.hidden=pakai;g(f).required=!pakai});
  const i=g('interval').value,t=g('tanggal'),awal=$('#fu').elements.tanggal.value;t.parentElement.hidden=i!=='manual';t.required=i==='manual';t.min=awal;
  const d=new Date((i==='manual'?t.value:awal)+'T12:00:00');if(+i)d.setDate(d.getDate()+ +i);
  b.querySelector('.info').textContent=(+i||(i==='manual'&&t.value))?'Kontrol: '+d.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}):''}
async function ambilLuka(){const out=[];
  for(const b of document.querySelectorAll('.lk')){const x={};b.querySelectorAll('[data-f]').forEach(e=>x[e.dataset.f]=e.value);
    if(x.tipe!=='lama'||x.id==='-')x.id='';
    x.kondisi=[...b.querySelectorAll('[type=checkbox]:checked')].map(c=>c.value).join(', ');if(!x.kondisi){toast('Pilih kondisi luka');return null}
    const file=b.querySelector('[data-f=foto]').files[0];x.foto=file?await kecil(file):'';out.push(x)}
  if(!out.length){toast('Isi data luka atau pilih Tidak');return null}
  return out}
// ===== BARU: CETAK DAFTAR BELANJA OBAT (stok habis dan ≤ 10) =====
function daftarBelanja(){
  const sisa=o=>o.sisastok===''?o.stokawal-o.stokkeluar:+o.sisastok;
  // batas belanja: Tablet 60 (6 lembar), jenis lain 2
  const beli=DB.obat.filter(o=>sisa(o)<=(/tablet/i.test(o.jenis)?60:2)).sort((a,b)=>sisa(a)-sisa(b));
  if(!beli.length)return toast('Stok aman, belum ada obat yang perlu dibeli');
  const tgl=new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
  const html=`<div class="surat belanja"><style>.surat.belanja table{table-layout:auto}.surat.belanja th,.surat.belanja td{width:auto;border:1px solid #000;padding:6px;text-align:left}.surat.belanja tr{break-inside:avoid}</style>
  <div class="tengah"><img src="${LOGO}" alt="KidsCare" style="width:150px"><h3>DAFTAR BELANJA OBAT</h3><p>Rumah Sunat Kids Care &amp; BPM Chindy Sri Subagja, Amd.Keb<br>Tanggal: ${tgl}</p></div>
  <table><thead><tr><th>No</th><th>Nama Obat</th><th>Jenis</th><th>Sisa Stok</th><th>Keterangan</th><th>Jumlah Beli</th><th class="layar"></th></tr></thead><tbody>${beli.map((o,i)=>`<tr><td>${i+1}</td><td>${esc(o.namaobat)}</td><td>${esc(o.jenis)}</td><td>${sisa(o)}</td><td>${sisa(o)<=0?'Habis':'Menipis'}</td><td>${kotak('Jumlah')}</td>${hapusBaris}</tr>`).join('')}</tbody></table>
  <div style="margin:32px 0 0 auto;width:240px;text-align:center;break-inside:avoid">Salam hormat kami,<br><br><br><br><b>Chindy Sri Subagja, Amd.Keb</b><br>Rumah Sunat Kids Care</div></div>`;
  let c=$('#cetak');if(!c){c=document.createElement('div');c.id='cetak';document.body.appendChild(c)}c.innerHTML=html;
  $('#judul').textContent='Daftar Belanja Obat';
  $('#isi').innerHTML=`<p><button onclick="salinBelanja();window.print()">🖨️ Cetak / Simpan PDF</button> <button onclick="unduhBelanja()">⬇️ Unduh Excel (CSV)</button> <button onclick="buka('obat')">Kembali</button></p><div class="gulir">${html}</div><p><button type="button" onclick="tambahBelanja()">+ Tambah obat lain</button></p>`;
}
// unduh isi daftar belanja yang tampil di layar (termasuk Jumlah Beli yang diketik)
function unduhBelanja(){
  const sel=c=>{let v=c.querySelector('input')?c.querySelector('input').value:c.textContent;if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const csv=[...document.querySelectorAll('#isi .belanja tr')].map(r=>[...r.cells].filter(c=>!c.classList.contains('layar')).map(sel).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='daftar-belanja-obat-'+new Date().toLocaleDateString('en-CA')+'.csv';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
const kotak=t=>`<input aria-label="${t}" placeholder="..." style="min-width:70px;padding:6px">`;
const hapusBaris='<td class="layar"><button type="button" title="Hapus dari daftar" onclick="this.closest(\'tr\').remove();nomori()">×</button></td>';
function nomori(){document.querySelectorAll('#isi .belanja tbody tr').forEach((r,i)=>r.cells[0].textContent=i+1)}
function tambahBelanja(){$('#isi .belanja tbody').insertAdjacentHTML('beforeend',`<tr><td></td>${['Nama obat','Jenis','Sisa stok','Keterangan','Jumlah'].map(t=>`<td>${kotak(t)}</td>`).join('')}${hapusBaris}</tr>`);nomori()}
// salin isian layar ke lembar cetak (kotak isian jadi teks, tombol hapus dibuang)
function salinBelanja(){const asal=$('#isi .belanja');if(!asal)return;const c=asal.cloneNode(true),isi=asal.querySelectorAll('input');
  c.querySelectorAll('input').forEach((el,i)=>el.replaceWith(isi[i].value));c.querySelectorAll('.layar').forEach(e=>e.remove());$('#cetak').replaceChildren(c)}
addEventListener('beforeprint',salinBelanja);

// ===== BARU: FORM UMUM LEBIH RINGKAS =====
const LAB=['Cek asam urat','Cek gula darah','Cek kolesterol'];
function rapikanUmum(){
  const f=$('#fu'),kotakTtv=document.createElement('div');kotakTtv.className='full';
  kotakTtv.innerHTML='<h3 style="margin:6px 0">Pemeriksaan TTV</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px"></div>';
  f.elements.td.parentElement.before(kotakTtv);
  [['td','Tekanan darah (mmHg)'],['nadi','Nadi (x/menit)'],['rr','Respirasi (x/menit)'],['suhu','Suhu (°C)'],['bb','Berat badan (kg)']].forEach(([n,l])=>{const el=f.elements[n].parentElement;el.firstChild.textContent=l;kotakTtv.lastChild.appendChild(el)});
  f.elements.lab.parentElement.remove();
  kotakTtv.insertAdjacentHTML('afterend',`<details class="full" id="lab"><summary style="cursor:pointer;font-weight:700;font-size:18px;padding:8px 0">🧪 Tambah Lab</summary><input type="hidden" name="lab"><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start">${LAB.map(n=>`<div><label style="display:flex;gap:8px;align-items:center;border:1px solid var(--g);border-radius:14px;padding:10px 16px;font-size:15px;cursor:pointer"><input type="checkbox" value="" data-lab="${n}" style="width:auto;min-height:0">${n}</label><input data-hasil="${n}" placeholder="Hasil (boleh kosong)" hidden style="margin-top:6px"></div>`).join('')}</div></details>`);
  $('#lab').oninput=$('#lab').onchange=()=>{f.elements.lab.value=[...f.querySelectorAll('[data-lab]')].map(c=>{const h=f.querySelector(`[data-hasil="${c.dataset.lab}"]`);h.hidden=!c.checked;c.value=c.checked?'1':'';
    return c.checked?c.dataset.lab+(h.value.trim()?': '+h.value.trim():''):''}).filter(Boolean).join('; ')};
  f.insertAdjacentHTML('beforebegin','<p><button type="button" onclick="consentUmum({})">📝 Informed consent baru</button></p>');
}
// ===== BARU: ANTREAN OFFLINE =====
$('#net').insertAdjacentHTML('afterend','<p><button type="button" onclick="sinkron(true)">🔄 Kirim & muat ulang</button> <button type="button" onclick="lihatAntrean()">📤 Antrean</button></p>');
function lihatAntrean(){
  const q=baca('q',[]),x=baca('ditolak',[]),nama=a=>esc(a.d.nama||a.aksi)+' · '+esc(a.aksi)+(a.d.tanggal?' · '+esc(a.d.tanggal):'');
  $('#judul').textContent='Antrean';
  $('#isi').innerHTML=`<div id="antrean">${daftarTahan()}<h3>Menunggu terkirim (${q.length})</h3>${q.map((a,i)=>`<div class="card">${nama(a)} <button onclick="hapusAntrean('${a.d.uid}')">Hapus</button>${a.aksi==='umum'||a.aksi==='khitan'?` <button onclick="editAntrean('q','${a.d.uid}')">Edit data</button>`:''}${a.aksi==='umum'?`<br><button onclick="tarik('q','${a.d.uid}')">Ubah obat</button> <button onclick="consentUmum(baca('q',[])[${i}]?.d||{})">Informed consent</button>`:''}</div>`).join('')||'<p>Kosong</p>'}<h3>Ditolak (${x.length})</h3>${x.map((a,i)=>`<div class="card">${nama(a)}<br>${a.aksi==='umum'?`<button onclick="tarik('ditolak','${a.d.uid}')">Ubah obat</button> `:''}<button onclick="ulangi(${i})">Kirim ulang</button> <button onclick="buang(${i})">Hapus</button></div>`).join('')||'<p>Kosong</p>'}</div>`;
}
function ulangi(i){const x=baca('ditolak',[]),a=x.splice(i,1)[0];if(!a)return;tulis('q',baca('q',[]).concat(a));tulis('ditolak',x);lihatAntrean();sinkron()}
function buang(i){const x=baca('ditolak',[]);x.splice(i,1);tulis('ditolak',x);lihatAntrean()}
// ===== BARU: INFORMED CONSENT PASIEN UMUM =====
function naskahUmum(d){
  const tb=(n,u,a,i)=>`<table>${[['Nama',n],['Umur',u],['Alamat',a],['No Identitas',i]].map(r=>`<tr><td>${r[0]}</td><td>: ${esc(r[1])}</td></tr>`).join('')}</table>`;
  return `<style>.surat.cu,.surat.cu *{font-family:'Times New Roman',serif}</style><h3>INFORMED CONSENT</h3><p>Saya yang bertanda tangan dibawah ini :</p>${tb(d.nama,d.umur,d.alamat,d.nik)}
<p>Dengan ini menyatakan dengan sesungguhnya telah memberikan<br><b>persetujuan</b><br>Untuk dilakukan tindakan berupa : ${esc(d.tindakan)}<br>Terhadap ${esc(d.hubungan)} dengan :</p>${tb(d.pnama,d.pumur,d.palamat,d.pnik)}
<p style="text-indent:36px">Saya telah menyatakan dengan sesungguhnya tanpa paksaan bahwa saya Telah diberikan informasi dan penjelasan serta peringatan bahaya dan resiko. Serta kemungkinan yang timbul apabila tidak dilakukan tindakan, Telah saya pahami sepenuhnya informasi dan penjelasan yang telah diberikan.</p>
<p>Yang menyatakan,</p><p style="text-align:right">${esc(d.kota)}, ${esc(String(d.tanggal||'').split('-').reverse().join('/'))}</p>`;
}
const isiSendiri=d=>{if(d.hubungan==='Saya Sendiri'){d.pnama=d.nama;d.pumur=d.umur;d.palamat=d.alamat;d.pnik=d.nik}return d};
function consentUmum(p){
  const kolom=[['Saksi','saksi'],['Petugas','petugas'],['Yang memberi pernyataan','nama']];
  const f=(n,l,v='',a='')=>`<label>${l}<input name="${n}" value="${esc(v)}" ${a}></label>`;
  $('#judul').textContent='Informed Consent Pasien Umum';
  $('#isi').innerHTML=`<form id="fk">${f('nama','Nama yang menyatakan',p.nama,'required')}${f('umur','Umur',p.umur,'required')}${f('alamat','Alamat',p.alamat,'required')}${f('nik','No Identitas',p.nik)}${f('tindakan','Tindakan','','required')}${opsi('hubungan','Tindakan terhadap',['Saya Sendiri','Anak Saya','Istri Saya','Suami Saya','Orang Tua Saya','Keluarga Saya'])}
<div class="full" id="lain" hidden><div style="display:grid;gap:8px">${f('pnama','Nama pasien',p.nama)}${f('pumur','Umur pasien',p.umur)}${f('palamat','Alamat pasien',p.alamat)}${f('pnik','No Identitas pasien')}</div></div>
${f('kota','Kota','GARUT','required')}${f('tanggal','Tanggal',new Date().toLocaleDateString('en-CA'),'type="date" required')}${f('saksi','Nama saksi (boleh kosong)')}${f('petugas','Nama petugas',baca('petugas',''),'required')}
<div class="full surat cu"><style>.ttd3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center}.ttd3 canvas{height:auto}@media(max-width:600px){.ttd3{grid-template-columns:1fr}}</style><div id="naskah"></div><div class="ttd3">${kolom.map(([l,n])=>`<div>${l}<canvas width="600" height="260"></canvas><div data-nama="${n}"></div><button type="button" class="hapus">Hapus TTD</button></div>`).join('')}</div></div>
<button>Simpan surat</button><button type="button" onclick="buka('umum')">Batal</button></form>`;
  const form=$('#fk'),data=()=>isiSendiri(Object.fromEntries(new FormData(form)));
  const segar=()=>{const d=data();$('#lain').hidden=d.hubungan==='Saya Sendiri';$('#naskah').innerHTML=naskahUmum(d);form.querySelectorAll('[data-nama]').forEach(e=>e.textContent=d[e.dataset.nama]||'')};
  form.oninput=form.onchange=segar;segar();
  const cv=[...form.querySelectorAll('canvas')];
  cv.forEach(c=>{const g=c.getContext('2d');g.lineWidth=5;g.lineCap='round';const xy=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);g.beginPath();g.moveTo(...xy(e))};c.onpointermove=e=>{if(e.buttons){g.lineTo(...xy(e));g.stroke();c.isi=1}};
    c.parentElement.querySelector('.hapus').onclick=()=>{g.clearRect(0,0,c.width,c.height);c.isi=0}});
  form.onsubmit=e=>{e.preventDefault();if(!cv[1].isi||!cv[2].isi)return toast('TTD petugas dan pemberi pernyataan wajib diisi');
    const d=data(),ttd=c=>c.isi?c.toDataURL('image/png'):'';d.kunjungan=p.id||'';d.ttd2=ttd(cv[0]);d.ttd3=ttd(cv[1]);d.ttd1=ttd(cv[2]);
    if(antre('consentumum',d)===false)return;tulis('petugas',d.petugas);
    const html=`<div class="surat cu">${naskahUmum(d)}<div class="ttd">${[['Saksi',d.ttd2,d.saksi],['Petugas',d.ttd3,d.petugas],['Yang memberi pernyataan',d.ttd1,d.nama]].map(([l,img,n])=>`<div>${l}<br>${img?`<img src="${img}">`:'<div style="height:60px"></div>'}<br>${esc(n)}</div>`).join('')}</div></div>`;
    let c=$('#cetak');if(!c){c=document.createElement('div');c.id='cetak';document.body.appendChild(c)}c.innerHTML=html;
    $('#isi').innerHTML=`<p><button onclick="window.print()">🖨️ Cetak</button> <button onclick="buka('umum')">Selesai</button></p>${html}`;sinkron()};
}

// ===== BARU: PERINGATAN STOK KOSONG (isian tidak hilang) =====
const obatSama=(o,x)=>o.namaobat===x.nama&&(x.jenis===undefined||o.jenis===x.jenis);
function sisaObat(o){ // stok dikurangi yang masih menunggu di antrean
  const s=o.sisastok===''?o.stokawal-o.stokkeluar:+o.sisastok;
  return s+(tambahanStok.get(o.namaobat+'|'+o.jenis)||0)-baca('q',[]).reduce((n,a)=>n+(a.d.obat||[]).filter(x=>obatSama(o,x)).reduce((m,x)=>m+ +x.qty,0),0);
}
function cekStok(form,d){
  $('#stokKosong')?.remove();
  const pakai=new Map(),kurang=[];
  [...form.querySelectorAll('.obat')].forEach(baris=>{
    const[nama,jenis]=baris.querySelector('[name=o]').value.split('\t');if(!nama)return;
    const o=DB.obat.find(x=>obatSama(x,{nama,jenis}));if(!o)return;
    const qty=+baris.querySelector('[name=q]').value||1,total=(pakai.get(o)||0)+qty;
    if(total>sisaObat(o))kurang.push({baris,o,qty});else pakai.set(o,total);
  });
  if(!kurang.length)return true;
  if(form.dataset.lewati){delete form.dataset.lewati;
    d.obatKosong=kurang.map(k=>k.o.namaobat+' x'+k.qty);
    d.obat=d.obat.filter(x=>!kurang.some(k=>obatSama(k.o,x)&&+x.qty===k.qty));return true;}
  const kata=n=>String(n).toLowerCase().split(/\s+/)[0];
  const box=document.createElement('div');box.id='stokKosong';box.className='card full';box.style.borderLeftColor='#C0392B';
  box.innerHTML='<b>⚠️ Stok obat tidak cukup. Isian pasien tetap aman.</b>';
  kurang.forEach(k=>{
    const mirip=DB.obat.filter(o=>o!==k.o&&sisaObat(o)>=k.qty&&(k.o.golongan?o.golongan===k.o.golongan:kata(o.namaobat)===kata(k.o.namaobat))).slice(0,5);
    box.insertAdjacentHTML('beforeend',`<p>${esc(k.o.namaobat)} (${esc(k.o.jenis)}): sisa ${sisaObat(k.o)}, diminta ${k.qty}</p>`);
    mirip.forEach(o=>{const b=document.createElement('button');b.type='button';b.style.margin='0 6px 6px 0';b.textContent=`Ganti: ${o.namaobat} · ${o.jenis} (sisa ${sisaObat(o)})`;
      b.onclick=()=>{k.baris.querySelector('[name=o]').value=o.namaobat+'\t'+o.jenis;k.baris.querySelector('input[type=search]').value=labelObat(o);box.remove()};box.appendChild(b)});
    if(!mirip.length)box.insertAdjacentHTML('beforeend','<p><small>Belum ada saran. Cari obat lain di kolom obat.</small></p>');
  });
  box.insertAdjacentHTML('beforeend','<p><small>Pastikan dosis, alergi, dan kecocokan obat pengganti diperiksa petugas.</small></p><button type="button">Simpan tanpa obat yang kosong</button> <button type="button">Kembali ubah obat</button>');
  const[simpanSaja,kembali]=[...box.querySelectorAll('button')].slice(-2);
  simpanSaja.onclick=()=>{form.dataset.lewati='1';box.remove();form.requestSubmit()};
  kembali.onclick=()=>box.remove();
  form.appendChild(box);box.scrollIntoView({block:'center'});
  return false;
}

// ===== BARU: SIMPAN KE ANTREAN DAN GANTI OBAT =====
const obatDiketik=form=>[...form.querySelectorAll('.obat')].filter(b=>!b.querySelector('[name=o]').value).map(b=>{const t=b.querySelector('input[type=search]').value.trim();return t?t+' x'+(b.querySelector('[name=q]').value||1):''}).filter(Boolean);
function tombolTahan(form){const b=document.createElement('button');b.type='button';b.className='full';b.textContent='💾 Simpan ke antrean (ganti obat nanti)';
  b.onclick=()=>{form.querySelectorAll('.obat input[type=search]').forEach(i=>i.setCustomValidity(''));form.dataset.tahan='1';
    if(!form.checkValidity()){delete form.dataset.tahan;return form.reportValidity()}form.requestSubmit()};return b}
function simpanTahan(d){d.uid=d.uid||Date.now()+'-'+Math.random().toString(36).slice(2);
  try{localStorage.setItem('tahan',JSON.stringify(baca('tahan',[]).filter(x=>x.uid!==d.uid).concat(d)))}catch(e){alert('Memori HP penuh, data BELUM tersimpan.');return false}
  toast('Tersimpan di antrean, belum dikirim');return true}
const resepTeks=d=>(d.obat||[]).map(o=>o.nama+' x'+o.qty).concat(d.obatTulis||[]).join(', ')||'belum ada obat';
const daftarTahan=()=>{const t=baca('tahan',[]);return `<h3>Perlu ganti obat (${t.length})</h3>${t.map(d=>`<div class="card"><b>${esc(d.nama)}</b> · ${esc(d.tanggal)}<br>HP: ${esc(d.hp||'-')}<br>Resep: ${esc(resepTeks(d))}<br><button onclick="ubahObat('${d.uid}')">Ubah obat & kirim</button> <button onclick="hapusTahan('${d.uid}')">Hapus</button> <button onclick="editAntrean('tahan','${d.uid}')">Edit data</button></div>`).join('')||'<p>Kosong</p>'}`};
function hapusTahan(uid){if(!confirm('Hapus data pasien ini dari antrean?'))return;tulis('tahan',baca('tahan',[]).filter(x=>x.uid!==uid));lihatAntrean()}
// pindahkan dari antrean kirim atau daftar ditolak agar bisa diubah tanpa ikut terkirim
function tarik(dari,uid){const a=baca(dari,[]),i=a.findIndex(x=>x.d.uid===uid);
  if(i<0||(dari==='q'&&i===0&&sibuk))return toast('Data sedang atau sudah terkirim');
  if(!simpanTahan(a[i].d))return;a.splice(i,1);tulis(dari,a);ubahObat(uid)}
function ubahObat(uid){const d=baca('tahan',[]).find(x=>x.uid===uid);if(!d)return lihatAntrean();
  $('#judul').textContent='Ubah Resep';
  $('#isi').innerHTML=`<form id="fe"><p class="full"><b>${esc(d.nama)}</b> · HP ${esc(d.hp||'-')}<br>Resep tersimpan: ${esc(resepTeks(d))}</p>${obatRow()}<button class="full">Simpan & kirim</button><button type="button" class="full" onclick="lihatAntrean()">Kembali (tetap di antrean)</button></form>`;
  (d.obat||[]).forEach((o,i)=>{if(i)$('#resep').insertAdjacentHTML('beforeend',barisObat());const r=$('#resep').lastElementChild,m=DB.obat.find(x=>obatSama(x,o));
    r.querySelector('[name=o]').value=o.nama+'\t'+(o.jenis||'');r.querySelector('input[type=search]').value=m?labelObat(m):o.nama;r.querySelector('[name=q]').value=o.qty;r.querySelector('[name=d]').value=o.dosis||''});
  $('#fe').onsubmit=e=>{e.preventDefault();const f=e.target,baru={...d,obat:ambilObat(f)};delete baru.obatTulis;delete baru.obatKosong;
    if(!cekStok(f,baru))return;if(antre('umum',baru)===false)return;tulis('tahan',baca('tahan',[]).filter(x=>x.uid!==uid));lihatAntrean()};
}

// ===== BARU: PENANDA CONSENT DAN HAPUS DATA =====
const isoTgl=s=>{const m=String(s||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:String(s||'').slice(0,10)};
function tandaConsent(p,r){
  const C=DB.consent;if(!C)return '';
  const id=r.id||'row:'+r._row,q=baca('q',[]),sama=(n,a,t)=>rapi(n)===rapi(r.nama)&&rapi(a)===rapi(r.alamat)&&isoTgl(t)===isoTgl(r.tanggalkunjungan);
  const sudah=p==='khitan'?C.khitan.includes(id)||q.some(a=>a.aksi==='consent'&&a.d.id===id)
    :C.umum.some(c=>c.id?c.id===id:sama(c.nama,c.alamat,c.tgl))||q.some(a=>a.aksi==='consentumum'&&(a.d.kunjungan?a.d.kunjungan===id:sama(a.d.pnama,a.d.palamat,a.d.tanggal)));
  return `<br><span class="wa ${sudah?'ok':'no'}">${sudah?'✅ Consent sudah TTD':'⚠️ Consent belum TTD'}</span>`;
}
const tombolHapus=(p,id,r)=>sesi.role==='owner'?` <button type="button" style="background:#C0392B" data-id="${id}" data-p="${p}" onclick="hapusPasien(this)">Hapus data</button>`:'';
function hapusPasien(b){const p=b.dataset.p,id=b.dataset.id,i=DB[p].findIndex(x=>(x.id||'row:'+x._row)===id),r=DB[p][i];
  if(!r||!confirm('Hapus data '+r.nama+'? Data juga hilang dari sheet di spreadsheet, dan stok obat pada resepnya dikembalikan.'))return;
  if(antre('hapuspasien',{jenis:p,id,nama:r.nama})===false)return;DB[p].splice(i,1);tulis('db',DB);buka(p)}
function hapusAntrean(uid){const q=baca('q',[]),i=q.findIndex(a=>a.d.uid===uid);
  if(i<0||(i===0&&sibuk))return toast('Data sedang atau sudah terkirim');
  if(!confirm('Hapus dari antrean? Data ini tidak akan dikirim.'))return;q.splice(i,1);tulis('q',q);lihatAntrean()}
// ===== BARU: SCAN QR / BARCODE OBAT =====
let kamera=null;
function matikanKamera(){const k=kamera;kamera=null;if(k)k.stop().catch(()=>{})}
const muatPemindai=()=>window.Html5Qrcode?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.appendChild(s)});
const bacaKode=t=>{t=String(t).trim();const m=t.match(/\(90\)\s*([A-Za-z0-9]+)/)||t.match(/\(01\)\s*(\d{14})/)||t.match(/^\]?[dQC]?\d?01(\d{14})/);return m?m[1]:t};
async function pindaiObat(){
  matikanKamera();
  $('#wadahPindai').innerHTML=`<div id="pindai" class="card"><div id="kamera" style="max-width:360px"></div><label>Atau foto kode<input type="file" accept="image/*" capture="environment" id="fotoKode"></label><label>Atau ketik / pakai alat scan<input id="ketikKode" autocomplete="off"></label><div id="hasilKode"></div></div>`;
  $('#ketikKode').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();hasilPindai(e.target.value)}};
  try{await muatPemindai()}catch(e){return toast('Pemindai gagal dimuat, butuh internet')}
  if(!$('#kamera'))return;
  $('#fotoKode').onchange=async e=>{const f=e.target.files[0];if(!f)return;matikanKamera();try{hasilPindai(await new Html5Qrcode('kamera').scanFile(f,false))}catch(x){toast('Kode tidak terbaca, coba foto lebih dekat')}};
  const k=new Html5Qrcode('kamera');
  try{await k.start({facingMode:'environment'},{fps:10,qrbox:220},t=>{matikanKamera();hasilPindai(t)});kamera=k}catch(e){toast('Kamera tidak bisa dibuka. Pakai foto kode.')}
}
function hasilPindai(teks){
  const kode=bacaKode(teks),box=$('#hasilKode');if(!kode||!box)return;
  const i=DB.obat.findIndex(o=>o.kodeqr===kode);$('#fb [name=qr]').value=i<0?kode:'';
  box.innerHTML=`<p>Kode: <b>${esc(kode)}</b><br>${i<0?'Kode baru. Pilih obat yang sudah ada, atau isi formulir obat baru di bawah.':'Obat dikenali.'}</p>
<label>Obat<select id="obatKode"><option value="">- obat baru -</option>${DB.obat.map((o,n)=>`<option value="${n}" ${n===i?'selected':''}>${esc(labelObat(o))}</option>`).join('')}</select></label><label>Jumlah masuk<input id="jumlahKode" type="number" min="1"></label><button type="button" id="tambahStok">Tambah stok</button>`;
  $('#tambahStok').onclick=()=>{const o=DB.obat[$('#obatKode').value],n=+$('#jumlahKode').value;
    if($('#obatKode').value===''){$('#fb [name=qr]').value=kode;return $('#fb [name=nama]').focus()}
    if(!(n>0))return toast('Isi jumlah masuk');
    if(antre('obatstok',{kode,nama:o.namaobat,jenis:o.jenis,jumlah:n})===false)return;o.kodeqr=kode;buka('obat')};
}

// Dijalankan paling akhir, setelah semua fitur siap

// ===== BARU: KETERANGAN STOK DI BARIS OBAT =====
function ketStok(baris,kosong){
  if(!baris)return;let el=baris.querySelector('.ketstok');
  if(!el){el=document.createElement('small');el.className='ketstok';el.style.cssText='grid-column:1/-1;color:#C0392B;font-weight:700';baris.appendChild(el)}
  const[n,j]=baris.querySelector('[name=o]').value.split('\t'),o=n&&DB.obat.find(x=>obatSama(x,{nama:n,jenis:j})),q=+baris.querySelector('[name=q]').value||1;
  el.textContent=kosong?'⚠️ '+kosong.namaobat+' KOSONG. Pilih obat lain.':o&&q>sisaObat(o)?'⚠️ Stok '+o.namaobat+' hanya '+sisaObat(o)+'. Kurangi jumlah atau pilih obat lain.':'';
}
addEventListener('input',e=>{if(e.target.name==='q')ketStok(e.target.closest('.obat'))});

// ===== BARU: EDIT DATA PASIEN =====
const tambahanStok=new Map(); // stok resep lama dianggap tersedia saat resep diedit
// [kolom di sheet, nama isian di formulir, label, tipe]
const EDIT={umum:[['nama','nama','Nama'],['alamat','alamat','Alamat'],['jeniskelamin','jk','Jenis kelamin'],['umur','umur','Umur'],['keluhan','keluhan','Keluhan'],['tanggalkunjungan','tanggal','Tanggal','date'],['tekanandarah','td','Tekanan darah'],['nadi','nadi','Nadi'],['respirasi','rr','Respirasi'],['suhu','suhu','Suhu'],['beratbadan','bb','Berat badan'],['lab','lab','Lab'],['diagnosamedis','medis','Diagnosa medis'],['diagnosakeperawatan','kep','Diagnosa keperawatan'],['diagnosakebidanan','bidan','Diagnosa kebidanan'],['pemasukan','bayar','Pemasukan'],['nohandphone','hp','No handphone']],
khitan:[['nama','nama','Nama'],['nik','nik','NIK'],['alamat','alamat','Alamat'],['umur','umur','Umur'],['tanggalkunjungan','tanggal','Tanggal','date'],['metodesunat','metode','Metode sunat'],['alergiobat','alergi','Alergi obat'],['beratbadan','bb','Berat badan'],['nowhatsap','hp','No WhatsApp'],['paketyangdipilih','paket','Paket']]};
function tombolEdit(p,id){return ` <button type="button" data-id="${id}" onclick="editPasien('${p}',this.dataset.id)">Edit</button>`}
const isianEdit=(p,ambil)=>EDIT[p].map(([k,f,l,t])=>`<label>${l}<input name="${k}" type="${t||'text'}" value="${esc(ambil(k,f))}" ${k==='nama'?'required':''}></label>`).join('');
const pecahResep=teks=>String(teks||'').replace(/\[BELUM DIBERIKAN[^\]]*\]/g,'').split(',').map(t=>t.trim().match(/^(.+) x(\d+(?:\.\d+)?)(?:\s+(\S+))?$/)).filter(Boolean)
  .map(m=>({o:DB.obat.find(o=>o.namaobat===m[1]||o.namaobat+' ('+o.jenis+')'===m[1]),qty:+m[2],dosis:m[3]||''})).filter(x=>x.o);
function editPasien(p,id){
  const r=DB[p].find(x=>(x.id||'row:'+x._row)===id);if(!r)return;tambahanStok.clear();
  const awal=k=>k==='tanggalkunjungan'?isoTgl(r[k]):String(r[k]??''),resep=p==='umum'?r.resep:r.obatyangdiberikan,bisaResep=/^(PU|KH)-/.test(r.id||'');
  $('#judul').textContent='Edit Data Pasien';
  $('#isi').innerHTML=`<form id="fe">${isianEdit(p,awal)}<p class="full">Resep sekarang: <b>${esc(resep||'-')}</b></p>${bisaResep?'<label class="full" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="gantiResep" style="width:auto">Ganti resep (stok ikut disesuaikan)</label><div class="full" id="areaResep"></div>':''}<button class="full">Simpan perubahan</button><button type="button" class="full" onclick="buka('${p}')">Batal</button></form>`;
  const cek=$('#gantiResep');if(cek)cek.onchange=()=>{tambahanStok.clear();const a=$('#areaResep');if(!cek.checked)return a.innerHTML='';
    const lama=pecahResep(resep);lama.forEach(x=>{const k=x.o.namaobat+'|'+x.o.jenis;tambahanStok.set(k,(tambahanStok.get(k)||0)+x.qty)});
    a.innerHTML=obatRow();lama.forEach((x,i)=>{if(i)$('#resep').insertAdjacentHTML('beforeend',barisObat());const b=$('#resep').lastElementChild;
      b.querySelector('[name=o]').value=x.o.namaobat+'\t'+x.o.jenis;b.querySelector('input[type=search]').value=x.o.namaobat+' · '+x.o.jenis;b.querySelector('[name=q]').value=x.qty;b.querySelector('[name=d]').value=x.dosis})};
  $('#fe').onsubmit=e=>{e.preventDefault();const f=e.target,ubah={};EDIT[p].forEach(([k])=>{const v=f.elements[k].value;if(v!==awal(k))ubah[k]=v});
    const d={jenis:p,id,nama:r.nama,ubah};if(cek&&cek.checked){d.gantiObat=true;d.obat=ambilObat(f);
      const pakai={};if(d.obat.some(x=>{const o=DB.obat.find(y=>obatSama(y,x)),k=x.nama+'|'+x.jenis;pakai[k]=(pakai[k]||0)+ +x.qty;return o&&pakai[k]>sisaObat(o)}))return toast('Stok obat tidak cukup');}
    if(!d.gantiObat&&!Object.keys(ubah).length)return buka(p);
    if(antre('editpasien',d)===false)return;Object.assign(r,ubah);tulis('db',DB);buka(p)};
}
function editAntrean(dari,uid){
  const cari=()=>{const a=baca(dari,[]),i=a.findIndex(x=>(dari==='q'?x.d:x).uid===uid);return{a,i,d:i<0?null:dari==='q'?a[i].d:a[i],p:dari==='q'&&i>=0?a[i].aksi:'umum'}};
  const s=cari();if(!s.d||(dari==='q'&&s.i===0&&sibuk))return toast('Data sedang atau sudah terkirim');
  $('#judul').textContent='Edit Data Antrean';
  $('#isi').innerHTML=`<form id="fe">${isianEdit(s.p,(k,f)=>s.d[f]??'')}<button class="full">Simpan perubahan</button><button type="button" class="full" onclick="lihatAntrean()">Batal</button></form>`;
  $('#fe').onsubmit=e=>{e.preventDefault();const t=cari();if(!t.d||(dari==='q'&&t.i===0&&sibuk))return toast('Data sedang atau sudah terkirim');
    EDIT[t.p].forEach(([k,f])=>t.d[f]=e.target.elements[k].value);tulis(dari,t.a);lihatAntrean();sinkron()};
}
// ===== BARU: FILTER STOK DAN TAMBAH STOK LANGSUNG =====
var filterObat='semua';
var SARING={semua:['Semua',()=>true],kosong:['Kosong',n=>n<=0],menipis:['Menipis (1-10)',n=>n>0&&n<=10],ada:['Tersedia (>10)',n=>n>10]};
function tombolSaring(){const el=$('#saringStok');if(!el)return;
  el.innerHTML=Object.entries(SARING).map(([k,[l,uji]])=>`<button type="button" class="pil ${k===filterObat?'on':''}" onclick="filterObat='${k}';cariTabel()">${l} (${DB.obat.filter(o=>uji(sisaObat(o))).length})</button>`).join(' ')}
function tambahStokObat(row){
  const o=DB.obat.find(x=>x._row===row);if(!o)return;
  const isi=prompt('Tambah stok '+o.namaobat+' ('+o.jenis+')\nSisa sekarang: '+sisaObat(o)+'\n\nJumlah yang BARU DIBELI:');if(isi===null)return;
  const n=Number(isi);if(!Number.isInteger(n)||n<=0)return toast('Isi angka jumlah beli, misalnya 50');
  const lama=o.sisastok===''?o.stokawal-o.stokkeluar:+o.sisastok;
  if(antre('obatstok',{nama:o.namaobat,jenis:o.jenis,jumlah:n})===false)return;
  o.stokawal=(+o.stokawal||0)+n;o.sisastok=String(lama+n);tulis('db',DB);buka('obat');
}
// ===== BARU: PENJUALAN FARMASI & STRUK THERMAL =====
$('#pw').onkeydown=e=>{if(e.key==='Enter')masuk()};
const angka=v=>+String(v??'').replace(/\D/g,'')||0,rp=v=>'Rp '+angka(v).toLocaleString('id-ID');
const JENIS_OBAT=['Tablet','Sirop','Salep','Cream Racikan','Injek','Vial','Ampul','Cairan','Alkes'];
function pilihJenis(f,v){f.elements.jenis.parentElement.outerHTML=opsi('jenis','Jenis',['',...new Set([...JENIS_OBAT,v].filter(Boolean))]);f.elements.jenis.value=v;f.elements.jenis.required=true}
let keranjang=[];
function halJual(){
  $('#isi').innerHTML=`<form id="fj"><label class="full">Nama obat · jenis<div class="cari"><input type="search" id="cariJual" placeholder="Ketik nama atau jenis obat..." autocomplete="off" oninput="saringJual()" onfocus="saringJual()" onkeydown="if(event.key==='Enter'){event.preventDefault();$('#hasilJual button:enabled')?.click()}"><input type="hidden" name="o"><div class="hasil" id="hasilJual" hidden></div></div></label><label>Harga satuan<input name="harga" readonly></label><label>Harga jual (per item)<input name="jual" type="number" min="1" required></label><label>Jumlah<input name="qty" type="number" min="1" value="1" required></label><button class="full">+ Masukkan</button></form><div id="keranjang"></div>`;
  const f=$('#fj');
  f.onsubmit=e=>{e.preventDefault();const o=DB.obat.find(x=>x.namaobat+'\t'+x.jenis===f.elements.o.value);if(!o)return toast('Pilih obat dari daftar');const qty=+f.qty.value,ada=keranjang.filter(x=>obatSama(o,x)).reduce((n,x)=>n+x.qty,0);
    if(ada+qty>sisaObat(o))return toast('Stok tidak cukup, sisa '+sisaObat(o));
    keranjang.push({nama:o.namaobat,jenis:o.jenis,harga:angka(o.hargasatuan),jual:+f.jual.value,qty});halJual()};
  if(!keranjang.length)return;
  const total=keranjang.reduce((n,x)=>n+x.jual*x.qty,0);
  $('#keranjang').innerHTML=keranjang.map((x,i)=>`<div class="card">${esc(x.nama)} · ${esc(x.jenis)}<br>${x.qty} x ${rp(x.jual)} <button onclick="keranjang.splice(${i},1);halJual()">×</button></div>`).join('')+`<h3>Total ${rp(total)}</h3><button onclick="bayarJual()">Simpan & cetak struk</button>`;
}
function saringJual(){const f=$('#fj'),box=$('#hasilJual'),kata=$('#cariJual').value.toLowerCase().split(/\s+/).filter(Boolean);
  f.elements.o.value='';f.harga.value='';
  box.innerHTML=DB.obat.map((o,i)=>[o,i]).filter(([o])=>kata.every(k=>(o.namaobat+' '+o.jenis).toLowerCase().includes(k))).map(([o,i])=>`<button type="button" ${sisaObat(o)<=0?'disabled style="color:#C0392B"':''} onclick="pilihJual(${i})">${esc(labelObat(o))}${sisaObat(o)<=0?' <b>(KOSONG)</b>':''}</button>`).join('')||'<p>Obat tidak ditemukan</p>';box.hidden=false}
function pilihJual(i){const o=DB.obat[i],f=$('#fj');f.elements.o.value=o.namaobat+'\t'+o.jenis;$('#cariJual').value=labelObat(o);f.harga.value=rp(o.hargasatuan)+(/tablet/i.test(o.jenis)&&angka(o.hargasatuan)?' per 10 (≈ '+rp(Math.round(angka(o.hargasatuan)/10))+'/butir)':'');$('#hasilJual').hidden=true}
function bayarJual(){const d={id:'PJ-'+Date.now(),nama:'Penjualan Farmasi',tanggal:new Date().toLocaleDateString('en-CA'),obat:keranjang};
  if(antre('jual',d)===false)return;keranjang=[];cetakStruk(dataStruk('jual',d))}
function dataStruk(aksi,d){
  const baris=aksi==='jual'?d.obat.map(x=>[`${x.nama} ${x.qty}x${rp(x.jual)}`,rp(x.qty*x.jual)]):[['Pasien',d.nama],...(aksi==='khitan'&&d.paket?[['Paket',d.paket]]:[]),...(d.obat||[]).map(o=>[o.nama,'x'+o.qty])];
  const total=aksi==='jual'?d.obat.reduce((n,x)=>n+x.qty*x.jual,0):angka(d.bayar);
  return{judul:{jual:'PENJUALAN FARMASI',umum:'PASIEN UMUM',khitan:'KHITAN'}[aksi],tanggal:d.tanggal,baris,total};
}
function catatStruk(aksi,d){if(['umum','khitan','jual'].includes(aksi))tulis('riwayat',[{nama:d.nama,...dataStruk(aksi,d)},...baca('riwayat',[])].slice(0,30))}
function strukKartu(p,id){const r=DB[p].find(x=>(x.id||'row:'+x._row)===id),obat=p==='umum'?r.resep:r.obatyangdiberikan;
  cetakStruk({judul:p==='umum'?'PASIEN UMUM':'KHITAN',tanggal:r.tanggalkunjungan,total:angka(r.pemasukan),baris:[['Pasien',r.nama],...(r.paketyangdipilih?[['Paket',r.paketyangdipilih]]:[]),...(obat?[['Obat',obat]]:[])]})}
const SALAM='Terimakasih telah Mempercayakan kesehatan anda bersama kami semoga lekas sembuh';
function teksStruk(s,n){
  const tengah=t=>(t.match(new RegExp(`.{1,${n}}(\\s|$)`,'g'))||[t]).map(x=>' '.repeat(Math.max(0,(n-x.trim().length)>>1))+x.trim());
  const dua=(a,b)=>{a=String(a);b=String(b);return a.length+b.length<n?[a+' '.repeat(n-a.length-b.length)+b]:[a,b.padStart(n)]};
  const g='-'.repeat(n);
  return[...tengah('RUMAH SUNAT KIDS CARE'),...tengah('BPM Chindy Sri Subagja, Amd.Keb'),g,...tengah(s.judul),...dua('Tanggal',s.tanggal),g,...s.baris.flatMap(b=>dua(...b)),g,...(s.total?dua('TOTAL',rp(s.total)):[]),'',...tengah(SALAM),'',...tengah('Rumah Sunat Kids Care')].join('\n');
}
let strukAktif;
function cetakStruk(s,lebar){
  strukAktif=s;lebar=lebar||baca('lebar',58);tulis('lebar',lebar);
  const teks=teksStruk(s,lebar===58?32:48),ascii=teks.replace(/[^\x20-\x7e\n]/g,'');
  const html=`<div style="width:${lebar===58?48:72}mm;color:#000;background:#fff"><img src="${LOGO}" alt="KidsCare" style="display:block;width:60%;margin:auto"><pre style="font:${lebar===58?'2.4mm':'2.3mm'}/1.4 monospace;white-space:pre-wrap;margin:0">${esc(teks)}</pre></div>`;
  let c=$('#cetak');if(!c){c=document.createElement('div');c.id='cetak';document.body.appendChild(c)}c.innerHTML=`<style>@media print{@page{size:${lebar}mm auto;margin:2mm}}</style>`+html;
  $('#judul').textContent='Struk';
  $('#isi').innerHTML=`<div id="struk"><p class="chips">${[58,80].map(w=>`<button class="pil ${w===lebar?'on':''}" onclick="cetakStruk(strukAktif,${w})">${w} mm</button>`).join('')}</p><p><button onclick="window.print()">🖨️ Cetak</button> <a class="wa ok" target="_top" href="intent:base64,${btoa('\x1b@'+ascii+'\n\n\n')}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;">Cetak via RawBT (Bluetooth)</a> <button onclick="buka(hal)">Selesai</button></p>${html}</div>`;
}
function cetakUlang(){const a=baca('riwayat',[]);$('#judul').textContent='Cetak Ulang Struk';
  $('#isi').innerHTML='<div id="struk">'+(a.map((s,i)=>`<div class="card">${esc(s.nama)} · ${esc(s.judul)} · ${esc(s.tanggal)} <button onclick="cetakStruk(baca('riwayat',[])[${i}])">Cetak</button></div>`).join('')||'<p>Belum ada</p>')+'</div>'}
$('#net').nextElementSibling.insertAdjacentHTML('beforeend',' <button type="button" onclick="cetakUlang()">🖨️ Cetak ulang</button>');

if(sesi)mulai();

