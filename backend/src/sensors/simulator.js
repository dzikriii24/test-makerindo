const cron = require('node-cron');

class SensorSimulator {
    constructor(mqttPublisher) {
        this.publisher = mqttPublisher;
        this.initializeCronJobs();
    }

    initializeCronJobs() {
        // Simulate sensor reading every 5 seconds
        cron.schedule('*/5 * * * * *', () => {
            console.log(' Cron job: Reading sensor data...');
            this.readAndPublishSensorData();
        });

        // Simulate system health check every minute
        cron.schedule('0 * * * * *', () => {
            this.publishSystemHealth();
        });

        console.log(' Sensor simulator cron jobs initialized');
    }

    readAndPublishSensorData() {
        const sensors = [
            { id: 'A', type: 'CPU', location: 'Rack-01' },
            { id: 'B', type: 'CPU', location: 'Rack-02' },
            { id: 'C', type: 'CPU', location: 'Rack-03' }
        ];

        sensors.forEach(sensor => {
            // Simulate realistic temperature readings
            const baseTemp = sensor.id === 'A' ? 28 : sensor.id === 'B' ? 26 : 32;
            const fluctuation = (Math.random() - 0.5) * 4; // ±2°C
            const temperature = baseTemp + fluctuation;
            
            // Publish to MQTT
            this.publisher.publishTemperature(sensor.id, parseFloat(temperature.toFixed(1)));
        });
    }

    publishSystemHealth() {
        const healthData = {
            timestamp: new Date().toISOString(),
            status: 'healthy',
            activeSensors: 3,
            uptime: process.uptime()
        };

        this.publisher.client.publish(
            'system/health',
            JSON.stringify(healthData),
            { qos: 1 }
        );
        
        console.log('Published system health status');
    }
}

module.exports = SensorSimulator;