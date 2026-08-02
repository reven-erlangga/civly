import { describe, it, expect } from "vitest";
import { print } from "graphql";
import {
  TOKEN_LICENSE_MUTATION,
  REFRESH_LICENSE_TOKEN_MUTATION,
} from "../activate-license.graphql";

describe("TOKEN_LICENSE_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(TOKEN_LICENSE_MUTATION).toBeTruthy();
    expect(TOKEN_LICENSE_MUTATION.kind).toBe("Document");
  });

  it("should define the TokenLicense mutation operation", () => {
    const doc = print(TOKEN_LICENSE_MUTATION);
    expect(doc).toContain("mutation TokenLicense");
    expect(doc).toContain("$code: String!");
  });

  it("should query all expected fields (status, accessToken, refreshToken, expiresIn, errorCode)", () => {
    const doc = print(TOKEN_LICENSE_MUTATION);
    expect(doc).toContain("status");
    expect(doc).toContain("accessToken");
    expect(doc).toContain("refreshToken");
    expect(doc).toContain("expiresIn");
    expect(doc).toContain("errorCode");
  });
});

describe("REFRESH_LICENSE_TOKEN_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(REFRESH_LICENSE_TOKEN_MUTATION).toBeTruthy();
    expect(REFRESH_LICENSE_TOKEN_MUTATION.kind).toBe("Document");
  });

  it("should define the RefreshLicenseToken mutation operation", () => {
    const doc = print(REFRESH_LICENSE_TOKEN_MUTATION);
    expect(doc).toContain("mutation RefreshLicenseToken");
    expect(doc).toContain("$refreshToken: String!");
  });

  it("should query all expected fields (status, accessToken, refreshToken, expiresIn, errorCode)", () => {
    const doc = print(REFRESH_LICENSE_TOKEN_MUTATION);
    expect(doc).toContain("status");
    expect(doc).toContain("accessToken");
    expect(doc).toContain("refreshToken");
    expect(doc).toContain("expiresIn");
    expect(doc).toContain("errorCode");
  });
});
