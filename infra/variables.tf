variable "service_name" {
  description = "Nombre del Web Service en Render"
  type        = string
  default     = "esencia-api"
}

variable "plan" {
  description = "Plan de cómputo en Render (free, starter, standard...)"
  type        = string
  default     = "free"
}

variable "region" {
  description = "Región de despliegue en Render (coincide con Supabase y Upstash us-east-1)"
  type        = string
  default     = "virginia"
}

variable "image_url" {
  description = "Imagen Docker pública publicada en GitHub Container Registry"
  type        = string
  default     = "ghcr.io/hetairoii/esencia-api:latest"
}

variable "cors_origin" {
  description = "Orígenes permitidos por CORS y Socket.IO separados por coma, sin barra final"
  type        = string
  default     = "https://esencia.vercel.app"
}

variable "database_url" {
  description = "Cadena de conexión PostgreSQL (Supabase Transaction pooler, puerto 6543 con ?pgbouncer=true)"
  type        = string
  sensitive   = true
}

variable "direct_url" {
  description = "Cadena de conexión directa/Session pooler para migraciones Prisma (puerto 5432)"
  type        = string
  sensitive   = true
}

variable "redis_url" {
  description = "Cadena TLS de Redis en Upstash (rediss://...)"
  type        = string
  sensitive   = true
}

variable "jwt_access_secret" {
  description = "Secreto de firma para access tokens JWT (mínimo 16 caracteres)"
  type        = string
  sensitive   = true
}

variable "jwt_refresh_secret" {
  description = "Secreto de firma para refresh tokens JWT (mínimo 16 caracteres)"
  type        = string
  sensitive   = true
}

variable "sentry_dsn" {
  description = "DSN de Sentry para captura de errores (opcional)"
  type        = string
  default     = ""
}
