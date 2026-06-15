use tauri::{State, AppHandle, Manager};
use std::sync::Mutex;
use std::process::{Command, Child};
use std::time::Duration;
use windows::Win32::UI::WindowsAndMessaging::{
    FindWindowA, SetParent, SetWindowLongA, SetWindowPos, 
    GWL_STYLE, WS_POPUP, WS_VISIBLE, SWP_NOZORDER, SWP_SHOWWINDOW, SWP_FRAMECHANGED
};
use windows::core::PCSTR;
use windows::Win32::Foundation::HWND;

// Estado compartido de la aplicación
struct AppState {
    uxplay_process: Mutex<Option<Child>>,
}

const UXPLAY_EXE_REL: &str = "uxplay_standalone\\uxplay-windows.exe";

#[tauri::command]
fn start_connection(state: State<'_, AppState>) -> Result<String, String> {
    let mut process_guard = state.uxplay_process.lock().unwrap();
    
    if process_guard.is_some() {
        return Ok("El servidor AirPlay ya está en ejecución".to_string());
    }

    // Resolver la ruta absoluta de uxplay-windows.exe relativa al ejecutable
    let exe_dir = std::env::current_exe()
        .map(|p| p.parent().unwrap().to_path_buf())
        .unwrap_or_else(|_| std::env::current_dir().unwrap());
    let uxplay_path = exe_dir.join(UXPLAY_EXE_REL);

    if !uxplay_path.exists() {
        return Err(format!("Error: No se encontró uxplay en '{}'. Asegúrate de tener la carpeta uxplay_standalone junto al ejecutable.", uxplay_path.display()));
    }

    // Iniciar UxPlay
    match Command::new(&uxplay_path)
        .arg("-n")
        .arg("AirStream-iOS")
        .arg("-nh")
        .arg("-fps")
        .arg("120")
        .arg("-s")
        .arg("1920x1080@120") // Solicitar resolución 1080p estricta a 120Hz
        .arg("-h265") // Habilitar soporte HEVC/4K para máxima calidad de compresión
        .arg("-vsync")
        .arg("no")
        .arg("-avdec")
        .arg("-reset")
        .arg("0")
        .current_dir(uxplay_path.parent().unwrap()) // Establecer el directorio de trabajo para que cargue los DLLs locales
        .spawn() 
    {
        Ok(child) => {
            *process_guard = Some(child);
            Ok("Servidor AirPlay iniciado. Busca 'AirStream-iOS' en tu iPhone.".to_string())
        },
        Err(e) => {
            Err(format!("Error al iniciar UxPlay: {}. Asegúrate de que UxPlay esté instalado.", e))
        }
    }
}

#[tauri::command]
fn stop_connection(state: State<'_, AppState>) -> String {
    let mut process_guard = state.uxplay_process.lock().unwrap();
    
    if let Some(mut child) = process_guard.take() {
        let _ = child.kill();
        let _ = child.wait();
        "Servidor AirPlay detenido.".to_string()
    } else {
        "El servidor no estaba en ejecución.".to_string()
    }
}

#[tauri::command]
fn embed_window(app: AppHandle, x: i32, y: i32, width: i32, height: i32) -> Result<String, String> {
    // Buscar la ventana de UxPlay
    let window_name = std::ffi::CString::new("AirStream-iOS").unwrap();
    
    // Intentar buscar la ventana varias veces ya que puede tardar en abrirse
    let mut uxplay_hwnd = HWND(0 as _);
    for _ in 0..10 {
        unsafe {
            uxplay_hwnd = FindWindowA(PCSTR::null(), PCSTR(window_name.as_ptr() as *const u8)).unwrap_or(HWND(0 as _));
        }
        if uxplay_hwnd.0 != 0 as _ {
            break;
        }
        std::thread::sleep(Duration::from_millis(500));
    }

    if uxplay_hwnd.0 == 0 as _ {
        return Err("No se encontró la ventana de video".to_string());
    }

    // Obtener el HWND de Tauri
    let main_window = app.get_webview_window("main").unwrap();
    let tauri_hwnd = HWND(main_window.hwnd().unwrap().0 as _);

    unsafe {
        // Quitar los bordes de la ventana (hacerla frameless/popup)
        let style = WS_POPUP | WS_VISIBLE;
        SetWindowLongA(uxplay_hwnd, GWL_STYLE, style.0 as i32);

        // Establecer Tauri como el padre de la ventana de UxPlay
        let _ = SetParent(uxplay_hwnd, Some(tauri_hwnd));

        // Posicionar la ventana en las coordenadas dadas
        let _ = SetWindowPos(
            uxplay_hwnd,
            Some(HWND(0 as _)),
            x, y, width, height,
            SWP_NOZORDER | SWP_SHOWWINDOW | SWP_FRAMECHANGED
        );
    }

    Ok("Ventana incrustada correctamente".to_string())
}

#[tauri::command]
fn check_window_status() -> bool {
    let window_name = std::ffi::CString::new("AirStream-iOS").unwrap();
    let mut uxplay_hwnd = HWND(0 as _);
    unsafe {
        uxplay_hwnd = FindWindowA(PCSTR::null(), PCSTR(window_name.as_ptr() as *const u8)).unwrap_or(HWND(0 as _));
    }
    uxplay_hwnd.0 != 0 as _
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_log::Builder::new().build())
        .manage(AppState {
            uxplay_process: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            start_connection,
            stop_connection,
            embed_window,
            check_window_status
        ])
        .run(tauri::generate_context!())
        .expect("error al ejecutar la aplicación tauri");
}

