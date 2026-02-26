# Task API — Serverless REST API

API REST serverless para gestión de tareas personales, construida con Node.js 18, Serverless Framework y SQLite.

---

## Stack Técnico

- **Runtime:** Node.js v18
- **Framework:** Serverless Framework v3 + serverless-offline
- **Base de datos:** SQLite (better-sqlite3)
- **Autenticación:** JWT (jsonwebtoken)
- **IDs:** UUID v4

---

## Requisitos Previos

- Node.js v18 (recomendado: usar [nvm-windows](https://github.com/coreybutler/nvm-windows) en Windows)
- npm v8+

---

## Instalación

```bash
# Clonar el repositorio
git clone https://github.com/luisjalmeidad/task-api
cd task-api

# Instalar dependencias
npm install

# Crear archivo de variables de entorno
cp .env.example .env
```

Contenido del archivo `.env`:

```
JWT_SECRET=supersecretkey123
JWT_EXPIRES_IN=1h
```

---

## Ejecutar el Proyecto

```bash
npm start
```

El servidor queda disponible en `http://localhost:3000`. Las rutas tienen el prefijo `/dev` por convención de API Gateway:

```
http://localhost:3000/dev/auth/login
http://localhost:3000/dev/tasks
```

---

## Endpoints

### Autenticación

#### POST /dev/auth/login

Retorna un JWT válido para usar en el resto de los endpoints.

**curl:**

```bash
curl -X POST http://localhost:3000/dev/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "password123"}'
```

**Respuesta exitosa (200):**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "userId": "admin",
    "username": "admin"
  }
}
```

**Postman:** POST → `http://localhost:3000/dev/auth/login` → Body → raw → JSON

---

### Tareas

Todos los endpoints de tareas requieren el header de autorización:

```
Authorization: Bearer <token>
```

**En Postman:** pestaña Authorization → Type: Bearer Token → pegar el token del login.

---

#### GET /dev/tasks

Retorna todas las tareas del usuario autenticado.

**curl:**

```bash
curl http://localhost:3000/dev/tasks \
  -H "Authorization: Bearer <token>"
```

**Respuesta (200):**

```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Mi tarea",
    "description": "Descripción de la tarea",
    "completed": false,
    "userId": "admin",
    "createdAt": "2026-02-26T10:00:00.000Z"
  }
]
```

---

#### POST /dev/tasks

Crea una nueva tarea. El campo `completed` se inicializa en `false` automáticamente.

**curl:**

```bash
curl -X POST http://localhost:3000/dev/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"title": "Nueva tarea", "description": "Descripción opcional"}'
```

**Respuesta (201):**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Nueva tarea",
  "description": "Descripción opcional",
  "completed": false,
  "userId": "admin",
  "createdAt": "2026-02-26T10:00:00.000Z"
}
```

---

#### PATCH /dev/tasks/:id

Actualiza una tarea existente. Solo se actualizan los campos enviados.

**curl:**

```bash
curl -X PATCH http://localhost:3000/dev/tasks/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"completed": true}'
```

**Respuesta (200):** tarea actualizada completa.

**Errores:**

- `400` si no se envían campos válidos
- `404` si la tarea no existe o no pertenece al usuario

---

#### DELETE /dev/tasks/:id

Elimina una tarea del usuario autenticado.

**curl:**

```bash
curl -X DELETE http://localhost:3000/dev/tasks/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer <token>"
```

**Respuesta (200):**

```json
{
  "deleted": true,
  "id": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

#### POST /dev/tasks/import

Importa las primeras 5 tareas de [JSONPlaceholder](https://jsonplaceholder.typicode.com/todos) correspondientes al usuario autenticado (admin → userId 1 en la API externa) y las guarda en la base de datos local.

**curl:**

```bash
curl -X POST http://localhost:3000/dev/tasks/import \
  -H "Authorization: Bearer <token>"
```

**Respuesta (200):**

```json
{
  "imported": 5,
  "tasks": [
    {
      "id": "9655c49b-7e56-4464-9717-62f96146130f",
      "title": "delectus aut autem",
      "description": "",
      "completed": false,
      "userId": "admin",
      "createdAt": "2026-02-26T10:00:00.000Z"
    }
  ]
}
```

---

## Manejo de Errores

Todos los endpoints retornan errores en formato consistente:

```json
{ "error": "Mensaje descriptivo del error" }
```

| Código | Significado                          |
| ------ | ------------------------------------ |
| 400    | Body inválido o campos faltantes     |
| 401    | Token ausente, inválido o expirado   |
| 404    | Recurso no encontrado o sin permisos |
| 502    | Error al conectar con la API externa |
| 500    | Error interno del servidor           |

---

## Decisiones Técnicas

### Serverless Framework + serverless-offline en lugar de Express

Se eligió Serverless Framework para ser fiel a la arquitectura solicitada. Cada endpoint es una función Lambda independiente definida en `serverless.yml`, lo que refleja cómo se desplegaría en AWS API Gateway. Express envuelto en un handler Lambda es un patrón válido pero oculta la naturaleza serverless real del proyecto.

### SQLite en lugar de DynamoDB

SQLite permite ejecutar el proyecto completamente en local sin infraestructura adicional (Docker, credenciales AWS, etc.), facilitando la evaluación. En un entorno productivo en AWS la decisión natural sería DynamoDB o Aurora Serverless v2, que escalan automáticamente y se integran nativamente con Lambda. Esta decisión está documentada como una mejora explícita para producción.

### Conexión a la DB fuera del handler

```javascript
// connection.js — se ejecuta una sola vez en el cold start
const db = new Database('tasks.db');
module.exports = db;
```

En AWS Lambda, el proceso Node.js persiste entre invocaciones mientras la función esté "caliente" (warm start). Inicializar la conexión fuera del handler permite reutilizarla sin el costo de reconectarse en cada request. Node.js cachea los módulos, actuando como singleton natural sin necesidad de un IoC container.

### Una función Lambda por endpoint

Cada endpoint es una función separada en lugar de una sola función con router interno. Esto permite que cada función escale de forma independiente en AWS, tenga su propio ciclo de vida, y refleje el modelo mental correcto de arquitecturas event-driven.

### userId siempre del JWT, nunca del body

El `userId` se extrae exclusivamente del token JWT ya verificado, nunca del body del request. Si se permitiera al cliente enviar su propio `userId`, cualquier usuario podría operar sobre recursos de otros. El token es la única fuente de verdad sobre la identidad del usuario autenticado.

### UUID v4 para IDs

Se usan UUIDs en lugar de IDs autoincrementales. En arquitecturas distribuidas con múltiples instancias Lambda escribiendo simultáneamente, los IDs autoincrementales generan colisiones. UUID garantiza unicidad sin coordinación centralizada.

### 404 en lugar de 403 para ownership

Cuando un usuario intenta modificar o eliminar una tarea que no le pertenece, se retorna `404 Not Found` en lugar de `403 Forbidden`. Retornar 403 revelaría que el recurso existe pero pertenece a otro usuario, lo que permite ataques de enumeración de IDs.

### Transacción en el import

La inserción de los 5 registros importados se hace dentro de una transacción SQLite. Si falla la inserción de cualquier registro, ninguno se guarda. Esto garantiza consistencia: o se importan todos o no se importa ninguno.

### Booleanos como 0/1 en SQLite

SQLite no tiene tipo BOOLEAN nativo. Se almacena `completed` como INTEGER (0/1) y se convierte explícitamente a boolean en la función `toDTO` al momento de serializar la respuesta. Esta conversión está centralizada en un solo lugar para evitar inconsistencias.

---

## Estructura del Proyecto

```
task-api/
├── serverless.yml          # Definición de funciones y rutas HTTP
├── package.json
├── .env                    # Variables de entorno (no incluido en git)
└── src/
    ├── db/
    │   ├── connection.js   # Instancia única de SQLite (singleton via módulo)
    │   └── schema.js       # Creación de tablas al iniciar
    ├── handlers/           # Entry points de Lambda (equivalente a controllers)
    │   ├── auth.js
    │   └── tasks.js
    ├── services/           # Lógica de negocio pura
    │   ├── authService.js
    │   └── taskService.js
    ├── middleware/
    │   └── authenticate.js # Verificación de JWT
    └── utils/
        └── response.js     # Helper de respuestas HTTP consistentes
```

---

## Mejoras para Producción

- Reemplazar SQLite por DynamoDB o Aurora Serverless v2
- Agregar capa Repository para desacoplar servicios de la DB
- Migrar a TypeScript para mayor robustez y mantenibilidad
- Agregar tests unitarios en la capa de servicios
- Implementar paginación en GET /tasks
- Agregar filtros por `completed` y rango de fechas
- Documentación OpenAPI/Swagger
- Deploy en AWS con variables de entorno en AWS Secrets Manager
