import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import TestPage from "./TestPage";

describe("TestPage", () => {
  it("shows configuration and focuses the typing input when the test area is clicked", () => {
    render(<MemoryRouter><TestPage /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "time" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("application"));
    expect(screen.getByLabelText("Type the displayed text here")).toHaveFocus();
  });
});
