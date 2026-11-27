import { describe, it, expect, vi, beforeEach } from "vitest";
import { InMemoryCache } from "@apollo/client/core";
import {
  APOLLO_CACHE_LIMITS,
  persistApolloCache,
  restoreApolloCache,
} from "./apollo-cache-persist.util";

const URL = "http://srv:8000/graphql";
const KEY = `${APOLLO_CACHE_LIMITS.prefix}${URL}`;

describe("apollo-cache-persist.util", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("round-trips a normalized cache per endpoint", () => {
    const cache = new InMemoryCache();
    cache.restore({
      ROOT_QUERY: { __typename: "Query", ping: "pong" },
    } as any);

    persistApolloCache(cache, URL);

    const restored = new InMemoryCache();
    restoreApolloCache(restored, URL);

    expect(restored.extract()).toMatchObject({
      ROOT_QUERY: { ping: "pong" },
    });
  });

  it("ignores corrupt cache entries", () => {
    localStorage.setItem(KEY, "{not-json");

    const cache = new InMemoryCache();
    expect(() => restoreApolloCache(cache, URL)).not.toThrow();
    expect(cache.extract()).toEqual({});
  });

  it("skips payloads over the size limit", () => {
    const cache = new InMemoryCache();
    vi.spyOn(cache, "extract").mockReturnValue({
      ROOT_QUERY: {
        __typename: "Query",
        huge: "x".repeat(APOLLO_CACHE_LIMITS.maxChars + 1),
      },
    } as any);

    persistApolloCache(cache, URL);

    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
