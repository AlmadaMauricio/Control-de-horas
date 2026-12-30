# Control de horas

Calculadora web de horas trabajadas y horas extras. HTML, CSS y JavaScript, sin dependencias ni servidor. No guarda ningún dato.

## Qué calcula

- Sin lo pagado: con las horas, el valor de la hora y el recargo (50% o 100%), el sueldo del día.
- Con lo pagado y el valor de la hora: cuánto valen las horas normales, cuánto las extras y qué porcentaje se pagó por ellas.
- Con lo pagado y sin el valor: el valor de la hora. Si hubo extras hay que indicar 50% o 100%, porque con un solo importe no se pueden deducir los dos datos.

El egreso es el fin del horario normal; las extras se suman aparte.

## Archivos

- `index.html`, `styles.css`: la pantalla.
- `calculos.js`: cuentas y validaciones.
- `app.js`: lee los campos y muestra el resultado.
- `sw.js`, `manifest.webmanifest`, `icons/`: instalación y uso sin internet.
