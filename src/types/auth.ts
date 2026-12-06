
// Matches what GET /api/v1/user returns
export interface User {
    id: number
    name: string
    email: string
    email_verified_at: string | null
}

export interface LoginPayload {
    email: string
    password: string
    remember?: boolean
}

export interface RegisterPayload {
    name: string
    email: string
    password: string
    password_confirmation: string
}

export interface ResetPasswordPayload {
    token: string
    email: string
    password: string
    password_confirmation: string
}