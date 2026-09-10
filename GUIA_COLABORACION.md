# Guía de Colaboración - Portal RH

Esta guía contiene los pasos necesarios para que nuevos desarrolladores puedan descargar el código, ejecutar el portal en su computadora y subir sus cambios de forma segura.

## 1. Descargar e instalar el proyecto (Primera vez)

Para empezar a trabajar en el proyecto, necesitas tener instalados **Node.js** y **Git**. Luego sigue estos pasos:

1. Abre la terminal en tu computadora o en VS Code.
2. Clona el repositorio desde GitHub:
   ```bash
   git clone https://github.com/systemitisa-glitch/portal-rh.git
   ```
3. Entra a la carpeta del proyecto:
   ```bash
   cd portal-rh
   ```
4. Instala las librerías necesarias:
   ```bash
   npm install
   ```

## 2. Ejecutar el portal para pruebas locales

Para correr el portal en tu computadora y ver tus cambios en vivo:

```bash
npm run dev
```
Esto abrirá un servidor local (normalmente en `http://localhost:5173`).

## 3. Guardar y subir cambios a la nube (GitHub)

Cada vez que termines de programar una nueva función o arreglar un error, debes guardar tus cambios en GitHub para que el resto del equipo pueda verlos.

1. Prepara todos los archivos modificados:
   ```bash
   git add .
   ```
2. Crea un "paquete" con tus cambios y un mensaje descriptivo:
   ```bash
   git commit -m "Agregada nueva gráfica al panel principal"
   ```
3. Sube los cambios a la nube:
   ```bash
   git push
   ```

## 4. Descargar los cambios de tus compañeros

Antes de empezar a programar en tu día a día, es una buena práctica descargar si alguien más hizo cambios mientras no estabas:

```bash
git pull
```

---

## 5. ¿Cómo funciona la Base de Datos (Google Sheets)?

### Para el desarrollo visual (Frontend):
Cualquier desarrollador que descargue este código se conectará automáticamente a la **misma base de datos oficial**. 
Esto se debe a que el código incluye la URL pública de la API de Google Apps Script. Por lo tanto, si guardas un empleado o registras una asistencia desde tu entorno de pruebas local (`localhost`), **los datos se guardarán en el Google Sheet oficial**. 
*Nota: Tengan cuidado de no borrar datos reales mientras hacen pruebas, o usen datos como "Empleado de prueba".*

### Para modificar el servidor (Backend en Google Apps Script):
Si tu compañero necesita modificar cómo se guarda la información, editar el archivo `Code.gs` o cambiar fórmulas en el Excel, él no puede hacerlo desde VS Code. Necesitarás darle acceso manual en Google:
1. Ve a tu Google Drive.
2. Haz clic derecho sobre el archivo de Excel del Portal RH y dale a **Compartir**.
3. Agrega el correo de Gmail de tu compañero y asígnale el rol de **Editor**.
4. Con eso, él podrá entrar al Excel y también ir a la pestaña *Extensiones > Apps Script* para modificar el código del servidor de Google.

### ¿Qué pasa si se cambia el código del servidor (Code.gs)?
Si alguien modifica el código en Apps Script y hace una nueva implementación (Deploy) que genere un enlace (URL) nuevo, debe hacer lo siguiente para que todos tengan el cambio:
1. Copiar el nuevo enlace que le dé Google.
2. Abrir su VS Code y pegar ese enlace en el archivo `.env`.
3. Guardar el archivo y subirlo a GitHub usando los comandos: `git add .`, `git commit -m "Actualizado enlace de base de datos"`, y `git push`.
4. Avisar al resto del equipo que hagan un `git pull` para que sus computadoras descarguen el nuevo enlace automáticamente.
