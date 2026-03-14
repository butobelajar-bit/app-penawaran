/**
 * API and Network interactions (Google Apps Script & WhatsApp)
 */

function refreshDataDashboard() {
    let koneksiLabel = document.getElementById('status_koneksi');
    if (koneksiLabel) koneksiLabel.innerHTML = '<span class="w-2 h-2 rounded-full bg-yellow-400 animate-pulse mr-2"></span> <span class="text-sm">Menyinkronkan...</span>';
    
    fetch(urlWebAppData, { redirect: "follow" })
        .then(r => r.json())
        .then(data => {
            if (data.status === "error") { 
                alert("Ciee ditolak Database: " + data.message); 
                return; 
            }

            // V.55: MENGISI DROPDOWN KLIEN CRM
            if (data.pelanggan) {
                dataPelanggan = data.pelanggan;
                let klienSelect = $('#nama_klien');
                klienSelect.empty().append(new Option('', '')); // Untuk Placeholder
                dataPelanggan.forEach(p => {
                    if (p.nama) klienSelect.append(new Option(p.nama, p.nama));
                });
                klienSelect.select2({
                    width: '100%',
                    tags: true, // Mengizinkan ketik manual
                    placeholder: "Ketik nama perusahaan..."
                });
            }

            if (data.sertifikasi) {
                data.sertifikasi.forEach(row => {
                    let certName = row['SERTIFIKASI'];
                    let status = row['Sts_ind'];
                    let tarif = parseInt(row['Tarif SNI']) || 0;
                    let klas = row['KLASIFIKASI'] || row['Klasifikasi'] || "";
                    if (certName) {
                        if (!refSertifikasi[certName]) refSertifikasi[certName] = {};
                        if (status) refSertifikasi[certName][status] = tarif;
                        if (!refSertifikasi[certName]["Umum"] || status === "Umum") refSertifikasi[certName]["Umum"] = tarif;
                        certKlasifikasi[certName] = klas;
                    }
                });
            }

            if (data.lab) {
                data.lab.forEach(row => {
                    let namaLab = row['NAMA PRODUK'] || row['Nama Produk'] || row['NAMA_PRODUK'];
                    let klas = row['KLASIFIKASI'] || row['Klasifikasi'] || "";
                    let typeField = row['Type'] || row['TYPE'] || row['type'] || "";
                    let tipeKemasan = Array.isArray(typeField) ? typeField : String(typeField || "");
                    let typeArray = tipeKemasan.split(',').map(v => v.trim()).filter(v => v.length > 0);
                    if (namaLab) {
                        refLab[namaLab] = {
                            tarif: parseInt(row['TARIF'] || row['Tarif'] || row['TARIF LAB']) || 0,
                            subkon: row['SUBKON'] || "-",
                            uji_sub: row['UJI_SUB'] || "-",
                            arti_subkon: row['ARTI SUBKON'] || row['Arti Subkon'] || row['ARTI_SUBKON'] || "",
                            klasifikasi: klas,
                            types: typeArray
                        };
                    }
                });
            }

            if (data.propinsi) { 
                data.propinsi.forEach(row => { 
                    let prov = row['PROVINSI'] || row['Provinsi']; 
                    let kota = row['KOTA'] || row['Kota']; 
                    if (prov && kota) { 
                        if (!dataKota[prov]) dataKota[prov] = []; 
                        dataKota[prov].push(kota); 
                    } 
                }); 
            }

            let provSelect = $('#provinsi');
            provSelect.empty().append(new Option('-- Loading... --', ''));
            Object.keys(dataKota).forEach(p => provSelect.append(new Option(p, p)));
            provSelect.select2({ width: '100%' });

            let certElem = document.querySelector('.cert-select');
            if (certElem) populateCertDropdown(certElem);

            if (data.resume) dataResumeUtuh = data.resume || [];
            if (data.nomor_terpakai) listNomorTerpakai = data.nomor_terpakai || [];
            if (data.databaseUtuh) dataDatabaseUtuh = data.databaseUtuh || [];

            try {
                renderTableDashboard();
                if (koneksiLabel) koneksiLabel.innerHTML = '<span class="w-2 h-2 rounded-full bg-green-400 mr-2"></span> <span class="text-sm">Terhubung</span>';
            } catch (renderErr) {
                console.error("Gagal menyusun tabel Dasbor: " + renderErr.message);
            }

            let loadingScreen = document.getElementById("loading_screen"); 
            if (loadingScreen) { 
                loadingScreen.style.opacity = "0"; 
                setTimeout(() => { loadingScreen.style.display = "none"; }, 500); 
            }
        }).catch(e => {
            let koneksiLabel = document.getElementById('status_koneksi');
            if (koneksiLabel) koneksiLabel.innerHTML = `<span class="w-2 h-2 rounded-full bg-red-500 mr-2"></span> <span class="text-sm cursor-help hover:text-red-200 transition-colors" title="${e.message}">Terputus</span>`;
            let loadingScreen = document.getElementById("loading_screen"); 
            if (loadingScreen) loadingScreen.style.display = "none";
            console.error("Dashboard Error:", e);
        });
}

function updateStatus(id, statusBaru, btnElement) {
    if (!confirm(`⚠ klo SETUJU\nstatus BERUBAH menjadi: ${statusBaru} ..lho..!!`)) return;
    kirimWAStatus(id, statusBaru);
    let originalHtml = btnElement.innerHTML; 
    btnElement.innerHTML = "⏳..."; 
    btnElement.classList.add("opacity-50", "cursor-wait"); 
    btnElement.disabled = true;
    
    let payload = { action: "update_status", idPenawaran: id, statusValidasi: statusBaru };
    fetch(urlWebAppData, { method: 'POST', body: JSON.stringify(payload) })
        .then(r => r.json())
        .then(d => {
            if (d.result === "success") { 
                let data = getRowDataByID(id); 
                if (data) data['Status Validasi'] = statusBaru; 
                renderTableDashboard(); 
                if (statusBaru === "ACC") { 
                    setTimeout(() => { 
                        let pdfBtn = document.getElementById(`btn_pdf_${id}`); 
                        if (pdfBtn) panggilMesinDokumen(id, pdfBtn, 'pdf'); 
                    }, 500); 
                } 
            } else { 
                alert("❌ GAGAL: " + d.error); 
                btnElement.innerHTML = originalHtml; 
                btnElement.disabled = false; 
                btnElement.classList.remove("opacity-50", "cursor-wait"); 
            }
        }).catch(e => { 
            alert("❌ GAGAL: Error koneksi internet atau Database."); 
            btnElement.innerHTML = originalHtml; 
            btnElement.disabled = false; 
            btnElement.classList.remove("opacity-50", "cursor-wait"); 
        });
}

function saveKlasData(id) {
    let klasVal = document.getElementById(`klas_sel_${id}`).value;
    let klasDateVal = document.getElementById(`klas_date_${id}`).value;

    if (klasVal !== "" && klasDateVal !== "") {
        if (!confirm("⚠ YAKIN?\nData akan dikunci permanen yak, ngga bs direvisi lg..!!")) {
            document.getElementById(`klas_date_${id}`).value = "";
            return;
        }

        let payload = { action: "update_klas", idPenawaran: id, klas: klasVal, klasDate: klasDateVal };
        fetch(urlWebAppData, { method: 'POST', body: JSON.stringify(payload) })
            .then(r => r.json())
            .then(d => {
                if (d.result === "success") {
                    let data = getRowDataByID(id);
                    if (data) { data['KLAS'] = klasVal; data['Klas'] = klasVal; data['Tanggal KLAS'] = klasDateVal; }
                    renderTableDashboard();
                } else { 
                    alert("❌ GAGAL: " + d.error); 
                    refreshDataDashboard(); 
                }
            }).catch(e => { 
                alert("❌ GAGAL: Error koneksi internet atau Database."); 
                refreshDataDashboard(); 
            });
    }
}

function simpanEditPreview() { 
    let valHal = document.getElementById("edit_hal").innerText; 
    let valPembuka = document.getElementById("edit_pembuka").innerText; 
    let parsedItems = []; 
    try { 
        let raw = activePreviewData['JSON_Items']; 
        parsedItems = typeof raw === 'string' ? JSON.parse(raw) : (Array.isArray(raw) ? raw : []); 
    } catch (e) { } 
    parsedItems.forEach((item, index) => { 
        let node = document.getElementById(`edit_item_teks_${index}`); 
        if (node) { item.teks_item = node.innerText; } 
    }); 
    let updatedJsonString = JSON.stringify(parsedItems); 
    let btn = document.getElementById('btn_save_edit'); 
    btn.innerHTML = "Menyimpan...⏳"; 
    btn.disabled = true; 
    let payload = { action: "update_resume", idPenawaran: activePreviewData['ID Penawaran'], halSurat: valHal, kalimatPembuka: valPembuka, jsonItems: updatedJsonString }; 
    fetch(urlWebAppData, { method: 'POST', body: JSON.stringify(payload) })
        .then(r => r.json())
        .then(d => { 
            if (d.result === "success") { 
                alert("⚠ SUIPPP..!!\nberhasil diubah permanen di Database!"); 
                activePreviewData['Hal Surat'] = valHal; 
                activePreviewData['Kalimat Pembuka'] = valPembuka; 
                activePreviewData['JSON_Items'] = updatedJsonString; 
                toggleEditMode(); 
                let rowToUpdate = getRowDataByID(activePreviewData['ID Penawaran']); 
                if (rowToUpdate) { 
                    rowToUpdate['Hal Surat'] = valHal; 
                    rowToUpdate['Kalimat Pembuka'] = valPembuka; 
                    rowToUpdate['JSON_Items'] = updatedJsonString; 
                } 
            } else { 
                alert("❌ GAGAL: " + d.error); 
            } 
        }).catch(e => alert("Error: " + e))
        .finally(() => { 
            btn.innerHTML = "💾 Simpan"; 
            btn.disabled = false; 
        }); 
}

function panggilMesinDokumen(id, element, format) {
    try {
        let prepared = getPreparedDataForServer(id); 
        let originalHtml = "";
        if (element) { 
            originalHtml = element.innerHTML; 
            element.innerHTML = "⏳"; 
            element.classList.add("opacity-50", "cursor-wait"); 
            element.disabled = true; 
        }
        let payload = { action: "generate_document", format: format, fileName: prepared.fileName, resumeData: prepared.resumeData };
        fetch(urlWebAppData, { method: 'POST', body: JSON.stringify(payload) })
            .then(r => r.json())
            .then(d => {
                if (d.result === "success") {
                    if (format === 'pdf') { 
                        alert("☑ SUIP..\nDokumen jd PDF n disimpen di GDrive."); 
                    }
                    else if (format === 'docx') {
                        fetch("data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64," + d.base64Data)
                            .then(res => res.blob())
                            .then(blob => { 
                                let url = window.URL.createObjectURL(blob); 
                                let link = document.createElement('a'); 
                                link.href = url; 
                                link.download = d.fileName + ".docx"; 
                                document.body.appendChild(link); 
                                link.click(); 
                                document.body.removeChild(link); 
                                window.URL.revokeObjectURL(url); 
                            });
                    }
                } else { 
                    alert("❌ DAMN !!! Server gagal membuat dokumen:\n" + d.error); 
                }
            }).catch(e => { 
                alert("❌ DAMN !!! Server gagal membuat dokumen:\nError koneksi internet atau Database."); 
            }).finally(() => { 
                if (element) { 
                    element.innerHTML = originalHtml; 
                    element.classList.remove("opacity-50", "cursor-wait"); 
                    element.disabled = false; 
                } 
            });
    } catch (err) { 
        alert("❌ DAMN !!! Server gagal membuat dokumen:\n" + err.message); 
    }
}

function kirimKeDatabase() {
    if (!$('#nama_klien').val() || !document.getElementById("kota").value) { 
        alert("⚠ HADEH..\nNama Klien dan Kota wajib diisi.. duong !"); 
        return; 
    }
    const dataTemplate = kumpulkanDataDokumen();
    if (!modeEditFull && dataTemplate.no_surat_lengkap && listNomorTerpakai && listNomorTerpakai.includes(dataTemplate.no_surat_lengkap)) { 
        alert(`⚠ NGANTUK YA!\nNo. Surat: ${dataTemplate.no_surat_lengkap} SUDAH ADA di Database.\nGANTI NO. URUT !`); 
        return; 
    }

    const btn = document.getElementById("btn_generate"); 
    btn.innerHTML = "Memproses ke Database... ⏳"; 
    btn.disabled = true;

    // Kirim WA Otomatis bersamaan dengan klik
    kirimWA();
    const stsInd = $('#status_industri').val(); 
    const diskonVal = $('#status_pelanggan').val() === "loyal" ? (parseFloat(document.getElementById("nilai_diskon").value) || 0) : 0;

    // V.55: Menyisipkan idSindi ke dalam paket data
    const dataKirim = {
        action: modeEditFull ? "update_full" : "insert",
        idPenawaran: modeEditFull ? idEditAktif : dataTemplate.id_penawaran,
        idSindi: document.getElementById('id_sindi').value,
        noSurat: dataTemplate.no_surat_lengkap,
        tglSurat: document.getElementById("tgl_surat").value,
        namaKlien: document.getElementById("nama_klien").value,
        emailKlien: dataTemplate.email_klien,
        statusPelanggan: $('#status_pelanggan').val(), 
        diskon: diskonVal / 100, 
        alamat: dataTemplate.alamat_klien, 
        provinsi: $('#provinsi').val(), 
        kota: dataTemplate.kota_klien, 
        statusIndustri: stsInd, 
        tarifLokasi: parseFloat($('#lokasi-pabrik').val()) || 0, 
        jmlPpc: parseInt(document.getElementById("jml_ppc").value) || 0, 
        jmlHari: parseInt(document.getElementById("jml_hari").value) || 0, 
        totalPpc: parseFloat(document.getElementById("poles_harga_ppc").innerText.replace(/[^0-9]/g, '')) || 0, 
        subkonManual: parseFloat(document.getElementById("subkon_manual").value) || 0, 
        items: [], 
        resumeData: dataTemplate
    };

    document.querySelectorAll('.sertifikasi-item').forEach(blok => {
        const cert = $(blok.querySelector('.cert-select')).val(); 
        const lab = $(blok.querySelector('.lab-select')).val();
        if (cert !== "") {
            let hd = refSertifikasi[cert][stsInd] !== undefined ? refSertifikasi[cert][stsInd] : (refSertifikasi[cert]["Umum"] || 0); 
            let isD = blok.querySelector('.cert-discount-cb').checked;
            let paketData = getLabPaketData(blok);
            let totalLab = paketData.totalPaket * paketData.tarifLab;
            dataKirim.items.push({
                certNama: cert,
                hargaDasar: hd,
                useDiskon: isD ? "Ya" : "Tidak",
                hargaNetto: isD && diskonVal > 0 ? hd - (hd * (diskonVal / 100)) : hd,
                labNama: lab || "-",
                tarifLab: paketData.tarifLab,
                detailKemasan: paketData.selectedTypes.join(', ') || "",
                jmlMerk: paketData.totalMerk,
                jmlPaket: paketData.totalPaket,
                totalLab: lab ? totalLab : 0,
                pelaksana: lab ? refLab[lab].subkon : "-",
                parameter: lab ? refLab[lab].uji_sub : "-"
            });
        }
    });

    fetch(urlWebAppData, { method: 'POST', body: JSON.stringify(dataKirim) })
        .then(r => r.json())
        .then(d => {
            if (d.result === "success") { 
                alert(modeEditFull ? `☑ ${idEditAktif}\nUPDATE JUOS !` : `☑ ${dataTemplate.id_penawaran}\nCAKEP !`); 
                window.location.reload(); 
            } else { 
                alert("❌ GAGAL: " + d.error); 
            }
        }).catch(e => alert("❌ GAGAL: Error koneksi internet atau Database."))
        .finally(() => { 
            if (!modeEditFull) btn.innerHTML = "💾 SIMPAN KE DATABASE RESUME"; 
            else btn.innerHTML = "💾 UPDATE DATA KE DATABASE"; 
            btn.disabled = false; 
        });
}

function kirimWA() {
    const noUrut = document.getElementById("no_urut").value || "0000";
    const namaKlien = document.getElementById("nama_klien").value || "...";
    const nomorTujuan = "6281325637750";
    const pesan = `PAKEEETTT sertif a.n ${noUrut} *${namaKlien}*. Tolong di eksekusi yes..:3.. maacii`;
    const urlWA = `https://wa.me/${nomorTujuan}?text=${encodeURIComponent(pesan)}`;
    window.open(urlWA, '_blank');
}

function kirimWAStatus(id, statusBaru) {
    let data = getRowDataByID(id);
    if (!data) return;
    let parts = (data['Nomor Surat'] || "").split('/');
    let noUrut = parts.length > 1 ? parts[1] : "0000";
    let namaKlien = data['Nama Klien'] || "...";
    let targetNo = ""; let msg = "";
    if (statusBaru === "Tunggu LVL 2") {
        targetNo = "6281388594336";
        msg = `Boozz.. PAKEEETTT LV1 sertif a.n ${noUrut} *${namaKlien}*. Tolong di eksekusi yes..:3.. maacii`;
    } else if (statusBaru === "ACC") {
        targetNo = "6282119147746";
        msg = `Bray.. PAKEEETTT Final udah eike ACC sertif a.n ${noUrut} *${namaKlien}* yes. Tolong di perhatiin..:3.. maacii`;
    }
    if (targetNo) window.open(`https://wa.me/${targetNo}?text=${encodeURIComponent(msg)}`, '_blank');
}
