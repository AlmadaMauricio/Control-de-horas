const $ = (id) => document.getElementById(id);
const CLAVE = 'registro-horas';
const PASO_MINUTOS = 5;      // las horas se eligen de 5 en 5 minutos
const DIAS_ENTRE_COPIAS = 7;

/* ---------- Guardado en el celular ---------- */
// datos = { dias: { 'AAAA-MM-DD': {ingreso, egreso, extra} }, ultimaCopia, primerCambio }
// primerCambio: cuándo se hizo el primer cambio que todavía no está en una copia.
let datos = cargar();

function cargar() {
  const vacio = { dias: {}, ultimaCopia: null, primerCambio: null };
  let texto = null;
  try {
    texto = localStorage.getItem(CLAVE);
    return texto ? { ...vacio, ...JSON.parse(texto) } : vacio;
  } catch {
    // Si los datos están dañados se apartan en vez de pisarlos.
    try { if (texto) localStorage.setItem(CLAVE + '-danado', texto); } catch { /* sin acceso */ }
    return vacio;
  }
}
// Guarda y actualiza la pantalla. Si falla, deja todo como estaba.
function guardar(nuevos) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevos));
  } catch {
    avisar('No se pudo guardar en este celular.');
    return false;
  }
  datos = nuevos;
  pintar();
  return true;
}
const guardarDias = (dias) => guardar({ ...datos, dias, primerCambio: datos.primerCambio || Date.now() });

/* ---------- Ayudas ---------- */
const horas = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);
const fechaLarga = (f) => mayuscula(aFecha(f).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''));
const hoy = () => aTexto(new Date());
function crear(etiqueta, clase, texto = '') {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  e.textContent = texto;
  return e;
}
function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').classList.add('visible');
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => $('aviso').classList.remove('visible'), 3000);
}
function preguntar(texto, boton) {
  $('pregunta-texto').textContent = texto;
  $('pregunta-si').textContent = boton;
  $('pregunta').returnValue = 'no';
  $('pregunta').showModal();
  return new Promise((ok) => $('pregunta').addEventListener('close', () => ok($('pregunta').returnValue === 'si'), { once: true }));
}

/* ---------- Calendario ---------- */
let mes = hoy().slice(0, 7);

function pintar() {
  $('mes-texto').textContent = mayuscula(aFecha(mes + '-01').toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }).replace(' de ', ' '));
  $('calendario').replaceChildren(...semanasDelMes(mes).map(pintarSemana));
  const delMes = Object.keys(datos.dias).filter((f) => f.startsWith(mes));
  $('total-mes').replaceChildren(...pintarTotales(sumar(datos.dias, delMes)));
  pintarCopia();
}
function pintarSemana(fechas) {
  const caja = crear('section', 'semana');
  const fila = crear('div', 'fila');
  fila.append(...fechas.map(pintarDia));
  caja.append(fila);
  if (fechas.some((f) => datos.dias[f])) caja.append(...pintarTotales(sumar(datos.dias, fechas)));
  return caja;
}
function pintarDia(f) {
  const dia = datos.dias[f];
  const b = crear('button', 'dia', Number(f.slice(8)));
  b.type = 'button';
  b.classList.toggle('finde', esFinde(f));
  b.classList.toggle('cargado', !!dia);
  b.classList.toggle('hoy', f === hoy());
  b.classList.toggle('otro-mes', !f.startsWith(mes));
  if (dia) b.append(crear('small', '', horas(minutosTotales(dia))));
  b.setAttribute('aria-label', fechaLarga(f) + (dia ? ', cargado' : ', sin cargar'));
  b.addEventListener('click', () => abrirDia(f));
  return b;
}
function pintarTotales(t) {
  return [['Lun a vie', t.semana, 'total'], ['Sáb y dom', t.finde, 'total finde']].map(([texto, parte, clase]) => {
    const fila = crear('div', clase);
    const dato = (nombre, min) => { const s = crear('span', '', nombre + ' '); s.append(crear('b', '', horas(min))); return s; };
    fila.append(crear('strong', '', texto), dato('Extras', parte.extras), dato('Comunes', parte.comunes));
    return fila;
  });
}
$('mes-anterior').addEventListener('click', () => { mes = moverMes(mes, -1); pintar(); });
$('mes-siguiente').addEventListener('click', () => { mes = moverMes(mes, 1); pintar(); });

/* ---------- Carga de un día ---------- */
let fecha = null;

function llenar(id, hasta, paso, guion) {
  if (guion) $(id).add(new Option('--', ''));
  for (let n = 0; n <= hasta; n += paso) $(id).add(new Option(guion ? String(n).padStart(2, '0') : n, n));
}
for (const c of ['ingreso', 'egreso']) {
  llenar(c + '-h', 23, 1, true);
  llenar(c + '-m', 59, PASO_MINUTOS, true);
  // Al elegir la hora, los minutos arrancan en 00. Al quitarla, se vacían.
  $(c + '-h').addEventListener('input', () => {
    if ($(c + '-h').value === '') $(c + '-m').value = '';
    else if ($(c + '-m').value === '') $(c + '-m').value = 0;
  });
}
llenar('extra-h', 14, 1);
llenar('extra-m', 59, PASO_MINUTOS);

function leerHora(c) {
  const h = $(c + '-h').value, m = $(c + '-m').value;
  return h === '' || m === '' ? null : Number(h) * 60 + Number(m);
}
function ponerHora(c, min) {
  $(c + '-h').value = min === null ? '' : Math.floor(min / 60);
  $(c + '-m').value = min === null ? '' : min % 60;
}
const leerFormulario = () => ({ ingreso: leerHora('ingreso'), egreso: leerHora('egreso'), extra: Number($('extra-h').value) * 60 + Number($('extra-m').value) });

function abrirDia(f) {
  fecha = f;
  const dia = datos.dias[f] || { ingreso: null, egreso: null, extra: 0 };
  $('editor-fecha').textContent = fechaLarga(f);
  ponerHora('ingreso', dia.ingreso);
  ponerHora('egreso', dia.egreso);
  $('extra-h').value = Math.floor(dia.extra / 60);
  $('extra-m').value = dia.extra % 60;
  $('borrar').hidden = !datos.dias[f];
  mostrarCuenta();
  $('editor').showModal();
}
function mostrarCuenta() {
  const dia = leerFormulario();
  const conHorario = !validarDia({ ...dia, extra: 0 });
  $('trabajaste').textContent = conHorario
    ? `Trabajaste ${horas(minutosTotales(dia))} horas en total` + (dia.egreso < dia.ingreso ? ', hasta el día siguiente' : '')
    : '';
  // Las extras de más se avisan en el momento; lo que falta, recién al guardar.
  const error = conHorario ? validarDia(dia) : '';
  $('mensaje').classList.toggle('error', !!error);
  $('mensaje').textContent = error || (conHorario ? `Comunes ${horas(minutosComunes(dia))} + Extras ${horas(dia.extra)}` : '');
}
$('formulario').addEventListener('input', mostrarCuenta);
$('formulario').addEventListener('submit', (e) => {
  e.preventDefault();
  const dia = leerFormulario();
  const error = validarDia(dia);
  if (error) {
    $('mensaje').textContent = error;
    $('mensaje').classList.add('error');
    return;
  }
  if (guardarDias({ ...datos.dias, [fecha]: dia })) { $('editor').close(); avisar('Guardado'); }
});
$('cancelar').addEventListener('click', () => $('editor').close());
$('borrar').addEventListener('click', async () => {
  if (!(await preguntar(`¿Borrar lo cargado el ${fechaLarga(fecha).toLowerCase()}?`, 'Borrar'))) return;
  const { [fecha]: _, ...resto } = datos.dias;
  if (guardarDias(resto)) { $('editor').close(); avisar('Día borrado'); }
});

/* ---------- Excel del mes ---------- */
$('descargar-excel').addEventListener('click', () => {
  if (!Object.keys(datos.dias).some((f) => f.startsWith(mes))) { avisar('No hay días cargados en este mes.'); return; }
  bajar(excelDelMes(datos.dias, mes, $('mes-texto').textContent), `horas-${mes}.xlsx`);
  avisar('Excel descargado');
});

/* ---------- Copia de seguridad ---------- */
function pintarCopia() {
  const dias = datos.primerCambio ? Math.floor((Date.now() - datos.primerCambio) / 86400000) : 0;
  $('recordatorio').hidden = dias < DIAS_ENTRE_COPIAS;
  $('recordatorio').textContent = `Hace ${dias} días que no guardás una copia. Tocá acá.`;
  $('ultima-copia').firstChild.textContent = datos.ultimaCopia
    ? 'Última copia: ' + fechaLarga(aTexto(new Date(datos.ultimaCopia))).toLowerCase() + (datos.primerCambio ? '. Hay cambios nuevos sin copiar.' : '.')
    : 'Todavía no hiciste ninguna copia.';
}
function archivoCopia() {
  const texto = JSON.stringify({ app: 'registro-horas', version: 1, fecha: hoy(), dias: datos.dias }, null, 1);
  // Es .txt porque Chrome en Android no permite compartir archivos .json.
  return new File([texto], `copia-horas-${hoy()}.txt`, { type: 'text/plain' });
}
const copiaHecha = () => guardar({ ...datos, ultimaCopia: Date.now(), primerCambio: null });
const hayDatos = () => Object.keys(datos.dias).length > 0 || (avisar('Todavía no hay días para copiar.'), false);
function bajar(archivo, nombre) {
  const a = crear('a');
  a.href = URL.createObjectURL(archivo);
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function descargar() {
  const archivo = archivoCopia();
  bajar(archivo, archivo.name);
  copiaHecha();
  avisar('Copia descargada');
}
$('descargar-copia').addEventListener('click', () => { if (hayDatos()) descargar(); });
$('enviar-copia').addEventListener('click', async () => {
  if (!hayDatos()) return;
  const files = [archivoCopia()];
  if (!navigator.canShare?.({ files })) return descargar();
  try {
    await navigator.share({ files });
    copiaHecha();
  } catch (e) {
    if (e.name !== 'AbortError') descargar(); // si canceló, no se cuenta como copia
  }
});
$('restaurar').addEventListener('change', async () => {
  const archivo = $('restaurar').files[0];
  $('restaurar').value = '';
  if (!archivo) return;
  let dias;
  try { dias = leerCopia(await archivo.text()); } catch { avisar('Ese archivo no es una copia válida.'); return; }
  const n = Object.keys(dias).length, actual = Object.keys(datos.dias).length;
  if (!(await preguntar(`La copia tiene ${n} días cargados y ahora hay ${actual}. ¿Reemplazar lo actual por la copia?`, 'Reemplazar'))) return;
  if (guardar({ dias, ultimaCopia: Date.now(), primerCambio: null })) avisar('Datos recuperados');
});
$('recordatorio').addEventListener('click', () => { $('copia').open = true; $('copia').scrollIntoView(); });

/* ---------- Inicio ---------- */
// Si quedó abierta desde otro día, al volver se actualiza el calendario.
let abiertaEl = hoy();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || abiertaEl === hoy()) return;
  abiertaEl = hoy();
  mes = hoy().slice(0, 7);
  pintar();
});
// Si está abierta en dos pestañas, se mantienen iguales.
addEventListener('storage', (e) => { if (e.key === CLAVE) { datos = cargar(); pintar(); } });

pintar();
navigator.storage?.persist?.(); // pide que Android no borre los datos por falta de espacio
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); // para usarla sin internet
