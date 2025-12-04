// MQTT Client Configuration
class MQTTClient {
    constructor() {
        this.client = null;
        this.isConnected = false;
        this.servers = {
            'A': { temp: null, element: 'temp-a', status: 'status-a', progress: 'progress-a' },
            'B': { temp: null, element: 'temp-b', status: 'status-b', progress: 'progress-b' },
            'C': { temp: null, element: 'temp-c', status: 'status-c', progress: 'progress-c' }
        };
        this.temperatureHistory = { A: [], B: [], C: [] };
        this.updateCount = 0;
        this.connectedServers = 0;
        
        this.init();
    }

    init() {
        this.connectToMQTT();
        this.initChart();
        this.startSimulation(); // For demo purposes
    }

    connectToMQTT() {
        // Using public MQTT broker for demo (replace with your own in production)
        const options = {
            clientId: 'dashboard-client-' + Math.random().toString(16).substr(2, 8),
            username: 'demo',
            password: 'demo',
            clean: true
        };

        const brokerUrl = 'wss://test.mosquitto.org:8081';
        
        try {
            this.client = mqtt.connect(brokerUrl, options);
            
            this.client.on('connect', () => {
                console.log('Connected to MQTT broker');
                this.isConnected = true;
                this.updateConnectionStatus(true);
                
                // Subscribe to temperature topics
                this.client.subscribe('data/server/A');
                this.client.subscribe('data/server/B');
                this.client.subscribe('data/server/C');
                
                this.client.subscribe('data/server/status');
            });

            this.client.on('message', (topic, message) => {
                this.handleMessage(topic, message.toString());
            });

            this.client.on('error', (error) => {
                console.error('MQTT Error:', error);
                this.updateConnectionStatus(false);
            });

            this.client.on('close', () => {
                console.log('Disconnected from MQTT broker');
                this.updateConnectionStatus(false);
            });

        } catch (error) {
            console.error('Failed to connect to MQTT:', error);
            this.updateConnectionStatus(false);
        }
    }

    handleMessage(topic, message) {
        console.log(`Received message on ${topic}: ${message}`);
        
        if (topic.startsWith('data/server/')) {
            const serverId = topic.charAt(topic.length - 1);
            const temperature = parseFloat(message);
            
            if (!isNaN(temperature) && this.servers[serverId]) {
                this.updateTemperature(serverId, temperature);
                this.updateStats();
                this.updateChart(serverId, temperature);
                this.updateCount++;
                document.getElementById('total-updates').textContent = this.updateCount;
                
                // Update last update time
                const now = new Date();
                document.getElementById('last-update').textContent = 
                    `Terakhir diperbarui: ${now.toLocaleTimeString()}`;
                document.getElementById('last-update-stats').textContent = 
                    now.toLocaleTimeString();
            }
        }
    }

    updateTemperature(serverId, temperature) {
        const server = this.servers[serverId];
        server.temp = temperature;
        
        // Update temperature display
        const tempElement = document.getElementById(server.element);
        tempElement.textContent = temperature.toFixed(1);
        
        // Update progress bar (assuming max temp is 50°C for visualization)
        const progress = Math.min((temperature / 50) * 100, 100);
        const progressElement = document.getElementById(server.progress);
        progressElement.style.width = `${progress}%`;
        
        // Update status
        const statusElement = document.getElementById(server.status);
        let statusText, statusColor, bgColor, textColor;
        
        if (temperature <= 20) {
            statusText = 'Normal';
            statusColor = 'text-green-600';
            bgColor = 'bg-green-100';
            textColor = 'text-green-800';
            tempElement.classList.remove('text-red-600', 'temperature-critical');
            tempElement.classList.add('text-gray-800');
            progressElement.className = 'h-full bg-green-500 rounded-full transition-all duration-500';
        } else if (temperature <= 30) {
            statusText = 'Warning';
            statusColor = 'text-yellow-600';
            bgColor = 'bg-yellow-100';
            textColor = 'text-yellow-800';
            tempElement.classList.remove('text-red-600', 'temperature-critical');
            tempElement.classList.add('text-gray-800');
            progressElement.className = 'h-full bg-yellow-500 rounded-full transition-all duration-500';
        } else {
            statusText = 'Critical';
            statusColor = 'text-red-600';
            bgColor = 'bg-red-100';
            textColor = 'text-red-800';
            tempElement.classList.remove('text-gray-800');
            tempElement.classList.add('text-red-600', 'temperature-critical');
            progressElement.className = 'h-full bg-red-500 rounded-full transition-all duration-500';
        }
        
        statusElement.innerHTML = `
            <span class="inline-block px-3 py-1 text-xs font-semibold rounded-full ${bgColor} ${textColor}">
                ${statusText}
            </span>
            <p class="text-gray-500 text-sm mt-1">Status</p>
        `;
        
        // Update connected servers count
        this.updateConnectedServers();
    }

    updateConnectedServers() {
        this.connectedServers = Object.values(this.servers).filter(s => s.temp !== null).length;
        document.getElementById('connected-servers').textContent = 
            `${this.connectedServers}/3`;
    }

    updateStats() {
        const temps = Object.values(this.servers)
            .map(s => s.temp)
            .filter(temp => temp !== null);
        
        if (temps.length > 0) {
            const avg = temps.reduce((a, b) => a + b) / temps.length;
            document.getElementById('avg-temp').textContent = `${avg.toFixed(1)}°C`;
            
            // Find server with highest temperature
            let maxTemp = -Infinity;
            let maxServer = null;
            
            Object.entries(this.servers).forEach(([id, server]) => {
                if (server.temp !== null && server.temp > maxTemp) {
                    maxTemp = server.temp;
                    maxServer = id;
                }
            });
            
            if (maxServer) {
                document.getElementById('max-temp-server').textContent = 
                    `Server ${maxServer} (${maxTemp.toFixed(1)}°C)`;
            }
        }
    }

    initChart() {
        const ctx = document.getElementById('temperature-chart').getContext('2d');
        
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: Array.from({length: 10}, (_, i) => `${i * 30}s`),
                datasets: [
                    {
                        label: 'Server A',
                        data: [],
                        borderColor: 'rgb(59, 130, 246)',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Server B',
                        data: [],
                        borderColor: 'rgb(16, 185, 129)',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Server C',
                        data: [],
                        borderColor: 'rgb(245, 158, 11)',
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        tension: 0.4,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Suhu (°C)'
                        },
                        suggestedMax: 50
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Waktu'
                        }
                    }
                }
            }
        });
    }

    updateChart(serverId, temperature) {
        const serverIndex = { 'A': 0, 'B': 1, 'C': 2 }[serverId];
        
        // Add new temperature to history
        this.temperatureHistory[serverId].push(temperature);
        
        // Keep only last 10 readings
        if (this.temperatureHistory[serverId].length > 10) {
            this.temperatureHistory[serverId].shift();
        }
        
        // Update chart data
        this.chart.data.datasets[serverIndex].data = this.temperatureHistory[serverId];
        
        // Update chart labels based on time
        const now = new Date();
        const labels = [];
        for (let i = 9; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 30000); // 30 second intervals
            labels.push(time.toLocaleTimeString([], {minute: '2-digit', second: '2-digit'}));
        }
        this.chart.data.labels = labels;
        
        this.chart.update();
    }

    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connection-status');
        
        if (connected) {
            statusElement.innerHTML = `
                <div class="w-3 h-3 bg-green-500 rounded-full"></div>
                <span class="font-semibold">Terhubung</span>
            `;
        } else {
            statusElement.innerHTML = `
                <div class="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                <span class="font-semibold">Terputus</span>
            `;
        }
    }

    // Simulation for demo purposes (remove in production)
    startSimulation() {
        // Simulate initial temperatures
        setTimeout(() => {
            this.updateTemperature('A', 28.5);
            this.updateTemperature('B', 25.2);
            this.updateTemperature('C', 32.7);
            this.updateStats();
            this.updateConnectedServers();
            
            // Add initial data to chart
            ['A', 'B', 'C'].forEach(serverId => {
                const temp = this.servers[serverId].temp;
                for (let i = 0; i < 10; i++) {
                    const variation = (Math.random() - 0.5) * 2;
                    this.temperatureHistory[serverId].push(temp + variation);
                }
                const serverIndex = { 'A': 0, 'B': 1, 'C': 2 }[serverId];
                this.chart.data.datasets[serverIndex].data = this.temperatureHistory[serverId];
            });
            this.chart.update();
        }, 1000);
        
        // Simulate temperature changes
        setInterval(() => {
            ['A', 'B', 'C'].forEach(serverId => {
                const currentTemp = this.servers[serverId].temp || 25;
                const change = (Math.random() - 0.5) * 3; // Random change between -1.5 and +1.5
                const newTemp = Math.max(20, Math.min(45, currentTemp + change));
                
                // Simulate MQTT message
                this.handleMessage(`data/server/${serverId}`, newTemp.toString());
            });
        }, 5000);
    }
}

// Initialize the dashboard when page loads
document.addEventListener('DOMContentLoaded', () => {
    new MQTTClient();
});