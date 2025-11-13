/* app.js
   Lee la hoja publicada (pubhtml), parsea la tabla y habilita búsqueda y escaneo.
   Reemplaza SHEET_PUBHTML_URL si quieres otro enlace.
*/

const SHEET_PUBHTML_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQjCVHBLwH8hpsQPZ7fCP23sSAfEGnO-OkLd4RSXzo4z1n0DQRcL91CVgC04BiOrtwJIqsrL-BWRcl9/pubhtml";

let products = []; // {codigo, nombre, precio}

const searchInput = document.getElementById('search');
const results = document.getElementById('results');
const resultsCount = document.getElementById('resultsCount');
const refreshBtn = document.getElementById('refreshBtn');
const scanBtn = document.getElementById('scanBtn');

async function fetchAndParse() {
  results.innerHTML = "Cargando datos...";
  try {
    const res = await fetch(SHEET_PUBHTML_URL);
    const html = await res.text();
    // Parse HTML response and extract table rows
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    // Google Sheets published HTML suele contener una tabla <table>
    const table = doc.querySelector('table');
    if (!table) {
      results.innerHTML = "<li>No se encontró tabla en el documento publicado.</li>";
      return;
    }
    const rows = Array.from(table.querySelectorAll('tr'));
    products = [];
    // Assuming first row is header
    rows.slice(1).forEach(r => {
      const cols = Array.from(r.querySelectorAll('td'));
      if (cols.length >= 3) {
        const codigo = cols[0].innerText.trim();
        const nombre = cols[1].innerText.trim();
        const precio = cols[2].innerText.trim();
        if (codigo || nombre) {
          products.push({ codigo, nombre, precio });
        }
      }
    });
    showResults(products);
  } catch (e) {
    results.innerHTML = "<li>Error cargando datos. Revisa tu conexión o el enlace.</li>";
    console.error(e);
  }
}

function showResults(list) {
  results.innerHTML = "";
  resultsCount.innerText = `${list.length} producto(s)`;
  if (!list.length) {
    results.innerHTML = "<li>No hay resultados.</li>";
    return;
  }
  list.forEach(p => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${p.nombre || '(sin nombre)'}</strong><div class="small">Código: ${p.codigo} — Precio: ${p.precio}</div>`;
    results.appendChild(li);
  });
}

searchInput.addEventListener('input', e => {
  const q = e.target.value.trim().toLowerCase();
  if (!q) { showResults(products); return; }
  const filtered = products.filter(p =>
    (p.nombre && p.nombre.toLowerCase().includes(q)) ||
    (p.codigo && p.codigo.toLowerCase().includes(q))
  );
  showResults(filtered);
});

refreshBtn.addEventListener('click', fetchAndParse);

// SCANNER
let codeReader;
let selectedDeviceId;
const video = document.getElementById('video');
const scannerWrap = document.getElementById('scanner');
const stopScanBtn = document.getElementById('stopScan');

scanBtn.addEventListener('click', startScan);
stopScanBtn.addEventListener('click', stopScan);

async function startScan() {
  scannerWrap.style.display = 'block';
  // create codeReader
  if (!codeReader) codeReader = new ZXing.BrowserMultiFormatContinuousReader();
  try {
    const devices = await ZXing.BrowserCodeReader.listVideoInputDevices();
    // prefer back camera
    const back = devices.find(d => /back|rear|trasero/i.test(d.label));
    selectedDeviceId = (back && back.deviceId) || (devices[0] && devices[0].deviceId);
    await codeReader.decodeFromVideoDevice(selectedDeviceId, 'video', result => {
      if (result) {
        // Detected code
        stopScan();
        handleScanned(result.text);
      }
    });
  } catch (err) {
    alert('Error accediendo a cámara: ' + err);
    console.error(err);
  }
}

function stopScan() {
  try {
    if (codeReader) codeReader.reset();
  } catch (e) { /* ignore */ }
  scannerWrap.style.display = 'none';
}

function handleScanned(text) {
  // Mostrar código detectado y buscar producto
  alert('Código detectado: ' + text);
  searchInput.value = text;
  const ev = new Event('input');
  searchInput.dispatchEvent(ev);
}

// On load
window.addEventListener('load', () => {
  fetchAndParse();
  // Register service worker (if supported)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw no registrado', e));
  }
});
