import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import { PasswordField } from "../components/common/Form.jsx";
import { SponsorPlaceholder, SafetyNotice } from "../components/common/Safety.jsx";
import { ConfusionMatrixTable, DataQualityWarning } from "../components/admin/ResearchCards.jsx";
import LoginPage from "../features/auth/LoginPage.jsx";
import { AuthProvider } from "../features/auth/AuthContext.jsx";

function wrap(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}><AuthProvider><MemoryRouter>{ui}</MemoryRouter></AuthProvider></QueryClientProvider>);
}

beforeEach(() => {
  globalThis.fetch = vi.fn(async (url) => {
    const u = String(url);
    const body = u.includes("/auth/me") ? { success: false, error: { code: "UNAUTHENTICATED", message: "no" } }
      : u.includes("/settings/public") ? { success: true, data: { demoMode: true, sponsorPlaceholderEnabled: true, paymentMode: "mock", registrationEnabled: false } }
      : { success: false, error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect" } };
    return { ok: body.success, status: body.success ? 200 : 401, json: async () => body };
  });
});

test("password field toggles visibility and has an accessible name", async () => {
  render(<PasswordField label="Password" />);
  const input = screen.getByLabelText(/^Password/);
  expect(input).toHaveAttribute("type", "password");
  await userEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(input).toHaveAttribute("type", "text");
  expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
});

test("login shows a generic error for bad credentials", async () => {
  wrap(<LoginPage />);
  await userEvent.type(await screen.findByLabelText(/Email/), "a@example.test");
  await userEvent.type(screen.getByLabelText(/^Password/), "wrong-password");
  await userEvent.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect");
});

test("sponsor placeholder is labelled and can be switched off", () => {
  const { rerender } = render(<SponsorPlaceholder enabled />);
  expect(screen.getByLabelText("Sponsor placeholder")).toHaveTextContent(/non-personalised/i);
  rerender(<SponsorPlaceholder enabled={false} />);
  expect(screen.queryByLabelText("Sponsor placeholder")).toBeNull();
});

test("safety notice states it is not diagnostic", () => {
  render(<SafetyNotice />);
  expect(screen.getByText(/does not diagnose/i)).toBeInTheDocument();
});

test("AI Lab never invents a confusion matrix", () => {
  render(<ConfusionMatrixTable matrix={null} note="Not available yet. None has been invented." />);
  expect(screen.getByText(/None has been invented/)).toBeInTheDocument();
  expect(screen.queryByRole("table")).toBeNull();
});

test("data quality warning flags unaudited checks", () => {
  render(<DataQualityWarning quality={{ missingValues: null, duplicateRows: null, note: "No patient identifier." }} />);
  expect(screen.getByRole("note")).toHaveTextContent(/have not been run/i);
});
