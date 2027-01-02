// Le dice a la página de instalación de Hoy que la extensión ya está.
document.documentElement.dataset.hoyExtension = chrome.runtime.getManifest().version;
