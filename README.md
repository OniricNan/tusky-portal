# Tusky · Portal de tutores

Portal privado de Tusky (etología aplicada y educación para tutores).

- **Tutores:** diario de rutina por horas, ejercicios de la semana, progreso y logros, historial clínico y conductual, perfil de su perro, contactos y el perfil etológico que publica Nancy.
- **Nancy (administradora):** crea tutores con un código de invitación, arma rutinas y ejercicios, plan y objetivos, notas, historial y el informe etológico de cada perro.

Funciona con **Supabase** (usuarios, datos y fotos) y se publica en **Netlify**. No necesita Claude para funcionar.

---

## Puesta en marcha (una sola vez)

### 1. Preparar la base de datos en Supabase
1. En tu proyecto de Supabase abre **SQL Editor** → **New query**.
2. Copia todo el contenido de `supabase/esquema.sql`, pégalo y presiona **Run**. Debe decir *Success*.
   Después haz lo mismo, en este orden, con `supabase/contenido.sql`, `supabase/v2-seguimiento.sql`, `supabase/v3-adopcion.sql` y `supabase/v4-alimentacion.sql`.
3. Ve a **Authentication** → **Sign In / Providers** → **Email** y decide sobre **Confirm email**:
   - **Encendido:** al crear la cuenta, el tutor recibe un correo y debe tocar el enlace antes de entrar. Es más seguro, pero el correo gratuito de Supabase tiene un límite bajo de envíos por hora.
   - **Apagado:** el tutor entra apenas crea su cuenta. Es lo más simple para empezar.
4. En **Authentication** → **URL Configuration**, pon en **Site URL** la dirección de tu página (primero la de Netlify, después `https://tuskyetologia.com`) y agrégala también en **Redirect URLs**.

### 2. Publicar en Netlify
1. En Netlify: **Add new project** → **Import an existing project** → **GitHub** → elige `tusky-portal`.
2. No hace falta configurar nada: deja el comando de build vacío y la carpeta de publicación en `.` (ya viene en `netlify.toml`).
3. Presiona **Deploy**. Te da una dirección tipo `algo.netlify.app`.

### 3. Crear tu cuenta de administradora
1. Abre tu página, toca **Tengo un código** → **Crear una cuenta sin código**, y regístrate con tu correo.
2. En Supabase → **SQL Editor**, abre `supabase/hacerme-admin.sql`, cambia el correo por el tuyo y presiona **Run**.
3. Vuelve a la página y recárgala: verás el **Panel de Nancy**.

### 4. Conectar el dominio (cuando lo compres)
En Netlify → **Domain management** → **Add a domain** → `tuskyetologia.com` y sigue las instrucciones para apuntar el dominio. Después actualiza la **Site URL** en Supabase (paso 1.4).

---

## Uso diario
1. **Crear tutor** → llenas sus datos y los del perro, eliges una rutina tipo.
2. Copias el mensaje con el código y se lo mandas por WhatsApp.
3. El tutor entra, escribe el código y crea su contraseña.
4. Desde la ficha del perro ajustas rutina, ejercicios, plan, notas, historial y el perfil etológico.

## Archivos
| Archivo | Qué es |
|---|---|
| `index.html` | La página |
| `app.js` | Toda la lógica (tutor y panel de Nancy) |
| `styles.css` | Colores y estilos de la marca |
| `config.js` | Dirección y clave pública de Supabase |
| `supabase/esquema.sql` | Tablas y reglas de seguridad |
| `supabase/contenido.sql` | Textos editables de la portada y fotos públicas |
| `supabase/v3-adopcion.sql` | Ficha de adopción y página pública de perros en adopción |
| `supabase/v2-seguimiento.sql` | Tarjetas, retos, seguimiento, escalera de beneficios y pausa por inactividad |
| `supabase/v4-alimentacion.sql` | Alimentación de cada perro (peso, comidas, tipo, cantidad en vasos Regia y observaciones); el tutor edita todo menos peso ideal y observaciones |
| `supabase/hacerme-admin.sql` | Convierte tu cuenta en administradora |

## Seguridad
- Cada tutor solo puede ver y editar lo suyo: lo controlan las reglas de la base de datos, no la página.
- Las fotos son privadas y se muestran con enlaces temporales.
- La clave de `config.js` es la **publicable** y está hecha para ir en la página. **Nunca** pongas la clave secreta (`secret` o `service_role`) en este repositorio.
