import { isAxiosError } from "axios";

export type FieldErrors = Record<string, string[]>

// Turns any failed request into something a form can show: a general message
// plus per-field errors. Covers Laravel's 422 validation shape, Fortify's
// login lockout (also 422-shaped, status 429), and "server unreachable"
export function parseApiError(error: unknown): { message: string; fields: FieldErrors } {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: FieldErrors }
      | undefined

    if (data?.errors) {
      return { message: data.message ?? 'Please check the highlighted fields.', fields: data.errors }
    }
    if (data?.message) return { message: data.message, fields: {} }
    if (!error.response) {
      return { message: 'Cannot reach the server. Is the API running?', fields: {} }
    }
  }
  return { message: 'Something went wrong. Please try again.', fields: {} }
}