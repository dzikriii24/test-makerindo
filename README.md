# Dashboard Monitoring Suhu Server Real-time

Dashboard real-time untuk memantau suhu server menggunakan MQTT dan WebSocket dengan tampilan yang elegan.

## Fitur
- ✅ Monitoring suhu 3 server secara real-time
- ✅ Warna indikator otomatis (hijau/kuning/merah) berdasarkan suhu
- ✅ Grafik riwayat suhu 5 menit terakhir
- ✅ Statistik sistem otomatis
- ✅ Tampilan responsif dan modern
- ✅ Simulasi data untuk testing

## Teknologi
- **Frontend**: HTML5, CSS3, JavaScript (ES6+), MQTT.js, Chart.js, Tailwind CSS
- **Backend**: Node.js, Express, MQTT, Node-cron
- **Broker MQTT**: Mosquitto (public/test)

## Instalasi

### 1. Backend
```bash
cd backend
npm install
npm start