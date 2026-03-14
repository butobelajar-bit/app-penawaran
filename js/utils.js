/**
 * Utility functions for formatting and helper tasks
 */

function formatRupiah(angka) { 
    return new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(angka || 0); 
}

function formatRupiahString(val) { 
    let num = String(val).replace(/[^0-9]/g, ''); 
    if (!num) return "Rp 0"; 
    return "Rp " + new Intl.NumberFormat('id-ID').format(num); 
}

function formatDateToDDMMYYYY(dateString) { 
    if (!dateString) return "-"; 
    let d = new Date(dateString); 
    if (!isNaN(d)) { 
        return ("0" + d.getDate()).slice(-2) + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + d.getFullYear(); 
    } 
    return dateString; 
}

function formatDateToStack(dateString) { 
    if (!dateString) return "-"; 
    let d = new Date(dateString); 
    if (!isNaN(d)) { 
        let dd = ("0" + d.getDate()).slice(-2); 
        let mm = ("0" + (d.getMonth() + 1)).slice(-2); 
        let yyyy = d.getFullYear(); 
        return `${dd}-${mm}-<br>${yyyy}`; 
    } 
    return dateString; 
}

function formatDateToYYYYMMDD(dateString) { 
    if (!dateString) return ""; 
    let d = new Date(dateString); 
    if (!isNaN(d)) { 
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, '0') + "-" + String(d.getDate()).padStart(2, '0'); 
    } 
    return ""; 
}

function formatTanggalIndonesia(dateString) { 
    if (!dateString) return "-"; 
    let d = new Date(dateString); 
    if (!isNaN(d)) { 
        const namaBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]; 
        return d.getDate() + " " + namaBulan[d.getMonth()] + " " + d.getFullYear(); 
    } 
    return dateString; 
}

function getDDMM(dateString) { 
    if (!dateString) return "0000"; 
    let d = new Date(dateString); 
    if (!isNaN(d)) { 
        return ("0" + d.getDate()).slice(-2) + ("0" + (d.getMonth() + 1)).slice(-2); 
    } 
    let parts = String(dateString).split(" "); 
    if (parts.length >= 3) { 
        let dd = ("0" + parts[0]).slice(-2); 
        let mm = "00"; 
        let mNames = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"]; 
        let idx = mNames.findIndex(m => parts[1].toLowerCase().includes(m)); 
        if (idx >= 0) mm = ("0" + (idx + 1)).slice(-2); 
        return dd + mm; 
    } 
    return "0000"; 
}

function getRomanMonth(monthIndex) { 
    return ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][monthIndex]; 
}

function generateIDPenawaran() { 
    const now = new Date(); 
    const yy = String(now.getFullYear()).slice(-2); 
    const mm = String(now.getMonth() + 1).padStart(2, '0'); 
    const dd = String(now.getDate()).padStart(2, '0'); 
    const hh = String(now.getHours()).padStart(2, '0'); 
    const min = String(now.getMinutes()).padStart(2, '0'); 
    const ss = String(now.getSeconds()).padStart(2, '0'); 
    return `SRT-${yy}${mm}${dd}-${hh}${min}${ss}`; 
}

function terbilang(angka) { 
    angka = Math.abs(parseInt(angka, 10)); 
    if (isNaN(angka) || angka === 0) return ""; 
    let bilangan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas']; 
    let hasil = ''; 
    if (angka < 12) hasil = bilangan[angka]; 
    else if (angka < 20) hasil = terbilang(angka - 10) + ' Belas'; 
    else if (angka < 100) hasil = terbilang(Math.floor(angka / 10)) + ' Puluh ' + terbilang(angka % 10); 
    else if (angka < 200) hasil = 'Seratus ' + terbilang(angka - 100); 
    else if (angka < 1000) hasil = terbilang(Math.floor(angka / 100)) + ' Ratus ' + terbilang(angka % 100); 
    else if (angka < 2000) hasil = 'Seribu ' + terbilang(angka - 1000); 
    else if (angka < 1000000) hasil = terbilang(Math.floor(angka / 1000)) + ' Ribu ' + terbilang(angka % 1000); 
    else if (angka < 1000000000) hasil = terbilang(Math.floor(angka / 1000000)) + ' Juta ' + terbilang(angka % 1000000); 
    return hasil.replace(/\s+/g, ' ').trim(); 
}

function getRowDataByID(id) { 
    return dataResumeUtuh.find(r => r['ID Penawaran'] === id); 
}

function escapeCssSelector(value) {
    return String(value).replace(/([ #;?%&,.+*~\':"!^\$\[\]()=>\|\\\/])/g, "\\$1");
}
