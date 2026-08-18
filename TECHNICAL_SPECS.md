# Taxbridge — Especificación técnica del producto implementado

## 1. Resumen técnico

Taxbridge es una aplicación web **client-side** construida con React, TypeScript y Vinext. El estado fiscal se mantiene en memoria durante la edición y se persiste mediante `localStorage`. Los PDFs se completan y generan en el navegador usando `pdf-lib` y plantillas oficiales incluidas como archivos estáticos.

No existe backend de negocio, API propia, autenticación ni base de datos en la versión actual.

```text
React UI
   ↓
Filing domain model
   ├── Validation engine
   ├── LocalStorage repository
   └── PDF adapters
          ├── Form 5472 template
          └── Form 1120 template
```

## 2. Stack

| Componente | Tecnología |
| --- | --- |
| UI | React 19 |
| Lenguaje | TypeScript 5.9 |
| Framework/runtime web | Vinext 1 beta + Vite 8 |
| Estilos | CSS global + Tailwind importado por PostCSS |
| PDFs | `pdf-lib` 1.17 |
| Persistencia | Web Storage API (`localStorage`) |
| Build target | ESM compatible con Cloudflare Workers/Sites |
| Node.js | 22.13 o superior; Node 24 recomendado |

## 3. Estructura relevante

```text
app/
  layout.tsx          Metadatos y layout raíz
  page.tsx            Landing, historial y wizard completo
  globals.css         Sistema visual y responsive design

lib/
  filing.ts           Modelo de dominio, defaults y validaciones
  storage.ts          Repositorio de localStorage
  pdf.ts              Adaptadores y generación de PDFs

public/
  form-5472-template.pdf
  form-1120-template.pdf
  favicon.svg

.openai/
  hosting.json        Configuración opcional de OpenAI Sites
```

El proyecto conserva algunos archivos del starter relacionados con Worker, Drizzle y ejemplos de D1. No forman parte del flujo funcional del producto y están excluidos del chequeo TypeScript principal.

## 4. Modelo de dominio

El tipo central es `Filing`, definido en `lib/filing.ts`.

Áreas principales:

- identidad, estado y timestamps;
- año fiscal y versión del formulario;
- respuestas de elegibilidad;
- entidad;
- propietario extranjero;
- parte relacionada adicional;
- transacciones normalizadas;
- acknowledgements preparados para evolución futura.

### Identidad y estado

Cada filing recibe un ID generado con `crypto.randomUUID()`:

```text
filing_<uuid>
```

Estados disponibles:

```typescript
"draft" | "completed"
```

La versión implementada crea filings como `draft`. El modelo reserva `completed`, aunque la UI actual no cambia automáticamente a ese estado después de descargar.

### Versionado fiscal

```typescript
taxYear: number
formVersion: "5472-2023"
```

El año fiscal pertenece al filing. La revisión del Form 5472 está explícitamente versionada para evitar acoplar el dominio a una única plantilla permanente.

### Transacciones

Las transacciones se almacenan como un record indexado por `TransactionKey`:

```typescript
type Transaction = {
  answer: "yes" | "no" | "unsure" | "";
  amount: string;
  description: string;
  balance?: string;
  interest?: string;
};
```

Las cantidades permanecen como strings durante la captura para evitar problemas de inputs controlados. Se convierten a número al validar y formatear.

## 5. Interfaz y navegación

La aplicación usa un solo route y un componente cliente en `app/page.tsx`.

El estado `step` controla nueve vistas internas:

```text
0 Welcome / filings
1 Eligibility
2 Tax year
3 Business
4 Owner
5 Related parties
6 Transactions
7 Review
8 Generate
```

No se utiliza un router para cada paso. Esto simplifica la implementación actual, mientras `currentStep` permite reanudar el punto alcanzado.

### Componentes internos reutilizables

La página define componentes para:

- iconos;
- choices/radio cards;
- campos;
- preguntas;
- transacciones;
- cards de revisión;
- documentos generados;
- landing;
- modal de privacidad.

### Responsive design

El CSS incluye breakpoints para:

- desktop;
- tablet, hasta 850 px;
- móvil, hasta 640 px.

En móvil se convierten grids a una columna, se reorganizan acciones y se amplían los controles táctiles.

## 6. Persistencia local

El repositorio se encuentra en `lib/storage.ts`.

Clave de almacenamiento:

```text
5472_filings
```

Operaciones implementadas:

```typescript
listFilings()
saveFiling(filing)
removeFiling(id)
clearFilings()
```

Los filings se serializan como un array JSON completo.

### Autosave

El componente principal observa cambios en `active` y `step`. Después de 500 ms sin un nuevo cambio:

1. actualiza `updatedAt`;
2. guarda o reemplaza el filing en `localStorage`;
3. actualiza el historial mostrado;
4. muestra `Saved locally`.

La implementación es un debounce mediante `setTimeout` dentro de `useEffect`.

### Limitaciones de almacenamiento

- no hay sincronización entre pestañas;
- no hay migraciones de schema para filings antiguos;
- no hay cifrado adicional sobre `localStorage`;
- la cuota depende del navegador;
- borrar datos del navegador elimina los filings;
- el historial no se comparte entre dispositivos.

## 7. Elegibilidad

La función `eligible(filing)` exige simultáneamente:

```typescript
formedInUS === "yes"
companyType === "llc"
ownerCount === "one"
ownerIsUSPerson === "no"
corporateElection === "no"
```

El botón para continuar desde elegibilidad se desactiva si estas condiciones no se cumplen.

## 8. Motor de validación

`validateFiling()` devuelve una lista de `ValidationItem`:

```typescript
type ValidationItem = {
  level: "error" | "warning" | "info";
  title: string;
  message: string;
  step: number;
};
```

El campo `step` permite que cada mensaje funcione como enlace a la sección que debe revisarse.

El paso de generación calcula:

```typescript
blocking = validationItems.filter(item => item.level === "error")
```

Los botones de PDF solo se muestran cuando `blocking.length === 0`.

### Validación del EIN

Se acepta con o sin guion:

```regex
^\d{2}-?\d{7}$
```

### Validación de transacciones

Una respuesta afirmativa requiere un importe numérico mayor que cero. Además, se crea un mensaje informativo para su revisión fiscal.

## 9. Generación de PDFs

La generación se implementa en `lib/pdf.ts` y se ejecuta exclusivamente en el navegador.

### Flujo común

```text
fetch plantilla estática
→ PDFDocument.load()
→ obtener AcroForm
→ completar campos conocidos
→ añadir contenido específico
→ flatten()
→ save()
→ Blob URL para preview o descarga
```

### Adaptador Form 5472

`generate5472(filing, preview)`:

- completa fechas del año calendario;
- completa nombre, dirección y EIN;
- completa actividad principal;
- completa país y fecha de constitución;
- marca el checkbox previsto para la foreign-owned U.S. DE;
- completa datos básicos del propietario extranjero;
- añade una página de transaction review cuando hay transacciones afirmativas;
- aplana campos y genera el PDF.

### Adaptador Form 1120 pro forma

`generate1120(filing, preview)`:

- completa los datos básicos de la primera página;
- añade las etiquetas `Foreign-owned U.S. DE` y `PRO FORMA`;
- aplana los campos;
- copia únicamente la primera página a un nuevo documento.

### Manejo defensivo de campos

`safeText()` y `safeCheck()` capturan errores cuando una revisión del PDF no contiene el nombre esperado. Esto permite generar un borrador aun si un campo cambia, pero también significa que una actualización de plantilla debe someterse a una revisión explícita del mapping.

### Preview

Cuando `preview === true`, la función devuelve un `Object URL` y la UI lo muestra en un `iframe`. La URL anterior se revoca al cerrar o reemplazar la vista para evitar fugas de memoria.

### Descarga

La descarga crea un `Blob`, genera un enlace temporal y activa programáticamente el download. Los nombres contienen:

```text
<LLC>-<taxYear>-Form-5472-Draft.pdf
<LLC>-<taxYear>-Form-1120-Pro-Forma-Draft.pdf
```

## 10. Plantillas PDF

Las plantillas están incluidas en `public/` para que la aplicación pueda funcionar sin consultar al IRS durante cada filing:

- `form-5472-template.pdf` — Form 5472, revisión diciembre de 2023;
- `form-1120-template.pdf` — Form 1120 para 2025 al momento de la implementación.

Actualizar una plantilla exige:

1. sustituir el archivo;
2. inspeccionar sus AcroForm fields;
3. actualizar el mapping de `lib/pdf.ts`;
4. probar con un filing completo;
5. verificar visualmente todas las páginas generadas;
6. actualizar `formVersion` y la documentación.

## 11. Privacidad y seguridad

Decisiones implementadas:

- datos fiscales guardados localmente;
- sin analytics añadido;
- sin requests de negocio a una API propia;
- sin autenticación;
- sin cookies de sesión de la aplicación;
- acción explícita para borrar todos los datos;
- disclaimers visibles.

Consideraciones pendientes:

- `localStorage` no cifra los datos;
- extensiones del navegador o acceso al dispositivo pueden leerlos;
- una futura incorporación de scripts de terceros requeriría revisar la promesa de privacidad;
- para producción se recomienda Content Security Policy y revisión de dependencias.

## 12. Ejecución local

Requisitos:

- Node.js 22.13 o superior;
- Node.js 24 recomendado;
- npm.

Instalación:

```bash
cd /Users/ocorralesrobaina/Projects/Personal/taxbridge
npm install
```

Desarrollo:

```bash
npm run dev
```

Abrir:

```text
http://localhost:3000
```

Build de producción:

```bash
npm run build
```

Otros scripts:

```bash
npm run lint
npm test
```

## 13. Alojamiento

El proyecto puede ejecutarse completamente en local y no depende del despliegue existente.

`.openai/hosting.json` contiene un identificador de OpenAI Sites creado durante el desarrollo. Este archivo no almacena datos fiscales, credenciales ni configuración funcional del wizard.

Para un alojamiento definitivo se puede elegir OpenAI Sites, Cloudflare, Vercel u otro proveedor compatible. Antes de producción se debe revisar:

- política de acceso público;
- dominio propio;
- headers de seguridad;
- caching de plantillas;
- monitoreo sin capturar datos fiscales;
- términos, privacidad y disclaimers.

## 14. Verificación realizada

Durante la implementación se verificó:

- compilación TypeScript del código de la aplicación;
- build de producción exitoso;
- arranque del servidor local;
- respuesta HTTP exitosa de la página principal;
- empaquetado compatible con el runtime de alojamiento;
- disponibilidad de las plantillas PDF.

No se realizó una certificación fiscal del mapping. Los documentos se identifican deliberadamente como borradores para revisión.

## 15. Deuda técnica y siguientes pasos

Prioridad alta:

1. validar el mapping completo del Form 5472 con un profesional tributario;
2. crear pruebas automatizadas para cada campo PDF;
3. renderizar y comparar visualmente PDFs de casos de prueba;
4. añadir migraciones/versionado para datos guardados en `localStorage`;
5. marcar el filing como `completed` al confirmar una generación final.

Prioridad media:

1. dividir `app/page.tsx` en componentes por paso;
2. cargar `pdf-lib` dinámicamente para reducir el bundle inicial;
3. mover el mapping de PDF a configuración declarativa versionada;
4. soportar varias partes relacionadas;
5. añadir importación/exportación cifrada de filings locales;
6. mejorar accesibilidad con pruebas de teclado y lector de pantalla.

Evolución arquitectónica:

```text
UI questions
    ↓
Normalized Filing
    ↓
Tax classification rules
    ↓
Versioned IRS mappings
    ↓
Verified PDF package
```
