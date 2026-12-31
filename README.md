# Control de horas

Calendario web para registrar ingreso, egreso y horas extras. Suma por separado lunes a viernes, y sábado y domingo, por semana y por mes. HTML, CSS y JavaScript, sin dependencias ni servidor.

## Reglas

- El egreso es la hora en que se fue. Las extras están dentro de ese horario: comunes = (egreso − ingreso) − extras.
- Si el egreso es menor que el ingreso, se entiende que terminó al día siguiente. Cuenta para el día en que entró.
- El total de la semana va de lunes a domingo, aunque quede entre dos meses. El del mes suma solo los días de ese mes.

## Datos

Se guardan en `localStorage`, en el navegador del celular. Se pierden si se borran los datos del sitio, por eso la app recuerda guardar una copia cada 7 días.

## Archivos

- `index.html`, `styles.css`: la pantalla.
- `calculos.js`: cuentas, validaciones y fechas.
- `excel.js`: arma el .xlsx del mes, sin librerías.
- `app.js`: calendario, guardado y copias.
- `sw.js`, `manifest.webmanifest`, `icons/`: instalación y uso sin internet.
