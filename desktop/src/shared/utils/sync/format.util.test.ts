import { describe, it, expect } from "vitest";
import { formatGraphqlUrl } from "./format.util";

describe("formatGraphqlUrl", () => {
    it("returns empty for empty input", () => {
        expect(formatGraphqlUrl("")).toBe("");
    });

    it("adds http:// scheme when missing", () => {
        expect(formatGraphqlUrl("localhost:8080")).toBe("http://localhost:8080/graphql");
    });

    it("appends /graphql when not present", () => {
        expect(formatGraphqlUrl("http://s:8080")).toBe("http://s:8080/graphql");
    });

    it("keeps existing /graphql", () => {
        expect(formatGraphqlUrl("http://s:8080/graphql")).toBe("http://s:8080/graphql");
    });

    it("strips trailing slashes before appending", () => {
        expect(formatGraphqlUrl("http://s:8080///")).toBe("http://s:8080/graphql");
    });
});
