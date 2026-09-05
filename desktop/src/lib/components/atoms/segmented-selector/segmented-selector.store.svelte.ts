/**
 * SegmentedSelector store — manages selection state.
 */
export class SegmentedSelectorStore {
    select(nextValue: string, setValue: (v: string) => void, onChange: (v: string) => void) {
        setValue(nextValue);
        onChange(nextValue);
    }
}
