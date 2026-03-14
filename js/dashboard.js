/**
 * Logic for dashboard rendering, filtering, pagination, and data export
 */

function goToPage(page) { currentPage = page; renderTableDashboard(); }
function prevPage() { if (currentPage > 1) { currentPage--; renderTableDashboard(); } }
function nextPage() { let totalPages = Math.ceil(currentFilteredData.length / rowsPerPage); if (currentPage < totalPages) { currentPage++; renderTableDashboard(); } }
function updateRowsPerPage(val) { rowsPerPage = parseInt(val); currentPage = 1; renderTableDashboard(); }

function renderPaginationControls(totalItems, totalPages) {
    let container = document.getElementById("pagination_controls"); 
    if (!container) return; 
    if (totalItems === 0) { container.innerHTML = ""; return; }
    let startItem = ((currentPage - 1) * rowsPerPage) + 1; 
    let endItem = Math.min(currentPage * rowsPerPage, totalItems);
    let html = `<div class="text-[11px] text-gray-500 font-medium mb-2 sm:mb-0">Menampilkan <span class="font-bold text-gray-800">${startItem}</span> - <span class="font-bold text-gray-800">${endItem}</span> dari <span class="font-bold text-gray-800">${totalItems}</span> data</div><div class="flex space-x-1"><button onclick="prevPage()" ${currentPage === 1 ? 'disabled class="px-2.5 py-1.5 rounded text-[11px] font-bold bg-gray-100 text-gray-400 cursor-not-allowed"' : 'class="px-2.5 py-1.5 rounded text-[11px] font-bold bg-white border border-gray-300 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition"'}>< Sebelumnya</button>`;
    let startPage = Math.max(1, currentPage - 2); let endPage = Math.min(totalPages, currentPage + 2);
    for (let i = startPage; i <= endPage; i++) { 
        if (i === currentPage) { 
            html += `<button class="px-3 py-1.5 rounded text-[11px] font-bold bg-blue-600 text-white shadow-sm">${i}</button>`; 
        } else { 
            html += `<button onclick="goToPage(${i})" class="px-3 py-1.5 rounded text-[11px] font-bold bg-white border border-gray-300 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition">${i}</button>`; 
        } 
    }
    html += `<button onclick="nextPage()" ${currentPage === totalPages ? 'disabled class="px-2.5 py-1.5 rounded text-[11px] font-bold bg-gray-100 text-gray-400 cursor-not-allowed"' : 'class="px-2.5 py-1.5 rounded text-[11px] font-bold bg-white border border-gray-300 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition"'}>Selanjutnya ></button></div>`;
    container.innerHTML = html;
}

function toggleSortTotal() { 
    sortOrderTotal = sortOrderTotal === null ? 'desc' : (sortOrderTotal === 'desc' ? 'asc' : null); 
    document.getElementById('sort_icon_total').innerText = sortOrderTotal === 'desc' ? '⬇️' : (sortOrderTotal === 'asc' ? '⬆️' : '↕️'); 
    renderTableDashboard(); 
}

function setDashboardFilter(status) {
    currentPage = 1; currentFilterStatus = status;
    document.getElementById('card_filter_lvl1').classList.remove('filter-active-lvl1');
    document.getElementById('card_filter_lvl2').classList.remove('filter-active-lvl2');
    document.getElementById('card_filter_acc').classList.remove('filter-active-acc');
    document.getElementById('card_filter_semua').classList.remove('filter-active-semua');
    if (document.getElementById('card_filter_klas_stat')) document.getElementById('card_filter_klas_stat').classList.remove('filter-active-klas');

    if (status === 'Tunggu LVL 1') document.getElementById('card_filter_lvl1').classList.add('filter-active-lvl1');
    else if (status === 'Tunggu LVL 2') document.getElementById('card_filter_lvl2').classList.add('filter-active-lvl2');
    else if (status === 'ACC') document.getElementById('card_filter_acc').classList.add('filter-active-acc');
    else if (status === 'KLAS') {
        if (document.getElementById('card_filter_klas_stat')) document.getElementById('card_filter_klas_stat').classList.add('filter-active-klas');
        document.getElementById('filter_klas').value = 'all'; 
    } else {
        document.getElementById('card_filter_semua').classList.add('filter-active-semua');
        document.getElementById("search_dashboard").value = "";
        document.getElementById("filter_tgl_mulai").value = "";
        document.getElementById("filter_tgl_selesai").value = "";
        document.getElementById("filter_klas").value = "all";
    }
    renderTableDashboard();
}

function resetFilters() { 
    currentPage = 1; 
    document.getElementById("search_dashboard").value = ""; 
    document.getElementById("filter_tgl_mulai").value = ""; 
    document.getElementById("filter_tgl_selesai").value = ""; 
    document.getElementById("filter_klas").value = "all"; 
    setDashboardFilter('all'); 
}

function handleKlasChange(id) {
    let sel = document.getElementById(`klas_sel_${id}`);
    let dateInput = document.getElementById(`klas_date_${id}`);
    if (sel.value !== "") {
        dateInput.classList.remove("hidden");
    } else {
        dateInput.classList.add("hidden");
        dateInput.value = "";
    }
}

function renderTableDashboard() {
    let tbody = document.getElementById("table_body_dashboard"); 
    if (!tbody) return;
    let keyword = String(document.getElementById("search_dashboard").value || "").toLowerCase();
    let tglMulai = document.getElementById("filter_tgl_mulai").value; 
    let tglSelesai = document.getElementById("filter_tgl_selesai").value; 
    let valKlasFilter = document.getElementById("filter_klas").value;
    let dateStart = tglMulai ? new Date(tglMulai) : null; 
    let dateEnd = tglSelesai ? new Date(tglSelesai) : null;
    if (dateStart) dateStart.setHours(0, 0, 0, 0); 
    if (dateEnd) dateEnd.setHours(23, 59, 59, 999);

    let baseFiltered = [...dataResumeUtuh].reverse().filter(row => {
        let rowDateObj = row['Tanggal Surat'] ? new Date(row['Tanggal Surat']) : null;
        if (dateStart && rowDateObj && rowDateObj < dateStart) return false; 
        if (dateEnd && rowDateObj && rowDateObj > dateEnd) return false;

        let nama = String(row['Nama Klien'] || "").toLowerCase();
        let id = String(row['ID Penawaran'] || "").toLowerCase();
        let noSurat = String(row['Nomor Surat'] || "").toLowerCase();
        if (!(nama.includes(keyword) || id.includes(keyword) || noSurat.includes(keyword))) return false;

        let rowKlas = String(row['KLAS'] || row['Klas'] || "").trim();
        if (valKlasFilter !== 'all') { 
            if (valKlasFilter === 'kosong' && rowKlas !== "") return false; 
            if (valKlasFilter !== 'kosong' && rowKlas !== valKlasFilter) return false; 
        }
        return true;
    });

    let cLvl1 = 0, cLvl2 = 0, cAcc = 0, sLvl1 = 0, sLvl2 = 0, sAcc = 0;
    baseFiltered.forEach(row => {
        let status = String(row['Status Validasi'] || "Tunggu LVL 1"); if (status === "Menunggu") status = "Tunggu LVL 1";
        let h = Number(String(row['Total Harga'] || "0").replace(/[^0-9]/g, '')) || 0;
        if (status === "Tunggu LVL 1") { cLvl1++; sLvl1 += h; } 
        else if (status === "Tunggu LVL 2") { cLvl2++; sLvl2 += h; } 
        else if (status === "ACC" || status === "Disetujui") { cAcc++; sAcc += h; }
    });

    document.getElementById('count_lvl1').innerText = cLvl1; 
    document.getElementById('sum_lvl1').innerText = formatRupiah(sLvl1);
    document.getElementById('count_lvl2').innerText = cLvl2; 
    document.getElementById('sum_lvl2').innerText = formatRupiah(sLvl2);
    document.getElementById('count_acc').innerText = cAcc; 
    document.getElementById('sum_acc').innerText = formatRupiah(sAcc);
    document.getElementById('count_total').innerText = baseFiltered.length; 
    document.getElementById('sum_total').innerText = formatRupiah(sLvl1 + sLvl2 + sAcc);

    // Hitung KLAS Stat
    let cPO = 0, cSPK = 0, cDL = 0, cInt = 0;
    baseFiltered.forEach(row => {
        let rk = String(row['KLAS'] || row['Klas'] || "").trim();
        if (rk === "PO") cPO++; else if (rk === "SPK") cSPK++; else if (rk === "DL") cDL++; else if (rk === "Int") cInt++;
    });
    if (document.getElementById('stat_po')) {
        document.getElementById('stat_po').innerText = cPO;
        document.getElementById('stat_spk').innerText = cSPK;
        document.getElementById('stat_dl').innerText = cDL;
        document.getElementById('stat_int').innerText = cInt;
    }

    let displayFiltered = baseFiltered.filter(row => {
        let status = String(row['Status Validasi'] || "Tunggu LVL 1"); if (status === "Menunggu") status = "Tunggu LVL 1"; if (status === "Disetujui") status = "ACC";
        if (currentFilterStatus === 'KLAS') {
            return String(row['KLAS'] || row['Klas'] || "").trim() !== "";
        }
        if (currentFilterStatus !== 'all' && status !== currentFilterStatus) return false; 
        return true;
    });

    if (sortOrderTotal === 'asc') { 
        displayFiltered.sort((a, b) => (Number(String(a['Total Harga'] || "0").replace(/[^0-9]/g, '')) || 0) - (Number(String(b['Total Harga'] || "0").replace(/[^0-9]/g, '')) || 0)); 
    }
    else if (sortOrderTotal === 'desc') { 
        displayFiltered.sort((a, b) => (Number(String(b['Total Harga'] || "0").replace(/[^0-9]/g, '')) || 0) - (Number(String(a['Total Harga'] || "0").replace(/[^0-9]/g, '')) || 0)); 
    }

    currentFilteredData = displayFiltered;

    let totalItems = currentFilteredData.length; 
    let totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
    if (currentPage > totalPages) currentPage = totalPages; 
    if (currentPage < 1) currentPage = 1;
    let startIndex = (currentPage - 1) * rowsPerPage; 
    let endIndex = Math.min(startIndex + rowsPerPage, totalItems);
    let paginatedData = currentFilteredData.slice(startIndex, endIndex);

    let gSert = 0, gPeng = 0, gPPC = 0, gMaterai = 0, gAll = 0; 
    let htmlRows = "";

    currentFilteredData.forEach(row => {
        let valSert = 0, valPeng = 0, valPPC = 0, valMaterai = 0;
        try {
            let rawItems = row['JSON_Items'];
            let parsedItems = typeof rawItems === 'string' ? JSON.parse(rawItems) : (Array.isArray(rawItems) ? rawItems : []);
            parsedItems.forEach((item, idx) => {
                let itemPrice = Number(String(item.harga || "0").replace(/[^0-9]/g, '')) || 0;
                let textLower = String(item.teks_item || "").toLowerCase();
                if (idx === 0) valSert += itemPrice;
                else if (textLower.includes("pengujian")) valPeng += itemPrice;
                else if (textLower.includes("meterai") || textLower.includes("materai")) valMaterai += itemPrice;
                else if (textLower.includes("ppc") || textLower.includes("pengambilan contoh")) valPPC += itemPrice;
            });
        } catch (e) { }
        gSert += valSert; gPeng += valPeng; gPPC += valPPC; gMaterai += valMaterai; gAll += (Number(String(row['Total Harga'] || "0").replace(/[^0-9]/g, '')) || 0);
    });

    paginatedData.forEach((row, index) => {
        let status = String(row['Status Validasi'] || "Tunggu LVL 1"); if (status === "Menunggu") status = "Tunggu LVL 1"; if (status === "Disetujui") status = "ACC";
        let nama = String(row['Nama Klien'] || ""); let id = String(row['ID Penawaran'] || "");
        let noSuratRaw = String(row['Nomor Surat'] || "0000").split('/')[1] || "0000";
        let klasVal = String(row['KLAS'] || row['Klas'] || "").trim();
        let rawKlasDate = String(row['Tanggal KLAS'] || "");

        let klasDateFrozenDisplay = "";
        if (rawKlasDate) {
            let d = new Date(rawKlasDate);
            if (!isNaN(d)) {
                let dd = String(d.getDate()).padStart(2, '0');
                let mm = String(d.getMonth() + 1).padStart(2, '0');
                let yy = String(d.getFullYear()).slice(-2);
                klasDateFrozenDisplay = `${dd}/${mm}/${yy}`;
            }
        }

        let valSert = 0, valPeng = 0, valPPC = 0, valMaterai = 0;
        try {
            let rawItems = row['JSON_Items'];
            let parsedItems = typeof rawItems === 'string' ? JSON.parse(rawItems) : (Array.isArray(rawItems) ? rawItems : []);
            parsedItems.forEach((item, idx) => {
                let itemPrice = Number(String(item.harga || "0").replace(/[^0-9]/g, '')) || 0;
                let textLower = String(item.teks_item || "").toLowerCase();
                if (idx === 0) valSert += itemPrice;
                else if (textLower.includes("pengujian")) valPeng += itemPrice;
                else if (textLower.includes("meterai") || textLower.includes("materai")) valMaterai += itemPrice;
                else if (textLower.includes("ppc") || textLower.includes("pengambilan contoh")) valPPC += itemPrice;
            });
        } catch (e) { }

        let totalHargaAsliDb = Number(String(row['Total Harga'] || "0").replace(/[^0-9]/g, '')) || 0;
        let badgeStatus = ""; let combinedActions = ""; let klasArea = "";

        let isFrozen = (klasVal !== "");
        let rowBgClass = index % 2 === 0 ? "bg-white" : "bg-slate-50";
        let hoverClass = "hover:bg-blue-100 transition-colors duration-200";

        let btnPreview = `<button onclick="bukaPreviewDashboard('${id}')" class="p-1.5 text-sky-500 hover:text-sky-600 hover:bg-sky-50 hover:-translate-y-1 hover:scale-110 transition-all duration-300 rounded-md" title="Preview Teks Draft"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>`;
        let btnEditContent = `<button onclick="editDataFull('${id}')" class="p-1.5 text-sky-500 hover:text-sky-600 hover:bg-sky-50 hover:-translate-y-1 hover:scale-110 transition-all duration-300 rounded-md" title="Revisi Data ke awal lg"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l4-4 4 4"/><path d="M7 5v8a5 5 0 0 0 5 5h7"/></svg></button>`;
        let btnDoc = `<button onclick="panggilMesinDokumen('${id}', this, 'docx')" class="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 hover:-translate-y-1 hover:scale-110 transition-all duration-300 rounded-md" title="Download DOCX ke PC"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 2C4.895 2 4 2.895 4 4V20C4 21.105 4.895 22 6 22H18C19.105 22 20 21.105 20 20V8L14 2H6ZM13 3.5L18.5 9H13V3.5ZM8 14H16V16H8V14ZM8 18H16V20H8V18Z"/></svg></button>`;
        let btnPdf = `<button id="btn_pdf_${id}" onclick="panggilMesinDokumen('${id}', this, 'pdf')" class="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 hover:-translate-y-1 hover:scale-110 transition-all duration-300 rounded-md" title="Nyimpen PDF ke GDrive"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 2C4.895 2 4 2.895 4 4V20C4 21.105 4.895 22 6 22H18C19.105 22 20 21.105 20 20V8L14 2H6ZM13 3.5L18.5 9H13V3.5ZM8 12H13C14.105 12 15 12.895 15 14C15 15.105 14.105 16 13 16H9V19H7V12H8ZM9 13V15H12.5C12.776 15 13 14.776 13 14.5C13 14.224 12.776 14 12.5 14H9V13Z"/></svg></button>`;

        if (isFrozen) {
            rowBgClass = "bg-[#e0f2fe] border-t border-sky-300"; hoverClass = "";
            badgeStatus = `<span class="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] uppercase tracking-wider font-bold rounded-sm whitespace-nowrap border border-green-200" title="ACC Dung">✅ ACC</span>`;
            let iconGembok = `<div class="p-1.5 text-red-500 cursor-help flex items-center justify-center bg-red-50 rounded-md border border-red-200" title="🔒 Data dimasukke SINDI"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div>`;
            let btnPreviewLocked = `<button onclick="bukaPreviewDashboard('${id}')" class="p-1.5 text-sky-600 hover:bg-sky-100 hover:-translate-y-1 hover:scale-110 transition-all duration-300 rounded-md shadow-sm bg-white" title="lihat Arsip"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>`;
            combinedActions = `<div class="flex items-center justify-start gap-1.5">${btnPreviewLocked}${iconGembok}</div>`;
            klasArea = `<div class="flex flex-col space-y-1.5 w-full max-w-[130px] mx-auto"><select disabled class="w-full p-1.5 text-[11px] border border-sky-300 bg-sky-100 text-sky-800 font-bold rounded cursor-not-allowed appearance-none text-center shadow-inner"><option>${klasVal}</option></select><div class="bg-sky-100 border border-sky-300 rounded shadow-inner p-1.5 flex items-center justify-center"><span class="text-[11px] font-bold text-sky-800 tracking-wider">${klasDateFrozenDisplay}</span></div></div>`;
        } else {
            if (status === "Tunggu LVL 1") {
                badgeStatus = `<span class="px-2 py-0.5 bg-orange-100 text-orange-700 text-[10px] uppercase tracking-wider font-bold rounded-sm whitespace-nowrap border border-orange-200" title="nunggu Cek Lvl 1">⏳ LVL 1</span>`;
                let btnAcc1 = `<button onclick="updateStatus('${id}', 'Tunggu LVL 2', this)" class="px-3 py-1.5 bg-blue-600 text-white hover:bg-blue-700 rounded shadow-sm text-[10px] font-bold hover:-translate-y-0.5 transition-all whitespace-nowrap ml-1" title="Setujui Lvl 1">LV 1</button>`;
                combinedActions = `<div class="flex items-center justify-start gap-1">${btnPreview}${btnEditContent}${btnAcc1}</div>`;
            } else if (status === "Tunggu LVL 2") {
                badgeStatus = `<span class="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] uppercase tracking-wider font-bold rounded-sm whitespace-nowrap border border-indigo-200" title="Nunggu ACC Lvl 2">🔍 LVL 2</span>`;
                let btnAcc2 = `<button onclick="updateStatus('${id}', 'ACC', this)" class="px-3 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded shadow-sm text-[10px] font-bold hover:-translate-y-0.5 transition-all whitespace-nowrap ml-1" title="ACC Final Boz">Final</button>`;
                combinedActions = `<div class="flex items-center justify-start gap-1">${btnPreview}${btnEditContent}${btnAcc2}</div>`;
            } else {
                badgeStatus = `<span class="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] uppercase tracking-wider font-bold rounded-sm whitespace-nowrap border border-green-200" title="ACC Dung">✅ ACC</span>`;
                combinedActions = `<div class="flex items-center justify-start gap-1">${btnPreview}${btnEditContent}${btnDoc}${btnPdf}</div>`;
            }

            let isKlasDisabled = status === "ACC" ? "" : "disabled"; 
            let klasStyle = status === "ACC" ? "bg-white text-blue-900 font-bold cursor-pointer focus:border-blue-500 hover:shadow-md transition-all" : "bg-gray-100 text-gray-400 cursor-not-allowed opacity-70";
            klasArea = `<div class="flex flex-col space-y-1.5 w-full max-w-[130px] mx-auto"><select id="klas_sel_${id}" onchange="handleKlasChange('${id}')" ${isKlasDisabled} class="w-full p-1.5 text-[11px] border border-gray-300 rounded shadow-sm outline-none ${klasStyle}"><option value="">-</option><option value="PO">PO</option><option value="SPK">SPK</option><option value="DL">DL</option><option value="Int">Int</option></select><input type="date" id="klas_date_${id}" onchange="saveKlasData('${id}')" value="" ${isKlasDisabled} class="w-full p-1.5 text-[10px] border border-gray-300 rounded shadow-sm outline-none hidden ${klasStyle}"></div>`;
        }

        htmlRows += `
            <tr class="${rowBgClass} ${hoverClass} border-b">
                <td class="px-3 py-3 pl-4 whitespace-normal break-words"><p class="font-bold text-gray-800 text-[13px] leading-tight">${nama}</p><div class="mt-1 flex items-center space-x-1.5 flex-wrap gap-y-1"><span class="px-1.5 py-0.5 bg-blue-100 text-blue-800 text-[9px] font-bold rounded">No: ${noSuratRaw}</span><span class="text-[9px] text-gray-400 font-mono">${id}</span></div></td>
                <td class="px-2 py-3 text-[11px] font-medium text-gray-700 text-center leading-tight align-middle">${formatDateToStack(row['Tanggal Surat'])}</td>
                <td class="px-2 py-3 font-medium text-right text-gray-600 text-[11px] whitespace-nowrap align-middle">${formatRupiah(valSert)}</td>
                <td class="px-2 py-3 font-medium text-right text-gray-600 text-[11px] whitespace-nowrap align-middle">${formatRupiah(valPeng)}</td>
                <td class="px-2 py-3 font-medium text-right text-gray-600 text-[11px] whitespace-nowrap align-middle">${formatRupiah(valPPC)}</td>
                <td class="px-2 py-3 font-medium text-right text-gray-600 text-[11px] whitespace-nowrap align-middle">${formatRupiah(valMaterai)}</td>
                <td class="px-2 py-3 font-bold text-right text-gray-800 text-[12px] tracking-wide whitespace-nowrap align-middle">${formatRupiah(totalHargaAsliDb)}</td>
                <td class="px-2 py-3 text-center align-middle">${badgeStatus}</td>
                <td class="px-2 py-3 align-middle pr-2 pl-2">${combinedActions}</td>
                <td class="px-2 py-3 text-center align-middle pr-4 border-l ${isFrozen ? 'border-sky-300' : 'border-gray-200'}">${klasArea}</td>
            </tr>
        `;
    });

    tbody.innerHTML = htmlRows;
    document.getElementById('stat_grand_sertifikasi').innerText = formatRupiah(gSert); 
    document.getElementById('stat_grand_pengujian').innerText = formatRupiah(gPeng); 
    document.getElementById('stat_grand_ppc').innerText = formatRupiah(gPPC); 
    document.getElementById('stat_grand_materai').innerText = formatRupiah(gMaterai); 
    document.getElementById('stat_grand_all').innerText = formatRupiah(gAll);
    renderPaginationControls(totalItems, totalPages);
}

function getPreparedDataForServer(id) {
    let d = getRowDataByID(id); if (!d) throw new Error("Data Penawaran tidak ditemukan.");
    let parsedItems = []; try { let raw = d['JSON_Items']; parsedItems = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : []); } catch (e) { }
    parsedItems.forEach(item => { item.harga = formatRupiahString(item.harga).replace('Rp ', ''); });
    let namaKlienAman = String(d['Nama Klien'] || "Klien").replace(/[\\/:*?"<>|]/g, ""); let rawNo = String(d['Nomor Surat'] || "0000").split('/')[1] || "0000";
    let namaFileBaru = `OK_${rawNo}_${getDDMM(d['Tanggal Surat'])}s_${namaKlienAman}`;
    return { fileName: namaFileBaru, resumeData: { no_surat_lengkap: String(d['Nomor Surat'] || "-"), tgl_surat: formatTanggalIndonesia(d['Tanggal Surat']) || "-", hal_surat: String(d['Hal Surat'] || "-"), nama_klien: String(d['Nama Klien'] || "-"), alamat_klien: String(d['Alamat Klien'] || "-"), kota_klien: String(d['Kota Klien'] || "-"), email_klien: String(d['Email Klien'] || "-"), kalimat_pembuka: String(d['Kalimat Pembuka'] || "-"), id_penawaran: String(d['ID Penawaran'] || "-"), ada_subkon: d['Ada Subkon'] ? true : false, nama_subkon: String(d['Nama Subkon'] || "-"), arti_subkon: String(d['Arti Subkon'] || "-"), parameter_subkon: String(d['Parameter Subkon'] || "-"), produk_subkon: String(d['Produk Subkon'] || "-"), items: parsedItems, total_harga: formatRupiahString(d['Total Harga']).replace('Rp ', '') || "0", teks_terbilang: String(d['Teks Terbilang'] || "-") } };
}

function exportToExcel() {
    if (currentFilteredData.length === 0) { alert("KAGAK ADA DATA yg diekspor pada rentang filter ini."); return; }
    let exportData = currentFilteredData.map((row, index) => {
        let status = String(row['Status Validasi'] || "Menunggu"); let tglSurat = formatDateToDDMMYYYY(row['Tanggal Surat']); let tglKlas = formatDateToDDMMYYYY(row['Tanggal KLAS']); let valSert = 0, valPeng = 0, valPPC = 0, valMaterai = 0;
        try { let rawItems = row['JSON_Items']; let parsedItems = typeof rawItems === 'string' ? JSON.parse(rawItems) : (Array.isArray(rawItems) ? rawItems : []); parsedItems.forEach((item, idx) => { let itemPrice = Number(String(item.harga || "0").replace(/[^0-9]/g, '')) || 0; let textLower = String(item.teks_item || "").toLowerCase(); if (idx === 0) valSert += itemPrice; else if (textLower.includes("pengujian")) valPeng += itemPrice; else if (textLower.includes("meterai") || textLower.includes("materai")) valMaterai += itemPrice; else if (textLower.includes("ppc") || textLower.includes("pengambilan contoh")) valPPC += itemPrice; }); } catch (e) { }
        return { "No": index + 1, "ID Penawaran": String(row['ID Penawaran'] || ""), "Nama Klien": String(row['Nama Klien'] || ""), "Nomor Surat": String(row['Nomor Surat'] || ""), "Tanggal Surat": tglSurat, "Sertifikasi (Rp)": valSert, "Pengujian (Rp)": valPeng, "PPC (Rp)": valPPC, "Materai (Rp)": valMaterai, "Total Penawaran (Rp)": Number(String(row['Total Harga'] || "0").replace(/[^0-9]/g, '')) || 0, "Status": status, "KLAS": String(row['KLAS'] || row['Klas'] || "-"), "Tanggal KLAS": tglKlas };
    });
    let worksheet = XLSX.utils.json_to_sheet(exportData); let workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, worksheet, "Data_Penawaran"); XLSX.writeFile(workbook, `Export_Penawaran_${document.getElementById("filter_tgl_mulai").value || "Awal"}_to_${document.getElementById("filter_tgl_selesai").value || "Akhir"}.xlsx`);
}

function bukaPreviewDashboard(id) {
    const data = getRowDataByID(id); if (!data) return; activePreviewData = data; isEditMode = false;
    let btnEditMode = document.getElementById('btn_edit_mode');
    if (data['KLAS'] !== undefined && data['KLAS'] !== "") { btnEditMode.classList.add("hidden"); } else { btnEditMode.innerHTML = "✏️ Edit Teks"; btnEditMode.classList.remove("hidden"); }
    document.getElementById('btn_save_edit').classList.add('hidden');
    let parsedItems = []; try { let raw = data['JSON_Items']; parsedItems = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : []); } catch (e) { }
    let barisTabel = parsedItems.map((item, index) => `<tr><td class="text-center border border-black p-2 align-top w-8">${item.no}</td><td class="border border-black p-2 align-top"><span id="edit_item_teks_${index}" class="editable-item-text whitespace-pre-wrap block">${item.teks_item}</span></td><td class="text-right border border-black p-2 align-top w-40">${formatRupiahString(item.harga).replace('Rp ', '')}</td></tr>`).join('');
    let modalTotalHarga = formatRupiahString(data['Total Harga']).replace('Rp ', ''); let formattedTglSuratPreview = formatTanggalIndonesia(data['Tanggal Surat']);
    
    // Using the same A4 generator as the form preview
    let htmlPreview = generateA4HtmlDash(data, barisTabel, modalTotalHarga, formattedTglSuratPreview);
    document.getElementById("preview_content").innerHTML = htmlPreview; 
    document.getElementById("preview_modal").classList.remove("hidden");
}

/**
 * Version Management (auto increment) 
 */
let appVersion = 57;
function setAppVersion(version) {
    appVersion = Number(version);
    document.getElementById('app-version').innerText = `V.${appVersion}`;
}

function bumpAppVersion() {
    appVersion = Number(appVersion) + 1;
    setAppVersion(appVersion);
    localStorage.setItem('penawaranAppVersion', appVersion);
}

function onSavePenawaran() {
    bumpAppVersion();
    console.log(`Penawaran versi baru: V.${appVersion}`);
}

function editDataFull(id) {
    let resumeRow = dataResumeUtuh.find(r => r['ID Penawaran'] === id);
    let dbRowsObj = dataDatabaseUtuh.filter(r => Object.values(r)[0] === id);
    if (!resumeRow || dbRowsObj.length === 0) { alert("Data mentah tidak ditemukan di Database. Proses edit full dibatalkan."); return; }
    if (resumeRow['Status Validasi'] === 'ACC' || resumeRow['Status Validasi'] === 'Disetujui') { if (!confirm("⚠ PERINGATAN: DOKUMEN UDEH FULL ACC..!\nKalo masih maksa ngrevisi, statusnya DI BALIKIN ke awal lg yak..!\nYAKIN nglanjutin..?")) { return; } }

    modeEditFull = true; idEditAktif = id;
    document.getElementById('display_id_penawaran').innerText = id + " (MODE EDIT)";
    document.getElementById('display_id_penawaran').classList.remove('text-blue-800');
    document.getElementById('display_id_penawaran').classList.add('text-orange-600');
    let btnGen = document.getElementById('btn_generate');
    btnGen.innerHTML = "💾 UPDATE DATA KE DATABASE"; btnGen.classList.remove('bg-blue-700', 'hover:bg-blue-800'); btnGen.classList.add('bg-orange-600', 'hover:bg-orange-700');
    switchTab('form');

    let rawNo = String(resumeRow['Nomor Surat'] || "").split('/');
    if (rawNo.length >= 5) { document.getElementById('no_urut').value = rawNo[1]; document.getElementById('surat_bulan').value = rawNo[4]; document.getElementById('surat_tahun').value = rawNo[5] || new Date().getFullYear(); }
    document.getElementById('tgl_surat').value = formatDateToYYYYMMDD(resumeRow['Tanggal Surat']);

    let firstDbRow = Object.values(dbRowsObj[0]);

    let namaValue = resumeRow['Nama Klien'];
    if ($('#nama_klien').find("option[value='" + namaValue + "']").length) {
        $('#nama_klien').val(namaValue).trigger('change');
    } else {
        var newOption = new Option(namaValue, namaValue, true, true);
        $('#nama_klien').append(newOption).trigger('change');
    }

    document.getElementById('id_sindi').value = firstDbRow[4] || "";
    document.getElementById('email_klien').value = resumeRow['Email Klien'];
    document.getElementById('alamat_klien').value = resumeRow['Alamat Klien'];
    $('#status_pelanggan').val(firstDbRow[7] || "baru").trigger('change');
    document.getElementById('nilai_diskon').value = (firstDbRow[8] || 0) * 100; toggleDiskonInput();
    $('#provinsi').val(firstDbRow[10]).trigger('change');

    setTimeout(() => { $('#kota').val(firstDbRow[11]).trigger('change'); }, 300);
    $('#status_industri').val(firstDbRow[12]).trigger('change');

    setTimeout(() => {
        $('#lokasi-pabrik').val(firstDbRow[24] || 0).trigger('change');
        document.getElementById('jml_ppc').value = firstDbRow[25] || 1;
        document.getElementById('jml_hari').value = firstDbRow[26] || 1;
        document.getElementById('subkon_manual').value = firstDbRow[28] || 0;
    }, 500);

    const wrapper = document.getElementById("sertifikasi-wrapper");
    let blocks = wrapper.querySelectorAll('.sertifikasi-item'); for (let j = blocks.length - 1; j > 0; j--) { blocks[j].remove(); } itemCount = 1;

    dbRowsObj.forEach((rowObj, i) => {
        let rowVals = Object.values(rowObj);
        if (i > 0) tambahSertifikasi();
        let currentBlocks = wrapper.querySelectorAll('.sertifikasi-item'); let currentBlock = currentBlocks[i];
        let certSelect = currentBlock.querySelector('.cert-select'); $(certSelect).val(rowVals[13]).trigger('change');
        currentBlock.querySelector('.cert-discount-cb').checked = (rowVals[15] === "Ya");
        let labSelect = currentBlock.querySelector('.lab-select'); $(labSelect).val(rowVals[17] || "").trigger('change');
        currentBlock.querySelector('.merk-input').value = rowVals[19] || 1; hitungBarisIni(certSelect, false);
    });

    setTimeout(() => {
        document.getElementById('hal_surat').value = resumeRow['Hal Surat']; document.getElementById('poles_pembuka').value = resumeRow['Kalimat Pembuka'];
        try {
            let raw = resumeRow['JSON_Items']; let parsedItems = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : []);
            if (parsedItems.length > 0) { document.getElementById('poles_teks_cert').value = parsedItems[0].teks_item; }
            let labRows = document.getElementById('poles_lab_container').querySelectorAll('.grid-cols-12'); let labIndex = 1;
            labRows.forEach(lRow => { if (parsedItems[labIndex]) { lRow.querySelector('textarea').value = parsedItems[labIndex].teks_item; } labIndex++; });
            parsedItems.forEach(item => { let txt = String(item.teks_item || "").toLowerCase(); if (txt.includes("pengambil contoh") || txt.includes("ppc")) { document.getElementById('poles_teks_ppc').value = item.teks_item; } });
        } catch (e) { }
    }, 800);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function generateA4HtmlDash(data, barisTabel, modalTotalHarga, formattedTglSuratPreview) {
    return `<div class="text-center border-b-4 border-double border-black pb-4 mb-6"><h3 class="font-bold text-lg">KEMENTERIAN PERINDUSTRIAN REPUBLIK INDONESIA</h3><h4 class="font-bold text-md">BADAN STANDARDISASI DAN KEBIJAKAN JASA INDUSTRI</h4><h2 class="font-bold text-xl">BALAI BESAR STANDARDISASI DAN PELAYAN JASA PENCEGAHAN PENCEMARAN INDUSTRI</h2></div><table class="w-full mb-6"><tr><td class="w-24 align-top">Nomor</td><td class="w-4 align-top">:</td><td>${data['Nomor Surat']}</td><td class="text-right align-top">Semarang, ${formattedTglSuratPreview}</td></tr><tr><td class="align-top">Lampiran</td><td class="align-top">:</td><td colspan="2">-</td></tr><tr><td class="align-top">Hal</td><td class="align-top">:</td><td colspan="2" class="font-bold"><span id="edit_hal" class="p-1 block">${data['Hal Surat']}</span></td></tr></table><p class="mb-4">Yth. Direktur <strong>${data['Nama Klien']}</strong><br>${data['Alamat Klien']}<br>Email: ${data['Email Klien']}<br>Di <strong>${data['Kota Klien']}</strong></p><div class="text-justify mb-4"><span id="edit_pembuka" class="p-1 block">${data['Kalimat Pembuka']}</span></div>${data['Ada Subkon'] ? '<p class="font-bold">A. BBSPJPPI</p>' : ''}<table class="table-list mb-2 w-full border-collapse border border-black"><tr class="font-bold text-center bg-gray-100"><td class="border border-black p-2">No</td><td class="border border-black p-2">Item Keterangan</td><td class="border border-black p-2">Jumlah Biaya (Rp)</td></tr>${barisTabel}<tr class="font-bold"><td colspan="2" class="text-right border border-black p-2">TOTAL</td><td class="text-right border border-black p-2">${modalTotalHarga}</td></tr></table><p class="text-justify mb-2">Terbilang: <em>${data['Teks Terbilang']}</em></p>${data['Ada Subkon'] ? `<p class="font-bold mt-4">B. ${data['Nama Subkon']}</p><p class="italic text-sm">(Pengiriman sample dan biaya penanganan sample ditanggung oleh perusahaan)</p><table class="table-list mt-2 mb-4 w-full border-collapse border border-black"><tr><td class="text-center w-8 border border-black p-2">1</td><td class="border border-black p-2">Biaya Pengujian ${data['Parameter Subkon']} ${data['Produk Subkon']}<br><span class="italic text-sm">(Dibayarkan setelah mendapatkan invoice dari lab. subkon)</span></td></tr></table><p class="font-bold mt-4">Keterangan:</p><ol class="list-decimal pl-5 text-justify space-y-1"><li>Untuk <strong>Poin A</strong> pembayaran ke rekening <strong>BBSPJPPI</strong> (poin 10), sedangkan untuk <strong>Poin B</strong> pembayaran ke rekening <strong>${data['Arti Subkon']}</strong> setelah mendapatkan invoice dari <strong>${data['Nama Subkon']}</strong>.</li><li>Sehubungan dengan wujud komitmen BBSPJPPI menerapkan Zona Integritas...</li></ol>` : '<p class="font-bold mt-4">Keterangan:</p><ol class="list-decimal pl-5 text-justify space-y-1"><li>Pembayaran dapat ditransfer ke BNI 46 Cabang Semarang, Jl. MT. Haryono dengan No. Rek. 0212338029 an. RPL 026 BLU BBTPPI Semarang setelah menerima konfirmasi dan invoice tagihan.</li><li>Sehubungan dengan wujud komitmen BBSPJPPI menerapkan Zona Integritas...</li></ol>'}<table class="w-full mt-10"><tr><td class="w-1/2 text-center align-bottom">Dengan ini kami menyetujui surat penawaran ini:<br><br><br><br>(.........................................)</td><td class="w-1/2 text-center align-bottom">a.n Kepala,<br>Kepala Bagian Tata Usaha<br><br><br><br><strong>Aditya Andika Wicaksono</strong></td></tr></table><p class="mt-8 text-xs text-gray-400 font-mono">ID Sistem: ${data['ID Penawaran']}</p>`;
}

// Event Listeners for Version Management
document.addEventListener('DOMContentLoaded', () => {
    const saved = localStorage.getItem('penawaranAppVersion');
    if (saved && !isNaN(saved)) {
        setAppVersion(Number(saved));
    } else {
        setAppVersion(appVersion);
    }
});
