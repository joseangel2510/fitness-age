# Guía de lanzamiento — FitAge (sitio #3) 🚀

Construido, verificado y en GitHub (`github.com/joseangel2510/fitness-age`). Los pasos son los
MISMOS que ya hiciste con PaydayCal y RecastWise. Resumen con lo específico de este sitio.

## 1. Vercel (5 min)
- [vercel.com](https://vercel.com) → Add New → Project → importa **fitness-age** → Deploy. Astro se autodetecta.

## 2. Dominio (~$10/año)
- Cómpralo en Hostinger (o donde prefieras). Candidatos, en orden: `fitage.io` → `myfitage.com` → `fitagecalculator.com`.
- Conéctalo en Vercel (Settings → Domains) + registros DNS en Hostinger.
- **Avísame el dominio final:** actualizo `SITE_URL` y `CONTACT_EMAIL` en `src/config.ts`.

## 3. Email (ImprovMX gratis, igual que los otros)
- `contact@tudominio` → tu Gmail del negocio, con los 2 MX + 1 TXT en el DNS.

## 4. Search Console + Bing
- Propiedad **Dominio** → verificar TXT → enviar `sitemap-index.xml`. Importar a Bing.

## 5. AdSense
- **Misma cuenta de AdSense** de los otros sitios: Sites → Add site → tu dominio.
- Verifica (snippet en `<head>` + `ads.txt`) → Request review.
- Al aprobar: me pasas el `ca-pub-...`, lo pongo en `ADSENSE_CLIENT_ID` + actualizo `ads.txt`.
- ⚠️ SALUD (YMYL): AdSense y Google son más estrictos con contenido de salud. Este sitio ya está preparado: disclaimer médico en cada página y footer, sección de metodología con fuentes citadas (ACSM, FRIEND/Mayo Clinic, HUNT), y todo enmarcado como "estimación educativa, no consejo médico". NO aplicar el día 1 — deja indexar 2–3 semanas con algo de tráfico.

## 6. Promoción — este sitio es el MÁS compartible de los tres
El gancho viral está incorporado: la **tarjeta de resultado** ("Mi edad física: 34 · más en forma que el 77%") y el ángulo de **interpretar el número del reloj**.

- **TikTok/Reels (el mejor canal aquí):** *"Your Apple Watch shows a VO2 max number — here's what it actually means. Mine says my fitness age is 34."* Tendencia de longevidad muy activa (Peter Attia, "fitness age"). Hashtags: #vo2max #fitnessage #longevity #applewatch #cardiofitness.
- **Reddit:** r/Garmin, r/AppleWatch, r/running, r/fitness, r/Fitness (responde a "is my VO2 max good?" con el link a la calculadora). Enorme demanda de "apple watch vo2 max low / garmin vo2 max accuracy".
- **Pinterest:** pines del "VO2 max by age chart" y la tarjeta de edad física.
- **El ángulo ganador (nadie lo tiene):** pegar el número del reloj → percentil exacto + edad física + tarjeta. Los competidores (Omni, CERG) no interpretan el número del reloj ni dan percentil exacto ni tarjeta compartible.

## Por qué este sitio (recordatorio)
- Demanda que **crece con los relojes inteligentes** (millones ven un número que no entienden y lo buscan).
- Durable a 5+ años (ciencia fija de 50 años). RPM salud $10–25. Muy compartible.

## Estado técnico
- 12 páginas, motor con 27 tests, 26 checks E2E, **Lighthouse 100/100/100/100**.
- Tema oscuro "performance dashboard" — la 3ª identidad distinta del portafolio.

---
**Portafolio completo:** PaydayCal (finanzas) · RecastWise (hipotecas) · FitAge (salud). Tres nichos, un mismo método estático+AdSense.
