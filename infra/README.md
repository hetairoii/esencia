# infra — Infraestructura como código (Terraform)

Define declarativamente el Web Service de la API en Render mediante el provider oficial [`render-oss/render`](https://registry.terraform.io/providers/render-oss/render/latest).

## Estructura

```
infra/
├── versions.tf               Versión de Terraform y provider render-oss/render
├── variables.tf              Variables de configuración y secretos (marcados sensitive)
├── main.tf                   Recurso render_web_service.esencia_api
├── outputs.tf                ID y URL pública del servicio
└── terraform.tfvars.example  Plantilla sin secretos reales
```

## Convivencia con `render.yaml` y `deploy-api.yml`

- `render.yaml` en la raíz permitió el aprovisionamiento inicial con *Render Blueprints*.
- En producción, `.github/workflows/deploy-api.yml` actualiza la etiqueta de imagen `:<sha>` mediante el *Deploy Hook* tras cada CI verde en `main`; por ello `main.tf` declara `ignore_changes = [runtime_source]` para evitar deriva cuando se ejecute `terraform plan`/`apply`.
- Los archivos `.terraform/`, `.terraform.lock.hcl`, `*.tfstate*` y `*.tfvars` reales están excluidos en [`.gitignore`](../.gitignore).

## Uso local

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # completar con credenciales reales

export RENDER_API_KEY="<tu-api-key>"
export RENDER_OWNER_ID="<tu-owner-id>"

terraform fmt -check
terraform init
terraform validate
terraform plan

# Si el servicio ya existe en Render (creado por Blueprint), importarlo primero:
# terraform import render_web_service.esencia_api <service-id>
terraform apply
```

### Validación sin instalar Terraform localmente (vía Docker)

```bash
docker run --rm -v "${PWD}/infra:/workspace" -w /workspace hashicorp/terraform:1.9 fmt -check
docker run --rm -v "${PWD}/infra:/workspace" -w /workspace hashicorp/terraform:1.9 init -backend=false
docker run --rm -v "${PWD}/infra:/workspace" -w /workspace hashicorp/terraform:1.9 validate
```

## Decisión de arquitectura

Registrada en [`docs/adr/0013-terraform-render-iac.md`](../docs/adr/0013-terraform-render-iac.md).
