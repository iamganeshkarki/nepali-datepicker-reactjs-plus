import { render, screen } from "@testing-library/react"
import React from "react"
import App from "./App"

it("renders every picker", () => {
    render(<App />)
    expect(screen.getAllByRole("combobox", { name: /date/i })).toHaveLength(5)
})
