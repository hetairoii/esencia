
# Informe de resultados de pruebas de carga

## 1. Información general

- Proyecto: Esencia.
- Responsable: Rosxana Medero.
- Área: QA y Backend.
- Fecha: 6 de diciembre de 2026 (UTC).
- Herramienta: Grafana k6 v2.4.0.
- Rama: feature/E7-loadtests-k6.
- Entorno: local mediante Docker Desktop.
- URL base: http://localhost:8080.

## 2. Objetivo

Evaluar el rendimiento inicial de los endpoints de
disponibilidad, autenticación, discovery y likes,
identificando sus tiempos de respuesta, tasa de errores
y comportamiento ante solicitudes concurrentes.

## 3. Entorno de pruebas

Las pruebas fueron realizadas desde Windows utilizando
los siguientes componentes:

- API REST desarrollada con Node.js y Express.
- PostgreSQL 16.
- Redis 7.
- Prisma ORM 5.22.0.
- Docker Compose.
- Grafana k6.

Se utilizaron cuentas ficticias y datos almacenados
exclusivamente en la base de datos local.

Las pruebas de health, login y discovery se realizaron
sobre el contenedor existente, construido antes de
incorporar el módulo de likes-matches.

Para la prueba de likes se reconstruyó la API desde
la rama feature/E4-likes-matches, commit eb767c2.

No se realizaron pruebas de carga contra producción.

## 4. Configuración de los escenarios

| Endpoint | VUs máximos | Solicitudes | Duración real |
| --- | ---: | ---: | ---: |
| Health | 5 | 156 | 40,1 s |
| Login | 2 | 8 | 4,5 s |
| Discovery | 5 | 156 | 40,4 s |
| Likes | 2 | 6 | 3,1 s |

Los escenarios de health y discovery utilizaron
incrementos graduales de carga durante 40 segundos.

Los escenarios de login y likes utilizaron una cantidad
fija de iteraciones compartidas entre dos usuarios
virtuales, respetando los límites de solicitudes
establecidos por la API.

## 5. Resultados individuales

### 5.1. Health

Endpoint: GET /api/v1/health

- Solicitudes exitosas: 156 de 156.
- Latencia promedio: 2,85 ms.
- Latencia p95: 5,15 ms.
- Throughput: 3,89 solicitudes por segundo.
- Tasa de errores: 0 %.
- Checks exitosos: 156 de 156.

El endpoint respondió correctamente durante toda
la ejecución, sin solicitudes fallidas.

### 5.2. Login

Endpoint: POST /api/v1/auth/login

- Solicitudes exitosas: 8 de 8.
- Latencia promedio: 112,40 ms.
- Latencia p95: 154,44 ms.
- Throughput: 1,77 solicitudes por segundo.
- Tasa de errores: 0 %.
- Checks exitosos: 16 de 16.

Todas las solicitudes devolvieron HTTP 200 y un
token de acceso.

La cantidad de solicitudes se limitó para respetar
la cuota de autenticación de 10 solicitudes cada
15 minutos por dirección IP.

### 5.3. Discovery

Endpoint: GET /api/v1/discovery/feed

- Solicitudes exitosas: 156 de 156.
- Latencia promedio: 8,61 ms.
- Latencia p95: 12,40 ms.
- Throughput: 3,86 solicitudes por segundo.
- Tasa de errores: 0 %.
- Checks exitosos: 468 de 468.

Se prepararon dos usuarios ficticios con perfiles
completos, biografías superiores a 300 caracteres,
preferencias compatibles y tres respuestas a prompts.

Todas las solicitudes devolvieron HTTP 200 y un
arreglo con al menos un perfil compatible.

Los usuarios virtuales utilizaron la misma cuenta
autenticada y un feed consultado previamente, por lo
que el escenario favorece el uso de caché.

### 5.4. Likes

Endpoint: POST /api/v1/likes

- Solicitudes exitosas: 6 de 6.
- Latencia promedio: 29,64 ms.
- Latencia p95: 55,90 ms.
- Throughput: 1,93 solicitudes por segundo.
- Tasa de errores: 0 %.
- Checks exitosos: 12 de 12.

Se prepararon seis destinatarios ficticios diferentes
para evitar conflictos por reacciones duplicadas.

Todas las solicitudes devolvieron HTTP 200 y
match: false, de acuerdo con el escenario esperado.

Esta prueba evalúa el registro de reacciones simples,
no la creación de matches recíprocos.

## 6. Resultados consolidados

| Métrica | Health | Login | Discovery | Likes |
| --- | ---: | ---: | ---: | ---: |
| Solicitudes | 156 | 8 | 156 | 6 |
| VUs máximos | 5 | 2 | 5 | 2 |
| Mínimo (ms) | 0,68 | 73,60 | 4,64 | 14,66 |
| Promedio (ms) | 2,85 | 112,40 | 8,61 | 29,64 |
| Mediana (ms) | 2,12 | 111,87 | 8,08 | 17,61 |
| p90 (ms) | 3,63 | 137,04 | 11,11 | 55,78 |
| p95 (ms) | 5,15 | 154,44 | 12,40 | 55,90 |
| Máximo (ms) | 33,18 | 171,85 | 25,56 | 56,03 |
| Throughput (req/s) | 3,89 | 1,77 | 3,86 | 1,93 |
| Tasa de errores | 0 % | 0 % | 0 % | 0 % |
| Checks exitosos | 156 | 16 | 468 | 12 |

Resultados generales de las cuatro ejecuciones de k6:

- Solicitudes HTTP: 326.
- Solicitudes exitosas: 326.
- Solicitudes fallidas: 0.
- Comprobaciones realizadas: 652.
- Comprobaciones exitosas: 652.
- Iteraciones interrumpidas: 0.

## 7. Criterios de aceptación

| Endpoint | p95 objetivo | p95 obtenido | Resultado |
| --- | ---: | ---: | --- |
| Health | < 500 ms | 5,15 ms | Aprobado |
| Login | < 1000 ms | 154,44 ms | Aprobado |
| Discovery | < 1000 ms | 12,40 ms | Aprobado |
| Likes | < 1000 ms | 55,90 ms | Aprobado |

Todos los escenarios cumplieron adicionalmente:

- Tasa de errores inferior al 1 %.
- Comprobaciones exitosas superiores al 99 %.

Los umbrales fueron propuestos como criterios
iniciales para las pruebas controladas y no
constituyen acuerdos de nivel de servicio.

## 8. Incidencia detectada durante las pruebas

### Descripción

Después de reconstruir el contenedor de la API para
incorporar el módulo de likes-matches, las solicitudes
de registro de usuarios devolvieron HTTP 500.

### Diagnóstico

Mediante los logs de Docker se identificaron errores
de conexión a PostgreSQL y Redis.

La API intentaba utilizar localhost:5433 para PostgreSQL
y localhost:6379 para Redis desde el interior del
contenedor.

Estas direcciones correspondían al acceso desde
Windows y no a la comunicación interna entre
contenedores.

### Solución

Se corrigieron las variables de entorno de conexión
para utilizar:

- PostgreSQL: postgres:5432.
- Redis: redis:6379.

Posteriormente se recreó únicamente el contenedor
de la API, conservando la imagen construida y los
contenedores de PostgreSQL y Redis.

Se verificaron ambas conexiones mediante una consulta
de usuarios con Prisma y el comando PING de Redis.

No fue necesario modificar el código fuente,
reiniciar migraciones ni eliminar volúmenes.

### Resultado

La conexión fue restablecida y se completó
correctamente la prueba de likes.

Los seis errores HTTP 500 ocurrieron durante la
preparación de los datos de prueba, antes de la
ejecución de k6, por lo que no forman parte de sus
métricas de rendimiento.

## 9. Análisis de resultados

Health presentó la menor latencia debido a que su
función principal es comprobar la disponibilidad
del servicio.

Login presentó la mayor latencia observada, lo cual
es coherente con el procesamiento de credenciales,
la verificación de contraseñas y la generación
de tokens.

Discovery presentó tiempos de respuesta reducidos
en el escenario de consultas repetidas sobre
una misma cuenta autenticada.

Likes presentó una latencia superior a health y
discovery debido a las operaciones de escritura,
transacciones e invalidación de caché.

Las cuatro pruebas cumplieron los criterios de
aceptación establecidos para los escenarios
evaluados.

## 10. Limitaciones

- Las pruebas se realizaron exclusivamente en local.
- No se determinó la capacidad máxima del sistema.
- Los escenarios utilizaron cargas reducidas.
- Login y likes utilizaron muestras pequeñas.
- Los usuarios virtuales compartieron una cuenta
  en los escenarios autenticados correspondientes.
- Discovery favoreció el uso de caché.
- Likes no evaluó la generación de matches recíprocos.
- Las primeras tres pruebas y la prueba de likes
  utilizaron versiones diferentes del backend.
- No se registró el hash exacto de la imagen utilizada
  para las primeras tres pruebas.
- El throughput observado depende de la configuración
  de carga y de las pausas entre iteraciones.
- Los resultados no son directamente extrapolables
  a la infraestructura de producción.

## 11. Conclusiones

Las pruebas iniciales de carga permitieron validar
el comportamiento de cuatro endpoints principales
de Esencia bajo escenarios controlados.

Se obtuvieron 326 solicitudes exitosas y 652
comprobaciones satisfactorias, sin errores durante
las ejecuciones de k6.

Todos los endpoints presentaron valores de latencia
p95 inferiores a los umbrales establecidos.

Asimismo, las pruebas permitieron identificar y
resolver una incidencia de configuración en la
comunicación entre contenedores.

Como trabajo posterior se plantea ampliar los
escenarios, evaluar múltiples cuentas independientes
y realizar pruebas sobre la infraestructura desplegada,
previa coordinación con el equipo.
