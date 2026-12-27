import { z } from "zod";
import { ALLOWED_LABELS } from "@/lib/cafe-rules";

export const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,24}$/, "Handle must be 3-24 letters, numbers, or underscores.")
    .optional(),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

export const SearchRequestSchema = z.object({
  query: z.string().trim().min(2).max(400).optional(),
  rawFilters: z.record(z.string(), z.unknown()).optional(),
  strictSeating: z.boolean().optional(),
  onlyFriends: z.boolean().optional(),
  neighborhood: z.string().trim().max(60).optional(),
  forceRefresh: z.boolean().optional(),
});

export const ValidatorRequestSchema = z.object({
  rawJson: z.string().min(1).max(4000),
  strictSeating: z.boolean().optional(),
});

export const RecommendationSchema = z.object({
  cafeId: z.string().trim().min(1),
  note: z.string().trim().min(4, "Write a short recommendation note.").max(400),
  recommendedFor: z
    .array(z.enum(ALLOWED_LABELS))
    .max(3)
    .optional()
    .default([]),
  visibility: z.enum(["FRIENDS", "PRIVATE"]).optional().default("FRIENDS"),
});

export const FriendRequestSchema = z.object({
  handleOrEmail: z.string().trim().min(2).max(120),
});

export const FriendActionSchema = z.object({
  action: z.enum(["accept", "decline"]),
});

export const SavedToggleSchema = z.object({
  cafeId: z.string().trim().min(1),
});

export const PrivacyUpdateSchema = z.object({
  aiDataConsent: z.boolean(),
});

export const DeleteAccountSchema = z.object({
  confirm: z.literal("DELETE"),
});
