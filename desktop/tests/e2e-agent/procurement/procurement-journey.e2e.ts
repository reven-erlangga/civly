import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { setupAgentTest } from "../helpers/agent-setup";

test.beforeEach(async ({ browser }) => {
    await setupAgentTest(browser);
});

test.describe("procurement full end-to-end journey e2e", () => {
    test("positive: complete flow from company creation, procurement, event, task add & update, document upload, view, set PIN, and open with PIN", async ({ app, agent, browser }) => {
        const pause = (ms = 600) => new Promise((r) => setTimeout(r, ms));

        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });
        await pause(700);

        // =========================================================================
        // 1. BUAT PERUSAHAAN (Lengkap: Step 1 Identitas, Step 2 Kontak, Step 3 Lokasi)
        // =========================================================================
        await agent.act("klik menu Perusahaan di sidebar lalu klik Tambah Perusahaan");
        const companyModal = browser.locator("[role='dialog']").last();
        await expect(companyModal).toBeVisible();
        await pause(500);

        // --- Step 0: Identitas Umum ---
        const uniqueCompany = `PT Wijaya Konstruksi Nusantara ${Date.now().toString(36).slice(-4).toUpperCase()}`;
        await browser.locator("#company-name").fill(uniqueCompany);
        await browser.locator("#company-code").fill("WKN-ID");
        // Pilih Bentuk Usaha (PT)
        try {
            await browser.locator("#company-legal-entity").click();
            await pause(250);
            await browser.locator("body div[role='listbox'] div, body div").getByText(/PT \(Perseroan Terbatas\)/i).first().click();
        } catch {}
        await pause(600);

        // Lanjut ke Step 1 (Kontak Perusahaan)
        await companyModal.getByRole("button", { name: /Lanjut/i }).last().click();
        await pause(400);
        await browser.locator("#company-email").fill("sekretariat@wijayakonstruksi.co.id");
        await browser.locator("#company-phone").fill("+622157901234");
        await browser.locator("#company-fax").fill("+622157901235");
        await browser.locator("#company-website").fill("https://www.wijayakonstruksi.co.id");
        await pause(600);

        // Lanjut ke Step 2 (Alamat & Domisili Perusahaan)
        await companyModal.getByRole("button", { name: /Lanjut/i }).last().click();
        await pause(400);
        await browser.locator("#company-address").fill("Gedung Graha Mandiri Lt. 12, Jl. Imam Bonjol No. 61");
        await browser.locator("#company-province").fill("DKI Jakarta");
        await browser.locator("#company-city").fill("Jakarta Pusat");
        await browser.locator("#company-postal-code").fill("10310");
        await browser.locator("#company-country").fill("Indonesia");
        await pause(600);

        // Simpan Data Perusahaan
        await companyModal.getByRole("button", { name: /Simpan Data/i }).click();
        await expect(companyModal).not.toBeVisible({ timeout: 10_000 });
        await pause(700);

        // =========================================================================
        // 2. BUAT PENGADAAN (Lengkap: Step 1 Overview, Step 2 Anggaran, Step 3 Pejabat PPK)
        // =========================================================================
        await agent.act("klik menu navigasi Pengadaan di sidebar");
        await expect(browser.locator(".tab-instance")).toBeVisible();
        await pause(500);

        await agent.act("klik tombol Buat Pengadaan atau Tambah Pengadaan");
        const procModal = browser.locator("[role='dialog']").last();
        await expect(procModal).toBeVisible();
        await pause(500);

        // --- Step 0: Overview Proyek ---
        const uniqueProject = `Pembangunan Jembatan Tol Cileunyi - Sumedang Seksi 3 ${Date.now().toString(36).slice(-4).toUpperCase()}`;
        await browser.locator("#proj-name").fill(uniqueProject);

        // Pilih Perusahaan / Hubungkan ke Company yang baru dibuat
        await browser.locator("#proj-company").click();
        await pause(400);
        const companyOption = browser.locator("div[role='listbox'] button[role='option']").filter({ hasText: uniqueCompany }).first();
        if (await companyOption.isVisible()) {
            await companyOption.click();
        } else {
            await browser.locator("div[role='listbox'] button[role='option']").nth(1).click();
        }
        await pause(600);

        // Deskripsi Lengkap Proyek
        const descTextarea = browser.locator("[role='dialog'] textarea").first();
        await descTextarea.fill("Pengadaan jasa konstruksi pembangunan struktur jembatan layang bentang panjang 450 meter, pondasi bore pile, dan pelebaran akses jalan penghubung ruas tol.");

        // Nama Penyedia Jasa, Kategori, Lokasi, Progress
        try {
            await browser.locator("[role='dialog'] input[placeholder*='Wijaya Karya']").fill("PT Wijaya Karya Konstruksi (Persero) Tbk");
        } catch {}
        try {
            await browser.locator("[role='dialog'] input[placeholder*='Infrastruktur']").fill("Konstruksi Infrastruktur Transportasi");
        } catch {}
        try {
            await browser.locator("[role='dialog'] input[placeholder*='Jakarta Pusat']").fill("Sumedang, Jawa Barat");
        } catch {}
        await pause(700);

        // --- Step 1: Budget & Rencana Timeline ---
        await procModal.getByRole("button", { name: /Lanjut/i }).last().click();
        await pause(400);
        await browser.locator("#proj-budget").fill("18500000000"); // Rp 18,500,000,000
        await pause(600);

        // --- Step 2: Pejabat Pembuat Komitmen (PPK) & Informasi Kontak ---
        await procModal.getByRole("button", { name: /Lanjut/i }).last().click();
        await pause(400);
        await browser.locator("#off-name").fill("Dr. Ir. Budi Santoso, M.Eng.");
        await browser.locator("#off-title").fill("Pejabat Pembuat Komitmen (PPK) Wilayah I Jawa Barat");
        try {
            await browser.locator("[role='dialog'] input[placeholder*='62812345678']").fill("+628119876543");
            await browser.locator("[role='dialog'] input[placeholder*='budi@company.id']").fill("budi.santoso@pupr.go.id");
            await browser.locator("[role='dialog'] textarea").first().fill("Paket pekerjaan multiyears tahun anggaran 2026-2027 dengan prioritas penyelesaian kuartal 4.");
        } catch {}
        await pause(700);

        // Submit pengadaan -> otomatis membuka tab ProcurementDetail
        await procModal.getByRole("button", { name: /Simpan Data/i }).click();
        await expect(procModal).not.toBeVisible({ timeout: 10_000 });
        await expect(browser.locator(".tab-instance")).toContainText("Dokumen & Berkas");
        await expect(browser.locator(".tab-instance")).toContainText(uniqueCompany);
        await pause(800);

        // =========================================================================
        // 3. JADWAL ACARA / EVENT (Lengkap: Judul Acara, Lokasi & Deskripsi Agenda)
        // =========================================================================
        await agent.act("klik tombol Tambah Acara atau Tambah Jadwal di bagian daftar acara");
        const eventModal = browser.locator("[role='dialog']").last();
        await expect(eventModal).toBeVisible();
        await pause(500);

        const eventTitleInput = browser.locator("[role='dialog'] input[type='text']").first();
        await eventTitleInput.fill("Rapat Aanwijzing & Penjelasan Teknis Lapangan");
        const eventLocationInput = browser.locator("[role='dialog'] input[type='text']").nth(1);
        await eventLocationInput.fill("Ruang Rapat Utama Gedung Balai Besar Pelaksanaan Jalan Nasional Lt. 2");
        try {
            await browser.locator("[role='dialog'] textarea").first().fill("Pembahasan spesifikasi teknis bore pile jembatan, manajemen rekayasa lalu lintas, dan K3 konstruksi bersama konsultan pengawas.");
        } catch {}
        await pause(700);

        await eventModal.getByRole("button", { name: /Simpan|Save/i }).click();
        await expect(eventModal).not.toBeVisible();
        await expect(browser.locator(".tab-instance")).toContainText("Rapat Aanwijzing");
        await pause(700);

        // =========================================================================
        // 4. ADD TASK & UPDATE TASK (Lengkap: Nama Task, Deskripsi & Toggle Selesai)
        // =========================================================================
        await agent.act("klik tombol Tambah Task di bagian kartu Tasks");
        const taskModal = browser.locator("[role='dialog']").last();
        await expect(taskModal).toBeVisible();
        await pause(500);

        await browser.locator("[role='dialog'] input[type='text']").first().fill("Verifikasi RAB, Gambar Teknis & Dokumen Kontrak Finansial");
        try {
            await browser.locator("[role='dialog'] textarea").first().fill("Pemeriksaan kelengkapan berkas addendum teknis, volume pekerjaan, dan kesesuaian harga satuan bersama konsultan supervisi.");
        } catch {}
        await pause(700);

        await taskModal.getByRole("button", { name: /Tambah|Simpan/i }).click();
        await expect(taskModal).not.toBeVisible();

        // Verifikasi task muncul awal dengan progress 0%
        await expect(browser.locator(".tab-instance")).toContainText("Verifikasi RAB");
        await expect(browser.locator(".tab-instance")).toContainText("0%");
        await pause(700);

        // Tandai task selesai (100% progress)
        await browser.locator(".tab-instance").getByText(/Verifikasi RAB/i).first().click();
        await expect(browser.locator(".tab-instance")).toContainText("100%");
        await pause(700);

        // =========================================================================
        // 5. UNGGAH DOKUMEN & PRATINJAU DOCVIEWER (Format Resmi SPMK Indonesia)
        // =========================================================================
        await browser.evaluate(() => {
            const input = document.querySelector(".tab-instance input[type='file']") as HTMLInputElement;
            if (!input) throw new Error("File input not found");
            const spmkContent = [
                "KEMENTERIAN PEKERJAAN UMUM DAN PERUMAHAN RAKYAT",
                "DIREKTORAT JENDERAL BINA MARGA",
                "BALAI BESAR PELAKSANAAN JALAN NASIONAL JAWA BARAT",
                "--------------------------------------------------------------------------------",
                "SURAT PERINTAH MULAI KERJA (SPMK)",
                "Nomor: 042/SPMK/BBPJN-JBR/PJN-WIL1/2026",
                "Tanggal: 18 Oktober 2026",
                "",
                "Paket Pekerjaan : Pembangunan Jembatan Tol Cileunyi - Sumedang Seksi 3",
                "Nilai Kontrak   : Rp 18.500.000.000,- (Delapan Belas Miliar Lima Ratus Juta Rupiah)",
                "Penyedia Jasa   : PT Wijaya Karya (Persero) Tbk",
                "Waktu Pelaksanaan : 360 (Tiga Ratus Enam Puluh) Hari Kalender",
                "",
                "Dengan ini memerintahkan kepada Penyedia Jasa untuk segera memulai pelaksanaan",
                "pekerjaan terhitung sejak tanggal diterbitkannya Surat Perintah Mulai Kerja ini",
                "sesuai dengan Syarat-Syarat Umum dan Syarat-Syarat Khusus Kontrak.",
                "",
                "Pejabat Pembuat Komitmen (PPK):",
                "Dr. Ir. Budi Santoso, M.Eng.",
                "NIP. 197805142003121002"
            ].join("\n");

            const file = new File(
                [spmkContent],
                "Surat-Perintah-Mulai-Kerja-SPMK-2026.txt",
                { type: "text/plain" }
            );
            const dt = new DataTransfer();
            dt.items.add(file);
            input.files = dt.files;
            input.dispatchEvent(new Event("change", { bubbles: true }));
        });

        await expect(browser.locator(".tab-instance")).toContainText("Surat-Perintah-Mulai-Kerja-SPMK-2026.txt");
        await pause(600);

        // Buka berkas di DocViewer sebelum dikunci
        await browser.locator(".tab-instance button[title='Buka Berkas']").first().click();
        await expect(browser.locator(".tab-instance")).toContainText("KEMENTERIAN PEKERJAAN UMUM");
        await pause(1000);

        // Klik Kembali ke detail pengadaan
        await browser.locator(".tab-instance").getByRole("button", { name: /Kembali/i }).first().click();
        await expect(browser.locator(".tab-instance")).toContainText("Dokumen & Berkas");
        await pause(600);

        // =========================================================================
        // 6. BUAT PIN DOKUMEN (Proteksi 6 Digit PIN: 123456)
        // =========================================================================
        await browser.locator(".tab-instance button[title='Pin Berkas']").first().click();

        const lockModal = browser.locator("[role='dialog']").last();
        await expect(lockModal).toBeVisible();
        await expect(lockModal).toContainText(/Kunci Berkas/i);
        await pause(500);

        // Masukkan PIN 6 digit via on-screen keypad
        for (const digit of ["1", "2", "3", "4", "5", "6"]) {
            await lockModal.getByRole("button", { name: digit, exact: true }).click();
            await pause(150);
        }
        await pause(400);
        await lockModal.getByRole("button", { name: "OK", exact: true }).click();
        await expect(lockModal).not.toBeVisible();
        await pause(600);

        // =========================================================================
        // 7. BUKA BERKAS DENGAN PIN (Uji PIN Salah 999999 -> Sukses PIN Benar 123456)
        // =========================================================================
        await browser.locator(".tab-instance button[title='Buka Berkas']").first().click();

        const unlockModal = browser.locator("[role='dialog']").last();
        await expect(unlockModal).toBeVisible();
        await expect(unlockModal).toContainText(/Buka Berkas/i);
        await pause(500);

        // 7a. Uji PIN Salah (999999)
        for (const digit of ["9", "9", "9", "9", "9", "9"]) {
            await unlockModal.getByRole("button", { name: digit, exact: true }).click();
            await pause(150);
        }
        await unlockModal.getByRole("button", { name: "OK", exact: true }).click();
        await expect(unlockModal).toContainText(/PIN salah/i);
        await pause(800);

        // 7b. Uji PIN Benar (123456)
        for (const digit of ["1", "2", "3", "4", "5", "6"]) {
            await unlockModal.getByRole("button", { name: digit, exact: true }).click();
            await pause(150);
        }
        await unlockModal.getByRole("button", { name: "OK", exact: true }).click();
        await expect(unlockModal).not.toBeVisible();

        // Dokumen terbuka kembali di DocViewer setelah PIN valid
        await expect(browser.locator(".tab-instance")).toContainText("KEMENTERIAN PEKERJAAN UMUM");
        await pause(1000);

        // Kembali ke detail pengadaan
        await browser.locator(".tab-instance").getByRole("button", { name: /Kembali/i }).first().click();
        await expect(browser.locator(".tab-instance")).toContainText("Dokumen & Berkas");
        await pause(600);

        // =========================================================================
        // 8. MENU DOKUMEN (/files) — Berkas BAST Resmi & Pratinjau di File Explorer
        // =========================================================================
        await browser.locator("aside").getByRole("button", { name: /Dokumen/i }).first().click();
        await expect(browser.locator(".tab-instance")).toContainText("Surat-Perintah-Mulai-Kerja-SPMK-2026.txt");
        await pause(700);

        // Klik Tambah Dokumen di halaman /files
        await browser.locator(".tab-instance").getByRole("button", { name: /Tambah Dokumen/i }).first().click();
        const uploadDocModal = browser.locator("[role='dialog']").last();
        await expect(uploadDocModal).toBeVisible();
        await pause(500);

        // Lampirkan BAST resmi dengan catatan lengkap
        await browser.evaluate(() => {
            const input = document.querySelector("[role='dialog'] input[type='file']") as HTMLInputElement;
            if (!input) throw new Error("Upload modal file input not found");
            const bastContent = [
                "BERITA ACARA SERAH TERIMA PEKERJAAN (BAST) TAHAP 1",
                "Nomor: 018/BAST-1/JBT-CLS/2026",
                "Tanggal: 18 Oktober 2026",
                "--------------------------------------------------------------------------------",
                "Pada hari ini, Minggu tanggal 18 Oktober 2026, kami yang bertanda tangan di bawah ini:",
                "1. Dr. Ir. Budi Santoso, M.Eng. (Pejabat Pembuat Komitmen)",
                "2. Ir. Hendra Gunawan (Project Manager PT Wijaya Karya Konstruksi)",
                "",
                "Menyatakan bahwa pekerjaan konstruksi pondasi bore pile dan abutmen jembatan",
                "telah diselesaikan dengan progres fisik 100% dari target tahap pertama dalam",
                "kondisi baik dan memenuhi spesifikasi teknis yang dipersyaratkan."
            ].join("\n");

            const file = new File(
                [bastContent],
                "Berita-Acara-Serah-Terima-BAST-Tahap-1.txt",
                { type: "text/plain" }
            );
            const dt = new DataTransfer();
            dt.items.add(file);
            input.files = dt.files;
            input.dispatchEvent(new Event("change", { bubbles: true }));
        });

        await browser.locator("[role='dialog'] textarea").first().fill("Dokumen BAST fisik tahap 1 telah diverifikasi oleh konsultan pengawas dan ditandatangani oleh PPK.");
        await pause(600);
        await uploadDocModal.getByRole("button", { name: /Unggah Sekarang|Unggah/i }).click();
        await expect(uploadDocModal).not.toBeVisible();

        // Buka pratinjau berkas BAST yang baru diunggah
        await expect(browser.locator(".tab-instance")).toContainText("Berita-Acara-Serah-Terima-BAST-Tahap-1.txt");
        await pause(600);
        await browser.locator(".tab-instance").getByRole("button", { name: /Berita-Acara-Serah-Terima-BAST-Tahap-1\.txt/i }).first().click();
        await expect(browser.locator(".tab-instance")).toContainText("BERITA ACARA SERAH TERIMA PEKERJAAN");
        await pause(1000);
        await browser.locator(".tab-instance").getByRole("button", { name: /Kembali/i }).first().click();
        await pause(600);

        // =========================================================================
        // 9. CATATAN TEMPEL (Sticky Notes — Catatan Pengingat Proyek Lengkap)
        // =========================================================================
        await browser.locator("header button[title='Catatan Tempel']").first().click();
        await expect(browser.locator(".tab-instance")).toBeVisible();
        await pause(600);
        await browser.locator(".tab-instance").getByRole("button", { name: /Tambah Sticky/i }).first().click();
        const stickyTextarea = browser.locator(".tab-instance textarea").first();
        await expect(stickyTextarea).toBeVisible();
        await pause(400);

        const stickyContent = [
            "📌 Agenda Pengadaan & Konstruksi:",
            "1. Rapat Aanwijzing Teknis pkl 10:00 WIB",
            "2. Verifikasi fisik jembatan di STA 14+250 Sumedang",
            "3. Tindak lanjut SPMK nomor 042 dan berkas BAST Tahap 1"
        ].join("\n");
        await stickyTextarea.fill(stickyContent);
        await expect(stickyTextarea).toHaveValue(stickyContent);
        await pause(800);

        // =========================================================================
        // 10. GLOBAL SEARCH (Pencarian Cepat ⌘K — Mencari Proyek & Perusahaan Asli)
        // =========================================================================
        await browser.locator(".search-wrapper").first().click();
        const searchDialog = browser.locator("[role='dialog']").last();
        await expect(searchDialog).toBeVisible();
        await pause(500);

        const searchModalInput = browser.locator("[role='dialog'] input").last();
        await searchModalInput.fill("Cileunyi");
        await expect(searchDialog).toContainText(uniqueProject);
        await pause(700);

        await searchModalInput.fill("Wijaya Konstruksi");
        await expect(searchDialog).toContainText(uniqueCompany);
        await pause(700);

        // Navigasi cepat via hasil pencarian
        await searchDialog.getByRole("button").first().click();
        await expect(searchDialog).not.toBeVisible();
        await pause(600);

        // =========================================================================
        // 11. KALENDER ACARA (/events — Tampilan Jadwal & Agenda)
        // =========================================================================
        await browser.locator("header button[title='Kalender Acara']").first().click();
        await expect(browser.locator(".tab-instance")).toBeVisible();
        await pause(800);

        // =========================================================================
        // 12. STATISTIK SISTEM (/reports) & LOG AKTIVITAS (/logs)
        // =========================================================================
        await browser.locator("aside").getByRole("button", { name: /Statistik Sistem/i }).first().click();
        await expect(browser.locator(".tab-instance")).toBeVisible();
        await pause(800);

        await browser.locator("aside").getByRole("button", { name: /Log Aktivitas/i }).first().click();
        await expect(browser.locator(".tab-instance")).toBeVisible();
        await pause(800);

        // =========================================================================
        // 13. CADANGAN & PULIHKAN (/backup — Snapshot Riwayat Data)
        // =========================================================================
        await browser.locator("aside").getByRole("button", { name: /Cadangan & Pulihkan/i }).first().click();
        const refreshBtn = browser.locator(".header-actions button.btn-refresh").first();
        await expect(refreshBtn).toBeVisible({ timeout: 10_000 });
        await refreshBtn.click();
        await pause(400);
        const backupSearchInput = browser.locator(".tab-instance input.search-input").first();
        await backupSearchInput.fill("snapshot-harian");
        await expect(backupSearchInput).toHaveValue("snapshot-harian");
        await pause(800);

        // =========================================================================
        // 14. TEMPAT SAMPAH (/trash) & PREFERENSI (/settings) + DARK MODE FINISH
        // =========================================================================
        await browser.locator("header button[title='Tempat Sampah']").first().click();
        await expect(browser.locator(".tab-instance button.btn-empty").first()).toBeVisible({ timeout: 10_000 });
        await pause(800);

        // Masuk ke Preferensi & atur font ke skala Besar
        await browser.locator("aside").getByRole("button", { name: /Preferensi/i }).first().click();
        await expect(browser.locator(".tab-instance")).toBeVisible();
        await pause(500);
        await browser.locator(".tab-instance").getByRole("button", { name: /Besar/i }).first().click();
        const appClass = await browser.locator(".app-shell").getAttribute("class");
        expect(appClass).toContain("font-size-large");
        await pause(800);

        // Beralih ke Dark Mode (transisi animasi penuh hingga tuntas)
        const themeBtn = browser.locator("button[aria-label='Toggle Theme']");
        await themeBtn.click();

        // Tunggu animasi ripple (900ms) selesai sempurna dan tema berubah menjadi dark
        await pause(1500);
        await expect(browser.locator(".app-shell")).toHaveAttribute("data-theme", "dark");

        // Kembali ke Dasbor utama dalam tampilan Dark Mode yang elegan
        await browser.locator("aside").getByRole("button", { name: /Dasbor/i }).first().click();
        await expect(browser.locator(".tab-instance")).toBeVisible();

        // Pause penutup selama 3,5 detik agar klien dapat menikmati antarmuka Dark Mode yang sudah stabil
        await pause(3500);
    });

    test("negative: reject procurement creation with missing required fields in wizard steps", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Open Pengadaan
        await agent.act("buka menu Pengadaan dan klik tombol Buat Pengadaan");
        const procModal = browser.locator("[role='dialog']").last();
        await expect(procModal).toBeVisible();

        // Step 0 negative check: Lanjut button disabled when name is empty
        const nextBtn = procModal.getByRole("button", { name: /Lanjut/i }).last();
        await expect(nextBtn).toBeDisabled();

        // Fill name and go to Plan step
        await browser.locator("#proj-name").fill("Proyek Uji Validasi");
        await nextBtn.click();

        // Step 1 negative check: Budget must be > 0
        await expect(nextBtn).toBeDisabled();

        // Close modal
        const closeBtn = procModal.getByRole("button", { name: /Tutup/i }).first();
        await closeBtn.click();
        await expect(procModal).not.toBeVisible();
    });
});
