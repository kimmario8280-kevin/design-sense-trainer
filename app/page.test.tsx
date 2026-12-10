import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/app/page";

test("첫 화면은 별명 입력과 시작 버튼을 보여 주고, 별명이 없으면 시작할 수 없다", () => {
  render(<Home />);

  expect(screen.getByRole("heading", { level: 1, name: "설계 감각 트레이너" })).toBeInTheDocument();
  expect(screen.getByLabelText("별명")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "시작" })).toBeDisabled();
});
