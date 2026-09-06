import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { LanguageToggle } from "../LanguageToggle";

describe("LanguageToggle", () => {
  it("offers Chinese when English is active", () => {
    const onToggle = vi.fn();
    render(<LanguageToggle isEnglish={true} onToggle={onToggle} />);

    expect(
      screen.getByRole("button", { name: "Switch to Chinese" }),
    ).toHaveAttribute("title", "中文");
  });

  it("offers English when Chinese is active", () => {
    const onToggle = vi.fn();
    render(<LanguageToggle isEnglish={false} onToggle={onToggle} />);

    expect(
      screen.getByRole("button", { name: "Switch to English" }),
    ).toHaveAttribute("title", "English");
  });

  it("should call onToggle when button is clicked", () => {
    const onToggle = vi.fn();
    render(<LanguageToggle isEnglish={true} onToggle={onToggle} />);

    const button = screen.getByRole("button", { name: "Switch to Chinese" });
    button.click();

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("should render with correct styling classes", () => {
    const onToggle = vi.fn();
    const { container } = render(
      <LanguageToggle isEnglish={true} onToggle={onToggle} />,
    );

    const button = container.querySelector("button");
    expect(button?.classList.contains("h-9")).toBe(true);
    expect(button?.classList.contains("w-9")).toBe(true);
    expect(button?.classList.contains("bg-gray-200")).toBe(true);
  });

  it("should render icon", () => {
    const onToggle = vi.fn();
    const { container } = render(
      <LanguageToggle isEnglish={true} onToggle={onToggle} />,
    );

    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
  });
});
