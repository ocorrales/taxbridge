# Taxbridge — Especificación de negocio del producto

## 1. Resumen del producto

Taxbridge es una aplicación web que ayuda a preparar un borrador del **Form 5472** y del **Form 1120 pro forma** requerido para determinados casos de LLC estadounidenses de propietario extranjero.

El producto traduce preguntas sencillas sobre la empresa, el propietario y las transacciones relacionadas a una estructura de datos que posteriormente alimenta formularios oficiales del IRS.

Flujo principal:

```text
Elegibilidad → Datos fiscales → Empresa → Propietario → Partes relacionadas
→ Transacciones → Revisión → Generación de formularios
```

La versión actual funciona completamente en el navegador. No requiere cuenta, backend ni base de datos.

## 2. Problema que resuelve

El Form 5472 utiliza terminología fiscal y una estructura poco accesible para propietarios que únicamente desean cumplir con las obligaciones de una LLC estadounidense de propietario extranjero.

Taxbridge busca:

- evitar que el usuario tenga que interpretar directamente el formulario del IRS;
- recoger una sola vez la información compartida por varios formularios;
- detectar datos obligatorios ausentes;
- explicar posibles transacciones reportables sin presentar conclusiones fiscales dudosas como hechos;
- producir documentos que puedan revisarse con un profesional tributario.

## 3. Usuario objetivo

El producto está diseñado exclusivamente para este escenario:

- LLC constituida en Estados Unidos;
- un único propietario;
- propietario extranjero para efectos fiscales estadounidenses;
- entidad tratada como disregarded entity;
- sin elección para tributar como corporación;
- con EIN;
- filing correspondiente a un año calendario.

El producto no pretende resolver universalmente todas las obligaciones fiscales internacionales.

## 4. Propuesta de valor

> Preparar los borradores del Form 5472 y del Form 1120 pro forma mediante preguntas comprensibles, controles automáticos y generación local de PDFs oficiales.

Principios de experiencia:

- lenguaje claro en lugar de referencias directas a líneas del IRS;
- mostrar únicamente los campos relevantes según las respuestas;
- guardar el progreso automáticamente;
- permitir regresar y editar cualquier sección;
- diferenciar errores, advertencias e información educativa;
- comunicar con claridad que los resultados son borradores sujetos a revisión.

## 5. Recorrido del usuario

### 5.1 Inicio e historial

La pantalla inicial incluye:

- explicación breve del producto;
- beneficios principales;
- botón para comenzar un filing;
- historial de filings guardados en el navegador;
- posibilidad de continuar o eliminar un filing anterior;
- acceso a información de privacidad y eliminación de todos los datos locales.

### 5.2 Elegibilidad

Se pregunta:

- país de constitución de la empresa;
- tipo de entidad;
- número de propietarios;
- condición fiscal estadounidense del propietario;
- existencia de una elección para tributar como corporación.

Solo puede continuar el escenario exacto soportado por el producto. Los casos no soportados reciben un mensaje claro y una recomendación de consultar a un profesional.

### 5.3 Año fiscal

Se recoge:

- año fiscal;
- confirmación de que corresponde a un año calendario.

Los ejercicios fiscales distintos del año calendario están fuera del alcance actual.

### 5.4 Información de la empresa

Se recoge:

- nombre legal;
- EIN;
- fecha y estado de constitución;
- dirección comercial;
- actividad principal;
- producto o servicio principal.

### 5.5 Propietario extranjero

Se recoge:

- nombre legal completo;
- dirección extranjera;
- país de ciudadanía;
- país de residencia fiscal;
- número de identificación fiscal extranjero;
- porcentaje de propiedad, fijado en 100% para este escenario.

### 5.6 Partes relacionadas adicionales

Se pregunta si hubo transacciones con otra persona o empresa relacionada además del propietario. Cuando la respuesta es afirmativa se recoge:

- nombre;
- relación;
- país;
- identificación fiscal, cuando corresponda.

La versión actual admite una parte relacionada adicional.

### 5.7 Transacciones

El cuestionario cubre 15 categorías:

1. aportes del propietario;
2. dinero o propiedad enviados al propietario;
3. préstamos del propietario a la empresa;
4. préstamos de la empresa al propietario;
5. servicios prestados por una parte relacionada;
6. servicios prestados por la empresa a una parte relacionada;
7. renta pagada;
8. renta recibida;
9. regalías pagadas;
10. regalías recibidas;
11. intereses pagados;
12. intereses recibidos;
13. compras de productos, propiedad o activos;
14. ventas de productos, propiedad o activos;
15. otras transacciones relacionadas.

Cada categoría comienza con una respuesta Sí/No. Los campos de importe y descripción solo aparecen cuando la respuesta es afirmativa.

### 5.8 Revisión

La pantalla de revisión resume:

- empresa;
- propietario extranjero;
- transacciones seleccionadas;
- importe total por categoría;
- validaciones encontradas;
- enlaces para editar la sección correspondiente.

### 5.9 Generación

Cuando no existen errores bloqueantes, el usuario puede:

- previsualizar el Form 5472;
- descargar el Form 5472;
- previsualizar el Form 1120 pro forma;
- descargar el Form 1120 pro forma.

Los nombres de archivo identifican la empresa, el año fiscal y el carácter de borrador.

## 6. Reglas de validación implementadas

### Errores bloqueantes

- el filing no cumple el escenario de elegibilidad;
- falta el año fiscal;
- no es un año calendario;
- falta el nombre legal de la empresa;
- el EIN no tiene nueve dígitos;
- la dirección comercial está incompleta;
- faltan la fecha o el estado de constitución;
- faltan datos esenciales del propietario;
- una parte relacionada declarada no tiene nombre o país;
- una transacción marcada como afirmativa no tiene un importe mayor que cero.

### Advertencias

- falta el número fiscal extranjero del propietario;
- no se contestaron todas las preguntas de transacciones.

### Información educativa

Cada transacción afirmativa genera un aviso de que podría representar una transacción reportable y debe revisarse antes de presentar los formularios.

## 7. Privacidad y almacenamiento

Los filings se guardan en el `localStorage` del navegador bajo la clave `5472_filings`.

Implicaciones:

- no existe una cuenta de usuario;
- no se envían los datos fiscales a una base de datos de la aplicación;
- los datos pertenecen al navegador y dispositivo utilizados;
- borrar los datos del navegador puede eliminar los filings;
- diferentes navegadores o dispositivos no comparten información;
- no debe utilizarse un equipo público o compartido para información sensible.

La interfaz ofrece una acción para eliminar todos los filings guardados localmente.

## 8. Documentos generados

### Form 5472

- utiliza el PDF oficial como plantilla;
- completa datos básicos de la reporting corporation y el propietario;
- marca el escenario de foreign-owned U.S. disregarded entity;
- agrega una hoja de revisión de transacciones cuando existen respuestas afirmativas;
- aplana los campos del PDF antes de descargarlo.

### Form 1120 pro forma

- utiliza la primera página de la plantilla oficial;
- completa nombre, dirección, EIN y fecha de constitución;
- añade las indicaciones `Foreign-owned U.S. DE` y `PRO FORMA`;
- elimina las páginas no requeridas para el borrador pro forma generado.

## 9. Posicionamiento legal y fiscal

El producto debe comunicar siempre que:

- ayuda a preparar documentos basándose en las respuestas del usuario;
- no proporciona asesoría legal o fiscal;
- no determina universalmente las obligaciones del contribuyente;
- la clasificación y correspondencia final de las transacciones con líneas del IRS puede requerir juicio profesional;
- los PDFs producidos son borradores para revisión, no una presentación electrónica ante el IRS.

## 10. Fuera del alcance actual

- autenticación y cuentas de usuario;
- backend y base de datos;
- pagos y suscripciones;
- email;
- e-filing o integración con el IRS;
- múltiples propietarios;
- entidades constituidas fuera de Estados Unidos;
- corporaciones y elecciones corporativas;
- ejercicios fiscales no calendarios;
- múltiples partes relacionadas adicionales;
- carga y reconocimiento de documentos;
- integraciones contables;
- clasificación fiscal automática definitiva;
- portal para profesionales;
- colaboración entre usuarios.

## 11. Criterios de éxito del producto

El producto cumple su objetivo cuando un usuario dentro del escenario soportado puede:

1. confirmar su elegibilidad;
2. completar el cuestionario sin interpretar el formulario del IRS;
3. cerrar el navegador y continuar más adelante en el mismo dispositivo;
4. detectar información faltante antes de generar documentos;
5. revisar un resumen comprensible;
6. previsualizar y descargar ambos borradores PDF.

## 12. Evolución prevista

Una versión posterior podría sustituir el repositorio local por una API sin cambiar el modelo conceptual:

```text
Versión actual: navegador → LocalStorageRepository
V2:  usuario → autenticación → API → base de datos
```

Posibles extensiones futuras:

- autenticación y sincronización entre dispositivos;
- múltiples partes relacionadas;
- motor declarativo completo de correspondencia con líneas del IRS;
- nuevas revisiones de los formularios por año;
- exportación de un paquete completo;
- revisión por un profesional tributario;
- dominio y alojamiento propios.
