# 🛰️ Satellite Simulation Monorepo

A real-time satellite simulation application with a 3D Earth visualization, live telemetry, and comprehensive controls. Built as a modern monorepo with separate frontend and backend applications that communicate seamlessly via WebSocket.

## 🏗️ Architecture

This project is structured as a monorepo with three main packages:

- **`apps/frontend`** - React/TypeScript application with 3D globe visualization
- **`apps/backend`** - Node.js/Express server with satellite simulation engine
- **`packages/shared`** - Shared TypeScript types and constants

## ✨ Features

### Frontend (React + TypeScript)
- **3D Earth Visualization** - Interactive globe using Globe.gl and Three.js
- **Live Telemetry Display** - Real-time satellite data updates
- **Simulation Controls** - Time scale, update rate, and failure injection
- **Satellite Fleet Management** - Multiple satellite tracking and selection
- **Orbital Path Visualization** - Dynamic satellite trajectory display

### Backend (Node.js + TypeScript)
- **Satellite Simulation Engine** - Physics-based orbital mechanics
- **Real-time WebSocket Communication** - Live data streaming
- **TLE (Two-Line Element) Processing** - Accurate satellite positioning
- **Failure Simulation** - Power, thermal, and communication failures
- **RESTful API** - Simulation state management

### Shared Package
- **TypeScript Definitions** - Shared types and interfaces
- **Constants** - Satellite data and configuration
- **WebSocket Event Types** - Strongly typed real-time communication

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Yarn (classic)

### Setup
```bash
# Clone and setup
git clone <your-repo>
cd sim-sat
./setup.sh

# Or manually:
yarn install
yarn workspace @sim-sat/shared build
```

### Development
```bash
# Start both frontend and backend
yarn dev

# Or individually:
yarn dev:frontend  # Frontend on port 3000
yarn dev:backend   # Backend on port 3001
```

### Build for Production
```bash
yarn build
```

## 🎮 Usage

1. **Start the applications** with `yarn dev`
2. **Open your browser** to `http://localhost:3000`
3. **Interact with the simulation:**
   - Select satellites from the fleet panel
   - Adjust time scale and update rate
   - Toggle orbital path visualization
   - Follow satellites with the camera
   - Inject system failures to test responses

## 📡 Satellite Data

The simulation includes several satellites with realistic TLE data:
- **COSMOS-2543** - Russian navigation satellite
- **STARLINK-1007** - SpaceX constellation satellite  
- **LANDSAT-8** - Earth observation satellite
- **WEATHER-SAT** - Meteorological satellite

## 🔧 API Endpoints

### Backend API (port 3001)
- `GET /health` - Health check
- `GET /api/simulation/state` - Current simulation state

### WebSocket Events
- `telemetryUpdate` - Live satellite positions and telemetry
- `simulationState` - Configuration and failure states
- `frequencyUpdate` - Performance metrics

## 🛠️ Development

### Project Structure
```
sim-sat/
├── apps/
│   ├── frontend/          # React application
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── App.tsx
│   │   │   └── App.css
│   │   └── package.json
│   └── backend/           # Node.js server
│       ├── src/
│       │   ├── index.ts
│       │   └── simulator.ts
│       └── package.json
├── packages/
│   └── shared/            # Shared TypeScript definitions
│       ├── src/
│       │   ├── types.ts
│       │   └── constants.ts
│       └── package.json
├── package.json           # Root workspace configuration
└── setup.sh              # Setup script
```

### Available Scripts
```bash
yarn dev              # Start both apps
yarn dev:frontend     # Start frontend only
yarn dev:backend      # Start backend only
yarn build            # Build all packages
yarn lint             # Lint all packages
```

### Tech Stack
- **Frontend:** React, TypeScript, Vite, Globe.gl, Three.js, Socket.IO
- **Backend:** Node.js, Express, TypeScript, Socket.IO, satellite.js
- **Build:** Yarn Workspaces, TypeScript, ESLint

## 🎯 Key Features Showcase

### Real-time Telemetry
- Live orbital parameters (lat/lng/altitude/velocity)
- Attitude control data (roll/pitch/yaw)
- Power systems monitoring (battery/solar/voltage)
- Thermal readings (core/solar panel/battery temps)
- Communications status (signal strength/data rate)

### Interactive Controls
- **Time Scale:** 0.1x to 100x simulation speed
- **Update Rate:** 10-100 Hz refresh rate
- **Camera Controls:** Follow mode and manual positioning
- **Failure Injection:** Power, thermal, and communication failures

### Visual Features
- **3D Earth Globe** with high-resolution textures
- **Satellite Objects** with status-based coloring
- **Orbital Paths** with animated trajectories
- **Status Indicators** for satellite health
- **Modern UI** with space-themed design

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **satellite.js** for orbital mechanics calculations
- **Globe.gl** for 3D Earth visualization
- **Three.js** for 3D graphics rendering
- **Socket.IO** for real-time communication
