export function typeIcon(type: string): string {
    switch (type) {
        case "company": return "m-box";
        case "project": return "m-project";
        case "ticket": return "m-ticket";
        case "procurement": return "m-procurement";
        case "document": return "m-file";
        default: return "m-trash";
    }
}

export function typeLabel(type: string): string {
    switch (type) {
        case "company": return "Perusahaan";
        case "project": return "Proyek";
        case "ticket": return "Tiket";
        case "procurement": return "Pengadaan";
        case "document": return "Dokumen";
        default: return "Item";
    }
}
