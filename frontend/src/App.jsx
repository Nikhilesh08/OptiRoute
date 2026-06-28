import { useState, useEffect } from "react";
import axios from "axios";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Tooltip,
  Marker,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "./index.css";

// --- Custom Google-Maps Style Map Pins ---
const startIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const endIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// --- NEW: Helper to Map Traffic Level to Color ---
const getTrafficColor = (level) => {
  if (level === undefined || level === null) return "#A0AEC0"; // Default gray if missing
  if (level > 0.7) return "#E53E3E"; // Heavy Traffic: Red
  if (level > 0.3) return "#ECC94B"; // Moderate Traffic: Yellow
  return "#48BB78"; // Free Flow: Green
};

// --- Cinematic Camera Controller ---
function MapController({ centerCoordinates, viewBounds }) {
  const map = useMap();

  useEffect(() => {
    if (viewBounds) {
      map.flyToBounds(viewBounds, { padding: [100, 100], duration: 1.5 });
    } else if (centerCoordinates) {
      map.flyTo(centerCoordinates, 16, { animate: true, duration: 1.5 });
    }
  }, [centerCoordinates, viewBounds, map]);

  return null;
}

// --- Spherical Math Engine (Haversine Formula) ---
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * rad) *
      Math.cos(lat2 * rad) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// --- Google-Maps Style Autocomplete Component ---
function AutocompleteSearch({ label, placeholder, nodes, onLocationLocked }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [lockedNode, setLockedNode] = useState(null);

  useEffect(() => {
    if (!query || query.length < 3 || lockedNode) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const response = await axios.get(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            query + " Raipur",
          )}&limit=5`,
        );
        setSuggestions(response.data);
        setIsDropdownOpen(true);
      } catch (error) {
        console.error("Search error:", error);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [query, lockedNode]);

  const handleSelect = (place) => {
    setQuery(place.display_name.split(",")[0]);
    setIsDropdownOpen(false);

    const lat = parseFloat(place.lat);
    const lon = parseFloat(place.lon);

    let nearest = null;
    let minDistance = Infinity;

    nodes.forEach((node) => {
      const nodeLat = node.coordinates.coordinates[1];
      const nodeLon = node.coordinates.coordinates[0];
      const dist = calculateDistance(lat, lon, nodeLat, nodeLon);
      if (dist < minDistance) {
        minDistance = dist;
        nearest = node;
      }
    });

    if (nearest) {
      setLockedNode(nearest.osmId);
      onLocationLocked(nearest.osmId, [lat, lon]);
    }
  };

  return (
    <div
      className="input-group"
      style={{ position: "relative", marginBottom: "15px" }}
    >
      <label
        style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}
      >
        {label}
      </label>
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLockedNode(null);
        }}
        placeholder={placeholder}
        style={{
          width: "100%",
          padding: "10px",
          borderRadius: "8px",
          border: "1px solid #ccc",
          boxSizing: "border-box",
        }}
      />

      {isDropdownOpen && suggestions.length > 0 && (
        <ul
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            background: "white",
            border: "1px solid #ddd",
            borderRadius: "8px",
            maxHeight: "200px",
            overflowY: "auto",
            zIndex: 1000,
            padding: 0,
            margin: "5px 0 0 0",
            listStyle: "none",
            boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
          }}
        >
          {suggestions.map((place, idx) => (
            <li
              key={idx}
              onClick={() => handleSelect(place)}
              style={{
                padding: "10px",
                borderBottom: "1px solid #eee",
                cursor: "pointer",
                fontSize: "0.9rem",
                color: "#333",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.backgroundColor = "#f0f8ff")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.backgroundColor = "white")
              }
            >
              <strong>{place.display_name.split(",")[0]}</strong>
              <br />
              <span style={{ fontSize: "0.75rem", color: "#888" }}>
                {place.display_name}
              </span>
            </li>
          ))}
        </ul>
      )}
      {lockedNode && (
        <small style={{ color: "#4CAF50", display: "block", marginTop: "4px" }}>
          ✓ Locked to Node: {lockedNode}
        </small>
      )}
    </div>
  );
}

// --- MAIN APP ---
function App() {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);

  const [startNode, setStartNode] = useState("");
  const [endNode, setEndNode] = useState("");

  const [startCoords, setStartCoords] = useState(null);
  const [endCoords, setEndCoords] = useState(null);

  const [viewBounds, setViewBounds] = useState(null);

  const [route, setRoute] = useState([]);
  const [visitedNodes, setVisitedNodes] = useState([]);
  const [distance, setDistance] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [cameraCenter, setCameraCenter] = useState([21.2525, 81.6305]);

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        const response = await axios.get(
          "http://localhost:5000/api/map/network",
        );
        if (response.data.success) {
          setNodes(response.data.data.nodes);
          setEdges(response.data.data.edges);
        }
      } catch (error) {
        console.error("Error fetching map:", error);
      }
    };
    fetchMapData();
  }, []);

  const handleCalculateRoute = async () => {
    if (!startNode || !endNode)
      return alert("Select both locations from the dropdowns first!");

    setIsCalculating(true);
    setRoute([]);
    setVisitedNodes([]);
    setDistance(null);

    if (startCoords && endCoords) {
      setViewBounds([startCoords, endCoords]);
    }

    try {
      const response = await axios.post("http://localhost:5000/api/map/route", {
        startNode,
        endNode,
      });

      if (response.data.success) {
        setDistance(response.data.distanceMeters);

        const searchHistory = response.data.visitedOrder;
        const finalPath = response.data.route;

        searchHistory.forEach((nodeId, index) => {
          setTimeout(() => {
            setVisitedNodes((prev) => {
              if (!prev.includes(nodeId)) return [...prev, nodeId];
              return prev;
            });

            if (index === searchHistory.length - 1) {
              setRoute(finalPath);
              setIsCalculating(false);
            }
          }, index * 10);
        });
      }
    } catch (error) {
      console.error("Error calculating route:", error);
      alert("Routing failed. Check console.");
      setIsCalculating(false);
    }
  };

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      {/* The Floating UI Panel */}
      <div className="control-panel" style={{ width: "350px" }}>
        <h2>Smart Logistics</h2>

        <AutocompleteSearch
          label="Starting Point"
          placeholder="e.g. NIT Raipur Main Gate"
          nodes={nodes}
          onLocationLocked={(nodeId, coords) => {
            setStartNode(nodeId);
            setStartCoords(coords);
            setCameraCenter(coords);
            setViewBounds(null);
          }}
        />

        <AutocompleteSearch
          label="Destination"
          placeholder="e.g. Raipur Railway Station"
          nodes={nodes}
          onLocationLocked={(nodeId, coords) => {
            setEndNode(nodeId);
            setEndCoords(coords);
            setCameraCenter(coords);
            setViewBounds(null);
          }}
        />

        <button
          className="calc-btn"
          onClick={handleCalculateRoute}
          disabled={isCalculating || !startNode || !endNode}
          style={{ width: "100%", marginTop: "10px" }}
        >
          {isCalculating ? "Calculating..." : "Find Optimal Route"}
        </button>

        {distance && (
          <div className="stats" style={{ marginTop: "15px" }}>
            <strong>Total Distance:</strong> {(distance / 1000).toFixed(2)} km{" "}
            <br />
            <strong>Nodes Checked:</strong> {visitedNodes.length}
          </div>
        )}
      </div>

      {/* The Interactive Map */}
      <MapContainer
        center={cameraCenter}
        zoom={16}
        zoomControl={false}
        scrollWheelZoom={true}
        preferCanvas={true}
      >
        <MapController
          centerCoordinates={cameraCenter}
          viewBounds={viewBounds}
        />

        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {/* The Map Pins */}
        {startCoords && (
          <Marker position={startCoords} icon={startIcon}>
            <Tooltip permanent direction="top" offset={[0, -40]}>
              Start Location
            </Tooltip>
          </Marker>
        )}

        {endCoords && (
          <Marker position={endCoords} icon={endIcon}>
            <Tooltip permanent direction="top" offset={[0, -40]}>
              Destination
            </Tooltip>
          </Marker>
        )}

        {/* Draw Roads */}
        {edges.map((edge, idx) => {
          const sourceNode = nodes.find((n) => n.osmId === edge.source);
          const targetNode = nodes.find((n) => n.osmId === edge.target);
          if (!sourceNode || !targetNode) return null;

          return (
            <Polyline
              key={`edge-${idx}`}
              positions={[
                [
                  sourceNode.coordinates.coordinates[1],
                  sourceNode.coordinates.coordinates[0],
                ],
                [
                  targetNode.coordinates.coordinates[1],
                  targetNode.coordinates.coordinates[0],
                ],
              ]}
              // --- UPDATE HERE: Use dynamic traffic colors ---
              color={getTrafficColor(edge.trafficLevel)}
              weight={5} // Slightly thicker to see traffic colors easily
              opacity={0.8}
            />
          );
        })}

        {/* Draw Intersections */}
        {nodes.map((node) => {
          if (!visitedNodes.includes(node.osmId) && !route.includes(node.osmId))
            return null;

          return (
            <CircleMarker
              key={`node-${node.osmId}`}
              center={[
                node.coordinates.coordinates[1],
                node.coordinates.coordinates[0],
              ]}
              radius={6}
              pathOptions={{
                color: route.includes(node.osmId) ? "#4CAF50" : "#F6AD55",
                fillColor: route.includes(node.osmId) ? "#4CAF50" : "#ED8936",
                fillOpacity: 1,
              }}
            >
              <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                Node: {node.osmId}
              </Tooltip>
            </CircleMarker>
          );
        })}

        {/* Highlight Route */}
        {route.length > 0 && (
          <Polyline
            positions={route.map((nodeId) => {
              const node = nodes.find((n) => n.osmId === nodeId);
              return [
                node.coordinates.coordinates[1],
                node.coordinates.coordinates[0],
              ];
            })}
            color="#2B6CB0" // Changed final route to Blue so it stands out against the green traffic
            weight={7}
            opacity={0.9}
          />
        )}
      </MapContainer>
    </div>
  );
}

export default App;
