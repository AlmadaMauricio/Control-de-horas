// Reglas: funciones puras, sin pantalla ni guardado.
// Las horas se manejan en minutos desde las 00:00 (8:30 = 510).
// Un día es { ingreso, egreso, extra }. El egreso es la hora en que se fue:
// las extras están dentro de ese horario y las comunes son el resto.

const JORNADA_MAX = 16 * 60; // más que esto se considera un error de carga

// Tiempo entre que entró y salió. Si el egreso es menor, terminó al día siguiente.
function minutosTotales(dia) {
  // Días cargados con una versión anterior, que permitía anotar solo extras.
  if (dia.ingreso === null) return dia.extra;
  return (dia.egreso - dia.ingreso + 1440) % 1440;
}
const minutosComunes = (dia) => Math.max(0, minutosTotales(dia) - dia.extra);

// Devuelve el mensaje de error, o '' si el día está bien.
function validarDia(dia) {
  if (dia.ingreso === null) return 'Falta la hora en que entraste.';
  if (dia.egreso === null) return 'Falta la hora en que saliste.';
  if (dia.ingreso === dia.egreso) return 'La entrada y la salida son iguales.';
  if (minutosTotales(dia) > JORNADA_MAX) return `Serían ${Math.floor(minutosTotales(dia) / 60)} horas de trabajo. Revisá la entrada y la salida.`;
  if (dia.extra > minutosTotales(dia)) return 'Las extras no pueden ser más que las horas que trabajaste.';
  return '';
}

// Suma por separado lunes a viernes, y sábado y domingo.
function sumar(dias, fechas) {
  const total = { semana: { extras: 0, comunes: 0 }, finde: { extras: 0, comunes: 0 } };
  for (const f of fechas) {
    if (!dias[f]) continue;
    const parte = esFinde(f) ? total.finde : total.semana;
    parte.extras += dias[f].extra;
    parte.comunes += minutosComunes(dias[f]);
  }
  return total;
}

/* ---------- Fechas: texto AAAA-MM-DD, en hora local ---------- */
function aTexto(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function aFecha(texto) {
  const [a, m, d] = texto.split('-').map(Number);
  return new Date(a, m - 1, d);
}
const esFechaValida = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t) && aTexto(aFecha(t)) === t;
const esFinde = (t) => [0, 6].includes(aFecha(t).getDay());
function moverMes(mes, paso) {
  const [a, m] = mes.split('-').map(Number);
  return aTexto(new Date(a, m - 1 + paso, 1)).slice(0, 7);
}
// Semanas completas, de lunes a domingo, que tocan el mes (AAAA-MM).
function semanasDelMes(mes) {
  const d = aFecha(mes + '-01');
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  const semanas = [];
  do {
    const semana = [];
    for (let i = 0; i < 7; i++) { semana.push(aTexto(d)); d.setDate(d.getDate() + 1); }
    semanas.push(semana);
  } while (aTexto(d).startsWith(mes));
  return semanas;
}

// Revisa una copia antes de aceptarla: devuelve los días o lanza un error.
function leerCopia(texto) {
  const c = JSON.parse(texto);
  if (c.app !== 'registro-horas' || typeof c.dias !== 'object' || !c.dias) throw new Error('formato');
  const dias = {};
  for (const [fecha, d] of Object.entries(c.dias)) {
    const dia = { ingreso: d.ingreso, egreso: d.egreso, extra: d.extra };
    // Se aceptan también los días de versiones anteriores: solo se controla que los datos tengan sentido.
    const minuto = (n) => Number.isInteger(n) && n >= 0 && n < 1440;
    const horario = minuto(dia.ingreso) && minuto(dia.egreso);
    const soloExtras = dia.ingreso === null && dia.egreso === null && dia.extra > 0;
    if (!esFechaValida(fecha) || !minuto(dia.extra) || !(horario || soloExtras)) throw new Error('día inválido');
    dias[fecha] = dia;
  }
  return dias;
}
