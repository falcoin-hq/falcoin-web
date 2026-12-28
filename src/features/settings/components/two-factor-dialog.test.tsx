import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TwoFactorDialog } from "@/features/settings/components/two-factor-dialog";
import { profile } from "@/test/fixtures";
import { renderWithAuth } from "@/test/render";

const startEnrolment = vi.fn();
const confirmEnrolment = vi.fn();
const markMfaPrompted = vi.fn();
const toastError = vi.fn();
const success = vi.fn();

vi.mock("@/lib/mfa/totp", () => ({
  startTotpEnrolment: () => startEnrolment(),
  confirmTotpEnrolment: (...args: unknown[]) => confirmEnrolment(...args),
}));
vi.mock("@/features/settings/lib/repositories", () => ({
  markMfaPrompted: (...args: unknown[]) => markMfaPrompted(...args),
}));
vi.mock("@/i18n/use-toast-error", () => ({
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => success(...a) },
}));

const ENROLMENT = {
  factorId: "factor-new",
  qrCode: "data:image/svg+xml;base64,PHN2Zy8+",
  secret: "JBSWY3DPEHPK3PXP",
  replaces: ["factor-old"],
};

beforeEach(() => {
  startEnrolment.mockResolvedValue(ENROLMENT);
  confirmEnrolment.mockResolvedValue(undefined);
  markMfaPrompted.mockResolvedValue(undefined);
});

function renderDialog(
  props: Partial<React.ComponentProps<typeof TwoFactorDialog>> = {},
  fields: Parameters<typeof profile>[0] = { mfa_prompted_at: null },
) {
  const onOpenChange = vi.fn();
  const rendered = renderWithAuth(
    <TwoFactorDialog
      isOpen={props.isOpen ?? true}
      isWelcome={props.isWelcome ?? false}
      onOpenChange={onOpenChange}
    />,
    { profile: profile(fields) },
  );
  return { onOpenChange, ...rendered };
}

async function typeCode(code: string) {
  const field = await screen.findByLabelText("Then type the code it shows");
  await userEvent.type(field, code);
}

describe("the two-factor dialog", () => {
  it("shows the QR code and the key to type by hand", async () => {
    renderDialog();

    expect(
      await screen.findByRole("img", {
        name: "QR code for your authenticator app",
      }),
    ).toHaveAttribute("src", ENROLMENT.qrCode);
    expect(screen.getByText(ENROLMENT.secret)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Set up two-factor" }),
    ).toBeInTheDocument();
    expect(startEnrolment).toHaveBeenCalledTimes(1);
  });

  it("starts nothing while closed", () => {
    renderDialog({ isOpen: false });
    expect(startEnrolment).not.toHaveBeenCalled();
  });

  it("speaks to a new account when offered after signing up", async () => {
    renderDialog({ isWelcome: true });

    expect(
      await screen.findByRole("heading", { name: "Protect your account" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Not now" })).toBeInTheDocument();
  });

  it("says so when the setup could not start", async () => {
    startEnrolment.mockRejectedValueOnce(new Error("too many factors"));
    renderDialog();

    expect(
      await screen.findByText(
        "The setup could not be started. Close this and try again.",
      ),
    ).toBeInTheDocument();
    expect(toastError).toHaveBeenCalledWith(
      "startTwoFactor",
      expect.any(Error),
    );
    expect(
      screen.getByRole("button", { name: "Turn on two-factor" }),
    ).toBeDisabled();
  });

  it("waits for six digits before it can be submitted", async () => {
    renderDialog();
    await typeCode("12345");

    const submit = screen.getByRole("button", { name: "Turn on two-factor" });
    expect(submit).toBeDisabled();

    await userEvent.type(
      screen.getByLabelText("Then type the code it shows"),
      "{enter}",
    );
    expect(confirmEnrolment).not.toHaveBeenCalled();
  });

  it("turns two-factor on, retiring the factor it replaces", async () => {
    const { auth } = renderDialog();
    await typeCode("123456");
    await userEvent.click(
      screen.getByRole("button", { name: "Turn on two-factor" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Two-factor is on" }),
    ).toBeInTheDocument();
    expect(confirmEnrolment).toHaveBeenCalledWith(ENROLMENT, "123456");
    expect(markMfaPrompted).toHaveBeenCalledWith("user-1");
    expect(auth.refreshProfile).toHaveBeenCalled();
    expect(success).toHaveBeenCalledWith("Two-factor is on");
  });

  it("sends a code once, however many times the form is submitted", async () => {
    confirmEnrolment.mockReturnValue(new Promise(() => undefined));
    renderDialog();
    await typeCode("123456");

    const field = screen.getByLabelText("Then type the code it shows");
    fireEvent.submit(field);
    fireEvent.submit(field);

    expect(confirmEnrolment).toHaveBeenCalledTimes(1);
  });

  it("clears a refused code and says why", async () => {
    confirmEnrolment.mockRejectedValueOnce({
      code: "mfa_verification_failed",
      message: "Invalid TOTP code",
    });
    renderDialog();
    await typeCode("000000");
    await userEvent.click(
      screen.getByRole("button", { name: "Turn on two-factor" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That code was not accepted.",
    );
    expect(screen.getByLabelText("Then type the code it shows")).toHaveValue(
      "",
    );

    await userEvent.type(
      screen.getByLabelText("Then type the code it shows"),
      "1",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("records the invitation as answered however it is closed", async () => {
    const { onOpenChange, auth } = renderDialog({ isWelcome: true });
    await userEvent.click(
      await screen.findByRole("button", { name: "Not now" }),
    );

    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() => expect(auth.refreshProfile).toHaveBeenCalled());
    expect(markMfaPrompted).toHaveBeenCalledWith("user-1");
  });

  it("lets the person out even when the stamp cannot be written", async () => {
    markMfaPrompted.mockRejectedValueOnce(new Error("offline"));
    const { onOpenChange, auth } = renderDialog();
    await userEvent.click(
      await screen.findByRole("button", { name: "Cancel" }),
    );

    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() => expect(auth.refreshProfile).toHaveBeenCalled());
  });

  it("does not stamp a profile that was already asked", async () => {
    const { auth } = renderDialog({}, {});
    await userEvent.click(
      await screen.findByRole("button", { name: "Cancel" }),
    );

    await waitFor(() => expect(auth.refreshProfile).toHaveBeenCalled());
    expect(markMfaPrompted).not.toHaveBeenCalled();
  });

  it("stamps nothing before the profile is known", async () => {
    const onOpenChange = vi.fn();
    renderWithAuth(<TwoFactorDialog isOpen onOpenChange={onOpenChange} />, {
      profile: null,
    });
    await userEvent.click(
      await screen.findByRole("button", { name: "Cancel" }),
    );

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(markMfaPrompted).not.toHaveBeenCalled();
  });

  it("starts again from scratch when reopened", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = renderWithAuth(
      <TwoFactorDialog isOpen onOpenChange={onOpenChange} />,
    );
    await screen.findByText(ENROLMENT.secret);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    rerender(<TwoFactorDialog isOpen={false} onOpenChange={onOpenChange} />);
    rerender(<TwoFactorDialog isOpen onOpenChange={onOpenChange} />);

    await waitFor(() => expect(startEnrolment).toHaveBeenCalledTimes(2));
  });
});
