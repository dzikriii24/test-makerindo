const mqtt = require('mqtt');

class TemperaturePublisher {
    constructor() {
        this.client = null;
        this.servers = {
            'A': { currentTemp: 25.0, fluctuation: 0.5 },
            'B': { currentTemp: 27.0, fluctuation: 0.7 },
            'C': { currentTemp: 30.0, fluctuation: 1.0 }
        };
        this.connect();
    }

    connect() {
        const options = {
            clientId: 'temperature-publisher-' + Math.random().toString(16).substr(2, 8),
            clean: true,
            connectTimeout: 4000,
            reconnectPeriod: 1000,
        };
        this.client = mqtt.connect('mqtt://test.mosquitto.org', options);

        this.client.on('connect', () => {
            console.log(' MQTT Publisher connected to broker');
            this.startPublishing();
        });

        this.client.on('error', (error) => {
            console.error(' MQTT Publisher error:', error);
        });

        this.client.on('close', () => {
            console.log('MQTT Publisher disconnected');
        });
    }

    simulateTemperature(serverId) {
        const server = this.servers[serverId];
        
        const fluctuation = (Math.random() - 0.5) * 2 * server.fluctuation;
        server.currentTemp += fluctuation;
        
        server.currentTemp = Math.max(20, Math.min(40, server.currentTemp));
        
        // Occasionally simulate a temperature spike
        if (Math.random() < 0.05) {
            server.currentTemp += Math.random() * 10;
        }
        
        return parseFloat(server.currentTemp.toFixed(1));
    }

    publishTemperature(serverId, temperature) {
        const topic = `data/server/${serverId}`;
        const payload = JSON.stringify({
            temperature: temperature,
            timestamp: new Date().toISOString(),
            server: serverId,
            unit: 'celsius'
        });

        this.client.publish(topic, temperature.toString(), { qos: 0, retain: true }, (error) => {
            if (error) {
                console.error(`Failed to publish to ${topic}:`, error);
            } else {
                console.log(` Published to ${topic}: ${temperature}°C`);
            }
        });
    }

    startPublishing() {
        setInterval(() => {
            Object.keys(this.servers).forEach(serverId => {
                const temperature = this.simulateTemperature(serverId);
                this.publishTemperature(serverId, temperature);
            });
        }, 3000);
    }
}

module.exports = TemperaturePublisher;