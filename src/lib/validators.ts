import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().email("Geçerli bir e-posta adresi girin.").toLowerCase(),
  username: z
    .string()
    .trim()
    .min(3, "Kullanıcı adı en az 3 karakter olmalıdır.")
    .max(24, "Kullanıcı adı en fazla 24 karakter olabilir.")
    .regex(/^[a-zA-Z0-9_]+$/, "Kullanıcı adı yalnızca harf, rakam ve alt çizgi içerebilir.")
    .toLowerCase(),
  displayName: z
    .string()
    .trim()
    .min(2, "Ad soyad en az 2 karakter olmalıdır.")
    .max(50, "Ad soyad en fazla 50 karakter olabilir."),
  password: z
    .string()
    .min(8, "Şifre en az 8 karakter olmalıdır.")
    .max(100, "Şifre en fazla 100 karakter olabilir."),
  yksRole: z.enum(["STUDENT", "COACH", "PARENT"]).default("STUDENT"),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(2, "E-posta veya kullanıcı adı girin.").toLowerCase(),
  password: z.string().min(1, "Şifre gereklidir."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Geçerli bir e-posta adresi girin.").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Geçersiz sıfırlama kodu."),
  password: z.string().min(8, "Yeni şifre en az 8 karakter olmalıdır.").max(100),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(50),
  username: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/)
    .toLowerCase(),
  bio: z.string().trim().max(300).optional().default(""),
  avatarUrl: z
    .string()
    .trim()
    .max(250000)
    .optional()
    .default("")
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://") ||
        val.startsWith("data:image/png;base64,") ||
        val.startsWith("data:image/jpeg;base64,") ||
        val.startsWith("data:image/webp;base64,"),
      "Geçersiz profil fotoğrafı biçimi."
    ),
  isProfilePublic: z.boolean(),
  showBadges: z.boolean(),
  allowDirectMessages: z.boolean(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mevcut şifre gereklidir."),
  newPassword: z.string().min(8, "Yeni şifre en az 8 karakter olmalıdır.").max(100),
});
