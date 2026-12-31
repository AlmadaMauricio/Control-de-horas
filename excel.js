// Arma un archivo .xlsx con el mes elegido, sin librerías.
// Un .xlsx es un .zip con archivos XML adentro.

/* ---------- Planilla ---------- */
// Estilos: posición en <cellXfs> de estilosXml.
const E = { titulo: 1, cabecera: 2, texto: 3, fecha: 4, hora: 5, textoSemana: 6, horaSemana: 7, textoFinde: 8, horaFinde: 9 };

function excelDelMes(dias, mes, titulo) {
  const NOMBRES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const numeroDeFecha = (f) => { const [a, m, d] = f.split('-').map(Number); return Date.UTC(a, m - 1, d) / 86400000 + 25569; };
  const hora = (min, estilo = E.hora) => ({ v: min === null ? '' : min / 1440, s: estilo });
  const totales = (t) => [['Lunes a viernes', t.semana, E.textoSemana, E.horaSemana], ['Sábado y domingo', t.finde, E.textoFinde, E.horaFinde]]
    .map(([nombre, parte, texto, num]) => [{ v: nombre, s: texto }, { v: '', s: texto }, { v: '', s: texto }, { v: '', s: texto }, hora(parte.extras, num), hora(parte.comunes, num)]);
  const cabecera = (textos) => textos.map((v) => ({ v, s: E.cabecera }));

  const filas = [[{ v: titulo, s: E.titulo }], [], cabecera(['Día', 'Fecha', 'Ingreso', 'Egreso', 'Extras', 'Comunes'])];
  for (const semana of semanasDelMes(mes)) {
    for (const f of semana) {
      const d = dias[f];
      filas.push([
        { v: NOMBRES[aFecha(f).getDay()], s: E.texto }, { v: numeroDeFecha(f), s: E.fecha },
        hora(d ? d.ingreso : null), hora(d ? d.egreso : null), hora(d && d.extra ? d.extra : null), hora(d && d.ingreso !== null ? minutosComunes(d) : null),
      ]);
    }
    filas.push(...totales(sumar(dias, semana)), []);
  }
  filas.push(cabecera(['Total del mes', '', '', '', 'Extras', 'Comunes']), ...totales(sumar(dias, Object.keys(dias).filter((f) => f.startsWith(mes)))));
  return comprimir({
    '[Content_Types].xml': XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels': XML + `<Relationships xmlns="${PAQUETE}"><Relationship Id="rId1" Type="${OFICINA}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': XML + `<workbook xmlns="${HOJA}" xmlns:r="${OFICINA}"><sheets><sheet name="${titulo}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': XML + `<Relationships xmlns="${PAQUETE}"><Relationship Id="rId1" Type="${OFICINA}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${OFICINA}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': estilosXml(),
    'xl/worksheets/sheet1.xml': hojaXml(filas),
  });
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const HOJA = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const PAQUETE = 'http://schemas.openxmlformats.org/package/2006/relationships';
const OFICINA = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function hojaXml(filas) {
  const celda = ({ v, s }, col, fila) => {
    const ref = 'ABCDEF'[col] + fila;
    if (v === '') return `<c r="${ref}" s="${s}"/>`;
    return typeof v === 'number' ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t>${v}</t></is></c>`;
  };
  const cuerpo = filas.map((f, i) => `<row r="${i + 1}" ht="${i ? 20 : 28}" customHeight="1">${f.map((c, j) => celda(c, j, i + 1)).join('')}</row>`).join('');
  return XML + `<worksheet xmlns="${HOJA}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="20" customWidth="1"/><col min="2" max="6" width="13" customWidth="1"/></cols><sheetData>${cuerpo}</sheetData><pageSetup paperSize="9" fitToWidth="1" fitToHeight="1"/></worksheet>`;
}

function estilosXml() {
  const fuente = (extra, tam = 11) => `<font>${extra}<sz val="${tam}"/>`;
  const color = (c) => `<color rgb="FF${c}"/><name val="Arial"/></font>`;
  const fondo = (c) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/></patternFill></fill>`;
  const xf = (fmt, font, fill, borde, centro) => `<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="${borde}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"${centro ? ' horizontal="center"' : ''}/></xf>`;
  return XML + `<styleSheet xmlns="${HOJA}"><numFmts count="2"><numFmt numFmtId="164" formatCode="[h]:mm"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>`
    + `<fonts count="4">${fuente('') + color('142B29')}${fuente('<b/>', 16) + color('1F5C57')}${fuente('<b/>') + color('FFFFFF')}${fuente('<b/>') + color('142B29')}</fonts>`
    + `<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fondo('1F5C57')}${fondo('DCECEA')}${fondo('FBE3B0')}</fills>`
    + '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFDDE5E3"/></bottom><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + `<cellXfs count="10">${[xf(0, 0, 0, 0), xf(0, 1, 0, 0), xf(0, 2, 2, 0, true), xf(0, 0, 0, 1), xf(165, 0, 0, 1, true), xf(164, 0, 0, 1, true), xf(0, 3, 3, 0), xf(164, 3, 3, 0, true), xf(0, 3, 4, 0), xf(164, 3, 4, 0, true)].join('')}</cellXfs>`
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
}

/* ---------- Zip sin compresión ---------- */
function crc32(bytes) {
  let crc = ~0;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}
function comprimir(archivos) {
  const partes = [], indice = [];
  let posicion = 0, largoIndice = 0;
  // Escribe números de 2 o 4 bytes: [[valor, bytes], ...]
  const bloque = (campos) => {
    const v = new DataView(new ArrayBuffer(campos.reduce((t, [, n]) => t + n, 0)));
    let i = 0;
    for (const [valor, n] of campos) { n === 2 ? v.setUint16(i, valor, true) : v.setUint32(i, valor, true); i += n; }
    return new Uint8Array(v.buffer);
  };
  for (const [ruta, texto] of Object.entries(archivos)) {
    const nombre = new TextEncoder().encode(ruta), datos = new TextEncoder().encode(texto);
    const comun = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [0x21, 2], [crc32(datos), 4], [datos.length, 4], [datos.length, 4], [nombre.length, 2], [0, 2]];
    const local = bloque([[0x04034b50, 4], ...comun]);
    const central = bloque([[0x02014b50, 4], [20, 2], ...comun, [0, 2], [0, 2], [0, 2], [0, 4], [posicion, 4]]);
    partes.push(local, nombre, datos);
    indice.push(central, nombre);
    posicion += local.length + nombre.length + datos.length;
    largoIndice += central.length + nombre.length;
  }
  const n = Object.keys(archivos).length;
  const fin = bloque([[0x06054b50, 4], [0, 2], [0, 2], [n, 2], [n, 2], [largoIndice, 4], [posicion, 4], [0, 2]]);
  return new Blob([...partes, ...indice, fin], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
