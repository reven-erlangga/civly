/**
 * FileUploader store — manages file picker opening and file change handling.
 */
export class FileUploaderStore {
    private fileInput: HTMLInputElement | null = null;

    bindFileInput(el: HTMLInputElement | null) {
        this.fileInput = el;
    }

    openPicker() {
        this.fileInput?.click();
    }

    handleFileChange(e: Event, onUpload: (files: File[]) => void) {
        const input = e.target as HTMLInputElement;
        const selected = Array.from(input.files ?? []);
        if (selected.length > 0) {
            onUpload(selected);
        }
        // Reset so selecting the same file again re-triggers change
        input.value = "";
    }
}
