/**
 * Main application logic, global state, and initialization
 */

// LINK MESIN V.55 (UPDATE BARU)
const urlWebAppData = "https://script.google.com/macros/s/AKfycbzWi5F3E9vOuAQUYF82sZSs3wFQYdwZGCUiWH3gBNCd3j7ssJWRvtTdGgNIpHFZPws8/exec";

// Global State
let refSertifikasi = {};
let certKlasifikasi = {};
let refLab = {};
let dataKota = {};
let dataPelanggan = []; // V.55: Penampung Data CRM SINDI

let itemCount = 1; 
let listNomorTerpakai = []; 
let dataResumeUtuh = []; 
let dataDatabaseUtuh = [];
let modeEditFull = false; 
let idEditAktif = null; 
let activePreviewData = null; 
let isEditMode = false;
let currentFilterStatus = 'all'; 
let sortOrderTotal = null; 
let currentFilteredData = [];
let currentPage = 1; 
let rowsPerPage = 10;
let isPerihalManual = false;

/**
 * Initialize application on page load
 */
function initApp() {
    const today = new Date();
    document.getElementById('surat_bulan').value = getRomanMonth(today.getMonth());
    document.getElementById('surat_tahun').value = today.getFullYear();
    document.getElementById('tgl_surat').value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    // INISIALISASI MURNI
    $('.searchable-dropdown').select2({ width: '100%' });

    // V.55: EVENT LISTENER UNTUK AUTO-FILL CRM
    $('#nama_klien').on('select2:select', function (e) {
        let selectedVal = $(this).val();
        let klienData = dataPelanggan.find(p => p.nama === selectedVal);
        if (klienData) {
            // Isi ID Sindi tersembunyi
            document.getElementById('id_sindi').value = klienData.id_sindi || "";
            document.getElementById('email_klien').value = klienData.email || "";
            document.getElementById('alamat_klien').value = klienData.alamat || "";

            if (klienData.provinsi) {
                $('#provinsi').val(klienData.provinsi).trigger('change');
                setTimeout(() => {
                    if ($('#kota').find(`option[value="${klienData.kota}"]`).length) {
                        $('#kota').val(klienData.kota).trigger('change');
                    }
                }, 300); // Tunggu sebentar sampai list kota muncul
            }
        } else {
            document.getElementById('id_sindi').value = ""; // Bersihkan ID jika manual
        }
    });

    $('#status_pelanggan').on('change', toggleDiskonInput);
    $('#provinsi').on('change', updateKota);
    $('#kota').on('change', updateLokasiPabrik);
    $('#status_industri').on('change', hitungSemuaItem);
    $('#lokasi-pabrik').on('change', hitungAkomodasi);
    $(document).on('change', '.cert-select', function () { hitungBarisIni(this, true); });
    $(document).on('change', '.lab-select', function () { hitungBarisIni(this, false); });

    document.querySelectorAll('.sertifikasi-item').forEach(blok => updateLabDropdown(blok));
    refreshDataDashboard();
}

/**
 * Tab switching logic
 */
function switchTab(tabName) {
    if (tabName === 'form') {
        document.getElementById('section_form').classList.remove('hidden'); 
        document.getElementById('section_dashboard').classList.add('hidden');
        document.getElementById('tab_form').className = "px-3 py-2 rounded-md text-sm font-medium bg-blue-800 text-white transition"; 
        document.getElementById('tab_dashboard').className = "px-3 py-2 rounded-md text-sm font-medium text-blue-300 hover:bg-blue-700 hover:text-white transition";
    } else {
        document.getElementById('section_form').classList.add('hidden'); 
        document.getElementById('section_dashboard').classList.remove('hidden');
        document.getElementById('tab_dashboard').className = "px-3 py-2 rounded-md text-sm font-medium bg-blue-800 text-white transition"; 
        document.getElementById('tab_form').className = "px-3 py-2 rounded-md text-sm font-medium text-blue-300 hover:bg-blue-700 hover:text-white transition";
        renderTableDashboard();
    }
}

/**
 * Handle manual editing of Perihal field
 */
function toggleEditPerihal() {
    isPerihalManual = !isPerihalManual;
    let el = document.getElementById("hal_surat");
    let btn = document.getElementById("btn_edit_perihal");
    if (isPerihalManual) {
        el.removeAttribute("readonly"); 
        el.classList.remove("bg-gray-100", "text-gray-600", "cursor-not-allowed");
        el.classList.add("bg-white", "text-gray-800", "focus:ring-2", "focus:ring-blue-500", "border-blue-400");
        btn.innerHTML = "🔄 Auto (Kembalikan)"; 
        btn.classList.replace("bg-blue-200", "bg-red-200"); 
        btn.classList.replace("text-blue-800", "text-red-800");
    } else {
        el.setAttribute("readonly", "true"); 
        el.classList.add("bg-gray-100", "text-gray-600", "cursor-not-allowed");
        el.classList.remove("bg-white", "text-gray-800", "focus:ring-2", "focus:ring-blue-500", "border-blue-400");
        btn.innerHTML = "✏️ Edit Manual"; 
        btn.classList.replace("bg-red-200", "bg-blue-200"); 
        btn.classList.replace("text-red-800", "text-blue-800");
        updateTabulasi();
    }
}

/**
 * Reset ID Penawaran display
 */
function resetIDPenawaran() { 
    if (modeEditFull) return; 
    const idElement = document.getElementById('display_id_penawaran'); 
    if (idElement) { 
        idElement.innerText = "[ Dibuat Otomatis ]"; 
        idElement.classList.remove('text-green-600', 'animate-pulse', 'text-orange-600'); 
        idElement.classList.add('text-blue-800'); 
    } 
}

/**
 * Preview Modal management
 */
function handleOutsideClick(event) { 
    if (event.target.id === 'preview_modal') { 
        if (isEditMode) { 
            if (confirm("⚠ sedang NGEDIT teks. Tapi blm Nyimpen..\nYAKIN mo NUTUP..?")) { 
                tutupPreview(); 
            } 
        } else { 
            tutupPreview(); 
        } 
    } 
}

function tutupPreview() { 
    document.getElementById("preview_modal").classList.add("hidden"); 
}

function toggleEditMode() { 
    isEditMode = !isEditMode; 
    let elHal = document.getElementById("edit_hal"); 
    let elPembuka = document.getElementById("edit_pembuka"); 
    let editableItems = document.querySelectorAll(".editable-item-text"); 
    if (isEditMode) { 
        elHal.contentEditable = "true"; 
        elHal.classList.add("editable-active"); 
        elPembuka.contentEditable = "true"; 
        elPembuka.classList.add("editable-active"); 
        editableItems.forEach(el => { 
            el.contentEditable = "true"; 
            el.classList.add("editable-active"); 
        }); 
        document.getElementById('btn_edit_mode').innerHTML = "Batalkan"; 
        document.getElementById('btn_edit_mode').classList.replace("bg-blue-500", "bg-slate-500"); 
        document.getElementById('btn_edit_mode').classList.replace("hover:bg-blue-600", "hover:bg-slate-600"); 
        document.getElementById('btn_save_edit').classList.remove('hidden'); 
    } else { 
        elHal.contentEditable = "false"; 
        elHal.classList.remove("editable-active"); 
        elHal.innerText = activePreviewData['Hal Surat']; 
        elPembuka.contentEditable = "false"; 
        elPembuka.classList.remove("editable-active"); 
        elPembuka.innerText = activePreviewData['Kalimat Pembuka']; 
        let parsedItems = []; 
        try { 
            let raw = activePreviewData['JSON_Items']; 
            parsedItems = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : []); 
        } catch (e) { } 
        editableItems.forEach((el, index) => { 
            el.contentEditable = "false"; 
            el.classList.remove("editable-active"); 
            if (parsedItems[index]) el.innerText = parsedItems[index].teks_item; 
        }); 
        document.getElementById('btn_edit_mode').innerHTML = "✏️ Edit Teks"; 
        document.getElementById('btn_edit_mode').classList.replace("bg-slate-500", "bg-blue-500"); 
        document.getElementById('btn_edit_mode').classList.replace("hover:bg-slate-600", "hover:bg-blue-600"); 
        document.getElementById('btn_save_edit').classList.add('hidden'); 
    } 
}
