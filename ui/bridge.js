// Connects the UI to the Tauri backend
(function () {
  const T = window.__TAURI__;
  if (!T || !T.core) return; // running in a plain browser -> app.js falls back to localStorage
  const invoke = T.core.invoke;
  window.api = {
    load: () => invoke('load_data'),
    save: (data) => invoke('save_data', { data }),
    exportFile: ({ content, defaultName, kind, lang }) => invoke('export_file', { content, defaultName, kind, lang }),
    importFile: (lang) => invoke('import_file', { lang }),
    saveReceipt: (id, dataUrl) => invoke('save_receipt', { id, dataUrl }),
    loadReceipt: (fileName) => invoke('load_receipt', { fileName }),
    deleteReceipt: (fileName) => invoke('delete_receipt', { fileName }),
    setLang: (lang) => invoke('set_tray_lang', { lang }),
    openUrl: (url) => invoke('open_external_url', { url }),
    openDataFolder: () => invoke('open_data_folder'),
  };
})();
