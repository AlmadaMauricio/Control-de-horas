// Reglas del negocio: funciones puras, sin pantalla.
// Las horas se manejan en minutos desde las 00:00 (8:30 = 510).

const LIMITES = {
  normalMax: 14 * 60,   // más que esto se considera un error de carga
  extraMax: 12 * 60,
  valorMin: 100,
  valorMax: 100000,
};
const RECARGOS = [50, 100];

// Si el egreso es menor que el ingreso, se entiende que terminó al día siguiente.
function minutosNormales(dia) {
  return (dia.egreso - dia.ingreso + 1440) % 1440;
}

const redondear = (n) => Math.round(n * 100) / 100;

// Un día se puede calcular de tres maneras:
//  1. valor + recargo:  se calcula el sueldo.
//  2. pagado + valor:   se deduce qué porcentaje se pagó por las extras.
//  3. pagado + recargo: se deduce el valor de la hora (sin extras, alcanza con lo pagado).
const tiene = (dia, campo) => dia[campo] !== undefined;
const esPagado = (dia) => tiene(dia, 'pagado');

function desglose(dia) {
  const horas = minutosNormales(dia) / 60;
  const horasExtra = dia.extra / 60;
  const factor = 1 + dia.recargo / 100;
  if (esPagado(dia) && tiene(dia, 'valor')) {
    const normales = redondear(horas * dia.valor);
    const extras = redondear(dia.pagado - normales);
    const valorExtra = extras / horasExtra;
    return { total: dia.pagado, normales, extras, valor: dia.valor, valorExtra: redondear(valorExtra), porcentaje: Math.round((valorExtra / dia.valor - 1) * 1000) / 10 };
  }
  const valor = esPagado(dia) ? dia.pagado / (horas + horasExtra * factor) : dia.valor;
  const total = esPagado(dia) ? dia.pagado : redondear((horas + horasExtra * factor) * valor);
  const extras = redondear(horasExtra * valor * factor);
  return { total, normales: redondear(total - extras), extras, valor: redondear(valor), valorExtra: redondear(valor * factor), porcentaje: dia.recargo };
}
const totalDia = (dia) => desglose(dia).total;

// Devuelve el mensaje de error, o '' si el día está bien.
function validarDia(dia) {
  const minuto = (n) => Number.isInteger(n) && n >= 0 && n < 1440;
  if (!minuto(dia.ingreso)) return 'Falta la hora de ingreso.';
  if (!minuto(dia.egreso)) return 'Falta la hora de egreso.';
  if (dia.ingreso === dia.egreso) return 'El ingreso y el egreso son iguales.';
  if (minutosNormales(dia) > LIMITES.normalMax) return 'Son más de 14 horas seguidas. Revisá el ingreso y el egreso.';
  if (!esPagado(dia) && !dia.valor) return 'Falta el valor de la hora, o cuánto te pagaron.';
  if (!Number.isInteger(dia.extra) || dia.extra < 0) return 'Falta cuánto tiempo extra hiciste.';
  if (dia.extra > LIMITES.extraMax) return 'Las extras no pueden superar las 12 horas.';
  const deducePorcentaje = esPagado(dia) && tiene(dia, 'valor');
  if (dia.extra > 0 && !deducePorcentaje && !RECARGOS.includes(dia.recargo)) return 'Elegí si las extras se pagan 50% más o 100%.';
  if (dia.extra === 0 && dia.recargo !== 0) return 'Falta cuánto tiempo extra hiciste.';
  if (esPagado(dia)) {
    if (!Number.isInteger(dia.pagado) || dia.pagado <= 0) return 'Revisá cuánto te pagaron.';
    if (deducePorcentaje && dia.extra === 0) return 'Falta cuánto tiempo extra hiciste.';
    const porHora = dia.pagado / ((minutosNormales(dia) + dia.extra) / 60);
    if (porHora < LIMITES.valorMin || porHora > LIMITES.valorMax) return `Revisá lo que te pagaron: daría $${Math.round(porHora).toLocaleString('es-AR')} por hora.`;
    if (!deducePorcentaje) return '';
  }
  if (!Number.isInteger(dia.valor) || dia.valor <= 0) return 'Falta el valor de la hora.';
  if (dia.valor < LIMITES.valorMin || dia.valor > LIMITES.valorMax) return 'Revisá el valor de la hora: tiene que estar entre $100 y $100.000.';
  return '';
}
