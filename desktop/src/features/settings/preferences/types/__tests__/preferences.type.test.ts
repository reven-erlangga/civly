import { describe, it, expect, expectTypeOf } from "vitest";
import type {
  UserPreferences,
  PreferencesState,
  UpdatePreferencesMutationData,
  UpdatePreferencesMutationVariables,
} from "../preferences.type";

const defaultPreferences: UserPreferences = {
  language: "en",
  theme: "system",
  fontSize: "medium",
  notifications: true,
} as const;

describe("UserPreferences interface", () => {
  it("shapes a valid UserPreferences object with all required fields", () => {
    const preferences: UserPreferences = {
      language: "en",
      theme: "system",
      fontSize: "medium",
      notifications: true,
    };
    expect(preferences.language).toBe("en");
    expect(preferences.theme).toBe("system");
    expect(preferences.fontSize).toBe("medium");
    expect(preferences.notifications).toBe(true);
  });

  it("allows optional serverUrl field", () => {
    const preferences: UserPreferences = {
      language: "en",
      theme: "dark",
      fontSize: "small",
      notifications: false,
      serverUrl: "https://example.com",
    };
    expect(preferences.serverUrl).toBe("https://example.com");
  });

  it("allows serverUrl to be undefined", () => {
    const preferences: UserPreferences = {
      language: "fr",
      theme: "light",
      fontSize: "large",
      notifications: false,
    };
    expect(preferences.serverUrl).toBeUndefined();
  });

  it("validates theme union type values", () => {
    const light: UserPreferences = { ...defaultPreferences, theme: "light" };
    const dark: UserPreferences = { ...defaultPreferences, theme: "dark" };
    const system: UserPreferences = { ...defaultPreferences, theme: "system" };
    expect(light.theme).toBe("light");
    expect(dark.theme).toBe("dark");
    expect(system.theme).toBe("system");
  });

  it("validates fontSize union type values", () => {
    const small: UserPreferences = { ...defaultPreferences, fontSize: "small" };
    const medium: UserPreferences = { ...defaultPreferences, fontSize: "medium" };
    const large: UserPreferences = { ...defaultPreferences, fontSize: "large" };
    expect(small.fontSize).toBe("small");
    expect(medium.fontSize).toBe("medium");
    expect(large.fontSize).toBe("large");
  });
});

describe("PreferencesState interface", () => {
  it("shapes default state with default preferences", () => {
    const state: PreferencesState = {
      preferences: {
        language: "en",
        theme: "system",
        fontSize: "medium",
        notifications: true,
      },
      isLoading: false,
      error: null,
    };
    expect(state.preferences.language).toBe("en");
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("shapes loading/error state", () => {
    const state: PreferencesState = {
      preferences: {
        language: "en",
        theme: "dark",
        fontSize: "small",
        notifications: false,
      },
      isLoading: true,
      error: "Failed to load preferences",
    };
    expect(state.isLoading).toBe(true);
    expect(state.error).toBe("Failed to load preferences");
  });
});

describe("UpdatePreferencesMutationData interface", () => {
  it("shapes mutation response data", () => {
    const data: UpdatePreferencesMutationData = {
      updatePreferences: {
        language: "es",
        theme: "light",
        fontSize: "large",
        notifications: true,
      },
    };
    expect(data.updatePreferences.language).toBe("es");
    expect(data.updatePreferences.theme).toBe("light");
  });
});

describe("UpdatePreferencesMutationVariables interface", () => {
  it("shapes partial preferences input", () => {
    const vars: UpdatePreferencesMutationVariables = {
      input: { language: "de", theme: "dark" },
    };
    expect(vars.input.language).toBe("de");
    expect(vars.input.theme).toBe("dark");
    expect(vars.input.fontSize).toBeUndefined();
  });

  it("allows empty partial input", () => {
    const vars: UpdatePreferencesMutationVariables = { input: {} };
    expect(vars.input).toEqual({});
  });
});

describe("Preferences type-level checks", () => {
  it("expectTypeOf confirms UserPreferences structure", () => {
    expectTypeOf<UserPreferences>().toEqualTypeOf<{
      language: string;
      theme: "light" | "dark" | "system";
      fontSize: "small" | "medium" | "large";
      notifications: boolean;
      serverUrl?: string;
    }>();
  });

  it("expectTypeOf confirms PreferencesState structure", () => {
    expectTypeOf<PreferencesState>().toEqualTypeOf<{
      preferences: UserPreferences;
      isLoading: boolean;
      error: string | null;
    }>();
  });

  it("expectTypeOf confirms UpdatePreferencesMutationData structure", () => {
    expectTypeOf<UpdatePreferencesMutationData>().toEqualTypeOf<{
      updatePreferences: UserPreferences;
    }>();
  });

  it("expectTypeOf confirms UpdatePreferencesMutationVariables structure", () => {
    expectTypeOf<UpdatePreferencesMutationVariables>().toEqualTypeOf<{
      input: Partial<UserPreferences>;
    }>();
  });
});

describe("all interface exports", () => {
  it("are importable and satisfy their shapes at runtime", () => {
    const preferences: UserPreferences = {
      language: "en",
      theme: "system",
      fontSize: "medium",
      notifications: true,
    };

    const state: PreferencesState = {
      preferences,
      isLoading: false,
      error: null,
    };
    expect(state.preferences.language).toBe("en");
    expect(state.isLoading).toBe(false);

    const mutationData: UpdatePreferencesMutationData = {
      updatePreferences: preferences,
    };
    expect(mutationData.updatePreferences.theme).toBe("system");

    const mutationVars: UpdatePreferencesMutationVariables = {
      input: { fontSize: "large" },
    };
    expect(mutationVars.input.fontSize).toBe("large");
  });
});
