locals {
  base_env_vars = {
    NODE_ENV           = { value = "production" }
    TRUST_PROXY        = { value = "2" }
    COOKIE_SAME_SITE   = { value = "lax" }
    LOG_LEVEL          = { value = "info" }
    CORS_ORIGIN        = { value = var.cors_origin }
    DATABASE_URL       = { value = var.database_url }
    DIRECT_URL         = { value = var.direct_url }
    REDIS_URL          = { value = var.redis_url }
    JWT_ACCESS_SECRET  = { value = var.jwt_access_secret }
    JWT_REFRESH_SECRET = { value = var.jwt_refresh_secret }
  }

  optional_env_vars = var.sentry_dsn != "" ? {
    SENTRY_DSN = { value = var.sentry_dsn }
  } : {}
}

resource "render_web_service" "esencia_api" {
  name              = var.service_name
  plan              = var.plan
  region            = var.region
  health_check_path = "/api/v1/health"

  runtime_source = {
    image = {
      image_url = var.image_url
    }
  }

  env_vars = merge(local.base_env_vars, local.optional_env_vars)

  lifecycle {
    # deploy-api.yml actualiza la etiqueta :<sha> de la imagen en cada push a main.
    ignore_changes = [runtime_source]
  }
}
