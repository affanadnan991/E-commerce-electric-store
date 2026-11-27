import { z } from "zod";
import { isValidPkPhone, normalizePkPhone } from "./phone";

export const guestCheckoutSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(100),
  customerName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(100),
  customerPhone: z
    .string()
    .trim()
    .refine(isValidPkPhone, "Enter a valid Pakistani phone number (e.g. 03001234567).")
    .transform(normalizePkPhone),
  customerEmail: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(150)
    .optional()
    .or(z.literal("")),
  city: z.string().trim().min(2, "Please enter your city.").max(80),
  shippingAddress: z
    .string()
    .trim()
    .min(8, "Please enter your complete delivery address.")
    .max(400),
  deliveryNotes: z.string().trim().max(300).optional().or(z.literal("")),
  paymentMethod: z.enum(["COD", "ONLINE_GATEWAY"]),
});

export type GuestCheckoutInput = z.infer<typeof guestCheckoutSchema>;
