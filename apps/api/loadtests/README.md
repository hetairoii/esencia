
# Pruebas de carga con k6

## Objetivo

Evaluar el rendimiento de los endpoints principales de
la API de Esencia mediante pruebas de carga controladas,
midiendo latencia, throughput, tasa de errores y
cumplimiento de los criterios de aceptación.

## Requisitos

- Grafana k6 instalado.
- Docker Desktop en ejecución.
- PostgreSQL y Redis disponibles.
- API de Esencia ejecutándose en el puerto 8080.
- Una versión del backend que incluya los módulos
  de autenticación, discovery y likes-matches.

Para verificar la instalación de k6:

```powershell
k6 version
```

En Windows se puede instalar mediante:

```powershell
winget install k6 --source winget
```

## Preparación del entorno

Ejecutar los comandos desde `apps/api`.

Verificar los servicios:

```powershell
docker compose ps
```

Comprobar la disponibilidad de la API:

```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/v1/health"
```

Configurar la URL base:

```powershell
$env:BASE_URL = "http://localhost:8080"
```

## Variables de entorno

| Variable | Descripción |
| --- | --- |
| BASE_URL | Dirección base de la API. |
| TEST_EMAIL | Correo del usuario de pruebas. |
| TEST_PASSWORD | Contraseña del usuario de pruebas. |
| TEST_TOKEN | Token JWT de acceso vigente. |
| TEST_TARGET_IDS | UUID de destinatarios separados por comas. |

Las credenciales, tokens e identificadores específicos
del entorno no deben incluirse en el código fuente.

## Escenarios de prueba

### 1. Health

Endpoint: GET /api/v1/health

Evalúa la disponibilidad y el tiempo de respuesta
del servicio.

Configuración:

- Máximo de 5 usuarios virtuales.
- 10 segundos de incremento gradual.
- 20 segundos de carga constante.
- 10 segundos de reducción gradual.

Ejecución:

```powershell
k6 run loadtests/health.js
```

### 2. Login

Endpoint: POST /api/v1/auth/login

Evalúa el proceso de autenticación, la verificación
de credenciales y la generación del token de acceso.

Se requiere una cuenta ficticia previamente registrada.

```powershell
$env:TEST_EMAIL = "<correo-de-prueba>"
$env:TEST_PASSWORD = "<contrasena-de-prueba>"
k6 run loadtests/login.js
```

Configuración:

- 2 usuarios virtuales.
- 8 iteraciones compartidas.
- Duración máxima del escenario: 30 segundos.

El registro y el inicio de sesión comparten un límite
de 10 solicitudes cada 15 minutos por dirección IP.
Se debe disponer de cuota suficiente antes de ejecutar
la prueba.

### 3. Discovery

Endpoint: GET /api/v1/discovery/feed

Evalúa la consulta del feed autenticado y verifica
que se devuelvan perfiles compatibles.

Se requieren al menos dos usuarios ficticios con:

- Perfil configurado.
- Biografía de al menos 300 caracteres.
- Preferencias compatibles.
- Al menos tres respuestas a prompts.
- Estado isDiscoverable igual a true.

El usuario autenticado debe tener al menos un candidato
disponible en su feed.

Endpoints utilizados para preparar los datos:

- POST /api/v1/auth/register
- PUT /api/v1/users/me/profile
- PUT /api/v1/users/me/preferences
- GET /api/v1/prompts
- PUT /api/v1/users/me/profile/answers

Obtener un token mediante el endpoint de login:

```powershell
$body = @{
    email = $env:TEST_EMAIL
    password = $env:TEST_PASSWORD
} | ConvertTo-Json

$login = Invoke-RestMethod `
    -Uri "$env:BASE_URL/api/v1/auth/login" `
    -Method Post `
    -ContentType "application/json" `
    -Body $body

$env:TEST_TOKEN = $login.accessToken
```

Comprobar el feed antes de ejecutar k6:

```powershell
Invoke-RestMethod `
    -Uri "$env:BASE_URL/api/v1/discovery/feed?limit=10" `
    -Headers @{ Authorization = "Bearer $env:TEST_TOKEN" }
```

Configuración:

- Máximo de 5 usuarios virtuales.
- 40 segundos de carga gradual.
- Una cuenta autenticada compartida entre los VUs.

Ejecución:

```powershell
k6 run loadtests/discovery.js
```

Este escenario favorece el uso de caché y no representa
una carga de cinco cuentas independientes.

### 4. Likes

Endpoint: POST /api/v1/likes

Evalúa el registro concurrente de reacciones, las
transacciones de base de datos y la invalidación
de la caché.

Se requiere un usuario autenticado y destinatarios
existentes, activos y diferentes entre sí.

Para reproducir el escenario inicial se deben preparar
seis destinatarios ficticios sin reacciones previas
con el usuario emisor y sin likes recíprocos.

Configurar sus identificadores:

```powershell
$env:TEST_TARGET_IDS = "<uuid1>,<uuid2>,<uuid3>,<uuid4>,<uuid5>,<uuid6>"
```

Configuración:

- 2 usuarios virtuales.
- Una iteración por destinatario.
- Duración máxima del escenario: 30 segundos.

Ejecución:

```powershell
k6 run loadtests/likes.js
```

Cada iteración utiliza un destinatario diferente.

No ejecutar nuevamente la prueba con los mismos
destinatarios, ya que las reacciones quedan registradas
y se producirían conflictos por duplicados.

El endpoint tiene un límite de 60 solicitudes por hora
por usuario. Se debe considerar la cuota consumida
antes de cada ejecución.

Esta prueba no evalúa la creación de matches recíprocos.

## Criterios de aceptación

| Endpoint | Latencia p95 | Tasa de errores | Checks exitosos |
| --- | --- | --- | --- |
| Health | < 500 ms | < 1 % | > 99 % |
| Login | < 1000 ms | < 1 % | > 99 % |
| Discovery | < 1000 ms | < 1 % | > 99 % |
| Likes | < 1000 ms | < 1 % | > 99 % |

Estos umbrales corresponden a criterios iniciales
propuestos para las pruebas controladas.

## Métricas

- http_req_duration: latencia de las solicitudes.
- p(95): percentil 95 del tiempo de respuesta.
- http_req_failed: tasa de solicitudes fallidas.
- http_reqs: solicitudes totales y throughput.
- checks: cumplimiento de las validaciones.
- vus: cantidad de usuarios virtuales.
- iterations: iteraciones completadas.

## Solución de problemas

### Error HTTP 401

Verificar la vigencia del token y actualizar TEST_TOKEN.

### Error HTTP 404

Comprobar que la versión del backend en ejecución
incluya el endpoint evaluado.

Cambiar de rama en Git no actualiza automáticamente
una imagen de Docker previamente construida.

### Error HTTP 409

Verificar si el usuario ya registró una reacción hacia
el mismo destinatario o si el correo ya está registrado.

### Error HTTP 429

Se alcanzó un límite de solicitudes.
No repetir inmediatamente la prueba ni desactivar
los mecanismos de seguridad.

### Error HTTP 500 por conexiones locales

Dentro de Docker, la API debe conectarse a PostgreSQL
y Redis mediante los nombres de sus servicios.

| Servicio | Desde Windows | Desde Docker |
| --- | --- | --- |
| PostgreSQL | localhost:5433 | postgres:5432 |
| Redis | localhost:6379 | redis:6379 |

El puerto 5433 corresponde al entorno local utilizado
durante estas pruebas. Puede variar en otras máquinas.

Verificar DATABASE_URL, DIRECT_URL y REDIS_URL antes
de recrear el contenedor de la API.

Consultar los logs mediante:

```powershell
docker compose logs --tail=100 api
```

No eliminar volúmenes ni reiniciar migraciones para
resolver problemas de conexión.

## Consideraciones

- Utilizar exclusivamente cuentas y datos de prueba.
- No incluir credenciales ni tokens en Git.
- No ejecutar pruebas de carga sobre producción
  sin coordinación previa con el equipo.
- Respetar los límites de solicitudes de la API.
- Registrar la versión del backend evaluada.
- Las pruebas iniciales no determinan la capacidad
  máxima del sistema.
- Los resultados locales no representan necesariamente
  el rendimiento de la infraestructura en la nube.
