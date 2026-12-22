const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'

export type ApiError = {
  error: {
    code: string
    message: string
    details: Record<string, unknown>
  }
}

export type HealthResponse = {
  status: string
  service: string
  database: string
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch(`${apiBaseUrl}/health`)
  if (!response.ok) {
    throw new Error(`API health check failed (${response.status})`)
  }
  return response.json() as Promise<HealthResponse>
}
