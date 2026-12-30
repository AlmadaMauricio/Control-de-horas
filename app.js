const $ = (id) => document.getElementById(id);
const PASO_MINUTOS = 5; // las horas se eligen de 5 en 5 minutos

/* ---------- Formato ---------- */
const pesos = (n) => '$ ' + n.toLocaleString('es-AR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const porciento = (n) => n.toLocaleString('es-AR') + '%';
const duracion = (min) => `${Math.floor(min / 60)} h` + (min % 60 ? ` ${min % 60} min` : '');
function crear(etiqueta, texto) { const e = document.createElement(etiqueta); e.textContent = texto; return e; }

/* ---------- Campos ---------- */
function llenar(id, hasta, paso, guion) {
  const s = $(id);
  if (guion) s.add(new Option('--', ''));
  for (let n = 0; n <= hasta; n += paso) s.add(new Option(guion ? String(n).padStart(2, '0') : n, n));
}
for (const c of ['ingreso', 'egreso']) {
  llenar(c + '-h', 23, 1, true);
  llenar(c + '-m', 59, PASO_MINUTOS, true);
  // Al elegir la hora, los minutos arrancan en 00.
  $(c + '-h').addEventListener('input', () => { if ($(c + '-h').value !== '' && $(c + '-m').value === '') $(c + '-m').value = 0; });
}
llenar('extra-h', 12, 1);
llenar('extra-m', 59, PASO_MINUTOS);

function leerHora(c) {
  const h = $(c + '-h').value, m = $(c + '-m').value;
  return h === '' || m === '' ? null : Number(h) * 60 + Number(m);
}
const leerImporte = (id) => Number($(id).value.replace(/\D/g, ''));
for (const id of ['valor', 'pagado']) {
  $(id).addEventListener('beforeinput', (e) => { if (e.data && /\D/.test(e.data) && !e.isComposing) e.preventDefault(); });
  $(id).addEventListener('input', () => { const n = leerImporte(id); $(id).value = n ? n.toLocaleString('es-AR') : ''; });
}

/* ---------- Cálculo ---------- */
// Si ya puso cuánto le pagaron y el valor de la hora, el porcentaje no se pregunta: se deduce.
const deduce = () => $('hizo-extras').checked && leerImporte('pagado') > 0 && leerImporte('valor') > 0;

function leerFormulario() {
  const conExtras = $('hizo-extras').checked;
  const pagado = leerImporte('pagado');
  const tiempo = Number($('extra-h').value) * 60 + Number($('extra-m').value);
  const dia = {
    ingreso: leerHora('ingreso'),
    egreso: leerHora('egreso'),
    extra: conExtras ? tiempo || -1 : 0,
    recargo: conExtras && !deduce() ? Number(document.querySelector('[name=recargo]:checked')?.value || 0) : 0,
  };
  if (pagado) dia.pagado = pagado;
  if (!pagado || deduce()) dia.valor = leerImporte('valor');
  return dia;
}

function calcular() {
  const conExtras = $('hizo-extras').checked, pagado = leerImporte('pagado') > 0;
  $('bloque-extras').hidden = !conExtras;
  $('campo-recargo').hidden = !conExtras || deduce();

  const dia = leerFormulario();
  let filas = [], nota = validarDia(dia); // si falta algo, dice qué
  if (!nota) [filas, nota] = resultado(dia);
  else if (pagado && dia.extra > 0 && !dia.recargo) {
    // Falta elegir el porcentaje: se muestran las dos posibilidades.
    const casos = RECARGOS.map((recargo) => ({ ...dia, recargo }));
    if (casos.every((c) => !validarDia(c))) {
      filas = casos.map((c) => { const d = desglose(c); return [`Si son al ${c.recargo}%`, `${pesos(d.valor)} normal\n${pesos(d.valorExtra)} extra`]; });
      nota = 'Elegí cuál corresponde, o poné el valor de la hora para saber el porcentaje.';
    }
  }
  $('cuenta').replaceChildren(...filas.map(([t, n, clase]) => {
    const div = document.createElement('div');
    if (clase) div.className = clase;
    div.append(crear('dt', t), crear('dd', n));
    return div;
  }));
  $('cuenta').hidden = !filas.length;
  $('nota').textContent = nota;
  $('nota').hidden = !nota;
}

// Devuelve las filas del resultado y una aclaración, si hace falta.
function resultado(dia) {
  const d = desglose(dia);
  let nota = dia.egreso < dia.ingreso ? 'El egreso es al día siguiente.' : '';
  const filas = [[`Horas normales: ${duracion(minutosNormales(dia))}`, pesos(d.normales)]];
  if (dia.extra) filas.push([`Horas extras: ${duracion(dia.extra)}` + (esPagado(dia) ? '' : ` al ${d.porcentaje}%`), pesos(d.extras)]);
  if (!esPagado(dia)) return [[...filas, ['Sueldo del día', pesos(d.total), 'fuerte']], nota];
  if (!dia.extra) {
    // Si además puso el valor de la hora, compara lo que correspondía con lo que le pagaron.
    const valor = leerImporte('valor');
    const dif = valor ? redondear(dia.pagado - minutosNormales(dia) / 60 * valor) : 0;
    if (dif) nota = `Con la hora a ${pesos(valor)} correspondían ${pesos(redondear(dia.pagado - dif))}: te pagaron ${pesos(Math.abs(dif))} ${dif < 0 ? 'menos' : 'más'}.`;
    return [[...filas, ['Cada hora normal', pesos(d.valor), 'fuerte']], nota];
  }
  if (d.extras <= 0) return [[filas[0], ['Me pagaron', pesos(d.total), 'fuerte']], `Con ese valor de la hora, las extras no quedan pagadas${d.extras < 0 ? ` y faltan ${pesos(-d.extras)} de las normales` : ''}. Revisá los importes.`];
  filas.push(['Cada hora normal', pesos(d.valor)], ['Cada hora extra', pesos(d.valorExtra)]);
  filas.push(['Pago de las extras', d.porcentaje < 0 ? `${porciento(-d.porcentaje)} menos` : `${porciento(d.porcentaje)} más`, 'fuerte']);
  if (!RECARGOS.some((r) => Math.abs(r - d.porcentaje) <= 1)) nota = 'No coincide con el 50% ni con el 100%. Revisá el valor de la hora y lo que te pagaron.';
  return [filas, nota];
}

const formulario = $('formulario');
formulario.addEventListener('input', calcular);
formulario.addEventListener('submit', (e) => e.preventDefault());
formulario.addEventListener('reset', () => setTimeout(() => { calcular(); scrollTo(0, 0); }));
formulario.reset();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); // para usarla sin internet
