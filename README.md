# 🗺️ OptiRoute — Real-Time Smart Routing Engine

OptiRoute is a graph-based shortest-path routing engine built on real OpenStreetMap data. It computes traffic-aware optimal routes between two points using a custom-implemented Dijkstra's algorithm, and visualizes both the final route and the algorithm's search process live on an interactive map.

## 🚀 Features

- 🌐 **Real road-network data** — ingested from OpenStreetMap (Overpass API export), modeled as a weighted graph
- 🧭 **Dijkstra's shortest-path algorithm** with a custom-built binary min-heap priority queue for O((V + E) log V) performance
- 🚦 **Traffic-aware routing** — simulated live congestion is applied as a cost penalty, so routes reflect real-world travel cost, not just raw distance
- 🔎 **Address autocomplete** via OpenStreetMap Nominatim, snapped to the nearest graph intersection
- 🎬 **Live algorithm visualization** — watch the search frontier expand across the map before the final route is drawn
- 🗺️ Interactive Leaflet map with color-coded traffic levels and animated camera transitions

## 🛠️ Tech Stack

| Layer     | Technology                                    |
|-----------|--------------------------------------------------|
| Frontend  | React 19, Vite, React-Leaflet, Leaflet             |
| Backend   | Node.js, Express                                    |
| Database  | MongoDB (Mongoose), 2dsphere geospatial index         |
| Data      | OpenStreetMap Overpass API, Nominatim geocoding          |
| Algorithm | Custom Dijkstra + hand-implemented binary min-heap          |

## 🧠 How It Works

```
mapData.json (raw OSM export)
      │  importData.js — one-time ETL
      ▼
MongoDB (Node + Edge collections)
      │
      ▼
GET /api/map/network   → full graph + simulated traffic
POST /api/map/route    → Dijkstra's algorithm → shortest path
      │
      ▼
React + Leaflet map — draws roads, animates the search, highlights the route
```

## 📁 Project Structure

```
OptiRoute/
├── data/
│   └── mapData.json        # raw OpenStreetMap export (nodes + ways)
├── src/
│   ├── models/              # Node.js, Edge.js (Mongoose schemas)
│   ├── routes/               # mapRoutes.js — /api/map/network, /api/map/route
│   └── services/
│       ├── importData.js     # one-time script to load mapData.json into MongoDB
│       └── pathfinder.js     # MinPriorityQueue + Dijkstra's algorithm
├── frontend/
│   └── src/App.jsx           # Leaflet map, autocomplete, route visualization
├── index.js                  # Express server entry point
└── package.json
```

## ⚙️ Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Nikhilesh08/OptiRoute.git
cd OptiRoute
```

### 2. Set up environment variables

**`.env`** (project root)

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
```

### 3. Install dependencies

```bash
npm install
cd frontend && npm install && cd ..
```

### 4. Import the map data into MongoDB

```bash
node src/services/importData.js
```

### 5. Run the backend

```bash
node index.js
```

### 6. Run the frontend

```bash
cd frontend
npm run dev
```

## 📄 License

This project currently has no license file.

## 🙌 Acknowledgements

Built with real map data from [OpenStreetMap](https://www.openstreetmap.org/copyright), Leaflet, and MongoDB.
