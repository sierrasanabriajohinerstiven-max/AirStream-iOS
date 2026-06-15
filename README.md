# AirStream-iOS

AirStream-iOS es una aplicación de escritorio de alto rendimiento construida con Tauri (React + Rust) que convierte tu PC con Windows en un receptor AirPlay. Está optimizada específicamente para streaming de juegos desde el iPhone/iPad con latencia ultrabaja (120 FPS y compresión HEVC/H.265).

## Características
- **Fluidez Extrema:** Soporte nativo para 120 fotogramas por segundo.
- **Calidad Visual:** Decodificación HEVC (H.265) y resolución 1080p nativa.
- **Cero Stuttering:** Sincronización de video desvinculada del audio (`-vsync no`) para eliminar saltos y retrocesos (ideal para gaming).
- **Integración Nativa:** El video se incrusta en una ventana acelerada por hardware dentro de la propia aplicación de Windows.
- **Standalone:** No requiere instalar Apple Bonjour ni iTunes, ya que maneja los protocolos de descubrimiento internamente.

## Requisitos Previos
- Node.js
- Rust (Cargo)
- **Importante para baja latencia:** Tu PC y tu iPhone deben estar en la misma red Wi-Fi de 5GHz. Para latencia *cero* de nivel competitivo, conecta tu iPhone a la PC mediante cable USB y activa "Compartir Internet" (USB Tethering).

## Instalación y Compilación
1. Clona este repositorio.
2. Instala las dependencias web:
   ```bash
   npm install
   ```
3. Inicia la aplicación en modo desarrollo:
   ```bash
   npm run tauri dev
   ```
4. Para compilar el instalador (.exe / .msi):
   ```bash
   npm run tauri build
   ```

## Uso
1. Abre la aplicación **AirStream-iOS**.
2. Haz clic en el botón "Iniciar Servidor".
3. En tu iPhone/iPad, desliza para abrir el Centro de Control, toca "Duplicar Pantalla" y selecciona **AirStream-iOS**.
4. El video emergerá al instante. ¡Disfruta del juego!

## Licencia
MIT
