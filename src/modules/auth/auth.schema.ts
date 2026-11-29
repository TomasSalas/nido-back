import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Ingresa tu nombre (mínimo 2 caracteres).').max(120),
    email: z.string().trim().toLowerCase().email('Ingresa un correo válido.').max(255),
    password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.').max(128),
    householdName: z.string().trim().min(2, 'El nombre del hogar es muy corto.').max(120).optional(),
    inviteCode: z
      .string()
      .trim()
      .toUpperCase()
      .min(4, 'El código de invitación es inválido.')
      .max(12)
      .optional(),
  })
  .refine((data) => Boolean(data.householdName || data.inviteCode), {
    message: 'Crea un hogar nuevo o ingresa un código de invitación.',
    path: ['householdName'],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Ingresa un correo válido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
});

export const updateHouseholdIncomesSchema = z.object({
  incomes: z
    .array(
      z.object({
        userId: z.string().uuid('Integrante inválido.'),
        monthlyIncomeClp: z.coerce
          .number()
          .int('El sueldo debe ser un número entero en CLP.')
          .min(0, 'El sueldo no puede ser negativo.')
          .max(999_999_999),
      }),
    )
    .min(1, 'Debes indicar al menos un integrante.'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(32, 'Refresh token inválido.'),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateHouseholdIncomesInput = z.infer<typeof updateHouseholdIncomesSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
