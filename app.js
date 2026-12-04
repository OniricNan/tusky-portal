/* Tusky · Portal de tutores
   Aplicación de una sola página. Los datos viven en Supabase; la seguridad
   (quién ve qué) la controla la base de datos con sus reglas (ver supabase/esquema.sql). */
(() => {
'use strict';

const C = window.TUSKY_CONFIG;
const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
const app = document.getElementById('app');

/* ------------------------------------------------------------------ utilidades */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const fmtD = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const hoy = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return fmtD(d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return fmtD(d); };
const wd = s => (parseD(s).getDay() + 6) % 7;            // 0 = lunes
const lunes = s => addDays(s, -wd(s));
const hhmm = t => String(t || '').slice(0, 5);
const fechaLarga = s => parseD(s).toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });
const fechaCorta = s => parseD(s).toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' });
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DIAS_L = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const CALIF = ['', 'Le costó', 'Más o menos', '¡Bien!'];
const ZONAS = ['', 'Zona 1 (Zona Sur)', 'Zona 2 (resto de la ciudad)', 'Fuera de La Paz (virtual)'];
const PAGOS = ['', 'Sesiones sueltas', 'Pago semanal', 'Pago en 2 cuotas', 'Pago por adelantado', 'Tarifa adopción o rescate'];
const TIPOS_CONTACTO = ['Veterinario', 'Especialista veterinario', 'Fisioterapeuta', 'Nutricionista', 'Paseador', 'Peluquería', 'Guardería o albergue', 'Otro'];
const CAT = {
  clinico: ['Visita al veterinario', 'Vacuna o desparasitación', 'Medicación', 'Síntoma o malestar', 'Análisis o estudio', 'Otro'],
  conductual: ['Reacción o susto', 'Avance', 'Cambio en casa', 'Mordida o intento', 'Otro']
};
const tipoAuto = t => /paseo|salida/i.test(t) ? 'paseo' : /juego|exploraci/i.test(t) ? 'juego' : /práctica|ejercicio|entrena/i.test(t) ? 'entrenamiento' : /descanso|siesta|relaj|masaje/i.test(t) ? 'descanso' : /desayuno|cena|comida|kong/i.test(t) ? 'comida' : '';
const PLANTILLAS = {
  'Reactividad': [['06:30', 'Paseo de olfateo', '15 min', 'Déjalo olfatear todo lo que quiera. Es para calmarlo, no para cansarlo.'], ['07:30', 'Desayuno en la alfombra olfativa', 'Media ración', 'Esconde el alimento entre los pliegues.'], ['12:30', 'Descanso en su manta', '10 min', 'Premia cada vez que se eche solo.'], ['17:00', 'Paseo con distancia', '20 min', 'Si ves otro perro, para a distancia, deja que mire y premia.'], ['21:00', 'Masaje y relajación', '10 min', 'Movimientos lentos. Si se aleja, él decide.']],
  'Cachorro': [['07:00', 'Salida para hacer sus necesidades', '10 min', 'Premia en el momento en que termina.'], ['07:30', 'Desayuno', '', 'En su lugar, sin apuro.'], ['10:00', 'Juego y exploración', '15 min', 'Sesiones cortas; termina antes de que se canse.'], ['13:00', 'Siesta en su lugar', '1 h', 'Los cachorros necesitan dormir mucho.'], ['16:00', 'Salida y socialización suave', '20 min', 'Deja que observe de lejos lo nuevo.'], ['19:30', 'Cena', '', ''], ['22:00', 'Última salida', '10 min', '']],
  'Ansiedad por separación': [['07:00', 'Paseo de olfateo', '20 min', 'Un paseo tranquilo antes de quedarse solo.'], ['08:00', 'Desayuno en Kong', '', 'Déjalo con el Kong al salir.'], ['09:00', 'Práctica de salidas cortas', '5 min', 'Sal y vuelve antes de que se inquiete. Sin despedidas largas.'], ['14:00', 'Descanso en su manta', '15 min', ''], ['18:00', 'Paseo', '30 min', ''], ['21:00', 'Relajación', '10 min', '']]
};

const ICO = {
  hoy: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  prog: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-6M12 20V6M19 20v-10"/></svg>',
  hist: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 11h6M9 15h4"/></svg>',
  paw: '<svg class="paw" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="6" cy="9.5" rx="2.2" ry="2.8"/><ellipse cx="10" cy="5.5" rx="2.2" ry="2.9"/><ellipse cx="14.5" cy="5.5" rx="2.2" ry="2.9"/><ellipse cx="18.5" cy="9.5" rx="2.2" ry="2.8"/><path d="M12.2 11c-3.4 0-6.4 4.3-6.4 6.9 0 2 1.6 2.6 3.1 2.6 1.4 0 2.1-.7 3.3-.7s1.9.7 3.3.7c1.5 0 3.1-.6 3.1-2.6 0-2.6-3-6.9-6.4-6.9z"/></svg>',
  check: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="stroke-width:3"><path d="M5 12l5 5 9-10"/></svg>',
  x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  flame: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px"><path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 3s1-4 1-7z"/></svg>'
};

let toastT;
function toast(msg, err) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.toggle('err', !!err); t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200);
}
function fallo(error, txt) {
  console.error(error);
  const m = String(error?.message || '');
  let msg = txt || 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.';
  if (/Invalid login credentials/i.test(m)) msg = 'El correo o la contraseña no coinciden.';
  else if (/already registered|already been registered/i.test(m)) msg = 'Ese correo ya tiene una cuenta. Entra con tu contraseña.';
  else if (/Password should be/i.test(m)) msg = 'La contraseña debe tener al menos 6 caracteres.';
  else if (/Email not confirmed/i.test(m)) msg = 'Primero confirma tu correo con el enlace que te enviamos.';
  else if (/código|cuenta|sesión/i.test(m)) msg = m;
  toast(msg, true);
}
const waLink = (tel, texto) => {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.length === 8) d = '591' + d;
  if (d.length < 8) return '';
  return 'https://wa.me/' + d + (texto ? '?text=' + encodeURIComponent(texto) : '');
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now());
const addMonths = (s, n) => { const d = parseD(s); d.setMonth(d.getMonth() + n); return fmtD(d); };
const primeroMes = s => s.slice(0, 8) + '01';
const mesCorto = s => parseD(s).toLocaleDateString('es-BO', { month: 'short' }).replace('.', '');

/* Razas más vistas en Bolivia y la región (no hay censo oficial), más opciones abiertas. */
const RAZAS = ['Mestizo', "Ch'api", 'Cruza de dos razas', 'Otro', 'Akita', 'American bully', 'Basset hound', 'Beagle', 'Bichón frisé', 'Border collie', 'Boxer', 'Bull terrier', 'Bulldog francés', 'Bulldog inglés', 'Caniche (Poodle)', 'Cocker spaniel', 'Chihuahua', 'Chow chow', 'Dálmata', 'Dóberman', 'Dogo argentino', 'Gran danés', 'Golden retriever', 'Husky siberiano', 'Jack Russell terrier', 'Labrador retriever', 'Lhasa apso', 'Malamute de Alaska', 'Maltés', 'Pastor alemán', 'Pastor australiano', 'Pastor belga malinois', 'Pastor de Shetland', 'Pekinés', 'Perro sin pelo del Perú', 'Pinscher miniatura', 'Pitbull', 'Pomerania', 'Pug', 'Rottweiler', 'Salchicha (Dachshund)', 'San Bernardo', 'Samoyedo', 'Schnauzer', 'Shar pei', 'Shih tzu', 'Weimaraner', 'Yorkshire terrier'];
const datalistRazas = () => `<datalist id="razas">${RAZAS.map(r => `<option value="${esc(r)}">`).join('')}</datalist>`;

const TIPOS_MOMENTO = [['', 'Sin tipo'], ['paseo', 'Paseo'], ['juego', 'Juego'], ['entrenamiento', 'Entrenamiento'], ['descanso', 'Descanso'], ['comida', 'Comida'], ['otro', 'Otro']];
const COLOR_DIA = { sueno: '#C9D6C3', paseo: '#E2C49C', juego: '#E89A85', entrenamiento: '#B8875A', despierto: '#567B63' };
const NOMBRE_DIA = { sueno: 'Sueño', paseo: 'Paseo', juego: 'Juego', entrenamiento: 'Entrenamiento', despierto: 'Despierto, tranquilo' };
const TIPO_TARJETA = { lectura: 'Lectura corporal', raza: 'Dato de raza', seguir: 'Para seguir', dato: 'Dato útil' };
const REACCIONES = ['Visto', '¡Bien hecho!', '¡Qué avance!', 'Hablemos de esto'];

/* Minutos a partir de textos como "15 min", "1 h", "1 h 30", "media hora". */
function minutos(txt) {
  const s = String(txt || '').toLowerCase().replace(',', '.');
  if (/media hora/.test(s)) return 30;
  const h = s.match(/(\d+(?:\.\d+)?)\s*(h|hora)/), m = s.match(/(\d+)\s*(m|min)/);
  let t = 0;
  if (h) t += parseFloat(h[1]) * 60;
  if (m) t += +m[1];
  if (!h && !m) { const n = s.match(/^\s*(\d+)\s*$/); if (n) t = +n[1]; }
  return Math.round(t);
}
const fmtMin = x => { const m = Math.round(x); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + pad(m % 60) : '') : m + ' min'; };

/* Edad en texto ("3 años", "8 meses") → etapa y horas de sueño sugeridas. */
function etapa(edad) {
  const s = String(edad || '').toLowerCase(), n = parseFloat(s.replace(',', '.'));
  let meses = isNaN(n) ? null : (/mes/.test(s) ? n : n * 12);
  if (meses === null) return { k: 'adulto', txt: 'perro adulto', min: 12, max: 14, sug: 13 };
  if (meses < 12) return { k: 'cachorro', txt: 'cachorro', min: 18, max: 20, sug: 18 };
  if (meses >= 84) return { k: 'senior', txt: 'perro mayor de 7 años', min: 14, max: 18, sug: 15 };
  return { k: 'adulto', txt: 'perro adulto', min: 12, max: 14, sug: 13 };
}

/* Cómo reparte su día, según la rutina (tipos) y las horas de sueño. */
function suDia(d, p) {
  const et = etapa(p.edad), sueno = +p.horas_sueno || et.sug;
  const act = { paseo: 0, juego: 0, entrenamiento: 0 };
  let clasificados = 0;
  d.rutina.forEach(r => { if (act[r.tipo] !== undefined) { act[r.tipo] += minutos(r.duracion); clasificados++; } });
  d.ejercicios.forEach(e => { act.entrenamiento += (+e.duracion_min || 10) * (e.dias || []).length / 7; });
  const activas = (act.paseo + act.juego + act.entrenamiento) / 60;
  const despierto = Math.max(0, 24 - sueno - activas);
  return { et, sueno, act, despierto, clasificados: clasificados + d.ejercicios.length };
}
function donut(partes, centro, sub) {
  const r = 70, C = 2 * Math.PI * r; let acc = 0;
  const total = partes.reduce((a, x) => a + x.h, 0) || 24;
  const arcos = partes.filter(x => x.h > 0).map(x => {
    const L = C * x.h / total;
    const c = `<circle cx="90" cy="90" r="70" fill="none" stroke="${x.c}" stroke-width="28" stroke-dasharray="${L.toFixed(2)} ${(C - L).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 90 90)"/>`;
    acc += L; return c;
  }).join('');
  return `<svg width="150" height="150" viewBox="0 0 180 180" role="img" aria-label="${esc(partes.map(x => x.n + ' ' + fmtMin(x.h * 60)).join(', '))}">${arcos}
    <text x="90" y="88" text-anchor="middle" fill="#F4EAD5" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="26">${esc(centro)}</text>
    <text x="90" y="110" text-anchor="middle" fill="#C9D6C3" font-family="Quicksand, sans-serif" font-weight="700" font-size="13">${esc(sub)}</text></svg>`;
}

/* Días con diario por semana (lunes → cantidad de días con algo hecho). */
function diasPorSemana(diario) {
  const m = new Map();
  diario.filter(x => x.hecho).forEach(x => { const k = lunes(x.fecha); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(x.fecha); });
  return k => m.get(k)?.size || 0;
}

/* Escalera de beneficios después del programa. */
function escalera(t, diario, cfg) {
  const niveles = (cfg?.niveles || []).slice().sort((a, b) => a.meses - b.meses);
  const base = [t.fin_programa, t.ultima_sesion].filter(Boolean).sort().pop();
  if (!base || t.estado !== 'seguimiento') return null;
  const inicio = addMonths(base, 1), dias = diasPorSemana(diario), hoyS = hoy();
  const nivelDe = (c, fallas) => { let L = -1; niveles.forEach((n, i) => { if (c >= n.meses && (!n.sin_fallas || !fallas)) L = i; }); return L; };
  let c = 0, fallas = 0, meses = [];
  for (let i = 0; i < 60; i++) {
    const a = addMonths(inicio, i), b = addMonths(inicio, i + 1);
    if (b > hoyS) { meses.push({ a, b, actual: true }); break; }
    const semanasMes = [];
    for (let w = lunes(a) < a ? addDays(lunes(a), 7) : lunes(a); addDays(w, 6) < b; w = addDays(w, 7)) semanasMes.push(w);
    const ok = semanasMes.length > 0 && semanasMes.every(w => dias(w) >= 5);
    if (ok) c++;
    else {
      fallas++;
      const L = nivelDe(c, 0);
      c = cfg?.falla === 'cero' || L <= 0 ? 0 : niveles[L - 1].meses;
    }
    meses.push({ a, b, ok });
  }
  const actual = meses[meses.length - 1];
  const semActual = [];
  if (actual?.actual) for (let w = lunes(actual.a) < actual.a ? addDays(lunes(actual.a), 7) : lunes(actual.a); addDays(w, 6) < actual.b; w = addDays(w, 7)) semActual.push({ w, ok: dias(w) >= 5, pasada: addDays(w, 6) < hoyS });
  return { inicio, esperando: hoyS < inicio, c, fallas, nivel: nivelDe(c, fallas), niveles, semActual, mesesCompletos: meses.filter(m => !m.actual) };
}

/* Refuerzo inmediato al registrar: mensajes cortos y variados. */
function mensajeRegistro(diasSemana, nombre, calif) {
  const falta = Math.max(0, 5 - diasSemana);
  const base = calif === 3 ? [`¡Qué bien le fue a ${nombre}!`, `${nombre} lo hizo muy bien.`, 'Ese “¡Bien!” cuenta mucho.']
    : calif === 1 ? ['Anotar lo difícil también es avanzar.', 'Gracias por registrarlo: así Nancy ve el panorama.', 'Los días difíciles enseñan mucho.']
    : ['Registrado.', 'Anotado. Cada registro suma.', `Un paso más con ${nombre}.`, 'Listo, guardado en su diario.'];
  const m = base[Math.floor(Math.random() * base.length)];
  if (falta === 0) return m + ' Semana cumplida.';
  return m + ` ${diasSemana} de 5 días esta semana.`;
}

/* ------------------------------------------------------------------ fotos */
async function achicar(file, max = 1400) {
  const bmp = await createImageBitmap(file);
  const r = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.82));
}
async function subirFoto(tutorId, file, max) {
  const blob = await achicar(file, max);
  const path = tutorId + '/' + uid() + '.jpg';
  const { error } = await sb.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}
const urlCache = new Map();
async function fotoUrl(path) {
  if (!path) return '';
  const c = urlCache.get(path);
  if (c && c.exp > Date.now()) return c.url;
  const { data } = await sb.storage.from('fotos').createSignedUrl(path, 3600);
  const url = data?.signedUrl || '';
  urlCache.set(path, { url, exp: Date.now() + 3500e3 });
  return url;
}
function hidratarFotos() {
  app.querySelectorAll('img[data-foto]').forEach(async img => {
    const u = await fotoUrl(img.dataset.foto);
    if (u) img.src = u; else img.remove();
  });
}
const fotoTag = (path, alt, cls) => path ? `<img data-foto="${esc(path)}" alt="${esc(alt || '')}" ${cls ? `class="${cls}"` : ''}>` : '';
const pubUrl = path => path ? sb.storage.from('publico').getPublicUrl(path).data.publicUrl : '';
async function subirPublica(carpeta, file, max) {
  const blob = await achicar(file, max || 900);
  const path = carpeta + '/' + uid() + '.jpg';
  const { error } = await sb.storage.from('publico').upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

/* ------------------------------------------------------------------ estado */
const S = {
  user: null, admin: false, recovery: false,
  tutor: null, perros: [], pi: 0, d: null, pub: null, bloqueado: false, tarjetas: [], retos: [],
  ui: { aedit: false, nueva: null, ver: null, vedit: false, eedit: false, retoAbierto: null,  dia: 0, open: null, rate: {}, htab: 'clinico', hform: false, hcat: '', hint: '', hdel: null, badge: 0, cod: null, sinCodigo: false, contactos: null, pendiente: '' },
  A: { tutores: [], tutor: null, perroId: null, d: null, draft: null, nuevo: null, del: false, preview: false, pag: null, seg: null, tarj: null, metrica: null }
};
const perro = () => S.perros[S.pi];

async function cargarDatosPerro(perroId, soloPublicado, desdeFecha) {
  const desde = desdeFecha && desdeFecha < addDays(hoy(), -84) ? desdeFecha : addDays(hoy(), -84);
  let inf = sb.from('informes').select('*').eq('perro_id', perroId);
  if (soloPublicado) inf = inf.eq('publicado', true);
  const [r, e, pl, n, d, h, i, g, rh] = await Promise.all([
    sb.from('rutina').select('*').eq('perro_id', perroId).order('hora'),
    sb.from('ejercicios').select('*').eq('perro_id', perroId).order('hora'),
    sb.from('planes').select('*').eq('perro_id', perroId).maybeSingle(),
    sb.from('notas').select('*').eq('perro_id', perroId).order('fecha', { ascending: false }).limit(20),
    sb.from('diario').select('*').eq('perro_id', perroId).gte('fecha', desde),
    sb.from('historial').select('*').eq('perro_id', perroId).order('fecha', { ascending: false }).order('creado', { ascending: false }),
    inf.maybeSingle(),
    sb.from('tarjetas_ganadas').select('*').eq('perro_id', perroId).order('creado'),
    sb.from('retos_hechos').select('*').eq('perro_id', perroId).order('periodo')
  ]);
  const err = [r, e, pl, n, d, h, i].find(x => x.error);
  if (err) console.error(err.error);
  return { rutina: r.data || [], ejercicios: e.data || [], plan: pl.data, notas: n.data || [], diario: d.data || [], historial: h.data || [], informe: i.data, ganadas: g.data || [], hechos: rh.data || [] };
}

async function cargarTutor() {
  const { data: t, error } = await sb.from('tutores').select('*').eq('user_id', S.user.id).maybeSingle();
  if (error) console.error(error);
  S.tutor = t || null;
  if (!t) return;
  const { data: ps } = await sb.from('perros').select('*').eq('tutor_id', t.id).order('creado');
  S.perros = ps || [];
  S.pi = Math.min(+(localStorage.getItem('tusky_perro') || 0), Math.max(0, S.perros.length - 1));
  S.d = perro() ? await cargarDatosPerro(perro().id, true, desdeTutor()) : null;
}
const desdeTutor = () => S.tutor?.estado === 'seguimiento' ? [S.tutor.fin_programa, S.tutor.ultima_sesion].filter(Boolean).sort().pop() : null;

async function cargarPublico(forzar) {
  if (S.pub && !forzar) return S.pub;
  const { data, error } = await sb.from('contenido').select('clave,valor');
  if (error) console.error(error);
  S.pub = Object.fromEntries((data || []).map(r => [r.clave, r.valor]));
  return S.pub;
}
async function cargarCatalogos() {
  const [t, r] = await Promise.all([
    sb.from('tarjetas').select('*').eq('activa', true).order('orden'),
    sb.from('retos').select('*').eq('activo', true).order('orden')
  ]);
  S.tarjetas = t.data || []; S.retos = r.data || [];
}

let booting = false;
async function boot() {
  if (booting) return; booting = true;
  try {
    const { data: { session } } = await sb.auth.getSession();
    S.user = session?.user || null;
    S.admin = false; S.tutor = null;
    if (S.user) {
      const { data: adm } = await sb.from('admins').select('user_id').eq('user_id', S.user.id).maybeSingle();
      S.admin = !!adm;
      if (!S.admin) {
        const { data: bloq } = await sb.rpc('marcar_acceso');
        S.bloqueado = !!bloq;
        await Promise.all([cargarTutor(), cargarPublico(), cargarCatalogos()]);
        const pend = localStorage.getItem('tusky_codigo');
        if (!S.tutor && pend) {
          const { error } = await sb.rpc('reclamar_codigo', { c: pend });
          localStorage.removeItem('tusky_codigo');
          if (!error) await cargarTutor();
        }
      } else {
        await Promise.all([cargarTutores(), cargarPublico()]);
      }
    }
  } catch (e) { console.error(e); }
  booting = false;
  route();
}

sb.auth.onAuthStateChange((ev, session) => {
  if (ev === 'PASSWORD_RECOVERY') { S.recovery = true; setTimeout(route, 0); return; }
  if (ev === 'INITIAL_SESSION' || ev === 'SIGNED_OUT' || (ev === 'SIGNED_IN' && session?.user?.id !== S.user?.id)) setTimeout(boot, 0);
});

/* ------------------------------------------------------------------ router */
function ruta() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, query] = h.split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(query || '') };
}
function ir(h) { if (location.hash === h) route(); else location.hash = h; }
window.addEventListener('hashchange', () => route());

async function route() {
  const { parts, q } = ruta();
  if (S.recovery) return vNuevaClave();
  if (parts[0] === 'adopcion') return vAdopcion(parts[1]);
  if (!S.user) {
    if (parts[0] === 'entrar') return vEntrar();
    if (parts[0] === 'codigo') return vCodigo();
    return vSplash();
  }
  if (S.admin) {
    if (parts[0] !== 'admin') return ir('#/admin');
    if (parts[1] === 'nuevo') return vAdminNuevo();
    if (parts[1] === 'pagina') return vAdminPagina();
    if (parts[1] === 'seguimiento') return vAdminSeguimiento();
    if (parts[1] === 'tarjetas') return vAdminTarjetas();
    if (parts[1] === 'adopcion') return vAdminAdopcion();
    if (parts[1] === 't' && parts[2]) return vAdminTutor(parts[2], parts[3] || 'rutina', q.get('p'));
    return vAdminInicio();
  }
  if (S.bloqueado) return vBloqueado();
  if (!S.tutor) return vConectar();
  const tab = parts[0] || 'hoy';
  if (tab === 'progreso') return vProgreso();
  if (tab === 'historial') { if (q.has('nuevo')) { S.ui.hform = true; S.ui.htab = 'conductual'; } return vHistorial(); }
  if (tab === 'perfil') return vPerfil();
  if (tab === 'informe') return vInforme();
  return vHoy();
}

function pintar(html) { app.innerHTML = html; hidratarFotos(); }

/* ------------------------------------------------------------------ acceso */
const DEF_PUB = {
  como: { horas: 2, frase: 'La semana tiene 168 horas. Con nosotros pasa 2.', puntos: ['Aprendas a leer a tu perro y anotes lo que ves.', 'Cumplas la rutina todos los días, no solo el día de la sesión.', 'Sigas las indicaciones y nos cuentes cuando algo no funcione.'] },
  nancy: { nombre: 'Nancy Cárdenas', titulo: 'Etóloga · B.Sc. Domestic Animal Ethology and Welfare, University College Dublin', resumen: '', foto: '' },
  equipo: { personas: [] },
  escalera: { falla: 'baja', niveles: [{ meses: 1, texto: 'Precio de programa' }, { meses: 2, texto: '25% menos' }, { meses: 4, texto: '50% menos' }, { meses: 6, texto: 'Gratis', sin_fallas: true }] }
};
const pub = k => ({ ...DEF_PUB[k], ...((S.pub || {})[k] || {}) });
const sello = () => `<span class="sello">${ICO.paw}Aliado verificado Tusky</span>`;
const aliadosVerificados = () => (pub('equipo').personas || []).filter(x => x.verificado && x.nombre);
const esAliado = nombre => !!nombre && aliadosVerificados().some(a => a.nombre.trim().toLowerCase() === String(nombre).trim().toLowerCase());
const parrafos = t => String(t || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
const ok = '<span class="okdot" aria-hidden="true">' + '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></span>';

function vSplash() {
  if (!S.pub) cargarPublico().then(() => { if (!S.user && !ruta().parts.length) vSplash(); });
  const como = pub('como'), n = pub('nancy'), eq = (pub('equipo').personas || []).filter(x => x.nombre);
  const horas = +como.horas || 2, resto = 168 - horas;
  const wa = waLink(C.whatsappNancy, 'Hola, quiero saber más sobre Tusky.');
  pintar(`<div class="landing">
  <header class="lhero">
    <picture><source media="(min-width: 760px)" srcset="assets/fotos/portada.jpg"><img src="assets/fotos/portada-movil.jpg" alt="Skadi y Jagger, perros de Tusky" class="hero-bg"></picture>
    <div class="hero-fade"></div>
    <nav class="hero-nav" aria-label="Principal"><img src="assets/logo-verde.png" alt="Tusky" class="hero-logo"><span class="grow"></span>
      <a href="#" data-a="bajar" data-to="forma" class="solo-pc">Nuestra forma de trabajo</a><a href="#" data-a="bajar" data-to="quien" class="solo-pc">Quién te acompaña</a><a href="#/adopcion" class="solo-pc">Adopción</a>
      <a href="#/entrar" class="btn line sm">Entrar</a></nav>
    <div class="hero-in">
      <img src="assets/logo-placa.png" alt="Tusky" class="placa">
      <p class="eyebrow">Etología aplicada y educación para tutores</p>
      <h1 class="hand hero-h">Entender a tu perro es el primer paso.</h1>
      <div class="hero-btns"><a class="btn" href="#/codigo">Tengo un código</a><a class="btn ghost" href="#/entrar">Ya tengo cuenta: entrar</a></div>
    </div>
  </header>

  <section class="lsec lgrid" id="forma">
    <div><p class="eyebrow">Nuestra forma de trabajo</p><h2 class="lh2">${esc(como.frase)}</h2>
      <p class="lead">Lo que más garantiza el resultado es cómo tu perro vive esas ${resto} horas contigo. Por eso contamos con que tú:</p>
      <ul class="checks">${(como.puntos || []).filter(Boolean).map(x => `<li>${ok}<span>${esc(x)}</span></li>`).join('')}</ul></div>
    <div class="card semana-card"><p class="small muted" style="font-weight:700">Una semana de tu perro</p>
      <div class="semana-bar" role="img" aria-label="${horas} horas de sesiones y ${resto} horas con su tutor"><span style="width:${Math.max(1.2, horas / 168 * 100)}%"></span><span></span></div>
      <div class="row" style="justify-content:space-between"><span><b class="big sand">${horas} h</b><br>sesiones de trabajo dirigido</span><span style="text-align:right"><b class="big">${resto} h</b><br>con su tutor</span></div></div>
  </section>

  <section class="lnancy" id="quien">
    <div class="nfoto">${n.foto ? `<img src="${esc(pubUrl(n.foto))}" alt="${esc(n.nombre)}">` : '<img src="assets/logo-placa.png" alt="" class="nlogo">'}</div>
    <div class="ntexto"><p class="eyebrow" style="color:var(--bg)">Quién te acompaña</p><h2 class="lh2">${esc(n.nombre)}</h2><p class="ntit">${esc(n.titulo)}</p>${parrafos(n.resumen)}</div>
  </section>

  <section class="lsec">
    <p class="eyebrow">Lo que vives con Tusky</p><h2 class="lh2">Tú y tu perro, aprendiendo juntos</h2>
    <div class="vive">
      <figure><img src="assets/fotos/paso1.jpg" alt="Una tutora agachada junto a Jagger en el jardín" loading="lazy"><figcaption>Las sesiones son contigo presente: aprendes mirando y haciendo.</figcaption></figure>
      <figure><img src="assets/fotos/paso4.jpg" alt="Skadi salta feliz hacia su tutora" loading="lazy"><figcaption>Celebramos cada avance, por pequeño que sea.</figcaption></figure>
      <figure><img src="assets/fotos/g1.jpg" alt="Jagger con otros perros y personas en el parque" loading="lazy"><figcaption>Practicamos en la vida real: el parque, la calle, las visitas.</figcaption></figure>
    </div>
  </section>

  ${seccionAdopcionPortada()}

  ${eq.length ? `<section class="lsec lgrid">
    <div><p class="eyebrow">Equipo y aliados</p><h2 class="lh2">Profesionales en los que confiamos</h2><p class="lead">Si tu veterinario o educador tiene este sello, trabaja en coordinación con nosotros.</p></div>
    <div class="aliados">${eq.map(x => `<div class="card aliado">${x.foto ? `<img src="${esc(pubUrl(x.foto))}" alt="${esc(x.nombre)}" class="av-g">` : `<span class="av-g">${esc((x.nombre || '?')[0])}</span>`}
      <div><b>${esc(x.nombre)}</b>${x.verificado ? sello() : ''}${x.rol ? `<p class="sand small" style="font-weight:700;margin-top:6px">${esc(x.rol)}</p>` : ''}${x.resumen ? `<p class="small muted">${esc(x.resumen)}</p>` : ''}</div></div>`).join('')}</div>
  </section>` : ''}

  <footer class="lfoot"><img src="assets/logo-verde.png" alt="Tusky"><p class="hand grow">Cada perro es distinto, y su plan también.</p>
    ${wa ? `<a class="btn line" href="${esc(wa)}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>` : ''}
    <a href="https://www.instagram.com/tusky_26/" target="_blank" rel="noopener" class="ig">Instagram @tusky_26</a></footer>
</div>`);
}

/* ------------------------------------------------------------------ adopción (público) */
function cargarAdopcion(forzar) {
  if (S.adop && !forzar) return Promise.resolve(S.adop);
  if (S.adopP && !forzar) return S.adopP;
  S.adopP = sb.rpc('adopcion_lista').then(({ data, error }) => {
    if (error) console.error(error);
    S.adop = Array.isArray(data) ? data : []; S.adopP = null;
    return S.adop;
  });
  return S.adopP;
}
const EDO_ADOP = { disponible: 'Busca familia', en_proceso: 'En proceso de adopción', adoptado: 'Adoptado' };
function monitorAdop(x) {
  const d = +x.dias14 || 0, hace = x.ultima ? Math.round((parseD(hoy()) - parseD(x.ultima)) / 864e5) : null;
  const ult = hace === null ? 'Todavía sin registros' : hace === 0 ? 'Último registro: hoy' : hace === 1 ? 'Último registro: ayer' : `Último registro: hace ${hace} días`;
  const nivel = d >= 7 ? 'activo' : d >= 1 ? 'curso' : 'pausa';
  const titulo = nivel === 'activo' ? 'Trabajo activo con Tusky' : nivel === 'curso' ? 'Trabajo en curso con Tusky' : 'Sin trabajo registrado estas semanas';
  return { nivel, titulo, detalle: `${d} de los últimos 14 días con rutina registrada · ${ult}`, sesiones: x.sesiones_total ? `${x.sesiones} de ${x.sesiones_total} sesiones con Nancy` : '' };
}
const fotoAdop = (x, cls) => x.adopcion?.foto ? `<img src="${esc(pubUrl(x.adopcion.foto))}" alt="${esc(x.nombre)}" class="${cls || ''}" loading="lazy">` : `<img src="assets/logo-placa.png" alt="" class="${cls || ''} sinfoto">`;
const datosAdop = x => [x.sexo, x.edad, x.raza, x.peso ? x.peso + ' kg' : '', /^s[ií]/i.test(x.esterilizado || '') ? 'Esterilizado' : ''].filter(Boolean);
function tarjetaAdop(x) {
  const m = monitorAdop(x);
  return `<a href="#/adopcion/${esc(x.id)}" class="adop-card">${fotoAdop(x, 'adop-foto')}
    <div class="adop-txt"><span class="pill ${x.adopcion?.estado === 'en_proceso' ? '' : 'sandp'}">${esc(EDO_ADOP[x.adopcion?.estado] || EDO_ADOP.disponible)}</span>
      <b class="adop-nom">${esc(x.nombre)}</b><span class="small muted">${esc(datosAdop(x).join(' · '))}</span>
      <span class="moni ${m.nivel}"><span class="dot"></span>${esc(m.titulo)}</span></div></a>`;
}
function vAdopcion(id) {
  if (!S.adop && !S.adopP) { cargarAdopcion().then(() => { if (ruta().parts[0] === 'adopcion') route(); }); }
  const lista = S.adop || [];
  const cab = `<header class="adop-head"><a href="#/" aria-label="Volver al inicio"><img src="assets/logo-verde.png" alt="Tusky" style="width:52px"></a><span class="grow"></span>
    ${id ? '<a href="#/adopcion" class="btn ghost sm">← Todos</a>' : ''}${S.user ? `<a href="#/${S.admin ? 'admin' : 'hoy'}" class="btn line sm">Mi portal</a>` : '<a href="#/entrar" class="btn line sm">Entrar</a>'}</header>`;
  if (id) {
    const x = lista.find(y => y.id === id);
    if (!x) return pintar(`<div class="adop">${cab}<div class="wrap"><p class="muted">${S.adop ? 'Este perro ya no está en la lista de adopción.' : 'Cargando…'}</p><a class="btn" href="#/adopcion">Ver perros en adopción</a></div></div>`);
    const m = monitorAdop(x), a = x.adopcion || {}, inf = x.informe;
    const wa = waLink(C.whatsappNancy, `Hola, quiero conocer a ${x.nombre} para adoptarlo.`);
    return pintar(`<div class="adop">${cab}<div class="wrap adop-det">
      <div class="adop-hero">${fotoAdop(x, 'adop-big')}</div>
      <div style="text-align:center"><span class="pill ${a.estado === 'en_proceso' ? '' : 'sandp'}">${esc(EDO_ADOP[a.estado] || EDO_ADOP.disponible)}</span>
        <h1 style="font-size:34px;margin-top:8px">${esc(x.nombre)}</h1><p class="muted">${esc(datosAdop(x).join(' · '))}</p></div>
      ${a.resumen ? `<p class="hand" style="font-size:24px;text-align:center">${esc(a.resumen)}</p>` : ''}
      <section class="card moni-card ${m.nivel}"><p class="eyebrow">Cómo va su trabajo</p><b style="font-size:18px">${esc(m.titulo)}</b><p class="small">${esc(m.detalle)}</p>${m.sesiones ? `<p class="small">${esc(m.sesiones)}</p>` : ''}</section>
      ${a.adoptante ? `<section class="card sandc"><p class="eyebrow" style="color:var(--card)">Perfil de adoptante sugerido</p><div class="informe" style="margin-top:6px">${parrafos(a.adoptante)}</div></section>` : ''}
      ${inf && (inf.secciones || []).length ? `<section style="display:flex;flex-direction:column;gap:14px"><h2>${esc(inf.titulo || 'Perfil etológico de ' + x.nombre)}</h2><p class="small muted" style="margin-top:-8px">Por Nancy Cárdenas, etóloga</p>
        <article class="informe" style="display:flex;flex-direction:column;gap:16px">${inf.secciones.filter(s => s.texto).map(s => `<section><h3 style="font-size:19px;color:var(--sand);margin-bottom:4px">${esc(s.titulo)}</h3>${parrafos(s.texto)}</section>`).join('')}</article></section>` : ''}
      ${wa ? `<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Quiero conocer a ${esc(x.nombre)}</a>` : ''}
      <p class="tiny muted" style="text-align:center">Adoptar es un compromiso para toda su vida. Te acompañamos en la adaptación.</p>
    </div></div>`);
  }
  pintar(`<div class="adop">${cab}<div class="wrap" style="max-width:1100px">
    <div><p class="eyebrow">Adopción responsable</p><h1 class="lh2">Perros que buscan familia</h1>
      <p class="lead">Cada uno tiene su perfil etológico y el tipo de familia con la que estaría mejor, para que la adopción sea un buen encuentro para los dos.</p></div>
    ${!S.adop ? '<p class="muted">Cargando…</p>' : lista.length ? `<div class="adop-grid">${lista.map(tarjetaAdop).join('')}</div>` : '<div class="msg">Ahora mismo no hay perros en adopción. Vuelve pronto o escríbenos si quieres ayudar.</div>'}
  </div></div>`);
}
function seccionAdopcionPortada() {
  if (!S.adop) { if (!S.adopP) cargarAdopcion().then(() => { if (!S.user && !ruta().parts.length && S.adop.length) vSplash(); }); return ''; }
  if (!S.adop.length) return '';
  return `<section class="lsec" id="adopcion"><div class="row wrapr" style="justify-content:space-between;align-items:flex-end"><div><p class="eyebrow">Adopción responsable</p><h2 class="lh2">Perros que buscan familia</h2></div>
    <a class="btn line" href="#/adopcion">Ver ${S.adop.length === 1 ? 'su perfil' : 'los ' + S.adop.length}</a></div>
    <div class="adop-grid">${S.adop.slice(0, 3).map(tarjetaAdop).join('')}</div></section>`;
}

function vBloqueado() {
  const msg = 'Hola, quiero reactivar mi cuenta del portal de Tusky (correo: ' + (S.user?.email || '') + ').';
  pintar(`<div class="splash">
    <img src="assets/logo-placa.png" alt="Tusky" class="placa">
    <h1 style="font-size:28px">Tu cuenta está en pausa</h1>
    <p class="muted" style="max-width:340px">Pasaron más de 6 meses sin actividad, así que pausamos el acceso. Tu historial y el de tu perro siguen guardados.</p>
    <p class="hand" style="font-size:24px">Para volver, la reactivación cuesta 10 Bs.</p>
    <div style="width:100%;max-width:360px;display:flex;flex-direction:column;gap:10px;margin-top:10px">
      <a class="btn" href="${esc(waLink(C.whatsappNancy, msg))}" target="_blank" rel="noopener">Reactivar por WhatsApp</a>
      <button class="link" data-a="salir">Cerrar sesión</button>
    </div>
  </div>`);
}

function cabezaAcceso(volver) {
  return `<div class="top"><a href="${volver}" class="btn ghost sm" style="border:0">← Volver</a><span class="grow"></span><img src="assets/logo-verde.png" alt="Tusky"></div>`;
}

function vEntrar() {
  pintar(`${cabezaAcceso('#/')}<div class="wrap">
    <h1>Entrar</h1>
    <form data-f="entrar" class="card" style="display:flex;flex-direction:column;gap:12px">
      <label class="f">Correo<input name="email" type="email" autocomplete="email" required></label>
      <label class="f">Contraseña<input name="pass" type="password" autocomplete="current-password" required></label>
      <button>Entrar</button>
      <button type="button" class="link" data-a="olvide">Olvidé mi contraseña</button>
    </form>
    <p class="muted small" style="text-align:center">¿Es tu primera vez? <a href="#/codigo">Usa el código que te mandó Nancy</a>.</p>
  </div>`);
}

function vCodigo() {
  const c = S.ui.cod;
  const paso2 = c || S.ui.sinCodigo;
  pintar(`${cabezaAcceso('#/')}<div class="wrap">
    <h1>${S.ui.sinCodigo ? 'Crear cuenta' : 'Conecta tu perfil'}</h1>
    ${!paso2 ? `<p class="muted">Escribe el código que Nancy te mandó por WhatsApp.</p>
    <form data-f="vercodigo" class="row">
      <label class="f grow">Código<input name="codigo" placeholder="TSK-4F7K" autocomplete="off" required style="text-transform:uppercase;font-weight:700;letter-spacing:2px;text-align:center;font-size:20px"></label>
      <button style="align-self:flex-end">Buscar</button>
    </form>
    <p class="hand muted" style="text-align:center;margin-top:10px">¿No tienes código? Escríbeme al 62370609</p>
    <button class="link" data-a="sincodigo" style="align-self:center">Crear una cuenta sin código</button>` : ''}
    ${c ? `<div class="card" style="text-align:center;display:flex;flex-direction:column;gap:6px;align-items:center">
      <p class="hand sand">¡Te encontramos!</p>
      <h2 style="font-size:28px">${esc(c.perros || 'Tu perro')}</h2>
      <p class="muted">Tutor: ${esc(c.tutor)}</p>
      <button class="link" data-a="otrocodigo">No soy yo, revisar el código</button>
    </div>` : ''}
    ${paso2 ? `<form data-f="crearcuenta" class="card" style="display:flex;flex-direction:column;gap:12px">
      <p class="small muted">${c ? 'Crea tu cuenta para entrar cuando quieras, sin código.' : 'Esta cuenta todavía no estará conectada a ningún perfil.'}</p>
      <label class="f">Tu correo<input name="email" type="email" autocomplete="email" required></label>
      <label class="f">Crea una contraseña<input name="pass" type="password" autocomplete="new-password" minlength="6" required></label>
      <label class="f">Repite la contraseña<input name="pass2" type="password" autocomplete="new-password" minlength="6" required></label>
      <button>Crear mi cuenta y entrar</button>
      ${S.ui.sinCodigo ? '<button type="button" class="link" data-a="otrocodigo">Tengo un código</button>' : ''}
    </form>` : ''}
    ${S.ui.pendiente ? `<div class="msg">${esc(S.ui.pendiente)}</div>` : ''}
  </div>`);
}

function vConectar() {
  pintar(`<div class="top"><img src="assets/logo-verde.png" alt="Tusky"><div class="t"><p class="eyebrow">Hola</p><h1 style="font-size:24px">Conecta tu perfil</h1></div></div>
  <div class="wrap">
    <p class="muted">Tu cuenta todavía no está conectada a la ficha de tu perro. Escribe el código que te mandó Nancy por WhatsApp.</p>
    <form data-f="reclamar" class="row">
      <label class="f grow">Código<input name="codigo" placeholder="TSK-4F7K" autocomplete="off" required style="text-transform:uppercase;font-weight:700;letter-spacing:2px;text-align:center;font-size:20px"></label>
      <button style="align-self:flex-end">Conectar</button>
    </form>
    <a class="btn ghost" href="${esc(waLink(C.whatsappNancy, 'Hola Nancy, necesito mi código para el portal de Tusky.'))}" target="_blank" rel="noopener">Pedirle el código a Nancy</a>
    <button class="link" data-a="salir">Cerrar sesión</button>
  </div>`);
}

function vNuevaClave() {
  pintar(`${cabezaAcceso('#/')}<div class="wrap"><h1>Nueva contraseña</h1>
    <form data-f="nuevaclave" class="card" style="display:flex;flex-direction:column;gap:12px">
      <label class="f">Nueva contraseña<input name="pass" type="password" minlength="6" autocomplete="new-password" required></label>
      <button>Guardar</button>
    </form></div>`);
}

/* ------------------------------------------------------------------ tutor: estructura */
function shellTutor(tab, cuerpo) {
  const p = perro();
  const nav = [['hoy', 'Hoy', ICO.hoy], ['progreso', 'Progreso', ICO.prog], ['historial', 'Historial', ICO.hist], ['perfil', p ? (p.nombre || 'Perfil') : 'Perfil', ICO.paw]];
  pintar(`${cuerpo}
  <nav class="nav" aria-label="Secciones">${nav.map(([k, l, i]) => `<a href="#/${k}" class="${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}><span>${i}</span>${esc(l)}</a>`).join('')}</nav>`);
}
function selectorPerros() {
  if (S.perros.length < 2) return '';
  return `<div class="chips">${S.perros.map((p, i) => `<button class="chip ${i === S.pi ? 'on' : ''}" data-a="perro" data-i="${i}">${esc(p.nombre || 'Sin nombre')}</button>`).join('')}</div>`;
}
const sinPerro = () => `<div class="wrap"><div class="msg">Nancy todavía no cargó a tu perro. Te avisará cuando la ficha esté lista.</div></div>`;

/* ------------------------------------------------------------------ tutor: semanas y logros */
function semanas(diario) {
  const porSemana = new Map();
  diario.filter(x => x.hecho).forEach(x => {
    const k = lunes(x.fecha);
    if (!porSemana.has(k)) porSemana.set(k, new Set());
    porSemana.get(k).add(x.fecha);
  });
  const actual = lunes(hoy());
  const lista = [];
  for (let i = 7; i >= 0; i--) { const k = addDays(actual, -7 * i); lista.push({ k, dias: porSemana.get(k)?.size || 0 }); }
  const constante = s => s.dias >= 5;
  let racha = 0, i = lista.length - 1;
  if (!constante(lista[i])) i--;
  for (; i >= 0 && constante(lista[i]); i--) racha++;
  let mejor = 0, run = 0;
  lista.forEach(s => { run = constante(s) ? run + 1 : 0; mejor = Math.max(mejor, run); });
  return { lista, racha, mejor, actual: lista[lista.length - 1].dias };
}
function itemsDelDia(d, fecha) {
  const w = wd(fecha);
  const r = d.rutina.map(x => ({ tipo: 'rutina', id: x.id, h: hhmm(x.hora), t: x.titulo, sub: x.duracion, tip: x.indicacion }));
  const e = d.ejercicios.filter(x => (x.dias || []).includes(w)).map(x => ({ tipo: 'ejercicio', id: x.id, h: hhmm(x.hora), t: x.titulo, sub: '', tip: x.consejo, pasos: x.pasos, metas: (x.dias || []).length }));
  return r.concat(e).sort((a, b) => a.h.localeCompare(b.h));
}
function logros(d, p) {
  const sem = semanas(d.diario);
  const titulos = new Map(d.rutina.map(x => [x.id, x.titulo]).concat(d.ejercicios.map(x => [x.id, x.titulo])));
  let ejSemana = false;
  if (d.ejercicios.length) {
    const ws = new Set(d.diario.map(x => lunes(x.fecha)));
    ws.forEach(w => {
      const ok = d.ejercicios.every(e => d.diario.filter(x => x.item_id === e.id && x.hecho && lunes(x.fecha) === w).length >= (e.dias || []).length);
      if (ok) ejSemana = true;
    });
  }
  const paseo = d.diario.some(x => x.calificacion === 3 && /paseo/i.test(titulos.get(x.item_id) || ''));
  const plan = d.plan;
  return [
    { t: 'Ficha completa', ok: !!(p.foto && p.raza && p.edad), how: 'Sube la foto de tu perro y completa su raza y su edad en la pestaña de su perfil.' },
    { t: 'Primera semana', ok: sem.mejor >= 1, how: 'Llena el diario 5 días de una misma semana.' },
    { t: 'Ejercicios al día', ok: ejSemana, how: 'Completa todos los ejercicios de una semana.' },
    { t: 'Paseo tranquilo', ok: paseo, how: 'Un paseo que salió “¡Bien!”.' },
    { t: 'Un mes constante', ok: sem.mejor >= 4, how: 'Cuatro semanas constantes seguidas.', prog: Math.min(sem.mejor, 4) + ' de 4 semanas' },
    { t: 'Plan terminado', ok: !!(plan && plan.sesiones > 0 && plan.realizadas >= plan.sesiones), how: 'Terminar todas las sesiones del plan con Nancy.', prog: plan ? (plan.realizadas || 0) + ' de ' + (plan.sesiones || 0) + ' sesiones' : '' }
  ];
}

/* ------------------------------------------------------------------ tutor: recompensas */
function tarjetasElegibles(p) {
  const raza = String(p.raza || '').toLowerCase();
  return S.tarjetas.filter(t => !t.raza || (raza && raza.includes(t.raza.toLowerCase())));
}
function elegirTarjeta(p, d) {
  const ganadas = new Set(d.ganadas.map(g => g.tarjeta_id));
  const libres = tarjetasElegibles(p).filter(t => !ganadas.has(t.id));
  if (!libres.length) return null;
  const deRaza = libres.filter(t => t.raza);
  return (deRaza.length && Math.random() < 0.5 ? deRaza : libres)[0];
}
async function darTarjeta(semana, sorpresa, motivo) {
  const p = perro(), d = S.d, t = elegirTarjeta(p, d);
  if (!t) return false;
  const { data, error } = await sb.from('tarjetas_ganadas').insert({ perro_id: p.id, tarjeta_id: t.id, semana, sorpresa }).select().single();
  if (error) { console.error(error); return false; }
  d.ganadas.push(data);
  S.ui.nueva = { id: t.id, motivo };
  return true;
}
async function revisarPremios(fechaRegistro, nuevo) {
  const p = perro(), d = S.d;
  if (!p || !d || !S.tarjetas.length) return;
  const dias = diasPorSemana(d.diario);
  if (S.tutor.estado === 'seguimiento') {
    const esc_ = escalera(S.tutor, d.diario, pub('escalera'));
    const ult = esc_?.mesesCompletos.filter(m => m.ok).pop();
    if (ult && !d.ganadas.some(g => g.semana === ult.a && !g.sorpresa)) await darTarjeta(ult.a, false, 'Cumpliste un mes completo con el diario. Ganaste una tarjeta nueva:');
  } else {
    for (const w of [lunes(fechaRegistro || hoy()), addDays(lunes(hoy()), -7)]) {
      if (dias(w) >= 5 && !d.ganadas.some(g => g.semana === w && !g.sorpresa)) {
        if (await darTarjeta(w, false, `Llenaste el diario ${dias(w)} de 7 días. Desbloqueaste una tarjeta nueva:`)) break;
      }
    }
  }
  const w = lunes(fechaRegistro || hoy());
  if (nuevo && !S.ui.nueva && Math.random() < 0.1 && !d.ganadas.some(g => g.sorpresa && g.semana === w)) {
    await darTarjeta(w, true, '¡Sorpresa! Por registrar hoy, una tarjeta extra:');
  }
}
function tarjetaGrande(t, extra) {
  return `<article class="tarjeta">
    <div class="row" style="justify-content:space-between"><span class="tipo">${esc(TIPO_TARJETA[t.tipo] || 'Dato útil')}</span>${extra || ''}</div>
    <h2>${esc(t.titulo)}</h2>
    <p>${esc(t.texto)}</p>
    ${t.enlace ? `<a class="btn sm" href="${esc(t.enlace)}" target="_blank" rel="noopener" style="align-self:flex-start">Abrir enlace</a>` : ''}
    ${t.consejo ? `<p class="hand">${esc(t.consejo)}</p>` : ''}
  </article>`;
}
function celebracion() {
  const n = S.ui.nueva; if (!n) return '';
  const t = S.tarjetas.find(x => x.id === n.id); if (!t) return '';
  return `<div class="celebra card" role="dialog" aria-label="Tarjeta nueva">
    <p class="hand" style="font-size:32px">¡Bien hecho!</p><p class="small">${esc(n.motivo)}</p>
    ${tarjetaGrande(t)}
    <button data-a="cerrarnueva">Guardar en mi colección</button></div>`;
}
function coleccion(p, d) {
  const elegibles = tarjetasElegibles(p), mias = d.ganadas.map(g => ({ g, t: S.tarjetas.find(x => x.id === g.tarjeta_id) })).filter(x => x.t).reverse();
  const faltan = Math.max(0, elegibles.length - mias.length);
  const ver = S.ui.ver && S.tarjetas.find(x => x.id === S.ui.ver);
  return `<div class="row" style="justify-content:space-between;align-items:baseline"><h2>Tu colección</h2><span class="small muted">${mias.length} de ${elegibles.length}</span></div>
    ${ver ? `<div>${tarjetaGrande(ver, `<button class="x" data-a="vertarjeta" data-id="" aria-label="Cerrar">${ICO.x}</button>`)}</div>` : ''}
    <div class="coleccion">${mias.map(({ g, t }) => `<button class="mini ${S.ui.ver === t.id ? 'on' : ''}" data-a="vertarjeta" data-id="${esc(t.id)}"><span class="tipo">${esc(TIPO_TARJETA[t.tipo] || '')}${g.sorpresa ? ' · sorpresa' : ''}</span><b>${esc(t.titulo)}</b></button>`).join('')}
    ${faltan ? `<div class="mini locked"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>${faltan === 1 ? '1 por descubrir' : faltan + ' por descubrir'}</span></div>` : ''}</div>
    <p class="tiny muted">${S.tutor.estado === 'seguimiento' ? 'Cada mes con el diario constante abre una tarjeta.' : 'Cada semana con el diario lleno al menos 5 días abre una tarjeta. A veces, un registro trae una sorpresa.'}</p>`;
}

/* ------------------------------------------------------------------ tutor: Hoy */
function revisarAlEntrar() {
  if (S.ui.revisado || !perro() || !S.d) return;
  S.ui.revisado = true;
  revisarPremios(null, false).then(() => { if (S.ui.nueva) route(); }).catch(console.error);
}
/* Texto largo de Nancy: respeta saltos de línea; varias líneas → pasos. */
function textoNancy(t) {
  const lineas = String(t || '').split('\n').map(x => x.replace(/^\s*[-•*\d.)]+\s*/, '').trim()).filter(Boolean);
  if (lineas.length <= 1) return `<p>${esc(lineas[0] || '')}</p>`;
  return `<ol class="pasos-n">${lineas.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
}
const vistoInforme = id => localStorage.getItem('tusky_inf_' + id) || '';
function tarjetaInforme(p, inf, d) {
  if (!inf) return '';
  const nuevo = String(inf.actualizado || '') > vistoInforme(p.id);
  return `<a href="#/informe" class="card sandc row informe-link"><span class="grow"><span class="tiny" style="font-weight:700">${nuevo ? '<span class="nuevo">Nuevo</span> ' : ''}Escrito por Nancy para ti</span><b style="display:block;font-family:Fraunces,serif;font-size:19px;margin-top:2px">${esc(inf.titulo || 'Perfil etológico de ' + p.nombre)}</b><span class="small">Qué lo motiva, cómo es su vínculo contigo y hacia dónde va su educación</span></span><span class="flecha" aria-hidden="true">→</span></a>`;
}
function vHoy() {
  const p = perro();
  if (!p) return shellTutor('hoy', sinPerro());
  revisarAlEntrar();
  const d = S.d, fecha = hoy(S.ui.dia);
  const items = itemsDelDia(d, fecha);
  const reg = new Map(d.diario.filter(x => x.fecha === fecha).map(x => [x.item_tipo + ':' + x.item_id, x]));
  const hechos = items.filter(it => reg.get(it.tipo + ':' + it.id)?.hecho).length;
  const pct = items.length ? Math.round(hechos / items.length * 100) : 0;
  const ahoraMin = new Date().getHours() * 60 + new Date().getMinutes();
  const ahora = S.ui.dia === 0 ? items.find(it => !reg.get(it.tipo + ':' + it.id)?.hecho && (+it.h.slice(0, 2) * 60 + +it.h.slice(3)) >= ahoraMin - 60) : null;
  const sem = semanas(d.diario);
  const semana = lunes(hoy());
  const nota = d.notas[0];
  const nombre = (S.tutor.nombre || '').split(' ')[0];
  const filas = items.map(it => {
    const k = it.tipo + ':' + it.id, r = reg.get(k), hecho = !!r?.hecho, abierto = S.ui.open === k;
    const cal = S.ui.rate[k] ?? r?.calificacion ?? 0;
    const semHechas = it.tipo === 'ejercicio' ? d.diario.filter(x => x.item_id === it.id && x.hecho && lunes(x.fecha) === semana).length : 0;
    return `<div class="item ${hecho ? 'done' : ''} ${ahora === it ? 'now' : ''}">
      <div class="row">
        <span class="h">${esc(it.h)}</span>
        <button class="open" data-a="abrir" data-k="${esc(k)}" aria-expanded="${abierto}">
          ${it.tipo === 'ejercicio' ? `<span class="tag">Ejercicio · ${semHechas} de ${it.metas} esta semana</span>` : ''}
          <b>${esc(it.t)}</b>
          <span class="tiny muted">${esc([ahora === it ? 'Ahora' : '', it.sub, r?.calificacion ? CALIF[r.calificacion] : ''].filter(Boolean).join(' · '))}</span>
          ${it.tip && !abierto ? `<span class="prev"><b class="sand">Indicación de Nancy:</b> ${esc(it.tip.replace(/\s*\n\s*/g, ' · '))}</span>` : ''}
          ${r?.reaccion ? `<span class="reac">Nancy: ${esc(r.reaccion)}</span>` : ''}
        </button>
        <button class="check ${hecho ? 'on' : ''}" data-a="tog" data-k="${esc(k)}" aria-pressed="${hecho}" aria-label="${hecho ? 'Desmarcar' : 'Marcar como hecho'}: ${esc(it.t)}">${ICO.check}</button>
      </div>
      ${abierto ? `<div class="det">
        ${it.pasos ? `<div class="indic"><p class="eyebrow">Paso a paso</p>${textoNancy(it.pasos)}</div>` : ''}
        ${it.tip ? `<div class="indic"><p class="eyebrow">${it.tipo === 'ejercicio' ? 'Consejo de Nancy' : 'Indicación de Nancy'}</p>${textoNancy(it.tip)}</div>` : ''}
        <div class="rates" role="group" aria-label="¿Cómo le fue?">${[1, 2, 3].map(n => `<button class="${cal === n ? 'on' : ''}" data-a="rate" data-k="${esc(k)}" data-n="${n}" aria-pressed="${cal === n}">${CALIF[n]}</button>`).join('')}</div>
        <label class="f">Nota (opcional)<textarea id="nota-${esc(k)}" placeholder="Algo que quieras contarle a Nancy">${esc(r?.nota || '')}</textarea></label>
        <button data-a="listo" data-k="${esc(k)}">Listo</button>
      </div>` : ''}
    </div>`;
  }).join('');
  shellTutor('hoy', `
  <div class="top"><img src="assets/logo-verde.png" alt="Tusky"><div class="t"><p class="eyebrow">${esc(fechaLarga(hoy()))}</p><h1 style="font-size:26px">Hola${nombre ? ', ' + esc(nombre) : ''}</h1></div>
    <a class="btn ghost sm" href="${esc(waLink(C.whatsappNancy))}" target="_blank" rel="noopener" aria-label="Escribir a Nancy por WhatsApp">Nancy</a></div>
  <div class="wrap">
    ${celebracion()}
    ${selectorPerros()}
    <div class="card hero row" style="gap:16px">
      <div class="ring" style="background:conic-gradient(var(--sand) 0 ${pct}%, var(--bg) 0)"><div class="ph">${fotoTag(p.foto, 'Foto de ' + p.nombre) || 'Foto'}</div></div>
      <div class="grow"><h2 style="font-size:30px">${esc(p.nombre)}</h2>
        <p class="muted" style="margin:2px 0 8px"><b class="sand" style="font-size:17px">${hechos} de ${items.length}</b> hechos ${S.ui.dia ? 'ayer' : 'hoy'}</p>
        <span class="pill">${ICO.flame}${sem.racha} ${sem.racha === 1 ? 'semana constante' : 'semanas constantes'}</span></div>
    </div>
    ${nota && nota.fecha >= addDays(hoy(), -21) ? `<div class="nota-n"><p class="tiny" style="font-weight:700;color:var(--sand)">Nota de Nancy · ${esc(fechaCorta(nota.fecha))}</p><p class="hand">${esc(nota.texto)}</p></div>` : ''}
    ${d.informe && String(d.informe.actualizado || '') > vistoInforme(p.id) ? tarjetaInforme(p, d.informe) : ''}
    ${avisoHoy(p, d, items, reg)}
    <div class="seg"><button class="${S.ui.dia === -1 ? 'on' : ''}" data-a="dia" data-n="-1">Ayer</button><button class="${S.ui.dia === 0 ? 'on' : ''}" data-a="dia" data-n="0">Hoy</button></div>
    <div class="row" style="justify-content:space-between;align-items:baseline"><h2>Tu día con ${esc(p.nombre)}</h2><span class="tiny muted">Rutina de Nancy</span></div>
    ${items.length ? filas : `<div class="msg">Nancy todavía está armando la rutina de ${esc(p.nombre)}. Mientras tanto, completa su perfil y su historial.</div>`}
    <a href="#/historial?nuevo" class="card forest row" style="text-decoration:none;color:var(--cream)"><span class="av" style="background:var(--sand)">+</span><span class="grow"><b style="display:block">¿Pasó algo fuera de la rutina?</b><span class="tiny muted">Anótalo en el historial</span></span></a>
    ${d.informe && !(String(d.informe.actualizado || '') > vistoInforme(p.id)) ? tarjetaInforme(p, d.informe) : ''}
    ${nota && nota.fecha < addDays(hoy(), -21) ? `<div class="nota-n"><p class="tiny" style="font-weight:700;color:var(--sand)">Última nota de Nancy · ${esc(fechaCorta(nota.fecha))}</p><p class="hand">${esc(nota.texto)}</p></div>` : ''}
  </div>`);
}

function avisoHoy(p, d, items, reg) {
  const sem = semanas(d.diario), algoHoy = d.diario.some(x => x.fecha === hoy() && x.hecho);
  if (S.tutor.estado === 'seguimiento') {
    const r = retoActual('semanal', d);
    return r && !r.hecho ? `<a href="#/progreso" class="aviso"><span class="tipo">Reto de la semana</span><b>${esc(r.reto.titulo)}</b></a>` : '';
  }
  if (sem.actual >= 5) return `<div class="aviso ok"><b>Semana cumplida.</b> Lo que anotes ahora también ayuda a Nancy a ver cómo sigue ${esc(p.nombre)}.</div>`;
  const falta = 5 - sem.actual, quedan = 6 - wd(hoy()) + (algoHoy ? 0 : 1);
  if (falta <= 2 && quedan >= falta) return `<div class="aviso"><b>${falta === 1 ? 'Te falta 1 día' : 'Te faltan 2 días'} para tu tarjeta de la semana.</b>${algoHoy ? '' : ' Hoy puede ser uno.'}</div>`;
  if (!algoHoy && new Date().getHours() >= 18 && items.length) return `<div class="aviso"><b>¿Cómo estuvo ${esc(p.nombre)} hoy?</b> Marca aunque sea un momento.</div>`;
  return '';
}

async function guardarDiario(k, cambios) {
  const p = perro(); const [tipo, id] = k.split(':');
  const fila = { perro_id: p.id, fecha: hoy(S.ui.dia), item_tipo: tipo, item_id: id, ...cambios, actualizado: new Date().toISOString() };
  const { data, error } = await sb.from('diario').upsert(fila, { onConflict: 'perro_id,fecha,item_tipo,item_id' }).select().single();
  if (error) return fallo(error);
  const antes = S.d.diario.some(x => x.fecha === data.fecha && x.hecho);
  S.d.diario = S.d.diario.filter(x => !(x.fecha === data.fecha && x.item_tipo === data.item_tipo && x.item_id === data.item_id)).concat(data);
  if (data.hecho) {
    const dias = diasPorSemana(S.d.diario)(lunes(data.fecha));
    toast(mensajeRegistro(dias, p.nombre, data.calificacion));
    await revisarPremios(data.fecha, !antes);
  }
  route();
}

/* ------------------------------------------------------------------ tutor: seguimiento */
function retoActual(frec, d) {
  const lista = S.retos.filter(r => r.frecuencia === frec);
  if (!lista.length) return null;
  const periodo = frec === 'semanal' ? lunes(hoy()) : primeroMes(hoy());
  const ya = d.hechos.find(h => h.periodo === periodo && lista.some(r => r.id === h.reto_id));
  if (ya) return { reto: lista.find(r => r.id === ya.reto_id), periodo, hecho: true };
  const hechos = new Set(d.hechos.map(h => h.reto_id));
  const pend = lista.filter(r => !hechos.has(r.id));
  const idx = Math.floor((parseD(periodo) - parseD('2026-01-05')) / 864e5 / (frec === 'semanal' ? 7 : 30));
  return { reto: pend[0] || lista[((idx % lista.length) + lista.length) % lista.length], periodo, hecho: false };
}
function tarjetaReto(r, frec) {
  if (!r) return '';
  const abierto = S.ui.retoAbierto === frec;
  const fin = frec === 'semanal' ? 'Hasta el domingo' : 'Quedan ' + Math.max(1, Math.round((parseD(addMonths(r.periodo, 1)) - parseD(hoy())) / 864e5)) + ' días';
  return `<div class="card reto">
    <div class="row" style="justify-content:space-between"><span class="pill ${frec === 'mensual' ? 'sandp' : ''}">${frec === 'mensual' ? 'Reto del mes' : 'Reto de la semana'}</span><span class="tiny muted" style="font-weight:700">${r.hecho ? '¡Hecho!' : fin}</span></div>
    <b style="font-size:17px;display:block;margin-top:8px">${esc(r.reto.titulo)}</b>
    ${r.reto.descripcion ? `<p class="small" style="margin-top:4px;color:var(--soft)">${esc(r.reto.descripcion)}</p>` : ''}
    ${r.hecho ? '' : abierto ? `<form data-f="reto" data-reto="${esc(r.reto.id)}" data-periodo="${esc(r.periodo)}" style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
        <label class="f">¿Cómo les fue? (opcional)<textarea name="nota" placeholder="Dónde fueron, cómo reaccionó, qué te sorprendió"></textarea></label>
        <button>Guardar reto cumplido</button></form>`
      : `<button class="line full" style="margin-top:10px" data-a="retoabrir" data-f="${frec}">Lo hicimos: contar cómo fue</button>`}
  </div>`;
}
function bloqueSeguimiento(p, d) {
  const e = escalera(S.tutor, d.diario, pub('escalera'));
  const fin = S.tutor.fin_programa;
  const insignias = d.hechos.map(h => ({ h, r: S.retos.find(x => x.id === h.reto_id) })).filter(x => x.r).reverse();
  const nivel = e && e.nivel >= 0 ? e.niveles[e.nivel] : null;
  const wa = waLink(C.whatsappNancy, `Hola Nancy, quiero pedir una sesión de refuerzo para ${p.nombre}${nivel ? ' con mi beneficio: ' + nivel.texto : ''}.`);
  return `<p class="hand" style="font-size:23px">${fin ? 'Terminaron el programa el ' + esc(fechaCorta(fin)) + '. ' : ''}El aprendizaje sigue.</p>
  ${e ? `<div class="card forest" style="display:flex;flex-direction:column;gap:12px">
    <div class="row" style="justify-content:space-between;align-items:baseline"><b class="sand small">Tu beneficio para una sesión de refuerzo</b><span class="tiny muted">${e.c} ${e.c === 1 ? 'mes constante' : 'meses constantes'}</span></div>
    <ol class="escalera">${e.niveles.map((n, i) => `<li class="${i <= e.nivel ? 'on' : ''} ${i === e.nivel ? 'cur' : ''}"><span class="disc">${i <= e.nivel ? ICO.check : ''}</span><b>${n.meses} ${n.meses === 1 ? 'mes' : 'meses'}</b><span>${esc(n.texto)}</span></li>`).join('')}</ol>
    <div class="card" style="background:var(--bg)">${e.esperando ? `<b>Empieza a contar el ${esc(fechaCorta(e.inicio))}</b><p class="tiny muted" style="margin-top:4px">Un mes después de tu última sesión.</p>`
      : nivel ? `<b>Hoy tienes: sesión de refuerzo con ${esc(nivel.texto.toLowerCase())}</b><p class="tiny muted" style="margin-top:4px">Para un problema específico. Si usas tu beneficio o tomas cualquier sesión, el contador vuelve a empezar un mes después.</p>`
      : `<b>Llena el diario para subir el primer escalón</b><p class="tiny muted" style="margin-top:4px">Un mes cuenta si todas sus semanas tienen el diario lleno al menos 5 días. Si un mes no se cumple, bajas un escalón.</p>`}</div>
    ${!e.esperando && e.semActual.length ? `<div><p class="tiny muted" style="font-weight:700;margin-bottom:6px">Este mes: ${e.semActual.filter(x => x.ok).length} de ${e.semActual.length} semanas constantes</p><div class="semanas">${e.semActual.map(x => `<span class="${x.ok ? 'on' : ''}"></span>`).join('')}</div></div>` : ''}
    ${nivel && wa ? `<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Pedir mi sesión por WhatsApp</a>` : ''}
  </div>` : ''}
  <h2>Tus retos</h2>
  ${tarjetaReto(retoActual('mensual', d), 'mensual')}
  ${tarjetaReto(retoActual('semanal', d), 'semanal')}
  ${insignias.length ? `<div><p class="tiny muted" style="font-weight:700;margin-bottom:8px">Retos cumplidos</p><div class="insignias">${insignias.map(({ h, r }) => `<span class="insignia" title="${esc(h.nota)}">${esc(r.titulo.length > 28 ? r.titulo.slice(0, 26) + '…' : r.titulo)} · ${esc(mesCorto(h.periodo))}</span>`).join('')}</div></div>` : ''}`;
}
function bloqueHoras(p) {
  const h = +S.tutor.horas_sesion || 2, resto = Math.round((168 - h) * 10) / 10;
  return `<div class="card forest" style="display:flex;flex-direction:column;gap:10px">
    <p class="sand small" style="font-weight:700">Esta semana</p>
    <div class="semana-bar" role="img" aria-label="${h} horas con Nancy y ${resto} horas contigo"><span style="width:${Math.max(1.2, h / 168 * 100)}%"></span><span></span></div>
    <div class="row" style="justify-content:space-between"><span><b class="sand" style="font-size:19px">${h} h</b> con Nancy</span><span><b style="font-size:19px">${resto} h</b> contigo</span></div>
    <p class="hand">Lo que ${esc(p.nombre)} aprende, lo aprende sobre todo contigo.</p></div>`;
}
function bloqueDia(p, d, admin) {
  const x = suDia(d, p);
  const partes = [['sueno', x.sueno], ['paseo', x.act.paseo / 60], ['juego', x.act.juego / 60], ['entrenamiento', x.act.entrenamiento / 60], ['despierto', x.despierto]].map(([k, h]) => ({ k, h, n: NOMBRE_DIA[k], c: COLOR_DIA[k] }));
  const et = x.et, escala = [Math.max(4, et.min - 5), Math.min(22, et.max + 5)], rango = escala[1] - escala[0];
  const pos = v => Math.max(0, Math.min(100, (v - escala[0]) / rango * 100));
  const dentro = x.sueno >= et.min && x.sueno <= et.max;
  return `<div class="card" style="display:flex;flex-direction:column;gap:14px">
    <div><h2 style="font-size:21px">Su día en 24 horas</h2><p class="small muted" style="margin-top:2px">Calculado con su rutina y las horas de sueño que anotas.</p></div>
    <div class="row" style="gap:14px;align-items:center">${donut(partes, fmtMin(x.sueno * 60).replace(' 00', ''), 'durmiendo')}
      <ul class="leyenda">${partes.map(q => `<li><span style="background:${q.c}"></span><span class="grow">${esc(q.n)}</span><b>${esc(fmtMin(q.h * 60))}</b></li>`).join('')}</ul></div>
    <div class="card" style="background:var(--bg);display:flex;flex-direction:column;gap:10px">
      <b>¿Cuánto duerme ${esc(p.nombre)} en un día?</b>
      <div class="row"><button class="circ" data-a="${admin ? 'asueno' : 'sueno'}" data-n="-1" aria-label="Una hora menos">−</button><p class="grow" style="text-align:center;font-family:Fraunces,serif;font-size:30px;font-weight:700">${x.sueno} h</p><button class="circ" data-a="${admin ? 'asueno' : 'sueno'}" data-n="1" aria-label="Una hora más">+</button></div>
      <div class="rango" role="img" aria-label="Recomendado para un ${esc(et.txt)}: de ${et.min} a ${et.max} horas. ${dentro ? 'Está dentro del rango.' : 'Está fuera del rango.'}"><span class="zona" style="left:${pos(et.min)}%;width:${pos(et.max) - pos(et.min)}%"></span><span class="marca" style="left:calc(${pos(x.sueno)}% - 2px)"></span></div>
      <div class="row tiny muted" style="justify-content:space-between"><span>${escala[0]} h</span><span>Recomendado: ${et.min} a ${et.max} h</span><span>${escala[1]} h</span></div>
      <p class="tiny muted">Guía general: cachorros 18 a 20 h · adultos 12 a 14 h · mayores de 7 años 14 a 18 h. ${+p.horas_sueno ? '' : 'Mientras no lo cambies, usamos lo sugerido para su edad.'} Ante dudas, consulta con tu veterinario.</p>
    </div>
    ${x.clasificados ? '<p class="tiny muted">Paseo, juego y entrenamiento salen de los momentos de su rutina. Lo que no es sueño ni actividad cuenta como “despierto, tranquilo”.</p>' : '<p class="tiny muted">Cuando Nancy marque el tipo de cada momento de la rutina (paseo, juego, entrenamiento), aquí verás cuánto tiempo dedica a cada cosa.</p>'}
  </div>`;
}

/* ------------------------------------------------------------------ tutor: Progreso */
function vProgreso() {
  const p = perro();
  if (!p) return shellTutor('progreso', sinPerro());
  revisarAlEntrar();
  const d = S.d, sem = semanas(d.diario), semana = lunes(hoy());
  const estaSemana = d.diario.filter(x => lunes(x.fecha) === semana && x.calificacion);
  const cuenta = n => estaSemana.filter(x => x.calificacion === n).length;
  const objs = d.plan?.objetivos || [];
  const L = logros(d, p), sel = L[S.ui.badge] || L[0];
  shellTutor('progreso', `
  <div class="top"><div class="t"><p class="eyebrow">${d.plan ? 'Semana ' + esc(d.plan.semana) + ' de ' + esc(d.plan.sesiones) + ' del plan' : 'Tu avance'}</p><h1>Progreso de ${esc(p.nombre)}</h1></div><img src="assets/logo-verde.png" alt="Tusky"></div>
  <div class="wrap">
    ${celebracion()}
    ${selectorPerros()}
    ${S.tutor.estado === 'seguimiento' ? bloqueSeguimiento(p, d) : bloqueHoras(p)}
    <div class="card">
      <div class="row" style="align-items:baseline;gap:8px"><b style="font-family:Fraunces,serif;font-size:34px;color:var(--sand)">${sem.racha}</b><span style="font-weight:700">${sem.racha === 1 ? 'semana constante' : 'semanas constantes'}</span></div>
      <div class="dots" style="margin:12px 0 10px" aria-label="Últimas 8 semanas">${sem.lista.map((s, i) => `<span class="${s.dias >= 5 ? 'on' : ''} ${i === 7 && s.dias < 5 ? 'cur' : ''}" title="${s.dias} días"></span>`).join('')}</div>
      <p class="small muted">Una semana cuenta si llenas el diario 5 de 7 días. Esta semana vas ${sem.actual} de 5.</p>
    </div>
    ${objs.length ? `<div class="card"><h3 style="margin-bottom:10px">Objetivos con Nancy</h3>${objs.map(o => `<div class="row" style="justify-content:space-between;font-weight:700"><span>${esc(o.texto)}</span><span class="sand">${+o.progreso || 0} %</span></div><div class="bar"><i style="width:${Math.min(100, +o.progreso || 0)}%"></i></div>`).join('')}</div>` : ''}
    ${bloqueDia(p, d)}
    ${coleccion(p, d)}
    <div class="grid3">${[3, 2, 1].map(n => `<div class="stat"><b ${n === 3 ? 'class="sand"' : ''}>${cuenta(n)}</b><span class="tiny">${CALIF[n]}</span></div>`).join('')}</div>
    <p class="tiny muted" style="text-align:center;margin-top:-6px">Cómo le fue a ${esc(p.nombre)} esta semana, momento a momento</p>
    <div class="row" style="justify-content:space-between;align-items:baseline"><h2>Logros</h2><span class="small muted">${L.filter(x => x.ok).length} de ${L.length}</span></div>
    <div class="grid3">${L.map((b, i) => `<button class="badge ${b.ok ? 'got' : ''} ${i === S.ui.badge ? 'sel' : ''}" data-a="badge" data-i="${i}" aria-pressed="${i === S.ui.badge}"><span class="disc">${ICO.paw}</span>${esc(b.t)}</button>`).join('')}</div>
    <div class="card forest" aria-live="polite"><b style="font-family:Fraunces,serif;font-size:17px">${esc(sel.t)}</b><p class="small" style="margin-top:2px">${esc(sel.how)}</p><p class="hand sand" style="margin-top:4px">${sel.ok ? '¡Lo lograste!' : (sel.prog ? 'Vas ' + esc(sel.prog) + '.' : 'Todavía no. ¡Tú puedes!')}</p></div>
  </div>`);
}

/* ------------------------------------------------------------------ tutor: Historial */
function listaHistorial(items, puedeBorrar) {
  if (!items.length) return '<p class="muted">Todavía no hay entradas.</p>';
  return items.map(e => `<div class="tl"><span class="dot"></span><div class="card" style="margin-bottom:10px;padding:12px 14px">
    <div class="row" style="justify-content:space-between;align-items:baseline"><span class="tiny muted" style="font-weight:700">${esc(fechaCorta(e.fecha))}</span><span class="pill" style="background:var(--card2)">${esc(e.categoria || (e.tipo === 'clinico' ? 'Clínico' : 'Conductual'))}</span></div>
    ${e.intensidad ? `<p class="tiny sand" style="margin-top:4px;font-weight:700">Intensidad: ${esc(e.intensidad)}</p>` : ''}
    <p style="margin-top:4px;white-space:pre-line">${esc(e.detalle)}</p>
    ${e.profesional ? `<p class="tiny muted" style="margin-top:4px">Con: ${esc(e.profesional)}</p>` : ''}
    ${fotoTag(e.foto, 'Foto adjunta', 'thumb')}
    <div class="row" style="justify-content:space-between;margin-top:6px"><span class="tiny muted" style="font-weight:700">${e.autor === 'nancy' ? 'Anotado por Nancy' : 'Lo anotó el tutor'}</span>
    ${puedeBorrar(e) ? `<button class="sm ${S.ui.hdel === e.id ? 'danger' : 'ghost'}" data-a="hborrar" data-id="${esc(e.id)}">${S.ui.hdel === e.id ? '¿Borrar?' : 'Borrar'}</button>` : ''}</div>
  </div></div>`).join('');
}
const telLink = t => { const d = String(t || '').replace(/[^\d+]/g, ''); return d.length >= 7 ? 'tel:' + d : ''; };
const ROLES_EDU = ['Educador canino', 'Adiestrador', 'Etólogo', 'Paseador', 'Guardería', 'Otro'];
const datalistAliados = () => `<datalist id="aliados">${aliadosVerificados().map(a => `<option value="${esc(a.nombre)}">${esc(a.rol || '')}</option>`).join('')}</datalist>`;
function bloqueVet(p) {
  const v = p.vet_actual || {};
  if (S.ui.vedit) return `<form data-f="vet" class="card actual" style="display:flex;flex-direction:column;gap:10px">
    <div class="row" style="justify-content:space-between"><b class="sand small">Veterinaria actual</b><button type="button" class="x" data-a="vcerrar" aria-label="Cerrar">${ICO.x}</button></div>
    <div class="fields">
      <label class="f">Nombre<input name="nombre" list="aliados" value="${esc(v.nombre)}" required placeholder="Dra. Paola Paz"></label>
      <label class="f">Clínica o lugar<input name="lugar" value="${esc(v.lugar)}"></label>
      <label class="f">Teléfono o WhatsApp<input name="telefono" type="tel" value="${esc(v.telefono)}"></label>
      <label class="f">Desde cuándo la atiende<input name="desde" value="${esc(v.desde)}" placeholder="marzo de 2026"></label>
    </div>${datalistAliados()}
    <p class="tiny muted">Si cambias de veterinaria, la anterior queda guardada en tus contactos.</p>
    <button>Guardar</button></form>`;
  if (!v.nombre) return `<button class="dash" data-a="vabrir">+ Agregar su veterinaria actual</button>`;
  const wa = waLink(v.telefono), tel = telLink(v.telefono);
  return `<div class="card actual" style="display:flex;flex-direction:column;gap:10px">
    <div class="row" style="justify-content:space-between"><b class="sand small">Veterinaria actual</b><button class="line sm" data-a="vabrir">Cambiar</button></div>
    <div class="row" style="gap:12px"><span class="av-g">${ICO.hist}</span><div class="grow"><b style="font-size:17px">${esc(v.nombre)}</b>${v.lugar ? `<br><span class="small muted">${esc(v.lugar)}</span>` : ''}${esAliado(v.nombre) ? '<br>' + sello() : ''}</div></div>
    ${v.desde ? `<p class="tiny muted">Atiende a ${esc(p.nombre)} desde ${esc(v.desde)}</p>` : ''}
    ${wa || tel ? `<div class="row">${wa ? `<a class="btn sm grow" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${tel ? `<a class="btn line sm grow" href="${esc(tel)}">Llamar</a>` : ''}</div>` : ''}
  </div>`;
}
function bloqueEducadores(p) {
  const lista = p.educadores || [];
  const fila = (e, i) => `<div class="row" style="gap:12px"><span class="av-g">${esc((e.nombre || '?')[0])}</span><div class="grow"><b>${esc(e.nombre)}</b><br><span class="small muted">${esc(e.rol || '')}</span>${esAliado(e.nombre) ? '<br>' + sello() : ''}</div>
    ${waLink(e.telefono) ? `<a class="btn line sm" href="${esc(waLink(e.telefono))}" target="_blank" rel="noopener" aria-label="WhatsApp de ${esc(e.nombre)}">WhatsApp</a>` : ''}
    ${i >= 0 ? `<button class="x" data-a="equitar2" data-i="${i}" aria-label="Quitar a ${esc(e.nombre)}">${ICO.x}</button>` : ''}</div>`;
  return `<div class="card actual" style="display:flex;flex-direction:column;gap:12px">
    <div class="row" style="justify-content:space-between"><b class="sand small">Quién educa a ${esc(p.nombre)} ahora</b>${S.ui.eedit ? '' : '<button class="line sm" data-a="eabrir">+ Agregar</button>'}</div>
    <div class="row" style="gap:12px"><img src="assets/logo-placa.png" alt="" class="av-g" style="object-fit:contain;background:var(--cream)"><div class="grow"><b>${esc(pub('nancy').nombre)}</b><br><span class="small muted">Etóloga · Tusky</span></div><a class="btn sm" href="${esc(waLink(C.whatsappNancy))}" target="_blank" rel="noopener">WhatsApp</a></div>
    ${lista.map(fila).join('')}
    ${S.ui.eedit ? `<form data-f="educador" class="card" style="background:var(--bg);display:flex;flex-direction:column;gap:10px">
      <div class="fields"><label class="f">Nombre<input name="nombre" list="aliados" required></label>
      <label class="f">Rol<select name="rol">${ROLES_EDU.map(r => `<option>${r}</option>`).join('')}</select></label>
      <label class="f">Teléfono o WhatsApp<input name="telefono" type="tel"></label></div>${datalistAliados()}
      <div class="row"><button>Agregar</button><button type="button" class="ghost" data-a="ecerrar">Cancelar</button></div></form>`
      : '<p class="tiny muted">Educadores, adiestradores o paseadores que trabajan hoy con tu perro. Así Nancy sabe con quién coordinar.</p>'}
  </div>`;
}
function vHistorial() {
  const p = perro();
  if (!p) return shellTutor('historial', sinPerro());
  const t = S.ui.htab, cats = CAT[t];
  if (!cats.includes(S.ui.hcat)) S.ui.hcat = cats[0];
  const contactos = (S.tutor.contactos || []).filter(c => c.nombre);
  if (p.vet_actual?.nombre && !contactos.some(c => c.nombre === p.vet_actual.nombre)) contactos.unshift({ nombre: p.vet_actual.nombre });
  const items = S.d.historial.filter(e => e.tipo === t);
  shellTutor('historial', `
  <div class="top"><div class="t"><p class="eyebrow">${esc(p.nombre)} · todo en orden</p><h1>Historial</h1></div><img src="assets/logo-verde.png" alt="Tusky"></div>
  <div class="wrap">
    ${selectorPerros()}
    <div class="seg" role="tablist"><button role="tab" class="${t === 'clinico' ? 'on' : ''}" data-a="htab" data-t="clinico" aria-selected="${t === 'clinico'}">Clínico</button><button role="tab" class="${t === 'conductual' ? 'on' : ''}" data-a="htab" data-t="conductual" aria-selected="${t === 'conductual'}">Conductual</button></div>
    ${t === 'clinico' ? bloqueVet(p) : bloqueEducadores(p)}
    ${S.ui.hform ? `<form data-f="historial" class="card" style="border:2px solid var(--sand);display:flex;flex-direction:column;gap:12px">
      <div class="row" style="justify-content:space-between"><h2 style="font-size:20px">Algo nuevo</h2><button type="button" class="x" data-a="hcerrar" aria-label="Cerrar">${ICO.x}</button></div>
      <div class="chips" role="group" aria-label="Tipo">${cats.map(c => `<button type="button" class="chip ${c === S.ui.hcat ? 'on' : ''}" data-a="hcat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      ${t === 'conductual' ? `<div class="chips" role="group" aria-label="Intensidad">${['Leve', 'Media', 'Fuerte'].map(c => `<button type="button" class="chip ${c === S.ui.hint ? 'on' : ''}" data-a="hint" data-v="${c}">${c}</button>`).join('')}</div>` : ''}
      <label class="f">${t === 'clinico' ? '¿Qué dijo el veterinario?' : '¿Qué pasó y cómo se calmó?'}<textarea name="detalle" required placeholder="${t === 'clinico' ? 'Diagnóstico, indicaciones, dosis y por cuánto tiempo' : 'Dónde estaban, qué lo desencadenó, cuánto duró'}"></textarea></label>
      <div class="fields">
        <label class="f">Fecha<input type="date" name="fecha" value="${hoy()}" max="${hoy()}" required></label>
        ${t === 'clinico' ? `<label class="f">Profesional<select name="profesional"><option value="">—</option>${contactos.map(c => `<option>${esc(c.nombre)}</option>`).join('')}<option value="Otro">Otro</option></select></label>` : ''}
        <label class="f span">Foto o receta (opcional)<input type="file" name="foto" accept="image/*"></label>
      </div>
      <button id="hguardar">Guardar</button>
    </form>` : `<button data-a="habrir">+ Anotar algo nuevo</button>`}
    ${listaHistorial(items, e => e.autor === 'tutor')}
  </div>`);
}

/* ------------------------------------------------------------------ tutor: Perfil */
function camposPerro(p) {
  const sel = (n, l, v, ops) => `<label class="f">${l}<select name="${n}">${(ops.includes(v) || !v ? ops : [v, ...ops]).map(o => `<option ${o === v ? 'selected' : ''} value="${esc(o)}">${esc(o || '—')}</option>`).join('')}</select></label>`;
  const inp = (n, l, v) => `<label class="f">${l}<input name="${n}" value="${esc(v)}"></label>`;
  return `<div class="fields">${inp('nombre', 'Nombre', p.nombre)}${sel('especie', 'Especie', p.especie, ['Perro', 'Gato'])}<label class="f">Raza<input name="raza" list="razas" value="${esc(p.raza)}" placeholder="Escribe unas letras: “Past”…" autocomplete="off"></label>${inp('edad', 'Edad', p.edad)}${sel('sexo', 'Sexo', p.sexo, ['', 'Macho', 'Hembra'])}${sel('esterilizado', 'Esterilización', p.esterilizado, ['', 'Sí', 'No', 'No sé'])}${inp('peso', 'Peso aproximado (kg)', p.peso)}${inp('color', 'Color o señas', p.color)}${sel('origen', '¿De dónde viene?', p.origen, ['', 'Adoptado de albergue o fundación', 'Rescatado de la calle', 'De criador', 'De conocidos o regalo', 'Otro'])}${inp('llegada', '¿A qué edad llegó a casa?', p.llegada)}</div>${datalistRazas()}`;
}
function camposTutor(t, admin) {
  const inp = (n, l, v, type) => `<label class="f">${l}<input name="${n}" type="${type || 'text'}" value="${esc(v)}"></label>`;
  return `<div class="fields">${inp('nombre', 'Nombre', t.nombre)}${inp('telefono', 'WhatsApp', t.telefono, 'tel')}${admin ? inp('correo', 'Correo', t.correo, 'email') : ''}${inp('direccion', 'Barrio o dirección', t.direccion)}<label class="f">Zona<select name="zona">${ZONAS.map(z => `<option ${z === t.zona ? 'selected' : ''} value="${esc(z)}">${esc(z || '—')}</option>`).join('')}</select></label><label class="f span">¿Quiénes viven en casa? (personas, niños, otros animales)<textarea name="hogar">${esc(t.hogar)}</textarea></label></div>`;
}
function editorContactos(lista) {
  return `${lista.map((c, i) => `<div class="card" style="background:var(--bg);margin-bottom:10px" data-contacto="${i}">
    <div class="fields">
      <label class="f">Tipo<select data-c="tipo">${TIPOS_CONTACTO.map(o => `<option ${o === c.tipo ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
      <label class="f">Nombre<input data-c="nombre" value="${esc(c.nombre)}"></label>
      <label class="f">Clínica o lugar<input data-c="lugar" value="${esc(c.lugar)}"></label>
      <label class="f">Teléfono<input data-c="telefono" type="tel" value="${esc(c.telefono)}"></label>
    </div>
    <button type="button" class="ghost sm" data-a="cquitar" data-i="${i}" style="margin-top:8px">Quitar</button>
  </div>`).join('')}
  <button type="button" class="dash" data-a="cagregar">+ Agregar contacto</button>`;
}
function leerContactos() {
  return [...app.querySelectorAll('[data-contacto]')].map(el => {
    const o = {}; el.querySelectorAll('[data-c]').forEach(f => { o[f.dataset.c] = f.value.trim(); }); return o;
  });
}
function vPerfil() {
  const p = perro();
  if (!p) return shellTutor('perfil', sinPerro());
  if (!S.ui.contactos) S.ui.contactos = (S.tutor.contactos || []).map(c => ({ ...c }));
  const inf = S.d.informe;
  shellTutor('perfil', `
  <div class="card forest hero" style="border-radius:0 0 36px 28px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:22px 18px">
    <div class="ring" style="width:132px;height:132px;padding:0"><div class="ph" style="border:5px solid var(--sand)">${fotoTag(p.foto, 'Foto de ' + p.nombre) || 'Foto'}</div></div>
    <h1 style="font-size:32px;margin-top:6px">${esc(p.nombre)}</h1>
    <p class="muted">${esc([p.especie, p.raza, p.edad].filter(Boolean).join(' · '))}</p>
    <label class="btn line sm" style="margin-top:4px">Cambiar foto<input type="file" accept="image/*" data-file="fotoPerro" hidden></label>
  </div>
  <div class="wrap">
    ${selectorPerros()}
    ${inf ? tarjetaInforme(p, inf) : `<div class="card informe-link" style="border:1.5px dashed var(--sand)"><p class="tiny sand" style="font-weight:700">Perfil etológico</p><b style="display:block;font-family:Fraunces,serif;font-size:18px;margin-top:2px">Nancy está preparando el perfil de ${esc(p.nombre)}</b><p class="small muted" style="margin-top:4px">Cuando esté listo aparecerá aquí y en “Hoy”: qué lo motiva, cómo es su vínculo contigo y hacia dónde va su educación.</p></div>`}
    ${tarjetaAlimentacion(p)}
    <form data-f="perro" class="card" style="display:flex;flex-direction:column;gap:12px"><h2 style="font-size:20px">Datos de ${esc(p.nombre)}</h2>${camposPerro(p)}<button>Guardar datos</button></form>
    <form data-f="contactos" class="card"><h2 style="font-size:20px;margin-bottom:4px">Veterinarios y profesionales</h2><p class="small muted" style="margin-bottom:12px">A quién acudes. Si hace falta, Nancy se coordina con ellos.</p>
      ${editorContactos(S.ui.contactos)}
      ${(S.tutor.contactos || []).filter(c => c.telefono).map(c => waLink(c.telefono) ? `<a class="btn ghost sm" style="margin:10px 6px 0 0" href="${esc(waLink(c.telefono))}" target="_blank" rel="noopener">WhatsApp: ${esc(c.nombre || c.tipo)}</a>` : '').join('')}
      <button style="margin-top:12px" class="full">Guardar contactos</button></form>
    <form data-f="tutor" class="card" style="display:flex;flex-direction:column;gap:12px"><h2 style="font-size:20px">Tus datos</h2>${camposTutor(S.tutor, false)}<button>Guardar mis datos</button></form>
    <a class="btn ghost" href="${esc(waLink(C.whatsappNancy))}" target="_blank" rel="noopener">Escribir a Nancy por WhatsApp</a>
    <button class="link" data-a="salir">Cerrar sesión</button>
  </div>`);
}

function htmlInforme(inf, p) {
  const secs = inf.secciones || [];
  const foto = inf.foto || p.foto;
  return `${foto ? `<div class="placa-sm">${fotoTag(foto, 'Foto de ' + p.nombre)}</div>` : ''}
  <div style="text-align:center"><h1 style="font-size:30px">${esc(inf.titulo || 'Perfil etológico de ' + p.nombre)}</h1>
  <p class="small muted" style="margin-top:6px">Por Nancy Cárdenas, etóloga · ${esc(fechaCorta(String(inf.actualizado || hoy()).slice(0, 10)))}</p></div>
  ${secs.length > 2 ? `<nav class="indice" aria-label="Secciones del informe">${secs.map((s, i) => `<a href="#" data-a="bajar" data-to="sec-${i}">${esc(s.titulo)}</a>`).join('')}</nav>` : ''}
  <article class="informe" style="display:flex;flex-direction:column;gap:18px">
    ${secs.map((s, i) => i === secs.length - 1 && secs.length > 1
      ? `<section id="sec-${i}" class="card sandc"><h2 style="font-size:20px;margin-bottom:6px">${esc(s.titulo)}</h2>${parrafos(s.texto)}<p class="hand" style="margin-top:10px">Entender a ${esc(p.nombre)} es el primer paso.</p></section>`
      : `<section id="sec-${i}"><h2 style="font-size:20px;margin-bottom:6px;color:var(--sand)">${esc(s.titulo)}</h2>${parrafos(s.texto)}</section>`).join('')}
  </article>`;
}
function vInforme() {
  const p = perro(), inf = S.d?.informe;
  if (!p || !inf) return ir('#/perfil');
  try { localStorage.setItem('tusky_inf_' + p.id, String(inf.actualizado || '')); } catch (e) {}
  shellTutor('perfil', `<div class="top"><a href="#/perfil" class="btn ghost sm" style="border:0">← ${esc(p.nombre)}</a><span class="grow"></span><img src="assets/logo-verde.png" alt="Tusky"></div>
  <div class="wrap">${htmlInforme(inf, p)}
  <a class="btn line" href="${esc(waLink(C.whatsappNancy, 'Hola Nancy, tengo una duda sobre el informe de ' + p.nombre + '.'))}" target="_blank" rel="noopener">¿Dudas sobre el informe? Escríbeme</a></div>`);
}

/* ------------------------------------------------------------------ panel de Nancy */
async function cargarTutores() {
  const { data, error } = await sb.from('tutores').select('*, perros(id,nombre,foto,creado)').order('creado', { ascending: false });
  if (error) console.error(error);
  S.A.tutores = (data || []).map(t => ({ ...t, perros: (t.perros || []).sort((a, b) => String(a.creado).localeCompare(String(b.creado))) }));
}
function shellAdmin(activo, cuerpo) {
  pintar(`<header class="ahead"><img src="assets/logo-verde.png" alt="Tusky"><div><p class="eyebrow">Etología aplicada y educación para tutores</p><p style="font-family:Fraunces,serif;font-size:22px;font-weight:700">Panel de Nancy</p></div>
    <nav aria-label="Panel">${[['tutores', '#/admin', 'Tutores'], ['nuevo', '#/admin/nuevo', 'Crear tutor'], ['seguimiento', '#/admin/seguimiento', 'Seguimiento'], ['tarjetas', '#/admin/tarjetas', 'Tarjetas'], ['adopcion', '#/admin/adopcion', 'Adopción'], ['pagina', '#/admin/pagina', 'Página']].map(([k, h, l]) => `<a href="${h}" class="${activo === k ? 'on' : ''}" ${activo === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}<a href="#/admin" data-a="salir">Salir</a></nav></header>
  <div class="wrap wide">${cuerpo}</div>`);
}
function listaTutores(selId) {
  if (!S.A.tutores.length) return '<p class="muted small">Todavía no creaste tutores.</p>';
  return `<ul class="tlist">${S.A.tutores.map(t => `<li><a href="#/admin/t/${esc(t.id)}" class="${t.id === selId ? 'on' : ''}"><span class="av">${t.perros[0] ? fotoTag(t.perros[0].foto, '') || esc((t.perros[0].nombre || '?')[0]) : '?'}</span><span class="grow"><b>${esc(t.perros.map(p => p.nombre).join(', ') || 'Sin perro')}</b><span class="tiny muted">${esc(t.nombre)} · ${t.user_id ? 'conectado' : '<span class="sand">sin conectar</span>'}${t.perros.some(p => p.adopcion?.activo) ? ' · <span class="sand">en adopción</span>' : ''}</span></span></a></li>`).join('')}</ul>`;
}
function vAdminInicio() {
  S.A.nuevo = null;
  shellAdmin('tutores', `<div class="adm"><aside class="card"><h3 style="margin-bottom:10px">Tus tutores</h3>${listaTutores()}</aside>
  <section style="display:flex;flex-direction:column;gap:14px">${tarjetaMetrica()}<div class="card"><h2>Bienvenida, Nancy</h2>
    <ol style="line-height:1.8;padding-left:20px;margin-top:10px">
      <li>Toca <b>Crear tutor</b>, carga sus datos y los de su perro, y elige una rutina tipo.</li>
      <li>Copia el mensaje con el código y mándaselo por WhatsApp.</li>
      <li>El tutor entra, escribe el código y crea su contraseña.</li>
      <li>Desde aquí ajustas su rutina, sus ejercicios, el plan, las notas y el perfil etológico.</li>
    </ol>
    <a class="btn" href="#/admin/nuevo" style="margin-top:14px">Crear tutor</a></div></section></div>`);
}

/* ------------------------------------------------------------------ panel: métrica */
async function cargarMetrica() {
  const semPasada = addDays(lunes(hoy()), -7);
  const { data, error } = await sb.from('diario').select('perro_id,fecha').eq('hecho', true).gte('fecha', semPasada).lt('fecha', lunes(hoy()));
  if (error) { console.error(error); return; }
  const dias = new Map();
  (data || []).forEach(x => { if (!dias.has(x.perro_id)) dias.set(x.perro_id, new Set()); dias.get(x.perro_id).add(x.fecha); });
  const activos = S.A.tutores.filter(t => t.user_id && !t.bloqueado).flatMap(t => t.perros);
  const ok = activos.filter(p => (dias.get(p.id)?.size || 0) >= 5).length;
  S.A.metrica = { ok, total: activos.length };
  if (ruta().parts.length === 1) route();
}
function tarjetaMetrica() {
  const m = S.A.metrica;
  if (!m) { if (!S.A.metricaCargando) { S.A.metricaCargando = true; cargarMetrica(); } return '<div class="card"><p class="muted small">Calculando la constancia de la semana pasada…</p></div>'; }
  const pct = m.total ? Math.round(m.ok / m.total * 100) : 0;
  return `<div class="card forest"><p class="eyebrow">Constancia de la semana pasada</p>
    <p style="font-family:Fraunces,serif;font-size:40px;font-weight:700" class="sand">${pct}%</p>
    <p class="small">${m.ok} de ${m.total} perros con el diario lleno al menos 5 días. Así sabrás si las recompensas y los avisos están funcionando.</p></div>`;
}

/* ------------------------------------------------------------------ panel: Adopción */
function vAdminAdopcion() {
  if (!S.A.adopM && !S.A.adopCargando) { S.A.adopCargando = true; cargarAdopcion(true).then(l => { S.A.adopM = new Map(l.map(x => [x.id, x])); S.A.adopCargando = false; route(); }); }
  const filas = S.A.tutores.flatMap(t => t.perros.filter(p => p.adopcion?.activo).map(p => ({ t, p })));
  const card = ({ t, p }) => {
    const x = S.A.adopM?.get(p.id), m = x ? monitorAdop(x) : null, a = p.adopcion || {};
    return `<div class="card row wrapr" style="gap:14px;align-items:flex-start">
      <span class="av" style="width:64px;height:64px">${a.foto ? `<img src="${esc(pubUrl(a.foto))}" alt="">` : fotoTag(p.foto, '') || esc(p.nombre[0])}</span>
      <div class="grow" style="min-width:200px"><b style="font-size:18px">${esc(p.nombre)}</b> <span class="pill ${a.estado === 'adoptado' ? '' : 'sandp'}">${esc(EDO_ADOP[a.estado] || EDO_ADOP.disponible)}</span>
        <p class="tiny muted" style="margin-top:2px">${esc(t.nombre)}${t.user_id ? '' : ' · sin conectar'}</p>
        ${m ? `<p class="small" style="margin-top:6px"><span class="moni ${m.nivel}"><span class="dot"></span>${esc(m.titulo)}</span></p><p class="tiny muted" style="margin-top:4px">${esc(m.detalle)}${m.sesiones ? ' · ' + esc(m.sesiones) : ''}</p>` : a.estado === 'adoptado' ? '<p class="tiny muted">No aparece en la página pública.</p>' : '<p class="tiny muted">Calculando…</p>'}
        ${!a.foto ? '<p class="tiny" style="color:#E89A85;margin-top:4px">Le falta la foto pública.</p>' : ''}${!a.adoptante ? '<p class="tiny" style="color:#E89A85">Le falta el perfil de adoptante sugerido.</p>' : ''}</div>
      <div class="row wrapr"><a class="btn sm" href="#/admin/t/${esc(t.id)}/datos?p=${esc(p.id)}">Editar ficha</a><a class="btn ghost sm" href="#/admin/t/${esc(t.id)}/diario?p=${esc(p.id)}">Ver diario</a>${a.estado !== 'adoptado' ? `<a class="btn ghost sm" href="#/adopcion/${esc(p.id)}" target="_blank" rel="noopener">Ver público</a>` : ''}</div></div>`;
  };
  shellAdmin('adopcion', `<div style="display:flex;flex-direction:column;gap:16px;max-width:1000px">
    <div class="row wrapr" style="justify-content:space-between"><div><h1>Perros en adopción</h1><p class="muted">Lo que ve el público: foto, datos básicos, perfil etológico publicado, adoptante sugerido y cuánto se está trabajando con él.</p></div>
      <a class="btn ghost" href="#/adopcion" target="_blank" rel="noopener">Ver la página pública</a></div>
    ${filas.length ? filas.map(card).join('') : '<div class="msg">Todavía no hay perros en adopción.</div>'}
    <div class="card"><h2 style="font-size:19px">Cómo publicar un perro en adopción</h2>
      <ol style="line-height:1.8;padding-left:20px;margin-top:8px">
        <li>En <b>Crear tutor</b>, crea al refugio u hogar temporal como tutor (por ejemplo “Hogar temporal de Carla”) con el perro.</li>
        <li>Mándale el código: así anotan su rutina y tú ves si se está trabajando con él.</li>
        <li>En la ficha del perro → <b>Datos y código</b> → <b>Ficha de adopción</b>, actívala, escribe el adoptante sugerido y guarda.</li>
        <li>Publica su perfil etológico (pestaña <b>Perfil etológico</b>, “Visible para el tutor”) para que también aparezca en la página pública.</li>
      </ol></div>
  </div>`);
}
async function guardarAdopcion(a, msg) {
  const { data, error } = await sb.from('perros').update({ adopcion: a }).eq('id', S.A.perroId).select().single();
  if (error) return fallo(error);
  S.A.perro = data; S.adop = null; S.A.adopM = null;
  await cargarTutores(); toast(msg); route();
}
async function copiarFotoPublica(path) {
  const { data, error } = await sb.storage.from('fotos').download(path);
  if (error) throw error;
  const dest = 'adopcion/' + uid() + '.jpg';
  const r = await sb.storage.from('publico').upload(dest, data, { contentType: 'image/jpeg' });
  if (r.error) throw r.error;
  return dest;
}
function fichaAdopcion(p) {
  const a = p.adopcion || {};
  return `<form data-f="aadopcion" class="card" style="display:flex;flex-direction:column;gap:12px">
    <div class="row wrapr" style="justify-content:space-between"><h2>Ficha de adopción</h2><label class="row" style="font-weight:700;min-height:44px"><input type="checkbox" name="activo" ${a.activo ? 'checked' : ''}> ${esc(p.nombre)} está en adopción</label></div>
    <div class="row wrapr" style="gap:14px">
      <span class="av" style="width:84px;height:84px">${a.foto ? `<img src="${esc(pubUrl(a.foto))}" alt="Foto pública">` : '<span class="tiny">Sin foto pública</span>'}</span>
      <div style="display:flex;flex-direction:column;gap:6px">${p.foto ? '<button type="button" class="line sm" data-a="adopfoto">Usar su foto de perfil</button>' : ''}<label class="btn dash sm">Subir otra foto<input type="file" accept="image/*" data-file="fotoAdop" hidden></label>
      <span class="tiny muted">La foto del perfil es privada; aquí se hace una copia pública.</span></div></div>
    <div class="fields">
      <label class="f">Estado<select name="estado">${Object.entries(EDO_ADOP).map(([k, l]) => `<option value="${k}" ${(a.estado || 'disponible') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f">En una frase (aparece escrita a mano)<input name="resumen" value="${esc(a.resumen)}" placeholder="Tranquila, curiosa y muy cariñosa con quien conoce"></label>
      <label class="f span">Perfil de adoptante sugerido<textarea name="adoptante" rows="5" placeholder="Hogar tranquilo, sin niños pequeños, con experiencia o ganas de aprender sobre perros miedosos…">${esc(a.adoptante)}</textarea></label>
      <label class="f span">Notas privadas (no se publican)<textarea name="notas" rows="2">${esc(a.notas)}</textarea></label>
    </div>
    <p class="tiny muted">En la página pública también aparece su perfil etológico, si está visible, y cuántos días se registró su rutina en las últimas dos semanas.</p>
    <button style="align-self:flex-start">Guardar ficha de adopción</button></form>`;
}

/* ------------------------------------------------------------------ panel: Página */
function vAdminPagina() {
  if (!S.A.pag) S.A.pag = JSON.parse(JSON.stringify({ como: pub('como'), nancy: pub('nancy'), equipo: { personas: pub('equipo').personas || [] } }));
  const g = S.A.pag, n = g.nancy;
  shellAdmin('pagina', `<div style="display:flex;flex-direction:column;gap:16px;max-width:980px">
    <div class="row wrapr" style="justify-content:space-between"><div><h1>Tu página de inicio</h1><p class="muted">Lo que ve cualquier persona antes de entrar. Los cambios se publican al guardar.</p></div>
      <div class="row"><a class="btn ghost" href="${esc(location.origin + location.pathname)}" target="_blank" rel="noopener">Ver la portada</a><button data-a="pguardar">Guardar cambios</button></div></div>
    <section class="card" style="display:flex;flex-direction:column;gap:12px"><h2>Nuestra forma de trabajo</h2>
      <div class="fields"><label class="f">Horas de sesión por semana (en la portada)<input type="number" step="0.5" min="0.5" max="40" data-pg="horas" value="${esc(g.como.horas)}"></label>
      <label class="f">Frase principal<input data-pg="frase" value="${esc(g.como.frase)}"></label>
      <label class="f span">Lo que esperamos del tutor (una línea por punto)<textarea data-pg="puntos" rows="4">${esc((g.como.puntos || []).join('\n'))}</textarea></label></div>
      <p class="tiny muted">Las horas de cada tutor en particular se cambian en su ficha, en “Datos y código”.</p></section>
    <section class="card" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px">
      <div style="display:flex;flex-direction:column;align-items:center;gap:10px">
        <div class="nfoto sm">${n.foto ? `<img src="${esc(pubUrl(n.foto))}" alt="Tu foto">` : '<span class="muted small">Tu foto</span>'}</div>
        <label class="btn dash sm">Subir foto<input type="file" accept="image/*" data-file="fotoNancy" hidden></label></div>
      <div style="display:flex;flex-direction:column;gap:10px"><h2>Quién te acompaña</h2>
        <div class="fields"><label class="f">Nombre<input data-pg="nombre" value="${esc(n.nombre)}"></label><label class="f">Título o especialidad<input data-pg="titulo" value="${esc(n.titulo)}"></label></div>
        <label class="f">Presentación (deja una línea en blanco entre párrafos)<textarea data-pg="resumen" rows="12">${esc(n.resumen)}</textarea></label></div></section>
    <section class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="row" style="justify-content:space-between"><h2>Equipo y aliados</h2><button class="dash sm" data-a="pagregar">+ Agregar persona</button></div>
      ${g.equipo.personas.map((x, i) => `<div class="card" style="background:var(--bg);display:grid;grid-template-columns:90px minmax(0,1fr);gap:12px" data-persona="${i}">
        <div style="display:flex;flex-direction:column;gap:6px;align-items:center">${x.foto ? `<img src="${esc(pubUrl(x.foto))}" alt="" class="av-g" style="width:72px;height:72px">` : '<span class="av-g" style="width:72px;height:72px"></span>'}
          <label class="btn dash sm">Foto<input type="file" accept="image/*" data-file="fotoAliado" data-i="${i}" hidden></label></div>
        <div style="display:flex;flex-direction:column;gap:8px"><div class="fields"><label class="f">Nombre<input data-pp="nombre" value="${esc(x.nombre)}"></label><label class="f">Rol<input data-pp="rol" value="${esc(x.rol)}" placeholder="Médica veterinaria"></label></div>
          <label class="f">Resumen académico<textarea data-pp="resumen" rows="3">${esc(x.resumen)}</textarea></label>
          <div class="row wrapr"><label class="row" style="font-weight:700;min-height:44px"><input type="checkbox" data-pp="verificado" ${x.verificado ? 'checked' : ''}> ${sello()}</label><span class="grow"></span><button class="ghost sm" data-a="pquitar" data-i="${i}">Quitar</button></div></div>
      </div>`).join('') || '<p class="muted small">Si no agregas a nadie, esta sección no aparece en la portada.</p>'}
      <p class="tiny muted">Con el sello marcado, el profesional aparece verificado en la portada y en el historial de los tutores que lo tengan como veterinario o educador (si escriben el nombre igual).</p></section>
  </div>`);
}
function sincronizarPagina() {
  const g = S.A.pag; if (!g || !app.querySelector('[data-pg]')) return;
  const v = k => app.querySelector(`[data-pg="${k}"]`)?.value ?? '';
  g.como = { horas: +v('horas') || 2, frase: v('frase').trim(), puntos: v('puntos').split('\n').map(x => x.trim()).filter(Boolean) };
  Object.assign(g.nancy, { nombre: v('nombre').trim(), titulo: v('titulo').trim(), resumen: v('resumen').trim() });
  g.equipo.personas = [...app.querySelectorAll('[data-persona]')].map((el, i) => {
    const o = { ...g.equipo.personas[i] };
    el.querySelectorAll('[data-pp]').forEach(f => { o[f.dataset.pp] = f.type === 'checkbox' ? f.checked : f.value.trim(); });
    return o;
  });
}

/* ------------------------------------------------------------------ panel: Seguimiento */
function vAdminSeguimiento() {
  if (!S.A.seg) S.A.seg = { escalera: JSON.parse(JSON.stringify(pub('escalera'))), retos: null };
  const g = S.A.seg;
  if (!g.retos && !g.cargando) { g.cargando = true; sb.from('retos').select('*').order('orden').then(({ data }) => { g.retos = (data || []).map(r => ({ ...r })); g.cargando = false; route(); }); }
  const filas = S.A.tutores.map(t => {
    const estado = t.bloqueado ? '<span class="pill" style="background:#7a3b2e">En pausa (6 meses sin uso)</span>' : t.estado === 'seguimiento' ? '<span class="pill sandp">En seguimiento</span>' : '<span class="pill">En programa</span>';
    const acc = t.bloqueado ? `<button class="sm" data-a="sreactivar" data-id="${esc(t.id)}">Reactivar (pagó 10 Bs)</button>`
      : t.estado === 'seguimiento' ? `<button class="sm" data-a="ssesion" data-id="${esc(t.id)}">Registrar sesión</button><button class="ghost sm" data-a="sprograma" data-id="${esc(t.id)}">Volver a programa</button>`
      : `<button class="line sm" data-a="scerrar" data-id="${esc(t.id)}">Cerrar programa</button>`;
    return `<tr><td><b>${esc(t.perros.map(p => p.nombre).join(', ') || 'Sin perro')}</b><br><span class="tiny muted">${esc(t.nombre)}</span></td><td>${estado}</td>
      <td class="small">${t.fin_programa ? 'Cierre: ' + esc(fechaCorta(t.fin_programa)) + '<br>' : ''}${t.ultima_sesion ? 'Última sesión: ' + esc(fechaCorta(t.ultima_sesion)) + '<br>' : ''}<span class="tiny muted">Último uso: ${t.ultimo_acceso ? esc(fechaCorta(String(t.ultimo_acceso).slice(0, 10))) : '—'}</span></td>
      <td><div class="row wrapr">${acc}</div></td></tr>`;
  }).join('');
  shellAdmin('seguimiento', `<div style="display:flex;flex-direction:column;gap:16px">
    <div><h1>Seguimiento</h1><p class="muted">Cuando un tutor termina su programa, sigue usando el portal con retos y una escalera de beneficios para sesiones de refuerzo.</p></div>
    <section class="card"><h2 style="margin-bottom:10px">Tutores</h2>
      <div style="overflow-x:auto"><table class="d seg-t"><thead><tr><th>Perro y tutor</th><th>Etapa</th><th>Fechas</th><th>Acciones</th></tr></thead><tbody>${filas || '<tr><td colspan="4" class="muted">Todavía no hay tutores.</td></tr>'}</tbody></table></div>
      <p class="tiny muted" style="margin-top:8px">“Registrar sesión” reinicia la escalera: vuelve a contar un mes después. Tras 6 meses sin ningún uso, el acceso se pausa solo; al reactivar, el tutor recupera todo su historial.</p></section>
    <section class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="row wrapr" style="justify-content:space-between"><h2>Escalera de beneficios</h2><button data-a="esguardar">Guardar escalera</button></div>
      <p class="small muted">Para una sesión de refuerzo por un problema específico. Un mes cuenta si todas sus semanas tienen el diario lleno al menos 5 días.</p>
      <div class="niveles">${g.escalera.niveles.map((n, i) => `<div class="card" style="background:var(--bg);display:flex;flex-direction:column;gap:8px" data-nivel="${i}">
        <label class="f">Meses constantes<input type="number" min="1" max="24" data-nv="meses" value="${esc(n.meses)}"></label>
        <label class="f">Beneficio<input data-nv="texto" value="${esc(n.texto)}"></label>
        <label class="row tiny" style="font-weight:700"><input type="checkbox" data-nv="sin_fallas" ${n.sin_fallas ? 'checked' : ''}> Solo sin ningún mes fallado</label>
        <button class="ghost sm" data-a="nquitar" data-i="${i}">Quitar</button></div>`).join('')}
        <button class="dash" data-a="nagregar">+ Escalón</button></div>
      <label class="f" style="max-width:360px">Si un mes no se cumple<select id="falla"><option value="baja" ${g.escalera.falla !== 'cero' ? 'selected' : ''}>Baja un escalón</option><option value="cero" ${g.escalera.falla === 'cero' ? 'selected' : ''}>Vuelve a empezar desde cero</option></select></label>
    </section>
    <section class="card" style="display:flex;flex-direction:column;gap:10px">
      <div class="row wrapr" style="justify-content:space-between"><h2>Biblioteca de retos</h2><div class="row"><button class="dash sm" data-a="retagregar">+ Nuevo reto</button><button data-a="retguardar">Guardar retos</button></div></div>
      <p class="small muted">Cada semana y cada mes el portal propone a cada tutor en seguimiento un reto que todavía no hizo.</p>
      ${g.retos ? g.retos.map((r, i) => `<div class="card" style="background:var(--bg)" data-reto="${i}"><div class="fields">
        <label class="f">Reto<input data-rt="titulo" value="${esc(r.titulo)}"></label>
        <label class="f">Frecuencia<select data-rt="frecuencia"><option value="semanal" ${r.frecuencia === 'semanal' ? 'selected' : ''}>Semanal</option><option value="mensual" ${r.frecuencia === 'mensual' ? 'selected' : ''}>Mensual</option></select></label>
        <label class="f span">Indicación<textarea data-rt="descripcion" rows="2">${esc(r.descripcion)}</textarea></label></div>
        <div class="row" style="margin-top:6px"><label class="row tiny" style="font-weight:700"><input type="checkbox" data-rt="activo" ${r.activo !== false ? 'checked' : ''}> Activo</label><span class="grow"></span><button class="ghost sm" data-a="retquitar" data-i="${i}">Quitar</button></div></div>`).join('') : '<p class="muted small">Cargando…</p>'}
    </section></div>`);
}
function sincronizarSeguimiento() {
  const g = S.A.seg; if (!g) return;
  if (app.querySelector('[data-nivel]')) g.escalera.niveles = [...app.querySelectorAll('[data-nivel]')].map(el => ({ meses: +el.querySelector('[data-nv=meses]').value || 1, texto: el.querySelector('[data-nv=texto]').value.trim(), sin_fallas: el.querySelector('[data-nv=sin_fallas]').checked }));
  const f = app.querySelector('#falla'); if (f) g.escalera.falla = f.value;
  if (g.retos && app.querySelector('[data-reto]')) g.retos = [...app.querySelectorAll('[data-reto]')].map((el, i) => ({ ...g.retos[i], titulo: el.querySelector('[data-rt=titulo]').value.trim(), frecuencia: el.querySelector('[data-rt=frecuencia]').value, descripcion: el.querySelector('[data-rt=descripcion]').value.trim(), activo: el.querySelector('[data-rt=activo]').checked }));
}

/* ------------------------------------------------------------------ panel: Tarjetas */
function vAdminTarjetas() {
  if (!S.A.tarj) { S.A.tarj = { lista: null }; sb.from('tarjetas').select('*').order('orden').then(({ data }) => { S.A.tarj.lista = (data || []).map(t => ({ ...t })); route(); }); }
  const L = S.A.tarj.lista;
  shellAdmin('tarjetas', `<div style="display:flex;flex-direction:column;gap:16px">
    <div class="row wrapr" style="justify-content:space-between"><div><h1>Tarjetas de recompensa</h1><p class="muted">Información útil que el tutor desbloquea al cumplir la semana (o el mes, en seguimiento). A veces llega una de sorpresa al registrar.</p></div>
      <div class="row"><button class="dash" data-a="tagregar">+ Nueva tarjeta</button><button data-a="tguardar">Guardar tarjetas</button></div></div>
    ${L ? L.map((t, i) => `<div class="card" data-tarj="${i}" style="display:flex;flex-direction:column;gap:10px"><div class="fields">
      <label class="f">Tipo<select data-tj="tipo">${Object.entries(TIPO_TARJETA).map(([k, l]) => `<option value="${k}" ${t.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f">Título<input data-tj="titulo" value="${esc(t.titulo)}"></label>
      <label class="f span">Texto<textarea data-tj="texto" rows="3">${esc(t.texto)}</textarea></label>
      <label class="f">Consejo para la semana<input data-tj="consejo" value="${esc(t.consejo)}"></label>
      <label class="f">Solo para la raza (vacío = para todos)<input data-tj="raza" list="razas" value="${esc(t.raza)}"></label>
      <label class="f span">Enlace (para cuentas a seguir)<input data-tj="enlace" type="url" value="${esc(t.enlace)}" placeholder="https://www.instagram.com/…"></label></div>
      <div class="row"><label class="row tiny" style="font-weight:700"><input type="checkbox" data-tj="activa" ${t.activa !== false ? 'checked' : ''}> Activa</label><span class="grow"></span><button class="ghost sm" data-a="tquitar" data-i="${i}">Quitar</button></div></div>`).join('') + datalistRazas() : '<p class="muted">Cargando…</p>'}
  </div>`);
}
function sincronizarTarjetas() {
  const L = S.A.tarj?.lista; if (!L || !app.querySelector('[data-tarj]')) return;
  S.A.tarj.lista = [...app.querySelectorAll('[data-tarj]')].map((el, i) => {
    const o = { ...L[i] };
    el.querySelectorAll('[data-tj]').forEach(f => { o[f.dataset.tj] = f.type === 'checkbox' ? f.checked : f.value.trim(); });
    return o;
  });
}

function codigoNuevo() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = ''; const r = crypto.getRandomValues(new Uint32Array(4));
  r.forEach(n => { s += A[n % A.length]; });
  return 'TSK-' + s;
}
function mensajeInvitacion(t, perroNombre) {
  return `¡Hola, ${(t.nombre || '').split(' ')[0]}! Ya está lista la ficha de ${perroNombre || 'tu perro'} en el portal de Tusky.\n\n1. Entra a ${location.origin}\n2. Toca “Tengo un código” y escribe: ${t.codigo}\n3. Crea tu contraseña.\n\nAhí vas a llevar su diario, sus ejercicios y su historial. Cualquier duda, me escribes.\nNancy`;
}
function tarjetaCodigo(t, perroNombre) {
  const msg = mensajeInvitacion(t, perroNombre), wa = waLink(t.telefono, msg);
  return `<div class="card forest" style="display:flex;flex-direction:column;gap:10px">
    <p class="eyebrow">Código de invitación</p><p class="code">${esc(t.codigo)}</p>
    <p class="small">Se usa una sola vez. ${t.user_id ? 'Este tutor ya está conectado.' : 'Esperando que ' + esc((t.nombre || 'el tutor').split(' ')[0]) + ' se conecte.'}</p>
    ${t.user_id ? '' : `<p class="bubble">${esc(msg)}</p>
    <div class="row wrapr"><button data-a="copiar" data-txt="${esc(msg)}">Copiar mensaje</button>${wa ? `<a class="btn line" href="${esc(wa)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>` : ''}</div>`}
  </div>`;
}

function vAdminNuevo() {
  const n = S.A.nuevo;
  if (n) {
    return shellAdmin('nuevo', `<div class="adm"><aside class="card"><h3 style="margin-bottom:10px">Tus tutores</h3>${listaTutores(n.t.id)}</aside>
    <section style="display:flex;flex-direction:column;gap:14px"><h1>Perfil creado</h1>${tarjetaCodigo(n.t, n.perro)}
    <div class="row wrapr"><a class="btn" href="#/admin/t/${esc(n.t.id)}">Abrir ficha de ${esc(n.perro)}</a><button class="ghost" data-a="otronuevo">Crear otro tutor</button></div></section></div>`);
  }
  shellAdmin('nuevo', `<div class="adm"><aside class="card"><h3 style="margin-bottom:10px">Tus tutores</h3>${listaTutores()}</aside>
  <form data-f="nuevo" style="display:flex;flex-direction:column;gap:14px">
    <h1>Nuevo tutor</h1><p class="muted">Llena lo que ya sabes. El tutor completa el resto cuando entra con su código.</p>
    <div class="card"><h3 style="margin-bottom:10px">Tutor</h3><div class="fields">
      <label class="f">Nombre<input name="t_nombre" required></label><label class="f">WhatsApp<input name="t_telefono" type="tel" placeholder="71234567"></label>
      <label class="f">Correo (opcional)<input name="t_correo" type="email"></label>
      <label class="f">Zona<select name="t_zona">${ZONAS.map(z => `<option value="${esc(z)}">${esc(z || '—')}</option>`).join('')}</select></label></div></div>
    <div class="card"><h3 style="margin-bottom:10px">Perro</h3><div class="fields">
      <label class="f">Nombre<input name="p_nombre" required></label><label class="f">Especie<select name="p_especie"><option>Perro</option><option>Gato</option></select></label>
      <label class="f">Raza<input name="p_raza" list="razas" autocomplete="off" placeholder="Escribe unas letras: “Past”…"></label>${datalistRazas()}<label class="f">Edad<input name="p_edad"></label>
      <label class="f">Sexo<select name="p_sexo"><option value="">—</option><option>Macho</option><option>Hembra</option></select></label>
      <label class="f span">Motivo de consulta, en palabras del tutor<textarea name="motivo"></textarea></label></div></div>
    <div class="card"><h3 style="margin-bottom:10px">Lo que ya sé (opcional)</h3><div class="fields">
      <label class="f">Primera entrada del historial clínico<textarea name="h_clinico"></textarea></label>
      <label class="f">Primera entrada del historial conductual<textarea name="h_conductual"></textarea></label>
      <label class="f span">Rutina tipo<select name="plantilla"><option value="">Ninguna (la armo después)</option>${Object.keys(PLANTILLAS).map(k => `<option>${esc(k)}</option>`).join('')}</select></label></div></div>
    <button style="align-self:flex-start;padding:0 26px">Crear perfil y generar código</button>
  </form></div>`);
}

async function vAdminTutor(id, tab, perroQ) {
  S.A.nuevo = null;
  const t = S.A.tutores.find(x => x.id === id);
  if (!t) { await cargarTutores(); if (!S.A.tutores.find(x => x.id === id)) return ir('#/admin'); return vAdminTutor(id, tab, perroQ); }
  const pid = perroQ && t.perros.find(p => p.id === perroQ) ? perroQ : t.perros[0]?.id;
  if (S.A.tutor !== id || S.A.perroId !== pid || !S.A.d) {
    S.A.tutor = id; S.A.perroId = pid; S.A.d = null; S.A.draft = null; S.A.del = false; S.A.preview = false;
    shellAdmin('tutores', '<p class="muted">Cargando…</p>');
    if (pid) {
      S.A.d = await cargarDatosPerro(pid, false);
      const { data: full } = await sb.from('perros').select('*').eq('id', pid).single();
      S.A.perro = full;
    } else { S.A.d = { rutina: [], ejercicios: [], plan: null, notas: [], diario: [], historial: [], informe: null }; S.A.perro = null; }
    iniciarBorradores();
  }
  const p = S.A.perro;
  const tabs = [['rutina', 'Rutina y ejercicios'], ['plan', 'Plan y notas'], ['diario', 'Diario'], ['historial', 'Historial'], ['informe', 'Perfil etológico'], ['datos', 'Datos y código']];
  const base = '#/admin/t/' + id;
  const qp = pid ? '?p=' + pid : '';
  let cuerpo = '';
  if (!p && tab !== 'datos') cuerpo = '<div class="msg">Este tutor todavía no tiene perros. Agrégalo en “Datos y código”.</div>';
  else if (tab === 'rutina') cuerpo = (p ? `<details class="card adia" ${S.A.diaAbierto ? 'open' : ''}><summary data-a="adia"><b>Su día en 24 horas</b> <span class="tiny muted">Lo mismo que ve el tutor en Progreso. Toca para ${S.A.diaAbierto ? 'cerrar' : 'abrir'}.</span></summary>${bloqueDia(p, S.A.d, true)}</details>` : '') + aRutina();
  else if (tab === 'plan') cuerpo = aPlan();
  else if (tab === 'diario') cuerpo = aDiario();
  else if (tab === 'historial') cuerpo = aHistorial();
  else if (tab === 'informe') cuerpo = aInforme(p);
  else cuerpo = aDatos(t, p);
  shellAdmin('tutores', `<div class="adm"><aside class="card"><h3 style="margin-bottom:10px">Tus tutores</h3>${listaTutores(id)}</aside>
  <section style="display:flex;flex-direction:column;gap:14px">
    <div class="row wrapr" style="gap:14px"><span class="av" style="width:64px;height:64px;border:3px solid var(--sand)">${p ? fotoTag(p.foto, '') || esc((p.nombre || '?')[0]) : '?'}</span>
      <div class="grow"><h1>${esc(p?.nombre || t.nombre)}</h1><p class="muted">${esc([t.nombre, t.telefono, t.zona].filter(Boolean).join(' · '))} · ${t.user_id ? 'conectado' : 'sin conectar'}</p></div>
      ${t.perros.length > 1 ? `<div class="chips">${t.perros.map(x => `<a class="chip ${x.id === pid ? 'on' : ''}" href="${base}/${tab}?p=${esc(x.id)}" style="text-decoration:none;display:inline-flex;align-items:center">${esc(x.nombre)}</a>`).join('')}</div>` : ''}</div>
    <nav class="tabs" aria-label="Secciones de la ficha">${tabs.map(([k, l]) => `<a href="${base}/${k}${qp}" class="${k === tab ? 'on' : ''}">${l}</a>`).join('')}</nav>
    ${cuerpo}
  </section></div>`);
}

function iniciarBorradores() {
  const d = S.A.d;
  S.A.draft = {
    rutina: d.rutina.map(r => ({ id: r.id, hora: hhmm(r.hora), titulo: r.titulo, duracion: r.duracion, indicacion: r.indicacion, tipo: r.tipo || '' })),
    ejercicios: d.ejercicios.map(e => ({ id: e.id, titulo: e.titulo, hora: hhmm(e.hora), dias: [...(e.dias || [])], pasos: e.pasos, consejo: e.consejo, duracion_min: e.duracion_min ?? 10 })),
    objetivos: (d.plan?.objetivos || []).map(o => ({ ...o })),
    informe: d.informe ? { titulo: d.informe.titulo, secciones: (d.informe.secciones || []).map(s => ({ ...s })), foto: d.informe.foto, publicado: d.informe.publicado }
      : { titulo: 'Perfil etológico de ' + (S.A.perro?.nombre || ''), foto: '', publicado: false, secciones: ['Motivadores principales', 'Estilo de apego y vínculo con su tutor', 'Tipo social', 'Tendencias genéticas', 'Hacia dónde enfocamos su educación', 'Conclusiones'].map(titulo => ({ titulo, texto: '' })) }
  };
}
function leerFilas(sel, campos) {
  return [...app.querySelectorAll(sel)].map(el => {
    const o = { id: el.dataset.id };
    campos.forEach(c => { const f = el.querySelector('[data-k="' + c + '"]'); if (f) o[c] = f.value; });
    return o;
  });
}
function sincronizarRutina() {
  const dr = S.A.draft;
  if (app.querySelector('[data-rrow]')) dr.rutina = leerFilas('[data-rrow]', ['hora', 'titulo', 'tipo', 'duracion', 'indicacion']);
  if (app.querySelector('[data-erow]')) {
    const prev = new Map(dr.ejercicios.map(e => [e.id, e]));
    dr.ejercicios = leerFilas('[data-erow]', ['hora', 'titulo', 'pasos', 'consejo', 'duracion_min']).map(e => ({ ...e, dias: prev.get(e.id)?.dias || [] }));
  }
}
function aRutina() {
  const dr = S.A.draft;
  return `<div class="card" style="display:flex;flex-direction:column;gap:10px">
    <div class="row wrapr" style="justify-content:space-between"><h2>Rutina diaria</h2>
      <div class="row"><select id="plantilla" aria-label="Plantilla" style="width:auto"><option value="">Agregar desde una plantilla…</option>${Object.keys(PLANTILLAS).map(k => `<option>${esc(k)}</option>`).join('')}</select><button class="ghost sm" data-a="rplantilla">Agregar</button></div></div>
    <p class="tiny muted">El tipo y la duración arman el gráfico “Su día en 24 horas” que ve el tutor.</p>
    <div class="erow e6 tiny muted" style="font-weight:700"><span>Hora</span><span>Momento</span><span class="opt">Tipo</span><span class="opt">Duración</span><span class="opt">Indicación para el tutor</span><span></span></div>
    ${dr.rutina.map(r => `<div class="erow e6" data-rrow data-id="${esc(r.id)}">
      <input type="time" data-k="hora" value="${esc(r.hora)}" aria-label="Hora"><input data-k="titulo" value="${esc(r.titulo)}" aria-label="Momento">
      <select class="opt" data-k="tipo" aria-label="Tipo">${TIPOS_MOMENTO.map(([v, l]) => `<option value="${v}" ${v === (r.tipo || '') ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <input class="opt" data-k="duracion" value="${esc(r.duracion)}" aria-label="Duración"><textarea class="opt" data-k="indicacion" rows="2" aria-label="Indicación para el tutor" placeholder="Una idea por línea">${esc(r.indicacion)}</textarea>
      <button class="x" data-a="rquitar" data-id="${esc(r.id)}" aria-label="Quitar momento">${ICO.x}</button></div>`).join('') || '<p class="muted small">Todavía no hay momentos.</p>'}
    <button class="dash" data-a="ragregar" style="align-self:flex-start">+ Agregar momento</button>
  </div>
  <div class="card" style="display:flex;flex-direction:column;gap:12px">
    <h2>Ejercicios de la semana</h2><p class="small muted" style="margin-top:-6px">Elige qué días y a qué hora aparece cada uno en el “Hoy” del tutor.</p>
    ${dr.ejercicios.map(e => `<div class="card" style="background:var(--bg)" data-erow data-id="${esc(e.id)}">
      <div class="row"><input data-k="titulo" value="${esc(e.titulo)}" aria-label="Nombre del ejercicio" style="font-weight:700"><input type="time" data-k="hora" value="${esc(e.hora)}" aria-label="Hora" style="width:136px;flex:none"><label class="row small" style="gap:6px;white-space:nowrap;flex:none;font-weight:700"><input type="number" inputmode="numeric" min="1" max="180" data-k="duracion_min" value="${esc(e.duracion_min ?? 10)}" aria-label="Minutos por sesión" style="width:84px;flex:none;text-align:center">min</label><button class="x" data-a="equitar" data-id="${esc(e.id)}" aria-label="Quitar ejercicio">${ICO.x}</button></div>
      <div class="row wrapr" style="margin:10px 0"><div class="days" role="group" aria-label="Días">${DIAS.map((l, i) => `<button class="${e.dias.includes(i) ? 'on' : ''}" data-a="edia" data-id="${esc(e.id)}" data-i="${i}" aria-pressed="${e.dias.includes(i)}" aria-label="${DIAS_L[i]}">${l}</button>`).join('')}</div><span class="tiny muted">${e.dias.length} veces por semana</span></div>
      <div class="fields"><label class="f">Pasos (uno por línea)<textarea data-k="pasos">${esc(e.pasos)}</textarea></label><label class="f">Tu consejo<textarea data-k="consejo">${esc(e.consejo)}</textarea></label></div>
    </div>`).join('') || '<p class="muted small">Todavía no hay ejercicios.</p>'}
    <button class="dash" data-a="eagregar" style="align-self:flex-start">+ Agregar ejercicio</button>
  </div>
  <button data-a="rguardar" style="align-self:flex-start;padding:0 26px">Guardar rutina y ejercicios</button>`;
}
function aPlan() {
  const pl = S.A.d.plan || {}, dr = S.A.draft;
  return `<form data-f="plan" class="card" style="display:flex;flex-direction:column;gap:12px">
    <h2>Plan de trabajo</h2>
    <div class="fields">
      <label class="f">Semana actual<input type="number" name="semana" min="1" value="${esc(pl.semana ?? 1)}"></label>
      <label class="f">Sesiones del plan<input type="number" name="sesiones" min="0" value="${esc(pl.sesiones ?? 8)}"></label>
      <label class="f">Sesiones realizadas<input type="number" name="realizadas" min="0" value="${esc(pl.realizadas ?? 0)}"></label>
      <label class="f">Frecuencia<input name="frecuencia" value="${esc(pl.frecuencia || '')}" placeholder="1 por semana"></label>
      <label class="f">Forma de pago<select name="pago">${PAGOS.map(o => `<option ${o === pl.pago ? 'selected' : ''} value="${esc(o)}">${esc(o || '—')}</option>`).join('')}</select></label>
      <label class="f span">Motivo de consulta<textarea name="motivo">${esc(pl.motivo || '')}</textarea></label>
      <label class="f span">Tarea de esta semana<textarea name="tarea">${esc(pl.tarea || '')}</textarea></label>
    </div>
    <h3>Objetivos y avance</h3>
    ${dr.objetivos.map((o, i) => `<div class="row" data-obj="${i}"><input data-k="texto" value="${esc(o.texto)}" aria-label="Objetivo"><input type="range" min="0" max="100" step="5" data-k="progreso" value="${+o.progreso || 0}" aria-label="Avance" style="width:140px" data-a2="rango"><output style="width:48px;text-align:right;font-weight:700">${+o.progreso || 0}%</output><button type="button" class="x" data-a="oquitar" data-i="${i}" aria-label="Quitar objetivo">${ICO.x}</button></div>`).join('')}
    <button type="button" class="dash" data-a="oagregar" style="align-self:flex-start">+ Objetivo</button>
    <button style="align-self:flex-start">Guardar plan</button>
  </form>
  ${aAlimentacion()}
  <div class="card" style="display:flex;flex-direction:column;gap:10px"><h2>Notas para el tutor</h2>
    <form data-f="nota" class="row" style="align-items:flex-end"><label class="f grow">Nueva nota (la ve el tutor en su “Hoy”)<textarea name="texto" required style="min-height:56px"></textarea></label><button>Agregar</button></form>
    ${S.A.d.notas.map(n => `<div style="border-left:3px solid var(--sand);padding:4px 0 4px 12px" class="row"><span class="grow"><b class="tiny muted">${esc(fechaCorta(n.fecha))}</b><br>${esc(n.texto)}</span><button class="ghost sm" data-a="nborrar" data-id="${esc(n.id)}">Quitar</button></div>`).join('') || '<p class="muted small">Sin notas todavía.</p>'}
  </div>`;
}
/* Alimentación: el tutor edita lo de todos los días; peso ideal y observaciones son de Nancy. */
const VASOS = { chico: { l: 'Vaso Regia de 210 g', g: 90 }, mediano: { l: 'Vaso Regia de 410 g', g: 180 } };
const CANTIDADES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
const fraccion = n => ({ 0.25: '¼', 0.5: '½', 0.75: '¾', 1.25: '1¼', 1.5: '1½', 2.5: '2½' }[n] || String(n));
const gramosVaso = a => +a.vaso_g > 0 ? +a.vaso_g : (VASOS[a.vaso] || VASOS.chico).g;
function racion(a) {
  if (!(+a.cantidad > 0)) return null;
  const porComida = Math.round(+a.cantidad * gramosVaso(a) / 5) * 5;
  const vasos = +a.cantidad === 1 ? 'vaso' : 'vasos';
  return { texto: `${fraccion(+a.cantidad)} ${vasos} por comida`, porComida, dia: a.comidas > 0 ? porComida * a.comidas : null, medido: +a.vaso_g > 0 };
}
function tarjetaAlimentacion(p) {
  const a = p.alimentacion || {};
  if (S.ui.aedit) return `<form data-f="talimentacion" class="card" style="display:flex;flex-direction:column;gap:12px"><h2 style="font-size:20px">Actualizar alimentación</h2>
    ${camposAlimentacion(a, false)}
    <div class="msg" style="font-weight:500;font-size:13px">El peso ideal y la nota los define Nancy.</div>
    <div class="row"><button type="button" class="ghost grow" data-a="acerrar">Cancelar</button><button class="grow">Guardar</button></div></form>`;
  const titulo = `<div class="row" style="justify-content:space-between"><h2 style="font-size:20px">Alimentación de ${esc(p.nombre)}</h2><button class="line sm" data-a="aabrir">${Object.keys(a).length ? 'Editar' : 'Completar'}</button></div>`;
  const hay = a.peso_actual || a.peso_ideal || a.comidas != null || a.tipo || a.observaciones || a.cantidad;
  if (!hay) return `<div class="card" style="display:flex;flex-direction:column;gap:6px">${titulo}<p class="small muted">Cuéntanos cuánto pesa, qué come y cuánto le das. Así Nancy puede acompañar su alimentación.</p></div>`;
  const diff = a.peso_actual && a.peso_ideal ? Math.round((a.peso_actual - a.peso_ideal) * 10) / 10 : null;
  const nota = diff === null ? '' : diff === 0 ? 'Está en su peso ideal.' : diff > 0 ? `${diff} kg por encima de su peso ideal.` : `${Math.abs(diff)} kg por debajo de su peso ideal.`;
  const r = racion(a);
  const chips = [a.tipo === 'croquetas' ? 'Croquetas' : a.tipo === 'natural' ? 'Natural' : '', a.tipo === 'croquetas' ? a.marca : a.tipo === 'natural' ? a.detalle : ''].filter(Boolean);
  return `<div class="card" style="display:flex;flex-direction:column;gap:12px">${titulo}
    <div class="grid3">
      <div class="stat"><b class="sand" style="font-size:22px">${a.peso_actual ? esc(a.peso_actual) : '—'}</b><span class="tiny">kg actual</span></div>
      <div class="stat"><b style="font-size:22px">${a.peso_ideal ? esc(a.peso_ideal) : '—'}</b><span class="tiny">kg ideal</span></div>
      <div class="stat"><b style="font-size:22px">${a.comidas != null ? esc(a.comidas) : '—'}</b><span class="tiny">comidas al día</span></div>
    </div>
    ${nota ? `<p class="small muted">${nota}</p>` : ''}
    ${chips.length ? `<div class="chips">${chips.map((c, i) => `<span class="chip ${i ? '' : 'on'}" style="min-height:0;padding:4px 12px;font-size:13px">${esc(c)}</span>`).join('')}</div>` : ''}
    ${r ? `<div class="msg" style="font-weight:500"><b>${esc(r.texto)}</b>${a.tipo === 'croquetas' ? `<br><span class="small">≈ ${r.porComida} g por comida${r.dia ? ` · ≈ ${r.dia} g al día` : ''}</span><br><span class="tiny muted">${r.medido ? 'Según tu vaso pesado' : 'Aproximado con ' + esc((VASOS[a.vaso] || VASOS.chico).l.replace('Vaso', 'vaso')) + ' lleno de croquetas'}</span>` : ''}</div>` : ''}
    ${a.observaciones ? `<div style="border-left:3px solid var(--sand);padding:2px 0 2px 12px"><p class="tiny sand" style="font-weight:700">Nota de Nancy</p><p class="hand" style="font-size:22px;white-space:pre-line">${esc(a.observaciones)}</p></div>` : ''}
    ${a.actualizado ? `<p class="tiny muted">Actualizado por ${a.editado_por === 'tutor' ? 'ti' : 'Nancy'} · ${esc(fechaCorta(String(a.actualizado).slice(0, 10)))}</p>` : ''}
  </div>`;
}
function camposAlimentacion(a, admin) {
  const tipo = a.tipo || '';
  const cant = CANTIDADES.includes(+a.cantidad) || !a.cantidad ? CANTIDADES : [+a.cantidad, ...CANTIDADES];
  return `<div class="fields">
      <label class="f">Peso actual (kg)<input name="peso_actual" inputmode="decimal" value="${esc(a.peso_actual ?? '')}" placeholder="12.5"></label>
      ${admin ? `<label class="f">Peso ideal (kg)<input name="peso_ideal" inputmode="decimal" value="${esc(a.peso_ideal ?? '')}" placeholder="11"></label>` : ''}
      <label class="f">Comidas al día<input name="comidas" type="number" inputmode="numeric" min="0" max="10" value="${esc(a.comidas ?? '')}" data-a2="racion"></label>
    </div>
    <div class="f" style="display:flex;flex-direction:column;gap:4px;font-weight:700;font-size:14px">¿Qué come?
      <input type="hidden" name="tipo" value="${esc(tipo)}">
      <div class="seg" role="group" aria-label="Tipo de alimento">${[['croquetas', 'Croquetas'], ['natural', 'Natural']].map(([v, l]) => `<button type="button" class="${tipo === v ? 'on' : ''}" data-a="atipo" data-v="${v}" aria-pressed="${tipo === v}">${l}</button>`).join('')}</div></div>
    <label class="f" data-tipo="croquetas" ${tipo === 'natural' ? 'hidden' : ''}>Marca de croquetas<input name="marca" value="${esc(a.marca || '')}" placeholder="Nombre de la marca"></label>
    <label class="f" data-tipo="natural" ${tipo !== 'natural' ? 'hidden' : ''}>¿Qué le preparas?<textarea name="detalle" style="min-height:60px" placeholder="Pollo, arroz y zanahoria cocidos">${esc(a.detalle || '')}</textarea></label>
    <div class="fields">
      <label class="f">Cantidad por comida<select name="cantidad" data-a2="racion"><option value="">—</option>${cant.map(n => `<option value="${n}" ${n === +a.cantidad ? 'selected' : ''}>${fraccion(n)} ${n === 1 ? 'vaso' : 'vasos'}</option>`).join('')}</select></label>
      <label class="f">Vaso que usa<select name="vaso" data-a2="racion">${Object.entries(VASOS).map(([k, v]) => `<option value="${k}" ${k === (a.vaso || 'chico') ? 'selected' : ''}>${esc(v.l)}</option>`).join('')}</select></label>
      <label class="f">Pesé mi vaso lleno (g)<input name="vaso_g" inputmode="numeric" value="${esc(a.vaso_g || '')}" placeholder="Opcional" data-a2="racion"></label>
    </div>
    <output class="tiny muted" data-racion>${textoRacion(a)}</output>
    ${admin ? `<label class="f">Observaciones (las ve el tutor como nota tuya)<textarea name="observaciones">${esc(a.observaciones || '')}</textarea></label>` : ''}`;
}
function textoRacion(a) {
  const r = racion(a);
  if (!r) return 'Elige la cantidad por comida para ver el equivalente en gramos.';
  if (a.tipo === 'natural') return 'En comida natural el vaso varía mucho: si puedes, pesa la porción.';
  return `≈ ${r.porComida} g por comida${r.dia ? ` · ≈ ${r.dia} g al día` : ''} (${r.medido ? 'con tu vaso pesado' : `un ${(VASOS[a.vaso] || VASOS.chico).l.replace('Vaso', 'vaso')} lleno ≈ ${gramosVaso(a)} g de croquetas`}).`;
}
function leerAlimentacion(f, admin, previo) {
  const decimal = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null; };
  const a = {
    ...previo,
    peso_actual: decimal(f.peso_actual.value),
    comidas: f.comidas.value.trim() === '' ? null : Math.min(10, Math.max(0, parseInt(f.comidas.value, 10) || 0)),
    tipo: f.tipo.value, marca: f.marca.value.trim(), detalle: f.detalle.value.trim(),
    cantidad: f.cantidad.value ? +f.cantidad.value : null, vaso: f.vaso.value,
    vaso_g: (() => { const n = parseInt(f.vaso_g.value, 10); return n > 0 && n < 2000 ? n : null; })()
  };
  if (admin) { a.peso_ideal = decimal(f.peso_ideal.value); a.observaciones = f.observaciones.value.trim(); }
  return a;
}
function aAlimentacion() {
  const p = S.A.perro;
  if (!p) return '';
  const a = p.alimentacion || {};
  return `<form data-f="alimentacion" class="card" style="display:flex;flex-direction:column;gap:12px">
    <h2>Alimentación de ${esc(p.nombre)}</h2>
    <p class="tiny muted" style="margin-top:-6px">El tutor también puede actualizar peso actual, comidas, tipo y cantidad. El peso ideal y las observaciones solo los cambias tú.${a.actualizado ? ` Último cambio: ${a.editado_por === 'tutor' ? 'el tutor' : 'tú'}, ${esc(fechaCorta(String(a.actualizado).slice(0, 10)))}.` : ''}</p>
    ${camposAlimentacion(a, true)}
    <button style="align-self:flex-start">Guardar alimentación</button>
  </form>`;
}
function leerObjetivos() {
  return [...app.querySelectorAll('[data-obj]')].map(el => ({ texto: el.querySelector('[data-k="texto"]').value.trim(), progreso: +el.querySelector('[data-k="progreso"]').value || 0 }));
}
function aDiario() {
  const d = S.A.d, titulos = new Map(d.rutina.map(x => [x.id, x.titulo]).concat(d.ejercicios.map(x => [x.id, x.titulo])));
  const sem = semanas(d.diario);
  let html = `<p class="small muted">Toca una reacción en cualquier registro: el tutor la ve en su “Hoy” y refuerza que siga anotando.</p><div class="grid3"><div class="stat"><b class="sand">${sem.racha}</b><span class="tiny">semanas constantes</span></div><div class="stat"><b>${sem.actual}</b><span class="tiny">días con diario esta semana</span></div><div class="stat"><b>${d.diario.filter(x => x.calificacion === 1 && lunes(x.fecha) === lunes(hoy())).length}</b><span class="tiny">“Le costó” esta semana</span></div></div>`;
  for (let i = 0; i < 14; i++) {
    const f = hoy(-i), del = d.diario.filter(x => x.fecha === f), total = itemsDelDia(d, f).length;
    html += `<div class="card"><div class="row" style="justify-content:space-between"><b style="text-transform:capitalize">${esc(fechaLarga(f))}</b><span class="pill">${del.filter(x => x.hecho).length} de ${total}</span></div>
      ${del.length ? `<table class="d" style="margin-top:6px"><tbody>${del.sort((a, b) => (titulos.get(a.item_id) || '').localeCompare(titulos.get(b.item_id) || '')).map(x => `<tr><td>${x.hecho ? '✓' : '—'}</td><td><b>${esc(titulos.get(x.item_id) || '(momento eliminado)')}</b>${x.nota ? `<br><span class="hand" style="font-size:21px">${esc(x.nota)}</span>` : ''}</td><td class="sand" style="white-space:nowrap">${esc(CALIF[x.calificacion || 0])}</td></tr>
        ${x.hecho ? `<tr><td></td><td colspan="2"><div class="reacciones" role="group" aria-label="Tu reacción">${REACCIONES.map(r => `<button class="chip sm ${x.reaccion === r ? 'on' : ''}" data-a="reaccion" data-id="${esc(x.id)}" data-r="${esc(r)}" aria-pressed="${x.reaccion === r}">${esc(r)}</button>`).join('')}</div></td></tr>` : ''}`).join('')}</tbody></table>` : '<p class="tiny muted" style="margin-top:4px">Sin registros.</p>'}</div>`;
  }
  return html;
}
function aHistorial() {
  const d = S.A.d;
  return `<form data-f="ahistorial" class="card" style="display:flex;flex-direction:column;gap:10px"><h2>Agregar al historial</h2>
    <div class="fields"><label class="f">Tipo<select name="tipo"><option value="clinico">Clínico</option><option value="conductual">Conductual</option></select></label>
    <label class="f">Categoría<input name="categoria" placeholder="Evaluación, visita, reacción…"></label>
    <label class="f">Fecha<input type="date" name="fecha" value="${hoy()}"></label>
    <label class="f">Intensidad (conductual)<select name="intensidad"><option value="">—</option><option>Leve</option><option>Media</option><option>Fuerte</option></select></label>
    <label class="f">Profesional<input name="profesional"></label>
    <label class="f span">Detalle<textarea name="detalle" required></textarea></label></div>
    <button style="align-self:flex-start">Agregar</button></form>
  <h2>Clínico</h2>${listaHistorial(d.historial.filter(e => e.tipo === 'clinico'), () => true)}
  <h2>Conductual</h2>${listaHistorial(d.historial.filter(e => e.tipo === 'conductual'), () => true)}`;
}
function aInforme(p) {
  const inf = S.A.draft.informe;
  if (S.A.preview) return `<div class="row"><button class="ghost" data-a="ipreview">← Volver a editar</button></div><div style="max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:14px">${htmlInforme({ ...inf, actualizado: hoy() }, p)}</div>`;
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;align-items:start">
    <div class="card" style="display:flex;flex-direction:column;align-items:center;gap:12px">
      <div class="placa-sm">${fotoTag(inf.foto || p.foto, 'Foto de ' + p.nombre) || 'Foto principal'}</div>
      <label class="btn dash sm">Cambiar foto<input type="file" accept="image/*" data-file="fotoInforme" hidden></label>
      <label class="row" style="font-weight:700;min-height:44px"><input type="checkbox" id="publicado" ${inf.publicado ? 'checked' : ''}> Visible para el tutor</label>
      <p class="tiny muted" style="text-align:center">${inf.publicado ? 'Publicado: el tutor ya puede leerlo.' : 'Borrador: solo tú lo ves.'}</p>
      <button class="ghost full" data-a="ipreview">Ver cómo lo lee el tutor</button>
    </div>
    <div class="card" style="display:flex;flex-direction:column;gap:14px">
      <label class="f">Título<input id="ititulo" value="${esc(inf.titulo)}" style="font-family:Fraunces,serif;font-size:22px;font-weight:700"></label>
      ${inf.secciones.map((s, i) => `<div data-sec="${i}" style="display:flex;flex-direction:column;gap:6px"><div class="row"><input data-k="titulo" value="${esc(s.titulo)}" aria-label="Título de la sección" style="font-family:Fraunces,serif;font-weight:700;color:var(--sand)"><button class="x" data-a="squitar" data-i="${i}" aria-label="Quitar sección">${ICO.x}</button></div><textarea data-k="texto" style="min-height:110px" aria-label="${esc(s.titulo)}">${esc(s.texto)}</textarea></div>`).join('')}
      <p class="tiny muted">La última sección se muestra destacada como conclusión.</p>
      <div class="row wrapr"><button class="dash" data-a="sagregar">+ Agregar sección</button><button data-a="iguardar">Guardar informe</button></div>
    </div></div>`;
}
function sincronizarInforme() {
  const inf = S.A.draft.informe;
  const t = app.querySelector('#ititulo'); if (t) inf.titulo = t.value;
  const pub = app.querySelector('#publicado'); if (pub) inf.publicado = pub.checked;
  if (app.querySelector('[data-sec]')) inf.secciones = [...app.querySelectorAll('[data-sec]')].map(el => ({ titulo: el.querySelector('[data-k="titulo"]').value, texto: el.querySelector('[data-k="texto"]').value }));
}
function aDatos(t, p) {
  return `${tarjetaCodigo(t, p?.nombre)}
  <form data-f="atutor" class="card" style="display:flex;flex-direction:column;gap:12px"><h2>Datos del tutor</h2>${camposTutor(t, true)}
    <label class="f" style="max-width:320px">Horas de sesión por semana con este tutor<input name="horas_sesion" type="number" step="0.5" min="0.5" max="40" value="${esc(t.horas_sesion ?? 2)}"></label>
    <p class="tiny muted">Etapa: ${t.estado === 'seguimiento' ? 'en seguimiento' : 'en programa'}${t.bloqueado ? ' · cuenta en pausa' : ''}. Se cambia en <a href="#/admin/seguimiento">Seguimiento</a>.</p>
    <button style="align-self:flex-start">Guardar</button></form>
  ${p ? `<form data-f="aperro" class="card" style="display:flex;flex-direction:column;gap:12px"><h2>Datos de ${esc(p.nombre)}</h2>
    <div class="row" style="gap:14px"><span class="av" style="width:72px;height:72px;font-size:24px">${fotoTag(p.foto, p.nombre) || esc((p.nombre || '?')[0])}</span>
      <label class="btn line sm">${p.foto ? 'Cambiar foto de perfil' : 'Subir foto de perfil'}<input type="file" accept="image/*" data-file="fotoPerroAdmin" hidden></label></div>
    ${camposPerro(p)}<button style="align-self:flex-start">Guardar</button></form>${fichaAdopcion(p)}` : ''}
  <form data-f="aperronuevo" class="card row wrapr" style="align-items:flex-end"><label class="f grow">Agregar otro perro o gato<input name="nombre" placeholder="Nombre" required></label><button>Agregar</button></form>
  ${(t.contactos || []).length ? `<div class="card"><h2 style="margin-bottom:8px">Contactos del tutor</h2>${t.contactos.map(c => `<p>${esc(c.tipo)} · <b>${esc(c.nombre)}</b> ${esc(c.lugar || '')} ${c.telefono ? '· ' + esc(c.telefono) : ''}</p>`).join('')}</div>` : ''}
  <div class="card"><h2 style="margin-bottom:8px">Zona de cuidado</h2><p class="small muted" style="margin-bottom:10px">Borra al tutor, sus perros y todo su historial. No se puede deshacer.</p>
  <button class="${S.A.del ? 'danger' : 'ghost'}" data-a="tborrar">${S.A.del ? 'Sí, borrar todo de ' + esc(t.nombre) : 'Borrar tutor'}</button></div>`;
}

/* ------------------------------------------------------------------ acciones (clics) */
const A = {
  async salir() { await sb.auth.signOut(); S.ui.contactos = null; location.hash = '#/'; },
  async olvide() {
    const email = app.querySelector('input[name=email]')?.value.trim();
    if (!email) return toast('Escribe tu correo arriba y vuelve a tocar “Olvidé mi contraseña”.', true);
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if (error) return fallo(error, 'No se pudo enviar el correo.');
    toast('Te enviamos un correo para crear una contraseña nueva.');
  },
  sincodigo() { S.ui.sinCodigo = true; S.ui.cod = null; vCodigo(); },
  bajar(el) { document.getElementById(el.dataset.to)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  cerrarnueva() { S.ui.nueva = null; route(); },
  vertarjeta(el) { S.ui.ver = el.dataset.id && S.ui.ver !== el.dataset.id ? el.dataset.id : null; route(); },
  retoabrir(el) { S.ui.retoAbierto = el.dataset.f; route(); },
  async adopfoto(el) {
    el.disabled = true;
    const p = S.A.perro, dest = await copiarFotoPublica(p.foto);
    await guardarAdopcion({ ...(p.adopcion || {}), foto: dest }, 'Foto pública lista');
  },
  adia(el, ev) { ev?.preventDefault(); S.A.diaAbierto = !S.A.diaAbierto; route(); },
  async asueno(el) {
    const p = S.A.perro, x = suDia(S.A.d, p);
    const v = Math.max(6, Math.min(22, x.sueno + +el.dataset.n));
    const { data, error } = await sb.from('perros').update({ horas_sueno: v }).eq('id', p.id).select().single();
    if (error) return fallo(error);
    S.A.perro = data; route();
  },
  async sueno(el) {
    const p = perro(), x = suDia(S.d, p);
    const v = Math.max(6, Math.min(22, x.sueno + +el.dataset.n));
    const { data, error } = await sb.from('perros').update({ horas_sueno: v }).eq('id', p.id).select().single();
    if (error) return fallo(error);
    S.perros[S.pi] = data; route();
  },
  vabrir() { S.ui.vedit = true; route(); },
  aabrir() { S.ui.aedit = true; route(); },
  acerrar() { S.ui.aedit = false; route(); },
  atipo(el) {
    const f = el.closest('form'); f.tipo.value = el.dataset.v;
    el.parentElement.querySelectorAll('button').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    f.querySelectorAll('[data-tipo]').forEach(x => { x.hidden = x.dataset.tipo !== el.dataset.v; });
    actualizarRacion(f);
  },
  vcerrar() { S.ui.vedit = false; route(); },
  eabrir() { S.ui.eedit = true; route(); },
  ecerrar() { S.ui.eedit = false; route(); },
  async equitar2(el) {
    const p = perro(), lista = (p.educadores || []).filter((_, i) => i !== +el.dataset.i);
    const { data, error } = await sb.from('perros').update({ educadores: lista }).eq('id', p.id).select().single();
    if (error) return fallo(error);
    S.perros[S.pi] = data; route();
  },
  otrocodigo() { S.ui.sinCodigo = false; S.ui.cod = null; vCodigo(); },
  perro(el) { S.pi = +el.dataset.i; localStorage.setItem('tusky_perro', S.pi); S.ui.open = null; S.ui.contactos = null; S.ui.aedit = false; S.d = null; cargarDatosPerro(perro().id, true).then(d => { S.d = d; route(); }); },
  abrir(el) { S.ui.open = S.ui.open === el.dataset.k ? null : el.dataset.k; route(); },
  tog(el) { const k = el.dataset.k, [t, id] = k.split(':'); const r = S.d.diario.find(x => x.fecha === hoy(S.ui.dia) && x.item_tipo === t && x.item_id === id); guardarDiario(k, { hecho: !r?.hecho }); },
  rate(el) { S.ui.rate[el.dataset.k] = +el.dataset.n; route(); },
  listo(el) {
    const k = el.dataset.k, nota = document.getElementById('nota-' + k)?.value.trim() || '';
    const cambios = { hecho: true, nota };
    if (S.ui.rate[k]) cambios.calificacion = S.ui.rate[k];
    delete S.ui.rate[k]; S.ui.open = null; guardarDiario(k, cambios);
  },
  dia(el) { S.ui.dia = +el.dataset.n; S.ui.open = null; route(); },
  badge(el) { S.ui.badge = +el.dataset.i; route(); },
  htab(el) { S.ui.htab = el.dataset.t; route(); },
  habrir() { S.ui.hform = true; route(); },
  hcerrar() { S.ui.hform = false; if (location.hash.includes('?')) location.hash = '#/historial'; else route(); },
  hcat(el) { S.ui.hcat = el.dataset.v; const f = app.querySelector('[data-f=historial]'); const keep = f ? { d: f.detalle.value, f: f.fecha.value } : null; route(); if (keep) { const g = app.querySelector('[data-f=historial]'); g.detalle.value = keep.d; g.fecha.value = keep.f; } },
  hint(el) { S.ui.hint = S.ui.hint === el.dataset.v ? '' : el.dataset.v; A.hcat({ dataset: { v: S.ui.hcat } }); },
  async hborrar(el) {
    const id = el.dataset.id;
    if (S.ui.hdel !== id) { S.ui.hdel = id; return route(); }
    S.ui.hdel = null;
    const { error } = await sb.from('historial').delete().eq('id', id);
    if (error) return fallo(error);
    if (S.admin) S.A.d.historial = S.A.d.historial.filter(e => e.id !== id); else S.d.historial = S.d.historial.filter(e => e.id !== id);
    toast('Entrada borrada'); route();
  },
  cagregar() { S.ui.contactos = leerContactos(); S.ui.contactos.push({ tipo: 'Veterinario', nombre: '', lugar: '', telefono: '' }); route(); },
  cquitar(el) { S.ui.contactos = leerContactos(); S.ui.contactos.splice(+el.dataset.i, 1); route(); },
  async copiar(el) { try { await navigator.clipboard.writeText(el.dataset.txt); toast('Mensaje copiado'); } catch (e) { toast('No se pudo copiar; selecciónalo y cópialo a mano.', true); } },
  otronuevo() { S.A.nuevo = null; route(); },
  ragregar() { sincronizarRutina(); S.A.draft.rutina.push({ id: uid(), hora: '15:00', titulo: '', tipo: '', duracion: '', indicacion: '' }); route(); },
  rquitar(el) { sincronizarRutina(); S.A.draft.rutina = S.A.draft.rutina.filter(r => r.id !== el.dataset.id); route(); },
  rplantilla() {
    const k = app.querySelector('#plantilla')?.value; if (!k) return;
    sincronizarRutina();
    PLANTILLAS[k].forEach(([hora, titulo, duracion, indicacion]) => S.A.draft.rutina.push({ id: uid(), hora, titulo, duracion, indicacion, tipo: tipoAuto(titulo) }));
    S.A.draft.rutina.sort((a, b) => a.hora.localeCompare(b.hora)); route();
  },
  eagregar() { sincronizarRutina(); S.A.draft.ejercicios.push({ id: uid(), titulo: '', hora: '18:00', dias: [0, 2, 4], pasos: '', consejo: '', duracion_min: 10 }); route(); },
  equitar(el) { sincronizarRutina(); S.A.draft.ejercicios = S.A.draft.ejercicios.filter(e => e.id !== el.dataset.id); route(); },
  edia(el) { sincronizarRutina(); const e = S.A.draft.ejercicios.find(x => x.id === el.dataset.id), i = +el.dataset.i; e.dias = e.dias.includes(i) ? e.dias.filter(x => x !== i) : [...e.dias, i].sort(); route(); },
  async rguardar(el) {
    sincronizarRutina(); el.disabled = true;
    const pid = S.A.perroId, dr = S.A.draft, d = S.A.d;
    try {
      const r = dr.rutina.filter(x => x.titulo.trim()).map(x => ({ id: x.id, perro_id: pid, hora: x.hora || '08:00', titulo: x.titulo.trim(), tipo: x.tipo || '', duracion: x.duracion.trim(), indicacion: x.indicacion.trim() }));
      const e = dr.ejercicios.filter(x => x.titulo.trim()).map(x => ({ id: x.id, perro_id: pid, hora: x.hora || '10:00', titulo: x.titulo.trim(), dias: x.dias, pasos: x.pasos.trim(), consejo: x.consejo.trim(), duracion_min: Math.max(1, +x.duracion_min || 10) }));
      const rBorrar = d.rutina.map(x => x.id).filter(id => !r.some(x => x.id === id));
      const eBorrar = d.ejercicios.map(x => x.id).filter(id => !e.some(x => x.id === id));
      for (const q of [
        r.length && sb.from('rutina').upsert(r), e.length && sb.from('ejercicios').upsert(e),
        rBorrar.length && sb.from('rutina').delete().in('id', rBorrar), eBorrar.length && sb.from('ejercicios').delete().in('id', eBorrar)
      ]) { if (q) { const { error } = await q; if (error) throw error; } }
      S.A.d = await cargarDatosPerro(pid, false); iniciarBorradores(); toast('Rutina y ejercicios guardados');
    } catch (err) { fallo(err); }
    route();
  },
  oagregar() { S.A.draft.objetivos = leerObjetivos(); S.A.draft.objetivos.push({ texto: '', progreso: 0 }); route(); },
  oquitar(el) { S.A.draft.objetivos = leerObjetivos(); S.A.draft.objetivos.splice(+el.dataset.i, 1); route(); },
  async nborrar(el) { const { error } = await sb.from('notas').delete().eq('id', el.dataset.id); if (error) return fallo(error); S.A.d.notas = S.A.d.notas.filter(n => n.id !== el.dataset.id); route(); },
  ipreview() { sincronizarInforme(); S.A.preview = !S.A.preview; route(); },
  sagregar() { sincronizarInforme(); S.A.draft.informe.secciones.push({ titulo: 'Nueva sección', texto: '' }); route(); },
  squitar(el) { sincronizarInforme(); S.A.draft.informe.secciones.splice(+el.dataset.i, 1); route(); },
  async iguardar(el) {
    sincronizarInforme(); el.disabled = true;
    const inf = S.A.draft.informe;
    const { data, error } = await sb.from('informes').upsert({ perro_id: S.A.perroId, titulo: inf.titulo.trim(), secciones: inf.secciones.filter(s => s.titulo.trim() || s.texto.trim()), foto: inf.foto || '', publicado: inf.publicado, actualizado: new Date().toISOString() }).select().single();
    if (error) { el.disabled = false; return fallo(error); }
    S.A.d.informe = data; toast(inf.publicado ? 'Informe guardado y visible para el tutor' : 'Informe guardado como borrador'); route();
  },
  async reaccion(el) {
    const x = S.A.d.diario.find(r => r.id === el.dataset.id); if (!x) return;
    const nueva = x.reaccion === el.dataset.r ? '' : el.dataset.r;
    const { error } = await sb.from('diario').update({ reaccion: nueva }).eq('id', x.id);
    if (error) return fallo(error);
    x.reaccion = nueva; toast(nueva ? 'El tutor verá tu reacción en su Hoy' : 'Reacción quitada'); route();
  },
  pagregar() { sincronizarPagina(); S.A.pag.equipo.personas.push({ nombre: '', rol: '', resumen: '', foto: '', verificado: true }); route(); },
  pquitar(el) { sincronizarPagina(); S.A.pag.equipo.personas.splice(+el.dataset.i, 1); route(); },
  async pguardar(el) {
    sincronizarPagina(); el.disabled = true;
    const g = S.A.pag;
    const filas = [{ clave: 'como', valor: g.como }, { clave: 'nancy', valor: g.nancy }, { clave: 'equipo', valor: { personas: g.equipo.personas.filter(x => x.nombre) } }].map(f => ({ ...f, actualizado: new Date().toISOString() }));
    const { error } = await sb.from('contenido').upsert(filas);
    el.disabled = false;
    if (error) return fallo(error);
    await cargarPublico(true); S.A.pag = null; toast('Portada actualizada'); route();
  },
  async tutorCampos(id, cambios, msg) {
    const { error } = await sb.from('tutores').update(cambios).eq('id', id);
    if (error) return fallo(error);
    await cargarTutores(); toast(msg); route();
  },
  scerrar(el) { return A.tutorCampos(el.dataset.id, { estado: 'seguimiento', fin_programa: hoy(), ultima_sesion: hoy() }, 'Programa cerrado: el tutor pasa a seguimiento'); },
  ssesion(el) { return A.tutorCampos(el.dataset.id, { ultima_sesion: hoy() }, 'Sesión registrada: la escalera vuelve a contar en un mes'); },
  sprograma(el) { return A.tutorCampos(el.dataset.id, { estado: 'programa' }, 'El tutor volvió a programa'); },
  sreactivar(el) { return A.tutorCampos(el.dataset.id, { bloqueado: false, ultimo_acceso: new Date().toISOString() }, 'Cuenta reactivada'); },
  nagregar() { sincronizarSeguimiento(); const n = S.A.seg.escalera.niveles; n.push({ meses: (n[n.length - 1]?.meses || 0) + 1, texto: '', sin_fallas: false }); route(); },
  nquitar(el) { sincronizarSeguimiento(); S.A.seg.escalera.niveles.splice(+el.dataset.i, 1); route(); },
  async esguardar(el) {
    sincronizarSeguimiento(); el.disabled = true;
    const e = S.A.seg.escalera; e.niveles = e.niveles.filter(n => n.texto).sort((a, b) => a.meses - b.meses);
    const { error } = await sb.from('contenido').upsert({ clave: 'escalera', valor: e, actualizado: new Date().toISOString() });
    el.disabled = false;
    if (error) return fallo(error);
    await cargarPublico(true); toast('Escalera guardada'); route();
  },
  retagregar() { sincronizarSeguimiento(); S.A.seg.retos.push({ id: uid(), titulo: '', descripcion: '', frecuencia: 'semanal', activo: true, orden: S.A.seg.retos.length + 1, nuevo: true }); route(); },
  retquitar(el) { sincronizarSeguimiento(); const r = S.A.seg.retos.splice(+el.dataset.i, 1)[0]; if (r && !r.nuevo) (S.A.seg.borrarRetos ||= []).push(r.id); route(); },
  async retguardar(el) {
    sincronizarSeguimiento(); el.disabled = true;
    try {
      const filas = S.A.seg.retos.filter(r => r.titulo).map((r, i) => ({ id: r.id, titulo: r.titulo, descripcion: r.descripcion || '', frecuencia: r.frecuencia, activo: r.activo !== false, orden: i + 1 }));
      if (filas.length) { const { error } = await sb.from('retos').upsert(filas); if (error) throw error; }
      if (S.A.seg.borrarRetos?.length) { const { error } = await sb.from('retos').delete().in('id', S.A.seg.borrarRetos); if (error) throw error; }
      S.A.seg.retos = null; S.A.seg.borrarRetos = []; toast('Retos guardados');
    } catch (err) { fallo(err); }
    route();
  },
  tagregar() { sincronizarTarjetas(); S.A.tarj.lista.unshift({ id: uid(), tipo: 'lectura', titulo: '', texto: '', consejo: '', raza: '', enlace: '', activa: true, nuevo: true }); route(); },
  tquitar(el) { sincronizarTarjetas(); const t = S.A.tarj.lista.splice(+el.dataset.i, 1)[0]; if (t && !t.nuevo) (S.A.tarj.borrar ||= []).push(t.id); route(); },
  async tguardar(el) {
    sincronizarTarjetas(); el.disabled = true;
    try {
      const filas = S.A.tarj.lista.filter(t => t.titulo).map((t, i) => ({ id: t.id, tipo: t.tipo, titulo: t.titulo, texto: t.texto || '', consejo: t.consejo || '', raza: t.raza || '', enlace: t.enlace || '', activa: t.activa !== false, orden: i + 1 }));
      if (filas.length) { const { error } = await sb.from('tarjetas').upsert(filas); if (error) throw error; }
      if (S.A.tarj.borrar?.length) { const { error } = await sb.from('tarjetas').delete().in('id', S.A.tarj.borrar); if (error) throw error; }
      S.A.tarj = null; toast('Tarjetas guardadas');
    } catch (err) { fallo(err); }
    route();
  },
  async tborrar() {
    if (!S.A.del) { S.A.del = true; return route(); }
    const t = S.A.tutores.find(x => x.id === S.A.tutor);
    const { data: objs } = await sb.storage.from('fotos').list(t.id);
    if (objs?.length) await sb.storage.from('fotos').remove(objs.map(o => t.id + '/' + o.name));
    const { error } = await sb.from('tutores').delete().eq('id', t.id);
    if (error) return fallo(error);
    S.A.tutor = null; S.A.d = null; await cargarTutores(); toast('Tutor borrado'); ir('#/admin');
  }
};

/* ------------------------------------------------------------------ formularios */
const F = {
  async entrar(f) {
    const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.pass.value });
    if (error) return fallo(error);
    location.hash = '#/';
  },
  async vercodigo(f) {
    const c = f.codigo.value.trim().toUpperCase();
    const { data, error } = await sb.rpc('ver_codigo', { c });
    if (error) return fallo(error, 'No se pudo revisar el código.');
    if (!data?.length) return toast('No encontramos ese código, o ya fue usado. Revísalo con Nancy.', true);
    S.ui.cod = { codigo: c, tutor: data[0].tutor, perros: data[0].perros }; vCodigo();
  },
  async crearcuenta(f) {
    if (f.pass.value !== f.pass2.value) return toast('Las contraseñas no coinciden.', true);
    const email = f.email.value.trim(), codigo = S.ui.cod?.codigo;
    const { data, error } = await sb.auth.signUp({ email, password: f.pass.value, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) return fallo(error);
    if (codigo) localStorage.setItem('tusky_codigo', codigo);
    if (!data.session) {
      S.ui.pendiente = 'Te enviamos un correo a ' + email + '. Ábrelo y toca el enlace para confirmar tu cuenta. Después entra con tu correo y tu contraseña.';
      return vCodigo();
    }
    S.ui.cod = null; S.ui.sinCodigo = false; location.hash = '#/'; boot();
  },
  async reclamar(f) {
    const { error } = await sb.rpc('reclamar_codigo', { c: f.codigo.value.trim().toUpperCase() });
    if (error) return fallo(error);
    await cargarTutor(); toast('¡Listo! Tu perfil está conectado.'); ir('#/hoy');
  },
  async nuevaclave(f) {
    const { error } = await sb.auth.updateUser({ password: f.pass.value });
    if (error) return fallo(error);
    S.recovery = false; toast('Contraseña actualizada'); location.hash = '#/'; boot();
  },
  async historial(f) {
    const b = f.querySelector('#hguardar'); b.disabled = true;
    try {
      let foto = '';
      if (f.foto.files[0]) foto = await subirFoto(S.tutor.id, f.foto.files[0]);
      const fila = { perro_id: perro().id, tipo: S.ui.htab, categoria: S.ui.hcat, fecha: f.fecha.value || hoy(), detalle: f.detalle.value.trim(), intensidad: S.ui.htab === 'conductual' ? S.ui.hint : '', profesional: f.profesional?.value || '', autor: 'tutor', foto };
      const { data, error } = await sb.from('historial').insert(fila).select().single();
      if (error) throw error;
      S.d.historial = [data, ...S.d.historial].sort((a, b) => b.fecha.localeCompare(a.fecha));
      S.ui.hform = false; S.ui.hint = ''; toast('Guardado en el historial');
      if (location.hash.includes('?')) location.hash = '#/historial'; else route();
    } catch (err) { b.disabled = false; fallo(err); }
  },
  async vet(f) {
    const p = perro(), antes = p.vet_actual || {};
    const nuevo = Object.fromEntries(['nombre', 'lugar', 'telefono', 'desde'].map(c => [c, f[c].value.trim()]));
    const { data, error } = await sb.from('perros').update({ vet_actual: nuevo }).eq('id', p.id).select().single();
    if (error) return fallo(error);
    S.perros[S.pi] = data;
    if (antes.nombre && antes.nombre !== nuevo.nombre && !(S.tutor.contactos || []).some(c => c.nombre === antes.nombre)) {
      const contactos = [...(S.tutor.contactos || []), { tipo: 'Veterinario', nombre: antes.nombre, lugar: antes.lugar || '', telefono: antes.telefono || '' }];
      const r = await sb.from('tutores').update({ contactos }).eq('id', S.tutor.id).select().single();
      if (!r.error) S.tutor = r.data;
    }
    S.ui.vedit = false; toast('Veterinaria actual guardada'); route();
  },
  async educador(f) {
    const p = perro(), lista = [...(p.educadores || []), { nombre: f.nombre.value.trim(), rol: f.rol.value, telefono: f.telefono.value.trim() }];
    const { data, error } = await sb.from('perros').update({ educadores: lista }).eq('id', p.id).select().single();
    if (error) return fallo(error);
    S.perros[S.pi] = data; S.ui.eedit = false; toast('Agregado'); route();
  },
  async reto(f) {
    const fila = { perro_id: perro().id, reto_id: f.dataset.reto, periodo: f.dataset.periodo, nota: f.nota.value.trim() };
    const { data, error } = await sb.from('retos_hechos').insert(fila).select().single();
    if (error) return fallo(error);
    S.d.hechos.push(data); S.ui.retoAbierto = null;
    toast('¡Reto cumplido! Ganaste una insignia.'); route();
  },
  async perro(f) {
    const p = perro(), campos = ['nombre', 'especie', 'raza', 'edad', 'sexo', 'esterilizado', 'peso', 'color', 'origen', 'llegada'];
    const cambios = Object.fromEntries(campos.map(c => [c, f[c].value.trim()]));
    const { data, error } = await sb.from('perros').update(cambios).eq('id', p.id).select().single();
    if (error) return fallo(error);
    S.perros[S.pi] = data; toast('Datos guardados'); route();
  },
  async contactos() {
    const lista = leerContactos().filter(c => c.nombre || c.telefono);
    const { data, error } = await sb.from('tutores').update({ contactos: lista }).eq('id', S.tutor.id).select().single();
    if (error) return fallo(error);
    S.tutor = data; S.ui.contactos = null; toast('Contactos guardados'); route();
  },
  async tutor(f) {
    const cambios = Object.fromEntries(['nombre', 'telefono', 'direccion', 'zona', 'hogar'].map(c => [c, f[c].value.trim()]));
    const { data, error } = await sb.from('tutores').update(cambios).eq('id', S.tutor.id).select().single();
    if (error) return fallo(error);
    S.tutor = data; toast('Tus datos están guardados'); route();
  },
  async nuevo(f) {
    const b = f.querySelector('button:last-of-type'); b.disabled = true;
    try {
      let t = null;
      for (let i = 0; i < 4 && !t; i++) {
        const { data, error } = await sb.from('tutores').insert({ codigo: codigoNuevo(), nombre: f.t_nombre.value.trim(), telefono: f.t_telefono.value.trim(), correo: f.t_correo.value.trim(), zona: f.t_zona.value }).select().single();
        if (error && error.code !== '23505') throw error;
        t = data;
      }
      const { data: p, error: ep } = await sb.from('perros').insert({ tutor_id: t.id, nombre: f.p_nombre.value.trim(), especie: f.p_especie.value, raza: f.p_raza.value.trim(), edad: f.p_edad.value.trim(), sexo: f.p_sexo.value }).select().single();
      if (ep) throw ep;
      const tareas = [sb.from('planes').insert({ perro_id: p.id, motivo: f.motivo.value.trim() })];
      const hist = [['clinico', f.h_clinico.value], ['conductual', f.h_conductual.value]].filter(([, v]) => v.trim()).map(([tipo, v]) => ({ perro_id: p.id, tipo, categoria: 'Antecedentes', detalle: v.trim(), autor: 'nancy' }));
      if (hist.length) tareas.push(sb.from('historial').insert(hist));
      if (f.plantilla.value) tareas.push(sb.from('rutina').insert(PLANTILLAS[f.plantilla.value].map(([hora, titulo, duracion, indicacion]) => ({ perro_id: p.id, hora, titulo, duracion, indicacion, tipo: tipoAuto(titulo) }))));
      for (const r of await Promise.all(tareas)) if (r.error) throw r.error;
      await cargarTutores();
      S.A.nuevo = { t, perro: p.nombre }; route();
    } catch (err) { b.disabled = false; fallo(err); }
  },
  async plan(f) {
    const objetivos = leerObjetivos().filter(o => o.texto);
    const fila = { perro_id: S.A.perroId, semana: +f.semana.value || 1, sesiones: +f.sesiones.value || 0, realizadas: +f.realizadas.value || 0, frecuencia: f.frecuencia.value.trim(), pago: f.pago.value, motivo: f.motivo.value.trim(), tarea: f.tarea.value.trim(), objetivos, actualizado: new Date().toISOString() };
    const { data, error } = await sb.from('planes').upsert(fila).select().single();
    if (error) return fallo(error);
    S.A.d.plan = data; S.A.draft.objetivos = objetivos.map(o => ({ ...o })); toast('Plan guardado'); route();
  },
  async alimentacion(f) {
    const al = leerAlimentacion(f, true, S.A.perro.alimentacion || {});
    const { data, error } = await sb.from('perros').update({ alimentacion: al }).eq('id', S.A.perroId).select().single();
    if (error) return fallo(error);
    S.A.perro = data; toast('Alimentación guardada'); route();
  },
  async talimentacion(f) {
    const p = perro(), al = leerAlimentacion(f, false, p.alimentacion || {});
    const { data, error } = await sb.from('perros').update({ alimentacion: al }).eq('id', p.id).select().single();
    if (error) return fallo(error);
    S.perros[S.pi] = data; S.ui.aedit = false; toast('Listo. Nancy verá la actualización.'); route();
  },
  async nota(f) {
    const { data, error } = await sb.from('notas').insert({ perro_id: S.A.perroId, texto: f.texto.value.trim() }).select().single();
    if (error) return fallo(error);
    S.A.d.notas = [data, ...S.A.d.notas]; toast('Nota publicada para el tutor'); route();
  },
  async ahistorial(f) {
    const fila = { perro_id: S.A.perroId, tipo: f.tipo.value, categoria: f.categoria.value.trim(), fecha: f.fecha.value || hoy(), intensidad: f.intensidad.value, profesional: f.profesional.value.trim(), detalle: f.detalle.value.trim(), autor: 'nancy' };
    const { data, error } = await sb.from('historial').insert(fila).select().single();
    if (error) return fallo(error);
    S.A.d.historial = [data, ...S.A.d.historial].sort((a, b) => b.fecha.localeCompare(a.fecha)); toast('Agregado al historial'); route();
  },
  async atutor(f) {
    const cambios = Object.fromEntries(['nombre', 'telefono', 'correo', 'direccion', 'zona', 'hogar'].map(c => [c, f[c].value.trim()]));
    cambios.horas_sesion = Math.max(0.5, +f.horas_sesion.value || 2);
    const { error } = await sb.from('tutores').update(cambios).eq('id', S.A.tutor);
    if (error) return fallo(error);
    await cargarTutores(); toast('Datos del tutor guardados'); route();
  },
  async aadopcion(f) {
    const p = S.A.perro, a = { ...(p.adopcion || {}) };
    a.activo = f.activo.checked; a.estado = f.estado.value;
    ['resumen', 'adoptante', 'notas'].forEach(k => { a[k] = f[k].value.trim(); });
    if (a.activo && !a.foto && p.foto) { try { a.foto = await copiarFotoPublica(p.foto); } catch (e) { console.error(e); } }
    await guardarAdopcion(a, a.activo ? (a.estado === 'adoptado' ? '¡Adoptado! Ya no aparece en la página pública.' : 'Ficha guardada: ya aparece en la página de adopción') : 'Ficha guardada (no publicada)');
  },
  async aperro(f) {
    const cambios = Object.fromEntries(['nombre', 'especie', 'raza', 'edad', 'sexo', 'esterilizado', 'peso', 'color', 'origen', 'llegada'].map(c => [c, f[c].value.trim()]));
    const { data, error } = await sb.from('perros').update(cambios).eq('id', S.A.perroId).select().single();
    if (error) return fallo(error);
    S.A.perro = data; await cargarTutores(); toast('Datos guardados'); route();
  },
  async aperronuevo(f) {
    const { data, error } = await sb.from('perros').insert({ tutor_id: S.A.tutor, nombre: f.nombre.value.trim() }).select().single();
    if (error) return fallo(error);
    await sb.from('planes').insert({ perro_id: data.id });
    await cargarTutores(); toast('Agregado'); ir('#/admin/t/' + S.A.tutor + '/datos?p=' + data.id);
  }
};

/* ------------------------------------------------------------------ fotos (inputs) */
const FILES = {
  async fotoPerro(file) {
    const p = perro();
    const path = await subirFoto(S.tutor.id, file, 900);
    const { data, error } = await sb.from('perros').update({ foto: path }).eq('id', p.id).select().single();
    if (error) throw error;
    if (p.foto && p.foto !== S.d?.informe?.foto) sb.storage.from('fotos').remove([p.foto]);
    S.perros[S.pi] = data; toast('Foto actualizada'); route();
  },
  async fotoPerroAdmin(file) {
    const path = await subirFoto(S.A.tutor, file, 900);
    const { error } = await sb.from('perros').update({ foto: path }).eq('id', S.A.perroId);
    if (error) throw error;
    await cargarTutores(); toast('Foto de perfil actualizada'); route();
  },
  async fotoAdop(file) {
    const dest = await subirPublica('adopcion', file, 1100);
    await guardarAdopcion({ ...(S.A.perro.adopcion || {}), foto: dest }, 'Foto pública lista');
  },
  async fotoNancy(file) {
    sincronizarPagina();
    S.A.pag.nancy.foto = await subirPublica('nancy', file, 900);
    toast('Foto lista. Recuerda guardar los cambios.'); route();
  },
  async fotoAliado(file, el) {
    sincronizarPagina();
    S.A.pag.equipo.personas[+el.dataset.i].foto = await subirPublica('aliados', file, 600);
    toast('Foto lista. Recuerda guardar los cambios.'); route();
  },
  async fotoInforme(file) {
    sincronizarInforme();
    const path = await subirFoto(S.A.tutor, file, 1200);
    S.A.draft.informe.foto = path;
    const pa = S.A.tutores.find(t => t.id === S.A.tutor)?.perros.find(x => x.id === S.A.perroId);
    if (pa && !pa.foto) {
      const { error } = await sb.from('perros').update({ foto: path }).eq('id', pa.id);
      if (!error) pa.foto = path;
    }
    toast('Foto lista. Recuerda guardar el informe.'); route();
  }
};

/* ------------------------------------------------------------------ eventos */
app.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || !A[el.dataset.a]) return;
  if (el.tagName === 'A' || el.type !== 'submit' || el.closest('form')) e.preventDefault();
  Promise.resolve(A[el.dataset.a](el, e)).catch(err => fallo(err));
});
app.addEventListener('submit', e => {
  const f = e.target, fn = F[f.dataset.f];
  if (!fn) return;
  e.preventDefault();
  Promise.resolve(fn(f)).catch(err => fallo(err));
});
app.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.file && el.files?.[0] && FILES[el.dataset.file]) {
    toast('Subiendo foto…');
    Promise.resolve(FILES[el.dataset.file](el.files[0], el)).catch(err => fallo(err, 'No se pudo subir la foto.'));
  }
});
app.addEventListener('input', e => {
  if (e.target.dataset.a2 === 'rango') { const o = e.target.nextElementSibling; if (o) o.textContent = e.target.value + '%'; }
  if (e.target.dataset.a2 === 'racion') actualizarRacion(e.target.form);
});
app.addEventListener('change', e => { if (e.target.dataset.a2 === 'racion') actualizarRacion(e.target.form); });
function actualizarRacion(f) {
  const o = f?.querySelector('[data-racion]');
  if (o) o.textContent = textoRacion({ tipo: f.tipo.value, comidas: +f.comidas.value || null, cantidad: +f.cantidad.value || null, vaso: f.vaso.value, vaso_g: +f.vaso_g.value || null });
}

})();
