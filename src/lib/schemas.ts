/*
 * Form schemas. Every message is a key of the "validation" messages, with an
 * optional value after a colon ("amountDecimals:8"), translated by FormField.
 */
import { z } from "zod";

import { ACCOUNT_TYPES, CRYPTO_SOURCES, isValidAddress } from "@/lib/accounts";

export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "usernameTooShort")
  .max(30, "usernameTooLong")
  .regex(/^[A-Za-z0-9_]+$/, "usernameCharacters");

export const passwordSchema = z
  .string()
  .min(8, "passwordTooShort")
  .max(72, "passwordTooLong");

export const signInSchema = z.object({
  email: z.email("emailInvalid"),
  password: z.string().min(1, "passwordRequired"),
});

export type SignInFormValues = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email("emailInvalid"),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmation: z.string(),
  })
  .refine((values) => values.password === values.confirmation, {
    path: ["confirmation"],
    message: "passwordsDiffer",
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const profileSchema = z.object({
  username: usernameSchema,
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const accountSchema = z
  .object({
    type: z.enum(ACCOUNT_TYPES),
    source: z.enum(CRYPTO_SOURCES),
    name: z
      .string()
      .trim()
      .min(1, "accountNameRequired")
      .max(120, "tooLong120"),
    exchange_code: z.string(),
    network_code: z.string(),
    address: z.string().trim(),
  })
  .superRefine((values, context) => {
    if (values.type !== "crypto") return;

    const missing = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });

    if (values.source === "exchange" && !values.exchange_code) {
      missing("exchange_code", "exchangeRequired");
    }

    if (values.source === "onchain") {
      if (!values.network_code) {
        missing("network_code", "networkRequired");
      } else if (values.address === "") {
        missing("address", "walletAddressRequired");
      } else if (!isValidAddress(values.network_code, values.address)) {
        missing("address", "addressInvalid");
      }
    }
  });

export type AccountFormValues = z.infer<typeof accountSchema>;

function amountIssue(value: string, decimals: number): string | null {
  const compact = value.replace(/\s/g, "");
  if (compact === "") return "amountRequired";

  const pattern =
    decimals > 0
      ? new RegExp(`^\\d{1,20}([.,]\\d{1,${decimals}})?$`)
      : /^\d{1,20}$/;

  return pattern.test(compact)
    ? null
    : decimals > 0
      ? `amountDecimals:${decimals}`
      : "amountWhole";
}

export function parseAmount(value: string): number {
  return Number(value.replace(/\s/g, "").replace(",", "."));
}

export function holdingSchema(options: {
  requiresName: boolean;
  decimalsOf: (currency: string) => number;
}) {
  return z
    .object({
      name: z.string().trim().max(120, "tooLong120"),
      currency_id: z.string().min(1, "currencyRequired"),
      amount: z.string(),
      is_liquid: z.boolean(),
    })
    .superRefine((values, context) => {
      if (options.requiresName && values.name === "") {
        context.addIssue({
          code: "custom",
          path: ["name"],
          message: "assetNameRequired",
        });
      }

      if (!values.currency_id) return;

      const issue = amountIssue(
        values.amount,
        options.decimalsOf(values.currency_id),
      );
      if (issue) {
        context.addIssue({ code: "custom", path: ["amount"], message: issue });
      }
    });
}

export type HoldingFormValues = z.infer<ReturnType<typeof holdingSchema>>;

export const addressSchema = z
  .object({
    account_id: z.string().min(1, "accountRequired"),
    network_code: z.string().min(1, "networkRequired"),
    address: z.string().trim().min(1, "addressRequired"),
    label: z.string().trim().max(120, "tooLong120"),
  })
  .superRefine((values, context) => {
    if (
      values.network_code &&
      values.address &&
      !isValidAddress(values.network_code, values.address)
    ) {
      context.addIssue({
        code: "custom",
        path: ["address"],
        message: "addressInvalid",
      });
    }
  });

export type AddressFormValues = z.infer<typeof addressSchema>;

export const transactionSchema = z
  .object({
    account_id: z.string().min(1, "accountRequired"),
    type_code: z.string().min(1, "categoryRequired"),
    occurred_at: z.string().min(1, "dateRequired"),
    sent_amount: z.string(),
    sent_currency_id: z.string(),
    received_amount: z.string(),
    received_currency_id: z.string(),
    fee_amount: z.string(),
    fee_currency_id: z.string(),
    counterparty_account_id: z.string(),
    note: z.string().trim().max(500, "tooLong500"),
  })
  .superRefine((values, context) => {
    const sides = [
      ["sent_amount", "sent_currency_id"],
      ["received_amount", "received_currency_id"],
      ["fee_amount", "fee_currency_id"],
    ] as const;

    for (const [amountField, currencyField] of sides) {
      const amount = values[amountField].trim();
      const currency = values[currencyField];
      if (amount === "" && !currency) continue;

      if (!currency) {
        context.addIssue({
          code: "custom",
          path: [currencyField],
          message: "currencyRequired",
        });
      }

      const issue = amountIssue(amount, 18);
      if (issue) {
        context.addIssue({
          code: "custom",
          path: [amountField],
          message: issue,
        });
      }
    }

    if (
      values.sent_amount.trim() === "" &&
      values.received_amount.trim() === ""
    ) {
      context.addIssue({
        code: "custom",
        path: ["received_amount"],
        message: "amountSideRequired",
      });
    }

    if (
      values.counterparty_account_id &&
      values.counterparty_account_id === values.account_id
    ) {
      context.addIssue({
        code: "custom",
        path: ["counterparty_account_id"],
        message: "counterpartySame",
      });
    }
  });

export type TransactionFormValues = z.infer<typeof transactionSchema>;

export const recategorizeSchema = z.object({
  type_code: z.string().min(1, "categoryRequired"),
  counterparty_account_id: z.string(),
  note: z.string().trim().max(500, "tooLong500"),
});

export type RecategorizeFormValues = z.infer<typeof recategorizeSchema>;

export const preferencesSchema = z.object({
  base_currency_id: z.string().min(1, "currencyRequired"),
});

export type PreferencesFormValues = z.infer<typeof preferencesSchema>;
