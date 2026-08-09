/** All sticky-note colors available for quick create / color picking. */
export const STICKY_NOTE_COLORS = [
    { value: "#fff475", label: "Yellow" },
    { value: "#ff7eb9", label: "Pink" },
    { value: "#7afcff", label: "Cyan" },
    { value: "#ccff00", label: "Lime" },
    { value: "#ffb347", label: "Orange" },
    { value: "#b39ddb", label: "Lavender" },
    { value: "#80cbc4", label: "Mint" },
    { value: "#f48fb1", label: "Rose" },
    { value: "#333333", label: "Dark" },
];

/** Pick a random light color for a new quick note. */
export function randomStickyColor(): string {
    return STICKY_NOTE_COLORS[Math.floor(Math.random() * (STICKY_NOTE_COLORS.length - 1))].value;
}
