require('dotenv').config();
const express = require('express');
const cors = require('cors');
const TemperaturePublisher = require('./mqtt/publisher');
const SensorSimulator = require('./sensors/simulator');

class TemperatureServer {
    constructor() {
        this.app = express();
        this.port = process.env.PORT || 3000;
        this.mqttPublisher = null;
        this.sensorSimulator = null;
        
        this.setupMiddleware();
        this.setupRoutes();
        this.initializeMQTT();
    }

    setupMiddleware() {
        this.app.use(cors());
        this.app.use(express.json());
        this.app.use(express.static('public'));
    }

    setupRoutes() {
        this.app.get('/api/health', (req, res) => {
            res.json({
                status: 'ok',
                service: 'temperature-monitoring',
                timestamp: new Date().toISOString(),
                mqttConnected: this.mqttPublisher?.client?.connected || false
            });
        });

        this.app.get('/api/servers', (req, res) => {
            const servers = Object.keys(this.mqttPublisher?.servers || {}).map(id => ({
                id,
                name: `Server ${id}`,
                currentTemp: this.mqttPublisher?.servers[id]?.currentTemp || 0
            }));
            res.json(servers);
        });

        this.app.post('/api/simulate/alert', (req, res) => {
            const { serverId, temperature } = req.body;
            
            if (serverId && temperature) {
                this.mqttPublisher.publishTemperature(serverId, temperature);
                res.json({ 
                    success: true, 
                    message: `Simulated temperature alert for Server ${serverId}: ${temperature}°C` 
                });
            } else {
                res.status(400).json({ 
                    success: false, 
                    message: 'Please provide serverId and temperature' 
                });
            }
        });
    }

    initializeMQTT() {
        this.mqttPublisher = new TemperaturePublisher();
        this.sensorSimulator = new SensorSimulator(this.mqttPublisher);
    }

    start() {
        this.app.listen(this.port, () => {
            console.log(`🚀 Server running on port ${this.port}`);
            console.log(`📊 Dashboard available at http://localhost:${this.port}`);
            console.log(`🔌 MQTT Publisher initializing...`);
        });
    }
}

// Start the server
const server = new TemperatureServer();
server.start();

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🔻 Shutting down server...');
    if (server.mqttPublisher?.client) {
        server.mqttPublisher.client.end();
    }
    process.exit(0);
});