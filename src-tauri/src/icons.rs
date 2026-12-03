//! Source-app icons: PNGs in `<dataDir>/icons/<exe name>.png`, extracted from the executable
//! the first time one of its copies is captured (the only moment the full path is known).
//! A cache only: never exported, and pruned to the apps the history still names (at startup
//! and whenever clips are deleted, so a cleared history leaves no list of the apps used).

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use image::RgbaImage;
use windows::Win32::Graphics::Gdi::{
    BITMAP, BITMAPINFO, BITMAPINFOHEADER, DIB_RGB_COLORS, DeleteObject, GetDC, GetDIBits,
    GetObjectW, HBITMAP, ReleaseDC,
};
use windows::Win32::UI::Shell::ExtractIconExW;
use windows::Win32::UI::WindowsAndMessaging::{DestroyIcon, GetIconInfo, HICON, ICONINFO};
use windows::core::HSTRING;

/// Exe name → has a cached icon (`false`: the exe has none, don't retry this session).
/// In memory so listing clips never stats files.
static KNOWN: Mutex<BTreeMap<String, bool>> = Mutex::new(BTreeMap::new());

/// The icons folder sits beside the images one (so portable mode keeps it in its data folder).
pub fn dir(images_dir: &Path) -> PathBuf {
    images_dir.with_file_name("icons")
}

/// Lowercased exe file name: the `source_app` of a clip and the key of its icon.
pub fn app_name(exe: &Path) -> Option<String> {
    exe.file_name().map(|n| n.to_string_lossy().to_lowercase())
}

fn file(icons_dir: &Path, app: &str) -> PathBuf {
    icons_dir.join(format!("{app}.png"))
}

/// Indexes the cached icons, deleting (and forgetting) those of apps no clip names any more.
pub fn load(icons_dir: &Path, apps_in_use: &[String]) {
    let mut known = KNOWN.lock().unwrap();
    for entry in std::fs::read_dir(icons_dir).into_iter().flatten().flatten() {
        let name = entry.file_name().to_string_lossy().into_owned();
        let Some(app) = name.strip_suffix(".png") else {
            continue;
        };
        if apps_in_use.iter().any(|a| a.to_lowercase() == app) {
            known.insert(app.to_owned(), true);
        } else {
            let _ = std::fs::remove_file(entry.path());
            // Forgotten, so the next copy from that app caches its icon again.
            known.remove(app);
        }
    }
}

/// Absolute path of the cached icon of `app` (a clip's `source_app`), if there is one.
pub fn path(images_dir: &Path, app: &str) -> Option<String> {
    let app = app.to_lowercase();
    (KNOWN.lock().unwrap().get(&app) == Some(&true))
        .then(|| file(&dir(images_dir), &app).to_string_lossy().into_owned())
}

/// Extracts and saves the icon of `exe`, once per app.
pub fn cache(icons_dir: &Path, exe: &Path) {
    let Some(app) = app_name(exe) else {
        return;
    };
    if KNOWN.lock().unwrap().contains_key(&app) {
        return;
    }
    let saved = extract(exe).is_some_and(|icon| {
        std::fs::create_dir_all(icons_dir).is_ok() && icon.save(file(icons_dir, &app)).is_ok()
    });
    log::debug!("icon of {app}: {}", if saved { "cached" } else { "none" });
    KNOWN.lock().unwrap().insert(app, saved);
}

/// The exe's first icon at the system's large size (32 px at 100 % scaling; shown at 16 px).
fn extract(exe: &Path) -> Option<RgbaImage> {
    unsafe {
        let mut icon = HICON::default();
        ExtractIconExW(&HSTRING::from(exe), 0, Some(&mut icon), None, 1);
        if icon.is_invalid() {
            return None;
        }
        let mut info = ICONINFO::default();
        let image = GetIconInfo(icon, &mut info).ok().and_then(|()| {
            let (w, h, color) = pixels(info.hbmColor)?;
            let mask = pixels(info.hbmMask).map(|(_, _, px)| px);
            RgbaImage::from_raw(w, h, to_rgba(color, mask.as_deref()))
        });
        let _ = DeleteObject(info.hbmColor.into());
        let _ = DeleteObject(info.hbmMask.into());
        let _ = DestroyIcon(icon);
        image
    }
}

/// A bitmap as top-down 32-bit BGRA.
unsafe fn pixels(bitmap: HBITMAP) -> Option<(u32, u32, Vec<u8>)> {
    unsafe {
        let mut bm = BITMAP::default();
        let size = size_of::<BITMAP>() as i32;
        if bitmap.is_invalid()
            || GetObjectW(bitmap.into(), size, Some(&raw mut bm as *mut _)) == 0
            || bm.bmWidth <= 0
            || bm.bmHeight <= 0
        {
            return None;
        }
        let mut info = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: bm.bmWidth,
                biHeight: -bm.bmHeight,
                biPlanes: 1,
                biBitCount: 32,
                ..Default::default()
            },
            ..Default::default()
        };
        let mut buf = vec![0u8; bm.bmWidth as usize * bm.bmHeight as usize * 4];
        let dc = GetDC(None);
        let lines = GetDIBits(
            dc,
            bitmap,
            0,
            bm.bmHeight as u32,
            Some(buf.as_mut_ptr() as *mut _),
            &mut info,
            DIB_RGB_COLORS,
        );
        ReleaseDC(None, dc);
        (lines == bm.bmHeight).then_some((bm.bmWidth as u32, bm.bmHeight as u32, buf))
    }
}

/// BGRA → RGBA. Icons without an alpha channel (all zero) take their transparency from the
/// mask instead, where white means transparent.
fn to_rgba(mut color: Vec<u8>, mask: Option<&[u8]>) -> Vec<u8> {
    let has_alpha = color.as_chunks::<4>().0.iter().any(|p| p[3] != 0);
    for (i, p) in color.as_chunks_mut::<4>().0.iter_mut().enumerate() {
        p.swap(0, 2);
        if !has_alpha {
            let transparent = mask.and_then(|m| m.get(i * 4)).is_some_and(|&v| v != 0);
            p[3] = if transparent { 0 } else { 255 };
        }
    }
    color
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn alpha_icons_only_swap_channels() {
        let bgra = vec![1, 2, 3, 128, 4, 5, 6, 0];
        assert_eq!(to_rgba(bgra, None), [3, 2, 1, 128, 6, 5, 4, 0]);
    }

    #[test]
    fn icons_without_alpha_use_the_mask() {
        let bgra = vec![1, 2, 3, 0, 4, 5, 6, 0];
        let mask = [0, 0, 0, 0, 255, 255, 255, 0];
        assert_eq!(
            to_rgba(bgra.clone(), Some(&mask)),
            [3, 2, 1, 255, 6, 5, 4, 0]
        );
        assert_eq!(to_rgba(bgra, None), [3, 2, 1, 255, 6, 5, 4, 255]);
    }

    #[test]
    fn caches_an_exe_icon_and_prunes_unused_ones() {
        let root = std::env::temp_dir().join(format!("wincy-icons-{}", std::process::id()));
        let (images, icons) = (root.join("images"), root.join("icons"));
        let exe = Path::new(&std::env::var("SystemRoot").unwrap()).join("explorer.exe");

        assert_eq!(path(&images, "explorer.exe"), None);
        cache(&icons, &exe);
        let png = path(&images, "Explorer.exe").expect("explorer.exe has an icon");
        assert_eq!(Path::new(&png), icons.join("explorer.exe.png"));
        let icon = image::open(&png).unwrap().to_rgba8();
        assert!(icon.width() >= 16 && icon.pixels().any(|p| p[3] == 255));

        // A file with no icon resource is remembered as such, not saved.
        let plain = root.join("plain.exe");
        std::fs::write(&plain, "not an exe").unwrap();
        cache(&icons, &plain);
        assert_eq!(path(&images, "plain.exe"), None);
        assert!(!icons.join("plain.exe.png").exists());

        std::fs::write(icons.join("gone.exe.png"), "").unwrap();
        load(&icons, &["Explorer.exe".into()]);
        assert!(icons.join("explorer.exe.png").exists());
        assert!(!icons.join("gone.exe.png").exists());
        assert_eq!(path(&images, "gone.exe"), None);

        // Pruning again once no clip names the app: the file and the memory of it both go.
        load(&icons, &[]);
        assert!(!icons.join("explorer.exe.png").exists());
        assert_eq!(path(&images, "explorer.exe"), None);
        cache(&icons, &exe);
        assert!(icons.join("explorer.exe.png").exists());
        let _ = std::fs::remove_dir_all(&root);
    }
}
