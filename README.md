# Control de horas

Calculadora web de horas trabajadas y horas extras. HTML, CSS y JavaScript, sin dependencias ni servidor. No guarda ningún dato.

## Qué calcula

- Sin extras: el sueldo del día o, si se carga lo pagado, el valor de la hora.
- Con extras, el valor de la hora y lo pagado: cuánto valen las horas normales, cuánto las extras y qué porcentaje más vale la hora extra.
- Con extras y uno solo de los dos importes, el porcentaje no se puede deducir: se muestra cómo queda al 50% y al 100%.

El egreso es el fin del horario normal; las extras se suman aparte.

## Archivos

- `index.html`, `styles.css`: la pantalla.
- `calculos.js`: cuentas y validaciones.
- `app.js`: lee los campos y muestra el resultado.
- `sw.js`, `manifest.webmanifest`, `icons/`: instalación y uso sin internet.
