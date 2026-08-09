import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import TaskList from "../TaskList.svelte";

const tasks = [
  { id: "1", name: "Task A", completed: true },
  { id: "2", name: "Task B", completed: false },
];

describe("TaskList", () => {
  afterEach(() => cleanup());

  it("renders title with completed/total count", () => {
    render(TaskList, { props: { tasks, title: "My Tasks" } });
    expect(screen.getByText(/My Tasks \(1\/2\)/)).toBeTruthy();
  });

  it("renders task names", () => {
    render(TaskList, { props: { tasks } });
    expect(screen.getByText("Task A")).toBeTruthy();
    expect(screen.getByText("Task B")).toBeTruthy();
  });

  it("shows completed label for done tasks", () => {
    render(TaskList, { props: { tasks } });
    expect(screen.getAllByText("Selesai").length).toBeGreaterThan(0);
  });

  it("calls onToggle when a task is clicked", async () => {
    const onToggle = vi.fn();
    render(TaskList, { props: { tasks, onToggle } });
    await fireEvent.click(screen.getByText("Task B"));
    expect(onToggle).toHaveBeenCalledWith("2");
  });

  it("calls onAddTask when add button clicked", async () => {
    const onAddTask = vi.fn();
    render(TaskList, { props: { tasks, onAddTask } });
    await fireEvent.click(screen.getAllByTitle("Tambah Tugas")[0]);
    expect(onAddTask).toHaveBeenCalled();
  });

  it("calls onContextMenu on right click", async () => {
    const onContextMenu = vi.fn();
    render(TaskList, { props: { tasks, onContextMenu } });
    await fireEvent.contextMenu(screen.getByText("Task A"));
    expect(onContextMenu).toHaveBeenCalled();
  });
});
