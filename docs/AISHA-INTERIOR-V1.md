# AISHA Interior Engine V1 — Auditoría y piloto (01/01/2027)

## Alcance y respaldo
Rama independiente `aisha/interior-engine-v1`, basada en el main anterior de Mubly. Main permanece sin cambios. No se escribieron datos en AURAM, AR Engine ni Firebase; no se inició un mantenimiento masivo o despliegue de producción.

Se revisaron los módulos de AURAM en el commit de referencia ccb41c52cded7298e49f182fbb8747aaa46809ec: matriz, compatibilidad, motor, outfits, navegación, inteligencia, personalidad, prompts, visual, base, chat, venta, lote y los módulos Instagram objetivo28, foto27, pedido261, social26, chat, visual y API. Se reutilizan principios: cuatro vectores, CIELAB, cobertura, penalización, similitud, filtros y conjuntos, no credenciales ni bases de datos. El endpoint de Instagram 2.8 de AURAM es un servicio interno con autenticación; no es por sí solo el transporte público de Meta.

## Hallazgos
- Mubly tenía 20 SKU únicos, todos con vendedor directo según la captura del 27/12/2026 y con tres dimensiones externas. El stock físico y precio actual no estaban confirmados.
- El catálogo está en JSON local, sin Firestore conectado en este código. El proyecto Vercel llamado mubly contiene las variables Firebase de cliente (incluida FIREBASE_PROJECT_ID) y RUNWARE_API_KEY. No consta una cuenta de servicio administrativa en sus variables visibles. Se verificó únicamente el ID no secreto del proyecto Firebase: mubly-56009. No se leyeron claves API ni se comprobaron permisos efectivos de Firestore.
- El programa original de DeepSeek se conserva. No se registró ningún nuevo consumo pagado.
- El maestro contiene 41 secciones; se implementa el arranque de fases 34–35. Las fases siguientes requieren validar este piloto antes de activarse.

## Implementación
- `lib/matriz-interior.js`: 34 ejes exactos en estilo (10), morfología (10), ambientes (8), funcionalidad (6); null desconocido; técnica normalizada; paleta hasta cinco colores, RGB/HSL/Lab sRGB/D65, Delta E 76, alertas, versión y huella SHA-256.
- `servidor/prompt-interior.js`: prompt exacto completo de la sección 41, sustitución de técnica sin código comercial.
- `servidor/visual-interior.js`: solicitud Runware JSON; clasificador separado, permiso e identidad, validación, caché por modelo, prompt, foto y técnica, métricas si proveedor devuelve costo. Tres modalidades de foto con consentimiento, máximo dos en una sesión suministrada por el llamador; las fotos no se guardan en la sesión.
- `lib/compatibilidad-interior.js`: pesos 30/25/20/15/10, armonía, Jaccard, morfología por grupo, cobertura mínima 60%; prueba del ejemplo maestro.
- `lib/motor-interior.js`: filtros de SKU/variante exactos, solo oferta directa vigente 7 días con precio confirmado, presupuesto en céntimos, límites de dimensiones, requisitos, similitud, ranking y deduplicación.
- `lib/conjuntos-interior.js`: 20 candidatos por grupo, beam 40, pares >=45, conjunto >=60, cantidades y presupuesto conjunto, referencias ya poseídas excluidas de costos.
- `lib/distribucion-interior.js`: propuesta esquemática de huellas rectangulares en centímetros, obstáculos/aperturas confirmadas y separación conservadora de 60 cm; búsqueda acotada, no certificación. No resuelve todavía puertas con bisagras, dimensiones de cajones, altura de pasos, encaje de mesa-sillas detallado, mobiliario no rectangular ni optimización de plano.
- `api/distribucion.js` y web: piloto de distribución con silla real del JSON, medidas del ambiente, zonas libres y plano en canvas; la oferta comercial no se garantiza. Chat anterior conservado, no usa todavía el nuevo catálogo publicado ni las tres modalidades del nuevo servicio.
- `servidor/inteligencia-aisha.js`: servicio común estructurado para futura conexión conversacional web/Instagram. No es un agente público conectado.
- `servidor/catalogo.js`: contrato de documento, acceso REST a Firestore por cuenta de servicio; exige coincidencia exacta entre proyecto confirmado, configuración Firebase original y service account. Escritura create-only de hasta 20 registros inactivos con confirmación; lector de revisiones. No se ha probado con Firebase real.
- `servidor/venta-interior.js`: revalidación de carrito inyectable, bloquea vendedor/variante/stock cambiado y solicita aceptación de nuevo precio. No genera Booster: falta verificar adaptador de revalidación y atribución.
- `servidor/instagram-interior.js`: verificación HMAC, desafío, filtrado de cuenta y eco. No se registra webhook público ni se envían mensajes; falta almacenamiento durable de sesiones/idempotencia, Meta app, permisos, token y transporte de mensajes.
- `motor/piloto-interior.mjs`: auditoría sin API por defecto. Clasificación de hasta 20 solo con evidencia fresca y foto autorizada local, detención ante errores de proveedor de acceso/cuota, salida local ignorada por git, escritura opcional separada. No publica.

## Comprobaciones
`npm test`: 27 pruebas (13 previas, 14 nuevas), con fixtures sintéticos exclusivamente en pruebas. La prueba numérica del maestro devuelve cobertura .9, puntuación base 87.44 y final 83.07. El build pasa. La ruta de distribución HTTP responde con cuatro sillas de huellas del catálogo para un ambiente hipotético de 400 x 350 cm.
`npm run piloto:interior`: 20 registros técnicos preparados, 0 clasificados por IA, 0 aptos/publicados, 0 escrituras. No se rellenaron ejes sin evidencia.
No se ha ejecutado revisión gráfica del navegador, proveedor Runware real, Meta ni Firebase real.

## Activar piloto real
1. Utilizar el ID verificado mubly-56009 del Firebase de Mubly (no AURAM) y configurar `AISHA_MUBLY_PROJECT_ID`, `FIREBASE_PROJECT_ID` y `AISHA_FIREBASE_SERVICE_ACCOUNT` como secretos fuera de GitHub. Validar permisos sobre colecciones AISHA.
2. Revalidar los 20 SKU, productos padre, vendedor, variante, fotos y precio/stock con fuente autorizada de Falabella/AR Engine; permiso explícito de uso de imágenes para AISHA. Mantener las capturas y fotos solo en entorno privado.
3. Proporcionar RUNWARE_API_KEY en servidor. Crear archivo local `evidencia-piloto.json` con objeto por SKU: sku, productoId, vendedor, imagen (URL exacta), fechaVerificacion ISO (<24 h), identidadVerificada, varianteVerificada, imagenVerificada, archivoFoto, mime (image/jpeg/png/webp), colorComercialHex si consta realmente. Establecer AISHA_EVIDENCIA_PILOTO y AISHA_PERMISO_IMAGENES=si.
4. Ejecutar `npm run piloto:interior -- --clasificar`. Revisar costos, cobertura, consistencia y alertas. Reprocesar solamente si cambia evidencia. No publicar resultados incompletos. Para almacenar, confirmar individualmente la escritura del piloto y usar `--escribir` con confirmación explícita (create-only; si ya existe un SKU, el commit falla de forma atómica).
5. Añadir mesas y validar altura de asiento/superficie, capacidad y compatibilidad. Calibrar distribución con habitaciones reales. Aprobar piloto.
6. Después: catálogo 100 → 500 → 1.000 → ~3.000 según censo Falabella directo, exclusiones del maestro, motor de mantenimiento y publicación versionada. Conectar catálogo publicado y servicio estructurado a conversación; activar canal Instagram con sesión persistente, Meta y consentimiento; integrar carrito Booster con atribución independiente autorizada y revalidación real. Vercel preview y QA móvil/escritorio antes de producción.

La propuesta de distribución usa un perímetro y separación deliberadamente conservadores; no es un optimizador arquitectónico. No se pueden certificar materiales, capacidad, stock o dimensiones desde una foto. Se mantiene el modelo DeepSeek inicial; ningún resultado visual real ha sido evaluado.
