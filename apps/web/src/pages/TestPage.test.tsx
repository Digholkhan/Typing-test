import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import TestPage from "./TestPage";
import { useAppStore } from "../store/useAppStore";

describe("TestPage", () => {
  it("shows configuration and focuses the typing input when the test area is clicked", () => {
    render(<MemoryRouter><TestPage /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "time" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("application"));
    expect(screen.getByLabelText("Type the displayed text here")).toHaveFocus();
  });

  it("colors typed characters and moves the caret while backspace restores an earlier character", () => {
    useAppStore.setState({ config: {
      mode: "custom", amount: 25, punctuation: false, numbers: false,
      capitalization: false, difficulty: "normal", stopOnError: "off", language: "english"
    } });
    localStorage.setItem("typeflow-custom", "test");
    const { container } = render(<MemoryRouter><TestPage /></MemoryRouter>);
    const input = screen.getByLabelText("Type the displayed text here");
    const firstChar = container.querySelector(".typing-box .word .char");

    fireEvent.change(input, { target: { value: "x" } });
    expect(container.querySelector(".char.incorrect")).toBeInTheDocument();
    expect(container.querySelector(".caret")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "" } });
    expect(container.querySelector(".char.incorrect")).not.toBeInTheDocument();
    expect(firstChar).toBeInTheDocument();
  });
});
