import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/svelte";
import DataTable from "../DataTable.svelte";

const sampleColumns = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email", align: "right" as const },
  { key: "role", label: "Role" },
];

const sampleData = [
  { id: "1", name: "Alice", email: "alice@test.com", role: "Admin" },
  { id: "2", name: "Bob", email: "bob@test.com", role: "User" },
  { id: "3", name: "Charlie", email: "charlie@test.com", role: "Editor" },
];

describe("DataTable", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders title with row count", () => {
    const { getByText } = render(DataTable, {
      props: { columns: sampleColumns, data: sampleData, title: "Users" },
    });
    expect(getByText("Users (3)")).toBeTruthy();
  });

  it("renders column headers from columns prop", () => {
    const { container } = render(DataTable, {
      props: { columns: sampleColumns, data: sampleData },
    });
    const headers = container.querySelectorAll("thead th");
    expect(headers).toHaveLength(3);
    expect(headers[0]?.textContent).toBe("Name");
    expect(headers[1]?.textContent).toBe("Email");
    expect(headers[2]?.textContent).toBe("Role");
  });

  it("renders data rows", () => {
    const { container } = render(DataTable, {
      props: { columns: sampleColumns, data: sampleData },
    });
    const rows = container.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(3);
    expect(rows[0]?.textContent).toContain("Alice");
    expect(rows[1]?.textContent).toContain("Bob");
    expect(rows[2]?.textContent).toContain("Charlie");
  });

  it("shows fallback dash for null values", () => {
    const data = [{ id: "1", name: "Alice", email: null, role: undefined }];
    const { container } = render(DataTable, {
      props: { columns: sampleColumns, data },
    });
    const cells = container.querySelectorAll("tbody td");
    // email column (index 1) has null -> "-"
    expect(cells[1]?.textContent).toBe("-");
    // role column (index 2) has undefined -> "-"
    expect(cells[2]?.textContent).toBe("-");
  });

  it("renders custom render function as HTML", () => {
    const columns = [
      ...sampleColumns,
      {
        key: "badge",
        label: "Badge",
        render: (row: any) => `<strong>\u2605 ${row.name}</strong>`,
      },
    ];
    const { container } = render(DataTable, {
      props: { columns, data: sampleData },
    });
    const row = container.querySelector("tbody tr");
    expect(row?.innerHTML).toContain("<strong>\u2605 Alice</strong>");
  });

  it("fires onRowClick with correct row data", async () => {
    const onRowClick = vi.fn();
    const { container } = render(DataTable, {
      props: { columns: sampleColumns, data: sampleData, onRowClick },
    });
    const firstRow = container.querySelector("tbody tr");
    expect(firstRow).toBeTruthy();
    await fireEvent.click(firstRow!);
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: "1", name: "Alice" }),
    );
  });

  it("filters data when search query matches a row", async () => {
    const { container, getByDisplayValue } = render(DataTable, {
      props: { columns: sampleColumns, data: sampleData, searchQuery: "Bob" },
    });
    const title = container.querySelector("h3");
    expect(title?.textContent).toContain("(1)");
  });

  it("shows empty state when no data matches search", () => {
    const { getByText } = render(DataTable, {
      props: {
        columns: sampleColumns,
        data: sampleData,
        searchQuery: "ZZZZNOMATCH",
      },
    });
    expect(getByText("Tidak ada data yang ditemukan.")).toBeTruthy();
  });

  it("shows empty state when data is empty", () => {
    const { getByText } = render(DataTable, {
      props: { columns: sampleColumns, data: [], title: "Test" },
    });
    expect(getByText("Test (0)")).toBeTruthy();
    expect(getByText("Tidak ada data yang ditemukan.")).toBeTruthy();
  });

  it("shows custom search placeholder", () => {
    const { getByPlaceholderText } = render(DataTable, {
      props: {
        columns: sampleColumns,
        data: sampleData,
        searchPlaceholder: "Search users...",
      },
    });
    expect(getByPlaceholderText("Search users...")).toBeTruthy();
  });
});
