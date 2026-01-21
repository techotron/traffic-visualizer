# Network Traffic Visualizer

A React TypeScript web application for visualizing network traffic flow across interconnected nodes.

## Features

- **Interactive Network Graph**: Visual representation of nodes and connections
- **Animated Traffic Flow**: Real-time packet animation showing traffic movement between nodes
- **Volume Visualization**: Packet size represents traffic volume
- **Node Toggle**: Click nodes to activate/deactivate them
- **Drag & Drop**: Reposition nodes by dragging (positions persist in localStorage)
- **JSON Configuration**: Customize network topology and traffic patterns via config file

## Installation

```bash
npm install
```

## Running

```bash
npm run dev
```

## Configuration

Edit `public/config.json` to customize:

```json
{
  "nodes": [
    { "id": "A", "x": 200, "y": 150, "label": "Node A" }
  ],
  "connections": [
    { "from": "A", "to": "B" }
  ],
  "traffic": {
    "route": ["A", "B", "D", "C"],
    "spawnInterval": 50,
    "speed": 0.01,
    "volumeMin": 1,
    "volumeMax": 6
  }
}
```

### Configuration Options

- **nodes**: Array of network nodes with id, x/y coordinates, and label
- **connections**: Array of edges defining node connections
- **traffic.route**: Sequence of node IDs for traffic flow
- **traffic.spawnInterval**: Milliseconds between packet spawns
- **traffic.speed**: Packet movement speed per animation frame
- **traffic.volumeMin/volumeMax**: Range for packet size (visual volume)

## Usage

- **Click nodes**: Toggle active/inactive state (inactive nodes appear gray)
- **Drag nodes**: Click and drag to reposition (saved to localStorage)
- **Traffic behavior**: Packets only travel between active nodes; edges disappear when either connected node is inactive

## Tech Stack

- React 18
- TypeScript
- Vite
- HTML5 Canvas
