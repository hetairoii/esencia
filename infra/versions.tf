terraform {
  required_version = ">= 1.7.0"

  required_providers {
    render = {
      source  = "render-oss/render"
      version = "~> 1.9.1"
    }
  }
}

# Las credenciales se inyectan vía variables de entorno:
# RENDER_API_KEY y RENDER_OWNER_ID (nunca versionar claves en el repositorio).
provider "render" {}
