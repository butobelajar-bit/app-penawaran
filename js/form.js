/**
 * Logic for form interactions, calculations, and certificate management
 */

function populateCertDropdown(selectElem) {
    $(selectElem).empty().append(new Option('-- Loading... --', ''));
    Object.keys(refSertifikasi).forEach(cert => $(selectElem).append(new Option(cert, cert)));
    $(selectElem).select2({ width: '100%' });
}

function updateKota() {
    const prov = $('#provinsi').val();
    const kotaSelect = $('#kota');
    kotaSelect.empty().append(new Option('-- Pilih Kota --', ''));
    if (dataKota[prov]) dataKota[prov].forEach(kota => kotaSelect.append(new Option(kota, kota)));
    kotaSelect.select2({ width: '100%' }).trigger('change');
}

function updateLokasiPabrik() { 
    const kota = $('#kota').val(); 
    const lp = $('#lokasi-pabrik'); 
    if (kota === "Kota Semarang") lp.val("370000").trigger('change.select2'); 
    else if (kota !== "") lp.val("530000").trigger('change.select2'); 
    else lp.val("0").trigger('change.select2'); 
    hitungAkomodasi(); 
}

function toggleDiskonInput() { 
    document.getElementById("diskon_container").classList.toggle("hidden", $('#status_pelanggan').val() !== "loyal"); 
    hitungSemuaItem(); 
}

function updateLabDropdown(blok) {
    const certNama = $(blok.querySelector('.cert-select')).val();
    const labSelect = $(blok.querySelector('.lab-select'));
    const merkInput = blok.querySelector('.merk-input');
    const currentVal = labSelect.val();
    const typeContainer = blok.querySelector('.lab-type-container');
    const typeSelect = $(blok.querySelector('.lab-type-select'));
    const typeMerkContainer = blok.querySelector('.lab-type-merk-container');

    labSelect.empty().append(new Option('-- Tanpa Pengujian Lab --', ''));

    let hasMatchingLab = false;
    let certKlas = certNama ? (certKlasifikasi[certNama] || "").toString().trim().toUpperCase() : "";

    if (certNama && certKlas !== "") {
        Object.keys(refLab).forEach(nama => {
            let labKlas = (refLab[nama].klasifikasi || "").toString().trim().toUpperCase();
            if (labKlas === certKlas) {
                labSelect.append(new Option(nama, nama));
                hasMatchingLab = true;
            }
        });
    }

    if (hasMatchingLab) {
        labSelect[0].disabled = false;
        merkInput.disabled = false;
        merkInput.classList.remove('bg-gray-200', 'text-gray-400', 'cursor-not-allowed');
        if (labSelect.find(`option[value="${currentVal}"]`).length) labSelect.val(currentVal);
    } else {
        labSelect[0].disabled = true;
        merkInput.disabled = true;
        merkInput.classList.add('bg-gray-200', 'text-gray-400', 'cursor-not-allowed');
        labSelect.val('');
        merkInput.value = 1;
        if (typeContainer) { typeContainer.classList.add('hidden'); }
    }

    labSelect.select2({ width: '100%' });

    labSelect.off('change.labType').on('change.labType', function () {
        const selectedLab = $(this).val();
        if (!selectedLab || !refLab[selectedLab] || !refLab[selectedLab].types || refLab[selectedLab].types.length === 0) {
            if (typeContainer) typeContainer.classList.add('hidden');
            if (typeMerkContainer) typeMerkContainer.innerHTML = '';
            merkInput.disabled = false;
            blok.querySelector('.merk-single-container').classList.remove('hidden');
            blok.querySelector('.merk-input-group').classList.remove('hidden');
            return;
        }

        const types = refLab[selectedLab].types;
        if (typeContainer) typeContainer.classList.remove('hidden');
        if (merkInput) {
            merkInput.disabled = true;
            blok.querySelector('.merk-single-container').classList.remove('hidden');
            blok.querySelector('.merk-input-group').classList.add('hidden');
        }

        typeSelect.empty();
        types.forEach(t => typeSelect.append(new Option(t, t)));
        typeSelect.select2({
            width: '100%',
            tags: true,
            tokenSeparators: [',', ';'],
            closeOnSelect: false,
            allowClear: true,
            placeholder: 'Pilih Tipe Kemasan...'
        });
        typeSelect.off('change.labTypeItems').on('change.labTypeItems', function () {
            let currentVals = $(this).val() || [];
            let newVals = [];
            let needUpdate = false;

            currentVals.forEach(val => {
                let trimmed = val.trim();
                if (!trimmed) return;

                let match = trimmed.match(/^([a-zA-Z]+)?\s*(\d+)\s*-\s*([a-zA-Z]+)?\s*(\d+)$/);
                if (match) {
                    needUpdate = true;
                    let prefix = match[1] || match[3] || "";
                    if (!prefix && types.length > 0) {
                        let pMatch = types[0].match(/^([a-zA-Z]+)/);
                        if (pMatch) prefix = pMatch[1];
                    }

                    let start = parseInt(match[2]);
                    let end = parseInt(match[4]);
                    if (start > end) { let tmp = start; start = end; end = tmp; }

                    for (let i = start; i <= end; i++) {
                        let genVal = prefix + i;
                        let found = types.find(t => t.toUpperCase() === genVal.toUpperCase());
                        if (found) {
                            if (!newVals.includes(found)) newVals.push(found);
                        }
                    }
                } else {
                    let found = types.find(t => t.toUpperCase() === trimmed.toUpperCase());
                    if (found) {
                        if (!newVals.includes(found)) newVals.push(found);
                        if (found !== val) needUpdate = true;
                    } else {
                        needUpdate = true; 
                    }
                }
            });

            if (currentVals.length !== newVals.length) needUpdate = true;
            else {
                for (let i = 0; i < newVals.length; i++) {
                    if (currentVals[i] !== newVals[i]) { needUpdate = true; break; }
                }
            }

            if (needUpdate) {
                $(this).val(newVals).trigger('change');
                return; 
            }

            renderTypeMerkInputs(blok, currentVals);
            hitungBarisIni(this, false);
        });
        typeSelect.on('select2:close', function () {
            hitungBarisIni(this, false);
        });

        renderTypeMerkInputs(blok, typeSelect.val() || []);
    });
}

function renderTypeMerkInputs(blok, types) {
    const container = blok.querySelector('.lab-type-merk-container');
    if (!container) return;
    container.innerHTML = '';
    if (!types || types.length === 0) return;

    types.forEach(type => {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 mb-1';
        row.innerHTML = `
            <label class="text-xs font-semibold text-gray-700 w-1/2">${type} (Jml Merk)</label>
            <input type="number" min="0" value="0" class="type-merk-input w-1/2 p-1 border text-center" data-type="${type}" oninput="hitungBarisIni(this, false)">
        `;
        container.appendChild(row);
    });
}

function getLabPaketData(blok) {
    const labNama = $(blok.querySelector('.lab-select')).val();
    const tarifLab = labNama && refLab[labNama] ? refLab[labNama].tarif : 0;
    const typeSelect = $(blok.querySelector('.lab-type-select'));
    const selectedTypes = typeSelect.length ? (typeSelect.val() || []) : [];
    let totalPaket = 0;
    let totalMerk = 0;

    if (selectedTypes.length > 0) {
        selectedTypes.forEach(type => {
            const safeType = escapeCssSelector(type);
            const input = blok.querySelector(`.type-merk-input[data-type="${safeType}"]`);
            const jumlah = parseInt(input?.value || 0) || 0;
            totalMerk += jumlah;
            totalPaket += Math.ceil(jumlah / 4);
        });
    } else {
        const merkInput = parseInt(blok.querySelector('.merk-input')?.value || 1) || 1;
        totalMerk = merkInput;
        totalPaket = Math.ceil(merkInput / 4);
    }

    if (totalPaket < 1) totalPaket = 1;
    return { tarifLab, totalPaket, totalMerk, selectedTypes };
}

function hitungBarisIni(elemen, isCertChanged) {
    const blok = elemen.closest('.sertifikasi-item');
    if (isCertChanged) updateLabDropdown(blok);
    const stsInd = $('#status_industri').val();
    const certNama = $(blok.querySelector('.cert-select')).val();
    let hd = 0;
    if (certNama && refSertifikasi[certNama]) { 
        hd = refSertifikasi[certNama][stsInd] !== undefined ? refSertifikasi[certNama][stsInd] : (refSertifikasi[certNama]["Umum"] || 0); 
    }
    const useD = blok.querySelector('.cert-discount-cb').checked;
    const d = $('#status_pelanggan').val() === 'loyal' ? (parseFloat(document.getElementById('nilai_diskon').value) || 0) : 0;
    let ha = useD && d > 0 ? hd - (hd * (d / 100)) : hd;
    blok.querySelector('.cert-price-display').innerText = "Rp " + formatRupiah(ha);
    const labNama = $(blok.querySelector('.lab-select')).val();
    const paketData = getLabPaketData(blok);
    const tarifLab = paketData.tarifLab;
    blok.querySelector('.lab-base-price').innerText = "Rp " + formatRupiah(tarifLab);
    blok.querySelector('.paket-display').innerText = paketData.totalPaket;
    blok.querySelector('.lab-total-display').innerText = "Rp " + formatRupiah(paketData.totalPaket * tarifLab);
    let iBox = blok.querySelector('.info-subkon-box');
    if (labNama && refLab[labNama] && refLab[labNama].subkon !== "-") {
        blok.querySelector('.teks-subkon').innerHTML = `${refLab[labNama].subkon} | Uji: ${refLab[labNama].uji_sub}`;
        iBox.classList.remove('hidden');
    } else {
        iBox.classList.add('hidden');
    }
    updateTabulasi();
}

function hitungSemuaItem() { 
    document.querySelectorAll('.sertifikasi-item').forEach(blok => hitungBarisIni(blok.querySelector('.cert-select'), false)); 
}

function hitungAkomodasi() { 
    updateTabulasi(); 
}

function tambahSertifikasi() {
    itemCount++; 
    const wrapper = document.getElementById("sertifikasi-wrapper"); 
    const newBlock = wrapper.querySelector('.sertifikasi-item').cloneNode(true); 
    $(newBlock).find('.select2-container').remove(); 
    $(newBlock).find('select').removeClass('select2-hidden-accessible').removeAttr('data-select2-id tabindex aria-hidden'); 
    $(newBlock).find('option').removeAttr('data-select2-id'); 
    newBlock.removeAttribute('data-select2-id'); 
    newBlock.querySelector('.label-item-urut').innerText = "Item " + itemCount; 
    newBlock.querySelector('.cert-discount-cb').checked = false; 
    newBlock.querySelector('.info-subkon-box').classList.add('hidden');
    const typeContainer = newBlock.querySelector('.lab-type-container'); 
    if (typeContainer) typeContainer.classList.add('hidden');
    const typeMerkContainer = newBlock.querySelector('.lab-type-merk-container'); 
    if (typeMerkContainer) typeMerkContainer.innerHTML = '';
    const typeSelect = newBlock.querySelector('.lab-type-select'); 
    if (typeSelect) { typeSelect.innerHTML = ''; }
    const merkInput = newBlock.querySelector('.merk-input'); 
    if (merkInput) merkInput.value = 1;

    wrapper.appendChild(newBlock); 
    let certSelect = newBlock.querySelector('.cert-select'); 
    populateCertDropdown(certSelect); 
    updateLabDropdown(newBlock); 
    hitungBarisIni(certSelect, false); 
    $(newBlock).find('.searchable-dropdown').select2({ width: '100%' });
}

function hapusSertifikasi(btn) { 
    const wrapper = document.getElementById("sertifikasi-wrapper"); 
    if (wrapper.children.length > 1) { 
        btn.closest('.sertifikasi-item').remove(); 
        let urut = 1; 
        wrapper.querySelectorAll('.label-item-urut').forEach(el => { 
            el.innerText = "Item " + urut; 
            urut++; 
        }); 
        itemCount = urut - 1; 
        hitungSemuaItem(); 
    } else { 
        alert("⚠ HADEH... WAJIB\nMinimal ada 1 item sertifikasi!"); 
    } 
}

function updateTabulasi() {
    let tCert = 0, tLab = 0, cGroups = {}; let htmlLabRows = ''; let rowNum = 2; 
    const stsInd = $('#status_industri').val(); 
    const diskon = $('#status_pelanggan').val() === 'loyal' ? (parseFloat(document.getElementById('nilai_diskon').value) || 0) : 0; 
    let uniqueCerts = new Set();

    document.querySelectorAll('.sertifikasi-item').forEach((blok, index) => { 
        const cert = $(blok.querySelector('.cert-select')).val(); 
        const lab = $(blok.querySelector('.lab-select')).val(); 
        if (cert !== "") { 
            uniqueCerts.add(cert); 
            if (!cGroups[cert]) cGroups[cert] = []; 
            if (lab !== "") cGroups[cert].push(lab.replace(/^(SNI|ISO)\s+/i, '')); 
            let hCert = refSertifikasi[cert][stsInd] !== undefined ? refSertifikasi[cert][stsInd] : (refSertifikasi[cert]["Umum"] || 0); 
            if (blok.querySelector('.cert-discount-cb').checked && diskon > 0) hCert -= hCert * (diskon / 100); 
            tCert += hCert; 
        } 
        if (lab !== "") { 
            let paketData = getLabPaketData(blok); 
            let tarifLab = paketData.tarifLab; 
            let pkt = paketData.totalPaket; 
            let totalBiayaLabItem = pkt * tarifLab; 
            if (totalBiayaLabItem > 0) { 
                tLab += totalBiayaLabItem; 
                let tipeText = paketData.selectedTypes.length > 0 ? ` [${paketData.selectedTypes.join(', ')}]` : ''; 
                htmlLabRows += `<div class="grid grid-cols-12 border-b items-center hover:bg-orange-50 bg-white"><div class="col-span-1 p-3 border-r text-center font-medium text-gray-600">${rowNum}</div><div class="col-span-8 p-3 border-r"><label class="block text-xs font-bold text-orange-700 mb-1">${rowNum}. Poles Biaya Pengujian (Dari Item ${index + 1})${tipeText}:</label><textarea rows="2" class="w-full text-sm p-2 border border-orange-200 rounded focus:ring-orange-500 bg-orange-50">Biaya Pengujian ${lab}${tipeText} @ Rp ${formatRupiah(tarifLab)} x ${pkt} Paket</textarea></div><div class="col-span-3 p-3 text-right font-bold text-gray-800 text-sm">Rp ${formatRupiah(totalBiayaLabItem)}</div></div>`; 
                rowNum++; 
            } 
        } 
    });

    let certArray = Array.from(uniqueCerts); 
    let stringGabunganSertifikasi = ""; 
    if (certArray.length > 0) {
        if (certArray.length === 1) { stringGabunganSertifikasi = certArray[0]; } 
        else if (certArray.length === 2) { stringGabunganSertifikasi = certArray[0] + " dan " + certArray[1]; } 
        else { let lastCert = certArray.pop(); stringGabunganSertifikasi = certArray.join(", ") + ", dan " + lastCert; } 
        let halValue = "Penawaran Biaya " + stringGabunganSertifikasi;
        if (!isPerihalManual) { document.getElementById('hal_surat').value = halValue; }
        let halLower = halValue.toLowerCase().replace(/\bsni\b/g, 'SNI').replace(/\biso\b/g, 'ISO'); 
        document.getElementById('poles_pembuka').value = `Menindaklanjuti permohonan sertifikasi SPPT SNI Saudara, bersama ini kami sampaikan ${halLower} sebagai berikut:`;
    } else { 
        if (!isPerihalManual) { document.getElementById('hal_surat').value = ""; } 
        document.getElementById('poles_pembuka').value = "Menindaklanjuti permohonan sertifikasi SPPT SNI Saudara, bersama ini kami sampaikan penawaran sebagai berikut:"; 
    }

    document.getElementById('poles_lab_container').innerHTML = htmlLabRows; 
    document.getElementById('label_no_materai').innerText = rowNum; 
    document.getElementById('label_teks_materai').innerText = rowNum + ". Biaya Materai:"; 
    rowNum++; 
    document.getElementById('label_no_ppc').innerText = rowNum; 
    document.getElementById('label_teks_ppc').innerText = rowNum + ". Poles Biaya PPC:";

    let certTextArray = Object.keys(cGroups).map(c => { 
        let itemStr = ""; 
        if (cGroups[c].length > 0) { 
            let labs = [...new Set(cGroups[c])]; 
            let teksLab = labs.length > 1 ? labs.slice(0, -1).join(", ") + " dan " + labs[labs.length - 1] : labs[0]; 
            itemStr = `${c} ${teksLab}`; 
        } else { itemStr = `${c}`; } 
        return itemStr.replace(/\s+/g, ' ').trim(); 
    }); 

    let teksFinalCert = ""; 
    if (certTextArray.length > 0) { 
        teksFinalCert = certTextArray.length > 1 ? certTextArray.slice(0, -1).join("; ") + "; dan " + certTextArray[certTextArray.length - 1] : certTextArray[0]; 
        if (!teksFinalCert.toLowerCase().startsWith('biaya')) { teksFinalCert = "Biaya " + teksFinalCert; } 
    } 
    document.getElementById('poles_teks_cert').value = teksFinalCert; 
    document.getElementById('poles_harga_cert').innerText = "Rp " + formatRupiah(tCert);

    const ppc = parseInt(document.getElementById("jml_ppc").value) || 0; 
    const hr = parseInt(document.getElementById("jml_hari").value) || 0; 
    const trf = parseFloat($('#lokasi-pabrik').val()) || 0; 
    document.getElementById('poles_teks_ppc').value = `Biaya Pengambilan Contoh, ${ppc} PPC x ${hr} hari x Rp ${formatRupiah(trf)}`; 
    document.getElementById('poles_harga_ppc').innerText = "Rp " + formatRupiah(ppc * hr * trf); 
    document.getElementById('poles_total_a').innerText = "Rp " + formatRupiah(tCert + tLab + 10000 + (ppc * hr * trf));
}

function kumpulkanDataDokumen() {
    let idPenawaranWord = document.getElementById('display_id_penawaran').innerText.replace(' (MODE EDIT)', ''); 
    if (idPenawaranWord.includes("[ Dibuat Otomatis")) { 
        idPenawaranWord = generateIDPenawaran(); 
        document.getElementById('display_id_penawaran').innerText = idPenawaranWord; 
        document.getElementById('display_id_penawaran').classList.remove('text-blue-800'); 
        document.getElementById('display_id_penawaran').classList.add('text-green-600'); 
    }
    let rawNoUrut = document.getElementById("no_urut").value || "0000"; 
    let paddedNoUrut = String(rawNoUrut).padStart(4, '0'); 
    document.getElementById("no_urut").value = paddedNoUrut;

    let noSurat = `B/${paddedNoUrut}/BBSPJPPI/MS/${document.getElementById("surat_bulan").value}/${document.getElementById("surat_tahun").value}`; 
    const dateObj = new Date(document.getElementById("tgl_surat").value); 
    const namaBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]; 
    let tglSuratText = isNaN(dateObj) ? "..." : `${dateObj.getDate()} ${namaBulan[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

    let adaSubkon = false; let namaSubkon = ""; let artiSubkon = ""; let listParamSubkon = []; let listProdukSubkon = [];
    document.querySelectorAll('.sertifikasi-item').forEach(blok => { 
        const lab = $(blok.querySelector('.lab-select')).val(); 
        if (lab && refLab[lab] && refLab[lab].subkon && refLab[lab].subkon !== "-") { 
            adaSubkon = true; 
            namaSubkon = refLab[lab].subkon; 
            artiSubkon = refLab[lab].arti_subkon || ""; 
            if (refLab[lab].uji_sub) listParamSubkon.push(refLab[lab].uji_sub); 
            listProdukSubkon.push(lab); 
        } 
    });

    let paramSubkonString = [...new Set(listParamSubkon)].join(", "); 
    let produkSubkonString = [...new Set(listProdukSubkon)].join(" dan "); 
    let itemsArray = [];
    itemsArray.push({ no: "1", teks_item: document.getElementById('poles_teks_cert').value, harga: document.getElementById('poles_harga_cert').innerText.replace('Rp ', '') });
    let htmlLabRows = document.getElementById('poles_lab_container').querySelectorAll('.grid-cols-12'); 
    htmlLabRows.forEach(row => { 
        itemsArray.push({ no: row.children[0].innerText, teks_item: row.children[1].querySelector('textarea').value, harga: row.children[2].innerText.replace('Rp ', '') }); 
    });
    itemsArray.push({ no: document.getElementById('label_no_materai').innerText, teks_item: "Biaya Meterai", harga: "10.000" }); 
    itemsArray.push({ no: document.getElementById('label_no_ppc').innerText, teks_item: document.getElementById('poles_teks_ppc').value, harga: document.getElementById('poles_harga_ppc').innerText.replace('Rp ', '') });

    let totalAngkaMurni = document.getElementById("poles_total_a").innerText.replace(/[^0-9]/g, ''); 
    let parseAngka = parseInt(totalAngkaMurni, 10); 
    let teksTerbilang = (parseAngka === 0) ? "Nol rupiah" : terbilang(parseAngka) + " rupiah";

    return { id_penawaran: idPenawaranWord, no_surat_lengkap: noSurat, tgl_surat: tglSuratText, hal_surat: document.getElementById("hal_surat").value, nama_klien: document.getElementById("nama_klien").value || "...", alamat_klien: document.getElementById("alamat_klien").value || "-", kota_klien: $('#kota').val() || "-", email_klien: document.getElementById("email_klien").value || "-", kalimat_pembuka: document.getElementById("poles_pembuka").value, ada_subkon: adaSubkon, tanpa_subkon: !adaSubkon, nama_subkon: namaSubkon, arti_subkon: artiSubkon, parameter_subkon: paramSubkonString, produk_subkon: produkSubkonString, items: itemsArray, total_harga: document.getElementById("poles_total_a").innerText.replace('Rp ', ''), teks_terbilang: teksTerbilang, rawDate: dateObj };
}

function tampilkanPreviewForm() {
    let d = kumpulkanDataDokumen();
    activePreviewData = { 'ID Penawaran': d.id_penawaran, 'Nomor Surat': d.no_surat_lengkap, 'Tanggal Surat': d.rawDate.toISOString(), 'Hal Surat': d.hal_surat, 'Nama Klien': d.nama_klien, 'Alamat Klien': d.alamat_klien, 'Email Klien': d.email_klien, 'Kota Klien': d.kota_klien, 'Kalimat Pembuka': d.kalimat_pembuka, 'Ada Subkon': d.ada_subkon, 'Nama Subkon': d.nama_subkon, 'Arti Subkon': d.arti_subkon, 'Parameter Subkon': d.parameter_subkon, 'Produk Subkon': d.produk_subkon, 'Total Harga': d.total_harga, 'Teks Terbilang': d.teks_terbilang, 'JSON_Items': JSON.stringify(d.items) };
    isEditMode = false; 
    document.getElementById('btn_edit_mode').classList.add("hidden"); 
    document.getElementById('btn_save_edit').classList.add('hidden');
    let barisTabel = d.items.map((item, index) => `<tr><td class="text-center border border-black p-2 align-top w-8">${item.no}</td><td class="border border-black p-2 align-top"><span class="whitespace-pre-wrap block">${item.teks_item}</span></td><td class="text-right border border-black p-2 align-top w-40">${formatRupiahString(item.harga).replace('Rp ', '')}</td></tr>`).join('');
    let modalTotalHarga = formatRupiahString(d.total_harga).replace('Rp ', ''); let formattedTglSuratPreview = formatTanggalIndonesia(d.rawDate);
    
    // HTML Template for A4 Preview (simplified for brevity here, should be complete in final file)
    let htmlPreview = generateA4Html(d, barisTabel, modalTotalHarga, formattedTglSuratPreview);
    document.getElementById("preview_content").innerHTML = htmlPreview; 
    document.getElementById("preview_modal").classList.remove("hidden");
}

function generateA4Html(d, barisTabel, modalTotalHarga, formattedTglSuratPreview) {
    return `<div class="text-center border-b-4 border-double border-black pb-4 mb-6"><h3 class="font-bold text-lg">KEMENTERIAN PERINDUSTRIAN REPUBLIK INDONESIA</h3><h4 class="font-bold text-md">BADAN STANDARDISASI DAN KEBIJAKAN JASA INDUSTRI</h4><h2 class="font-bold text-xl">BALAI BESAR STANDARDISASI DAN PELAYAN JASA PENCEGAHAN PENCEMARAN INDUSTRI</h2></div><table class="w-full mb-6"><tr><td class="w-24 align-top">Nomor</td><td class="w-4 align-top">:</td><td>${d.no_surat_lengkap}</td><td class="text-right align-top">Semarang, ${formattedTglSuratPreview}</td></tr><tr><td class="align-top">Lampiran</td><td class="align-top">:</td><td colspan="2">-</td></tr><tr><td class="align-top">Hal</td><td class="align-top">:</td><td colspan="2" class="font-bold"><span class="p-1 block">${d.hal_surat}</span></td></tr></table><p class="mb-4">Yth. Direktur <strong>${d.nama_klien}</strong><br>${d.alamat_klien}<br>Email: ${d.email_klien}<br>Di <strong>${d.kota_klien}</strong></p><div class="text-justify mb-4"><span class="p-1 block">${d.kalimat_pembuka}</span></div>${d.ada_subkon ? '<p class="font-bold">A. BBSPJPPI</p>' : ''}<table class="table-list mb-2 w-full border-collapse border border-black"><tr class="font-bold text-center bg-gray-100"><td class="border border-black p-2">No</td><td class="border border-black p-2">Item Keterangan</td><td class="border border-black p-2">Jumlah Biaya (Rp)</td></tr>${barisTabel}<tr class="font-bold"><td colspan="2" class="text-right border border-black p-2">TOTAL</td><td class="text-right border border-black p-2">${modalTotalHarga}</td></tr></table><p class="text-justify mb-2">Terbilang: <em>${d.teks_terbilang}</em></p>${d.ada_subkon ? `<p class="font-bold mt-4">B. ${d.nama_subkon}</p><p class="italic text-sm">(Pengiriman sample dan biaya penanganan sample ditanggung oleh perusahaan)</p><table class="table-list mt-2 mb-4 w-full border-collapse border border-black"><tr><td class="text-center w-8 border border-black p-2">1</td><td class="border border-black p-2">Biaya Pengujian ${d.parameter_subkon} ${d.produk_subkon}<br><span class="italic text-sm">(Dibayarkan setelah mendapatkan invoice dari lab. subkon)</span></td></tr></table><p class="font-bold mt-4">Keterangan:</p><ol class="list-decimal pl-5 text-justify space-y-1"><li>Untuk <strong>Poin A</strong> pembayaran ke rekening <strong>BBSPJPPI</strong> (poin 10), sedangkan untuk <strong>Poin B</strong> pembayaran ke rekening <strong>${d.arti_subkon}</strong> setelah mendapatkan invoice dari <strong>${d.nama_subkon}</strong>.</li><li>Sehubungan dengan wujud komitmen BBSPJPPI menerapkan Zona Integritas...</li></ol>` : '<p class="font-bold mt-4">Keterangan:</p><ol class="list-decimal pl-5 text-justify space-y-1"><li>Pembayaran dapat ditransfer ke BNI 46 Cabang Semarang, Jl. MT. Haryono dengan No. Rek. 0212338029 an. RPL 026 BLU BBTPPI Semarang setelah menerima konfirmasi dan invoice tagihan.</li><li>Sehubungan dengan wujud komitmen BBSPJPPI menerapkan Zona Integritas...</li></ol>'}<table class="w-full mt-10"><tr><td class="w-1/2 text-center align-bottom">Dengan ini kami menyetujui surat penawaran ini:<br><br><br><br>(.........................................)</td><td class="w-1/2 text-center align-bottom">a.n Kepala,<br>Kepala Bagian Tata Usaha<br><br><br><br><strong>Aditya Andika Wicaksono</strong></td></tr></table><p class="mt-8 text-xs text-gray-400 font-mono">ID Sistem: ${d.id_penawaran}</p>`;
}
