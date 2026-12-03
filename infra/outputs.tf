output "service_id" {
  description = "Identificador del Web Service en Render"
  value       = render_web_service.esencia_api.id
}

output "service_url" {
  description = "URL pública asignada por Render al Web Service"
  value       = render_web_service.esencia_api.url
}
