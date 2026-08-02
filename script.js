// --- KONFIGURASI APLIKASI ---
// Masukkan URL Logo Arta Fortuna Anda di sini
const LOGO_URL = "https://cdn-icons-png.flaticon.com/512/3135/3135679.png"; 
document.getElementById('app-logo').src = LOGO_URL;

// --- JAM REAL-TIME (HARI, DD-MM-YYYY) ---
function updateClock() {
    const now = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const d = String(now.getDate()).padStart(2, '0');
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const y = now.getFullYear();
    document.getElementById('realtime-date').innerText = `${days[now.getDay()]}, ${d}-${m}-${y} | ${now.toLocaleTimeString('id-ID')}`;
}
setInterval(updateClock, 1000); updateClock();

// --- TOGGLE DARK/LIGHT MODE ---
const themeBtn = document.getElementById('theme-toggle');
if(localStorage.getItem('theme') === 'dark') { 
    document.body.classList.add('dark-mode'); 
    themeBtn.innerText = '☀️'; 
}
themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    themeBtn.innerText = isDark ? '☀️' : '🌙';
});

// --- HELPER FORMAT ---
const formatRupiah = (number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
const formatTanggal = (tanggal) => {
    if (!tanggal) return '-';
    const [tahun, bulan, hari] = tanggal.split('-');
    return `${hari}/${bulan}/${tahun}`;
};
// Format Angka Tanpa "Rp" khusus untuk tabel di HP agar menghemat tempat
const formatAngkaMobile = (num) => num === 0 ? '-' : new Intl.NumberFormat('id-ID').format(num);

// --- NAVIGASI ANTAR HALAMAN ---
function switchPage(pageId, btnElement) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(pageId).classList.add('active');
    btnElement.classList.add('active');
    
    // Sembunyikan FAB di Dashboard, Tampilkan di Data Saldo
    const fab = document.querySelector('.fab');
    if(pageId === 'page-transaksi') {
        fab.style.display = 'flex';
    } else {
        fab.style.display = 'none';
    }
}
document.querySelector('.fab').style.display = 'none'; // Sembunyikan di awal (Dashboard)

// --- DATABASE (INDEXED DB) ---
const dbName = "ArtaFortunaDB"; 
let db;
const initDB = () => new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 3); 
    request.onupgradeneeded = (e) => {
        db = e.target.result;
        if (!db.objectStoreNames.contains('transaksi')) {
            db.createObjectStore('transaksi', { keyPath: 'id' });
        }
    };
    request.onsuccess = (e) => { db = e.target.result; resolve(); };
    request.onerror = (e) => reject(e.target.error);
});

const dbOp = {
    getAll: () => new Promise(res => { 
        const req = db.transaction('transaksi', 'readonly').objectStore('transaksi').getAll(); 
        req.onsuccess = () => res(req.result || []); 
    }),
    put: (data) => new Promise(res => { 
        const tx = db.transaction('transaksi', 'readwrite').objectStore('transaksi').put(data); 
        tx.onsuccess = () => res(); 
    }),
    delete: (id) => new Promise(res => { 
        const tx = db.transaction('transaksi', 'readwrite').objectStore('transaksi').delete(id); 
        tx.onsuccess = () => res(); 
    })
};

// --- MODAL CONTROLLER (UI / UX PREMIUM) ---
const openModal = (id) => document.getElementById(id).classList.add('show');
const closeModal = (id) => { 
    document.getElementById(id).classList.remove('show'); 
    const form = document.getElementById('form-' + id.split('-')[1]);
    if (form) form.reset(); 
    
    if (id === 'modal-transaksi') {
        document.getElementById('trx-id').value = '';
        document.getElementById('modal-transaksi-title').innerText = 'Tambah Data Saldo';
    }
};

// --- CUSTOM POPUP (ALERT & CONFIRM) ---
let confirmActionCallback = null;
function showCustomAlert(message) {
    document.getElementById('alert-msg').innerText = message;
    openModal('modal-alert');
}
function showCustomConfirm(message, callback) {
    document.getElementById('confirm-msg').innerText = message;
    confirmActionCallback = callback;
    openModal('modal-confirm');
}
function executeConfirm() {
    if (confirmActionCallback) confirmActionCallback();
    closeModal('modal-confirm');
}

// --- SUBMIT DATA (TAMBAH / EDIT) ---
document.getElementById('form-transaksi').addEventListener('submit', async (e) => {
    e.preventDefault();
    const idInput = document.getElementById('trx-id').value;
    
    const data = {
        id: idInput ? idInput : Date.now().toString(),
        tanggal: document.getElementById('trx-tanggal').value,
        nama: document.getElementById('trx-nama').value,
        jenis: document.getElementById('trx-jenis').value,
        ket: document.getElementById('trx-ket').value,
        jumlah: parseInt(document.getElementById('trx-jumlah').value)
    };

    await dbOp.put(data); 
    closeModal('modal-transaksi'); 
    showCustomAlert("Data riwayat saldo berhasil disimpan ke sistem!");
    loadData();
});

// --- EDIT & HAPUS DATA ---
async function editData(id) {
    const item = (await dbOp.getAll()).find(d => d.id === id); 
    if(!item) return;
    
    document.getElementById('trx-id').value = item.id;
    document.getElementById('trx-tanggal').value = item.tanggal;
    document.getElementById('trx-nama').value = item.nama;
    document.getElementById('trx-jenis').value = item.jenis;
    document.getElementById('trx-ket').value = item.ket;
    document.getElementById('trx-jumlah').value = item.jumlah;
    
    document.getElementById('modal-transaksi-title').innerText = "Edit Data Saldo"; 
    openModal('modal-transaksi');
}

function deleteData(id) { 
    showCustomConfirm("Menghapus data ini akan mengubah kalkulasi Total Saldo. Apakah Anda yakin ingin melanjutkan?", async () => {
        await dbOp.delete(id); 
        loadData();
    });
}

// --- FUNGSI FILTER & KALKULASI DASHBOARD (DENGAN BUKU BESAR INDIVIDU) ---
async function filterDashboard() {
    const query = document.getElementById('search-name').value.toLowerCase().trim();
    const data = await dbOp.getAll();
    
    let totalDeposit = 0;
    let totalPenarikan = 0;
    let riwayatIndividu = []; // Array khusus untuk menyimpan data pencarian orang

    data.forEach(d => { 
        if (d.nama.toLowerCase().includes(query)) { 
            if (d.jenis === 'Deposit') {
                totalDeposit += d.jumlah;
            } else {
                totalPenarikan += d.jumlah;
            }
            
            // Masukkan data ke array jika kolom pencarian tidak kosong
            if (query !== "") {
                riwayatIndividu.push(d);
            }
        } 
    });

    const saldoAktif = totalDeposit - totalPenarikan;

    // Tampilkan di Kartu Dashboard
    document.getElementById('dash-deposit').innerText = formatRupiah(totalDeposit); 
    document.getElementById('dash-penarikan').innerText = formatRupiah(totalPenarikan); 
    document.getElementById('dash-saldo').innerText = formatRupiah(saldoAktif);

    // ==========================================
    // LOGIKA RENDER BUKU BESAR INDIVIDU
    // ==========================================
    const wadahIndividu = document.getElementById('individu-container');
    const tbodyIndividu = document.getElementById('tbody-individu');

    if (query !== "" && riwayatIndividu.length > 0) {
        document.getElementById('individu-title').innerText = `Buku Besar: ${riwayatIndividu[0].nama}`;
        
        // Urutkan data berdasarkan tanggal dari yg Paling Lama ke Paling Baru
        riwayatIndividu.sort((a, b) => {
            const dateA = new Date(a.tanggal).getTime();
            const dateB = new Date(b.tanggal).getTime();
            if (dateA === dateB) return parseInt(a.id) - parseInt(b.id); 
            return dateA - dateB;
        });

        let saldoBerjalan = 0;
        
        tbodyIndividu.innerHTML = riwayatIndividu.map(d => {
            let debit = 0;
            let kredit = 0;

            if (d.jenis === 'Deposit') {
                debit = d.jumlah;
                saldoBerjalan += debit;
            } else {
                kredit = d.jumlah;
                saldoBerjalan -= kredit;
            }

            return `
                <tr>
                    <td>${formatTanggal(d.tanggal)}</td>
                    <td style="color: var(--green);">${formatAngkaMobile(debit)}</td>
                    <td style="color: var(--red);">${formatAngkaMobile(kredit)}</td>
                    <td style="color: var(--blue);">${formatAngkaMobile(saldoBerjalan)}</td>
                    <td>${d.ket}</td>
                </tr>
            `;
        }).join('');

        wadahIndividu.style.display = 'block';

    } else {
        wadahIndividu.style.display = 'none';
        tbodyIndividu.innerHTML = '';
    }
}

// --- RENDER TABEL & INISIALISASI ---
const getBadge = (jenis) => {
    return jenis === 'Deposit' 
        ? `<span class="badge deposit">🟢 Deposit</span>` 
        : `<span class="badge penarikan">🔴 Penarikan</span>`;
};

async function loadData() {
    const dataTransaksi = await dbOp.getAll();
    
    document.getElementById('tbody-transaksi').innerHTML = dataTransaksi.map((d, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${formatTanggal(d.tanggal)}</td>
            <td style="font-weight: 600;">${d.nama}</td>
            <td>${getBadge(d.jenis)}</td>
            <td>${d.ket}</td>
            <td style="color: ${d.jenis === 'Deposit' ? 'var(--green)' : 'var(--red)'}; font-weight: 600;">
                ${d.jenis === 'Deposit' ? '+' : '-'} ${formatRupiah(d.jumlah)}
            </td>
            <td>
                <button class="btn-action btn-edit" onclick="editData('${d.id}')">✏️ Edit</button> 
                <button class="btn-action btn-del" onclick="deleteData('${d.id}')">🗑️ Hapus</button>
            </td>
        </tr>
    `).join('');

    filterDashboard(); 
}

window.onload = async () => { 
    await initDB(); 
    loadData(); 
};

// --- FITUR DOWNLOAD BUKU BESAR (FIX GAMBAR TERPOTONG) ---
function downloadBukuBesar() {
    const container = document.getElementById('individu-container');
    const wrapper = container.querySelector('.table-individu-wrapper'); // Tangkap pembungkus tabel
    const downloadBtn = container.querySelector('button'); 
    
    // Simpan style & posisi layar saat ini
    const scrollPos = window.scrollY;
    const originalShadow = container.style.boxShadow;
    const originalOverflow = wrapper.style.overflow;
    const originalContainerWidth = container.style.width;
    const originalContainerMinWidth = container.style.minWidth;
    
    // Arahkan layar ke paling atas
    window.scrollTo(0, 0);
    
    // Sembunyikan tombol & bersihkan shadow
    if (downloadBtn) downloadBtn.style.display = 'none';
    container.style.boxShadow = 'none'; 

    // Tentukan warna sesuai Dark/Light mode
    const isDarkMode = document.body.classList.contains('dark-mode');
    const bgColor = isDarkMode ? '#2d3748' : '#ffffff';
    const txtColor = isDarkMode ? '#f7fafc' : '#2d3748';
    
    const origBg = container.style.backgroundColor;
    const origColor = container.style.color;
    container.style.backgroundColor = bgColor;
    container.style.color = txtColor;

    // FIX TERPOTONG: Paksa elemen tabel melebar keluar dari batas layar HP sementara waktu
    wrapper.style.overflow = 'visible';
    container.style.width = 'fit-content';
    // Pastikan kontainer utama membentang selebar isi tabel di dalamnya (+ 30px untuk ruang kosong kiri-kanan)
    container.style.minWidth = (wrapper.scrollWidth + 30) + 'px'; 

    // Beri jeda 150ms agar browser selesai merender pelebaran tersebut
    setTimeout(() => {
        html2canvas(container, {
            scale: 2, // Tetap skala 2 agar tajam tapi kuat dirender HP
            backgroundColor: bgColor,
            useCORS: true,
            windowWidth: container.scrollWidth, // Pancing sistem dengan ukuran asli
            windowHeight: container.scrollHeight
        }).then(canvas => {
            const link = document.createElement('a');
            const titleText = document.getElementById('individu-title').innerText;
            const namaPelanggan = titleText.replace('Buku Besar:', '').trim();
            const safeName = namaPelanggan ? namaPelanggan.replace(/[^a-z0-9]/gi, '_').toLowerCase() : 'pelanggan';
            
            link.download = `Buku_Besar_${safeName}.jpg`;
            link.href = canvas.toDataURL('image/jpeg', 1.0);
            link.click();
            
            // KEMBALIKAN SEMUA PENGATURAN SEPERTI SEMULA
            if (downloadBtn) downloadBtn.style.display = 'inline-block';
            container.style.boxShadow = originalShadow;
            container.style.backgroundColor = origBg;
            container.style.color = origColor;
            wrapper.style.overflow = originalOverflow;
            container.style.width = originalContainerWidth;
            container.style.minWidth = originalContainerMinWidth;
            window.scrollTo(0, scrollPos); // Kembalikan scroll ke posisi pengguna tadi
        });
    }, 150);
}

// --- FITUR EKSPOR DATA JSON ---
async function exportDataJSON() {
    const data = await dbOp.getAll();
    if (data.length === 0) {
        showCustomAlert("Tidak ada data transaksi untuk diekspor!");
        return;
    }
    
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    
    const dateStr = new Date().toISOString().split('T')[0];
    a.download = `Backup_Saldo_Arta_Fortuna_${dateStr}.json`;
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// --- FITUR IMPOR DATA JSON ---
function importDataJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const importedData = JSON.parse(e.target.result);
            
            if (!Array.isArray(importedData)) {
                throw new Error("Format file JSON tidak valid. Data harus berupa array.");
            }
            
            let successCount = 0;
            for (const item of importedData) {
                // Validasi data sederhana: Pastikan properti wajib ada
                if (item.id && item.nama && item.jumlah !== undefined) {
                    await dbOp.put(item);
                    successCount++;
                }
            }
            
            showCustomAlert(`Berhasil mengimpor ${successCount} data transaksi!`);
            loadData(); // Refresh UI setelah impor berhasil
            
        } catch (error) {
            console.error("Gagal mengimpor data:", error);
            showCustomAlert("Gagal mengimpor data. Pastikan format file JSON valid!");
        }
        
        // Reset input file agar file yang sama bisa dipilih ulang jika perlu
        event.target.value = ''; 
    };
    reader.readAsText(file);
}
