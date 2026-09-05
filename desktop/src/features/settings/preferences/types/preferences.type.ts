export interface UserPreferences {
    language: string;
    theme: "light" | "dark" | "system";
    fontSize: "small" | "medium" | "large";
    notifications: boolean;
    serverUrl?: string;
}

export interface PreferencesState {
    preferences: UserPreferences;
    isLoading: boolean;
    error: string | null;
}

export interface UpdatePreferencesMutationData {
    updatePreferences: UserPreferences;
}

export interface UpdatePreferencesMutationVariables {
    input: Partial<UserPreferences>;
}
