# AISHA 0.1 — Piloto conversacional DeepSeek

Nueva versión de Mubly (nombre comercial AISHA) para evaluar la capacidad de DeepSeek como asesora de interiores orientada a ventas. No contiene generación de imágenes, pagos ni créditos al cliente.

## Qué incluye
- 20 sillas individuales de comedor del catálogo real de Falabella Perú. Se validó la identidad del producto, SKU, oferta activa y vendedor directo, precio y disponibilidad en línea el 27/12/2026 mediante una copia de AR Engine.
- Matriz técnica: ancho, alto, fondo, huella, color declarado, materiales, tapiz, patas, ensamblaje, referencias y especificaciones originales. Una silla tiene información de color incompleta; se conserva como no confirmada. Las dimensiones corresponden a la silla completa, no a la altura de asiento.
- DeepSeek V4.1 Flash (`deepseek:v4.1@flash-1214`, mediante Runware): conversación en español, fotos opcionales, contexto, respuestas JSON y validación matemática de recomendaciones. La IA no genera imágenes. Estilo y compatibilidad visual se infieren de información declarada; todavía no existe matriz visual preprocesada de las fotografías de los productos.
- Validación independiente: SKU real, precio total y unitario, número de sillas, dimensiones máximas por silla. Nunca se afirma stock físico de varias unidades a partir del listado.
- Interfaz estática HTML/CSS/JS; API Node; sin dependencias npm de producción. Catálogo JSON local e independiente de Firestore.
- Pruebas automáticas y exportación de conversaciones de evaluación (sin imágenes ni credenciales).
- Las tarjetas usan las fotos/enlaces originales de Falabella. Enlaces directos para inspección de ficha, **no** enlaces Booster: atribución y comisiones pendientes de confirmar. Revisar autorización de uso de imágenes para publicar fuera del piloto.

## Ejecutar localmente

Requisitos: Node.js 22 o superior.

1. Clona este repositorio (o descomprime el archivo del piloto) y entra en su carpeta.
2. Copia `.env.example` a `.env`.
3. Configura `RUNWARE_API_KEY` con tu clave de Runware, obtenida en https://runware.ai/. Debe contar con saldo/capacidad suficiente. Nunca pongas la clave en el navegador, GitHub ni archivos públicos.
4. Opcionalmente asigna una clave privada larga a `AISHA_PILOT_TOKEN` para limitar el acceso. Si la configuras, introduce esa clave (no la API key) en el botón Acceso.
5. Ejecuta `npm start` y abre http://127.0.0.1:3000. El catálogo se puede explorar sin clave; la conversación real requiere configurar Runware.

En local, Node escucha únicamente en 127.0.0.1. Si el puerto está ocupado, cambia `PORT` en .env.

## Desplegar el piloto en Vercel

1. Este repositorio reemplaza el piloto antiguo de Mubly conservando su historial Git. No incluyas .env ni credenciales; el repositorio actual es público.
2. Si ya está conectado a Vercel, reutiliza el proyecto de Mubly. En caso contrario, impórtalo como proyecto independiente. Node.js 24 (o versión compatible 22+) y configuración Other/sin framework. La configuración declarada en vercel.json construye el directorio público y las funciones API.
3. Configura las variables secretas de servidor `RUNWARE_API_KEY` y `AISHA_PILOT_TOKEN`. La segunda es obligatoria en Vercel para evitar consultas anónimas al modelo; usa una clave fuerte y no la compartas públicamente. El piloto no es un sistema de autenticación de producción.
4. Despliega, abre la URL privada y usa Acceso para iniciar el piloto.
5. Configura límites de gasto en el proveedor y protección de despliegue. No se han realizado llamadas pagadas durante la construcción.

El modelo fijo del piloto es `deepseek:v4.1@flash-1214`. Se conecta mediante https://api.runware.ai/v1/chat/completions, con el formato compatible con OpenAI, respuesta JSON y máximo de 1100 tokens de salida. No se envían parámetros de razonamiento específicos de la API directa de DeepSeek. La clave de Runware solo se lee en servidor. Si el proveedor devuelve el coste de la consulta, se incluye en la telemetría y exportación de pruebas. No hay fallback simulado cuando la API falla. Documentación: https://runware.ai/docs/models/deepseek-v4-1-flash-1214.

## Privacidad

La foto seleccionada se reduce a un máximo de 1024 píxeles en el navegador y solo se envía a Runware (modelo DeepSeek) al enviar una consulta. No se guarda en una base de datos ni se incluye en el archivo exportado. Las fotos no se reenvían automáticamente en turnos posteriores; si necesitas un análisis nuevo sobre ella, adjúntala de nuevo. El historial textual está en memoria de sesión y se limita a los últimos diez mensajes para las consultas. No envíes imágenes con contenido personal sensible.

## Pruebas

`npm test` ejecuta las pruebas del catálogo, restricciones, identidad, gestión de errores y contrato de integración de DeepSeek vía Runware con una respuesta simulada. La conversación real requiere la clave y no se ha probado con el proveedor. `npm run build` comprueba que el catálogo tenga 20 SKU únicos.

Consulta CASOS_DE_PRUEBA.md para comprobar la versatilidad del agente y exportar resultados mediante «Guardar prueba». 

## Limitaciones

- El conjunto de 20 es una muestra, no un catálogo actualizado automáticamente. Hay precio observado y disponibilidad comercial, no stock exacto, coste de envío ni garantía de compra en tiempo real.
- No se verifica la geometría de una habitación ni paso libre completo mediante fotos. Las medidas máximas explícitas se aplican por silla; el usuario debe comprobar el espacio, circulación y altura de mesa.
- La interfaz se ha validado sintácticamente y mediante endpoints HTTP locales; el navegador gráfico de este entorno no estaba instalado para una prueba visual completa. El proyecto se despliega en Vercel desde la rama main.
- La integración técnica de DeepSeek vía Runware se ha probado mediante un proveedor de prueba local; no se ha medido latencia, calidad o costo real de DeepSeek.
- No modifica AURAM, su catálogo ni las bases de datos. La versión anterior de Mubly permanece en el historial Git.

## Nueva rama: Interior Engine V1
Consulta [la auditoría, pruebas y procedimiento del piloto matemático](docs/AISHA-INTERIOR-V1.md). `npm run piloto:interior` prepara los 20 documentos de forma local sin generar resultados visuales inventados ni modificar Firebase. El despliegue y la generación masiva requieren validar el piloto primero.
