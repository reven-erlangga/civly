export interface Task {
    id: string;
    name: string;
    completed: boolean;
    description?: string;
    targetDate?: string;
}

export interface ProjectFile {
    name: string;
    size: string;
    type: string;
    uploadedAt: string;
    content?: string;
    ocrText?: string;
    // Encryption / lock fields (offline-first, client-side AES-GCM)
    encrypted?: boolean;
    encryptedContent?: string; // envelope: salt|iv|ciphertext (base64url)
    encryptedOcr?: string; // envelope for OCR text
}

export interface Activity {
    id: string;
    date: string;
    title: string;
    description: string;
    user: string;
    type: "info" | "success" | "warning" | "error";
}

export interface Manager {
    name: string;
    avatar: string;
    role: string;
    email: string;
    phone: string;
    nip: string;
    department: string;
}

export interface Project {
    id: string;
    name: string;
    companyId: string;
    company: string; // Winning bidder / Contractor
    description: string;
    status: "In Progress" | "Planning" | "Completed" | "On Hold";
    priority: "High" | "Medium" | "Low";
    dueDate: string; // Tender deadline / Target completion
    budget: string; // Procurement Budget / Nilai Kontrak
    manager: Manager;
    tasks: Task[];
    assets: string[]; // Procured Items / Materials
    files: ProjectFile[];
    activities: Activity[];
    events?: any[];
}

class ProjectsState {
    projects = $state<Project[]>([
        {
            id: "PR-2026-001",
            name: "Pembangunan Jembatan Way Sekampung",
            companyId: "COM-001",
            company: "PT. Wijaya Karya (Persero) Tbk",
            description: "Proyek pengadaan konstruksi jembatan beton prategang sepanjang 120 meter menghubungkan area pertanian ke pusat kota.",
            status: "In Progress",
            priority: "High",
            dueDate: "2026-07-15",
            budget: "Rp 18.500.000.000",
            manager: { 
                name: "Aria Wijaya", 
                role: "Pejabat Pembuat Komitmen (PPK)", 
                email: "aria.w@procurement.go.id", 
                phone: "+62 811-9988-7766",
                nip: "19840215 200812 1 003",
                department: "Bidang Bina Marga",
                avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Aria" 
            },
            tasks: [
                { id: "T-001-1", name: "Penyusunan Harga Perkiraan Sendiri (HPS) dan Spesifikasi Teknis", completed: true },
                { id: "T-001-2", name: "Pengumuman Lelang & Penjelasan Kantor (Aanwijzing)", completed: true },
                { id: "T-001-3", name: "Evaluasi Dokumen Penawaran & Kualifikasi Kontraktor", completed: true },
                { id: "T-001-4", name: "Penandatanganan Kontrak & SPK (Surat Perintah Kerja)", completed: true },
                { id: "T-001-5", name: "Pekerjaan Pondasi Tiang Pancang & Abutment Jembatan", completed: false },
                { id: "T-001-6", name: "Pemasangan Girder Beton & Pengecoran Lantai Jembatan", completed: false }
            ],
            assets: ["Beton Ready Mix K-350", "Baja Tulangan U-40", "Girder Beton Prategang 30m"],
            files: [
                { name: "Spesifikasi_Teknis_Jembatan.pdf", size: "4.5 MB", type: "PDF", uploadedAt: "2026-06-01" },
                { name: "RAB_Way_Sekampung_Final.xlsx", size: "820 KB", type: "XLSX", uploadedAt: "2026-06-02" },
                { name: "Surat_Perjanjian_Kontrak_SPK.pdf", size: "2.1 MB", type: "PDF", uploadedAt: "2026-06-04" }
            ],
            activities: [
                { id: "ACT-001", date: "2026-06-04", title: "Kontrak & SPK Ditandatangani", description: "Dokumen kontrak resmi ditandatangani oleh PPK Aria Wijaya dan Direksi PT. Wijaya Karya.", user: "Aria Wijaya", type: "success" },
                { id: "ACT-002", date: "2026-06-03", title: "Penerbitan SPPBJ", description: "Surat Penunjukan Penyedia Barang/Jasa (SPPBJ) diterbitkan dan diserahkan kepada penyedia.", user: "Aria Wijaya", type: "info" },
                { id: "ACT-003", date: "2026-05-28", title: "Pengumuman Pemenang Lelang", description: "PT. Wijaya Karya diumumkan sebagai pemenang lelang dengan harga penawaran Rp 18.500.000.000.", user: "Felix Reven", type: "info" },
                { id: "ACT-004", date: "2026-05-20", title: "Evaluasi Dokumen Kualifikasi", description: "Pemeriksaan berkas penawaran dan pembuktian kualifikasi lapangan selesai dilakukan.", user: "Felix Reven", type: "success" }
            ],
            events: [
                { id: "EV-001", title: "Rapat Koordinasi Lapangan", day: 15, month: 6, year: 2026, description: "Evaluasi progress fisik jembatan" }
            ]
        },
        {
            id: "PR-2026-002",
            name: "Pengadaan IT Server & Network Rack Diskominfo",
            companyId: "COM-002",
            company: "PT. Solusi Teknologi Nusantara",
            description: "Pengadaan infrastruktur pusat data daerah termasuk rack server, UPS, dan switch core manajemen.",
            status: "Planning",
            priority: "Medium",
            dueDate: "2026-08-20",
            budget: "Rp 3.200.000.000",
            manager: { 
                name: "Felix Reven", 
                role: "Ketua Pokja Pemilihan", 
                email: "felix.r@procurement.go.id", 
                phone: "+62 812-7766-5544",
                nip: "19910512 201503 1 001",
                department: "Unit Kerja Pengadaan Barang/Jasa (UKPBJ)",
                avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" 
            },
            tasks: [
                { id: "T-002-1", name: "Identifikasi Kebutuhan & Survey Harga Pasar", completed: true },
                { id: "T-002-2", name: "Upload Dokumen Pemilihan ke Portal LPSE", completed: false },
                { id: "T-002-3", name: "Evaluasi Teknis Uji Fungsi Perangkat IT", completed: false }
            ],
            assets: ["Server R760 2U", "Core Switch Cisco Catalyst 9300", "UPS APC Smart 10kVA"],
            files: [
                { name: "Kerangka_Acuan_Kerja_KAK.pdf", size: "1.1 MB", type: "PDF", uploadedAt: "2026-06-05" }
            ],
            activities: [
                { id: "ACT-010", date: "2026-06-05", title: "Penyusunan KAK Selesai", description: "Kerangka Acuan Kerja (KAK) telah disetujui oleh Kepala Dinas Diskominfo.", user: "Felix Reven", type: "success" },
                { id: "ACT-011", date: "2026-05-25", title: "Market Survey Dilakukan", description: "Survey harga pasar untuk spesifikasi server R760 telah diselesaikan Pokja.", user: "Felix Reven", type: "info" }
            ],
            events: [
                { id: "EV-002", title: "Uji Fungsi Server", day: 22, month: 7, year: 2026, description: "Instalasi switch core dan Rack Server" }
            ]
        },
        {
            id: "PR-2026-003",
            name: "Rehabilitasi Gedung Kantor Dinas Sosial",
            companyId: "COM-003",
            company: "CV. Bangun Cipta Pratama",
            description: "Pekerjaan renovasi struktur atap, instalasi listrik, dan finishing gedung pelayanan publik Dinas Sosial.",
            status: "Completed",
            priority: "Low",
            dueDate: "2026-06-10",
            budget: "Rp 1.450.000.000",
            manager: { 
                name: "Sarah Connor", 
                role: "Pejabat Pengadaan (PP)", 
                email: "sarah.c@procurement.go.id", 
                phone: "+62 813-1122-3344",
                nip: "19880720 201206 2 004",
                department: "Sekretariat Dinas Sosial",
                avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah" 
            },
            tasks: [
                { id: "T-003-1", name: "Pembongkaran struktur atap lama", completed: true },
                { id: "T-003-2", name: "Pemasangan Rangka Baja Ringan & Genteng Metal", completed: true },
                { id: "T-003-3", name: "Instalasi jalur kabel dan lampu LED", completed: true },
                { id: "T-003-4", name: "Serah Terima Pertama Pekerjaan (PHO)", completed: true }
            ],
            assets: ["Baja Ringan Span 12m", "Kabel Supreme NYM 3x2.5", "Genteng Metal Pasir"],
            files: [
                { name: "Berita_Acara_PHO_Signed.pdf", size: "1.7 MB", type: "PDF", uploadedAt: "2026-06-06" }
            ],
            activities: [
                { id: "ACT-020", date: "2026-06-06", title: "Berita Acara PHO Ditandatangani", description: "Pekerjaan dinyatakan selesai 100% dan dokumen PHO resmi ditandatangani.", user: "Sarah Connor", type: "success" },
                { id: "ACT-021", date: "2026-06-01", title: "Instalasi Kelistrikan Rampung", description: "Semua fitting lampu LED dan panel distribusi gedung telah diuji coba.", user: "Sarah Connor", type: "info" }
            ],
            events: [
                { id: "EV-003", title: "Serah Terima Kunci Gedung", day: 10, month: 5, year: 2026, description: "Penyerahan gedung Dinsos kepada dinas" }
            ]
        }
    ]);

    addFile(projectId: string, file: ProjectFile) {
        const proj = this.projects.find(p => p.id === projectId);
        if (proj) {
            proj.files.push(file);
            this.projects = [...this.projects];
        }
    }

    addActivity(projectId: string, title: string, description: string, user: string, type: "info" | "success" | "warning" | "error") {
        const proj = this.projects.find(p => p.id === projectId);
        if (proj) {
            proj.activities.unshift({
                id: `ACT-${Date.now()}`,
                date: new Date().toISOString().split('T')[0],
                title,
                description,
                user,
                type
            });
            this.projects = [...this.projects];
        }
    }
}

export const projectsState = new ProjectsState();
