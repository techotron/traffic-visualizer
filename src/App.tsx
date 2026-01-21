import { useEffect, useRef, useState } from 'react';
import { Node, Connection, TrafficPacket } from './types';

interface Config {
  nodes: Node[];
  connections: Connection[];
  traffic: {
    route: string[];
    spawnInterval: number;
    speed: number;
    volumeMin: number;
    volumeMax: number;
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [packets, setPackets] = useState<TrafficPacket[]>([]);
  const packetsRef = useRef<TrafficPacket[]>([]);
  const [config, setConfig] = useState<Config | null>(null);
  const [activeNodes, setActiveNodes] = useState<Set<string>>(new Set());
  const [draggedNode, setDraggedNode] = useState<string | null>(null);

  useEffect(() => {
    const savedPositions = localStorage.getItem('nodePositions');
    fetch('/config.json')
      .then(res => res.json())
      .then(cfg => {
        if (savedPositions) {
          const positions = JSON.parse(savedPositions);
          cfg.nodes = cfg.nodes.map((n: Node) => ({
            ...n,
            x: positions[n.id]?.x ?? n.x,
            y: positions[n.id]?.y ?? n.y,
          }));
        }
        setConfig(cfg);
        setActiveNodes(new Set(cfg.nodes.map((n: Node) => n.id)));
      });
  }, []);

  const saveNodePositions = (nodes: Node[]) => {
    const positions = nodes.reduce((acc, n) => {
      acc[n.id] = { x: n.x, y: n.y };
      return acc;
    }, {} as Record<string, { x: number; y: number }>);
    localStorage.setItem('nodePositions', JSON.stringify(positions));
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!config || draggedNode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    config.nodes.forEach(node => {
      const dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
      if (dist <= 20) {
        setActiveNodes(prev => {
          const next = new Set(prev);
          if (next.has(node.id)) {
            next.delete(node.id);
          } else {
            next.add(node.id);
          }
          return next;
        });
      }
    });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!config) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const node of config.nodes) {
      const dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
      if (dist <= 20) {
        setDraggedNode(node.id);
        break;
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!config || !draggedNode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setConfig(prev => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        nodes: prev.nodes.map(n =>
          n.id === draggedNode ? { ...n, x, y } : n
        ),
      };
      return updated;
    });
  };

  const handleMouseUp = () => {
    if (draggedNode && config) {
      saveNodePositions(config.nodes);
      setDraggedNode(null);
    }
  };

  useEffect(() => {
    packetsRef.current = packets;
  }, [packets]);

  useEffect(() => {
    if (!config) return;

    const { route, spawnInterval, volumeMin, volumeMax } = config.traffic;

    const interval = setInterval(() => {
      const routeIndex = Math.floor(Math.random() * route.length);
      const from = route[routeIndex];
      
      // Find next active node in route
      let nextIndex = (routeIndex + 1) % route.length;
      let to = route[nextIndex];
      
      // Skip if from node is inactive
      if (!activeNodes.has(from)) return;
      
      // Find next active node
      let attempts = 0;
      while (!activeNodes.has(to) && attempts < route.length) {
        nextIndex = (nextIndex + 1) % route.length;
        to = route[nextIndex];
        attempts++;
      }
      
      // Don't spawn if no active destination found
      if (!activeNodes.has(to)) return;
      
      const newPacket: TrafficPacket = {
        id: Math.random().toString(36),
        from,
        to,
        progress: 0,
        volume: Math.random() * (volumeMax - volumeMin) + volumeMin,
      };
      setPackets(prev => [...prev, newPacket]);
    }, spawnInterval);

    return () => clearInterval(interval);
  }, [config, activeNodes]);

  useEffect(() => {
    if (!config) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw connections
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 3;
      config.connections.forEach(conn => {
        // Only draw if both nodes are active
        if (!activeNodes.has(conn.from) || !activeNodes.has(conn.to)) return;
        
        const from = config.nodes.find(n => n.id === conn.from)!;
        const to = config.nodes.find(n => n.id === conn.to)!;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      });

      // Draw nodes with glow
      config.nodes.forEach(node => {
        const isActive = activeNodes.has(node.id);
        
        // Outer glow
        const gradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 30);
        if (isActive) {
          gradient.addColorStop(0, 'rgba(33, 150, 243, 0.8)');
          gradient.addColorStop(1, 'rgba(33, 150, 243, 0)');
        } else {
          gradient.addColorStop(0, 'rgba(100, 100, 100, 0.5)');
          gradient.addColorStop(1, 'rgba(100, 100, 100, 0)');
        }
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 30, 0, Math.PI * 2);
        ctx.fill();
        
        // Node circle
        ctx.fillStyle = isActive ? '#2196F3' : '#555';
        ctx.beginPath();
        ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner highlight
        if (isActive) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.beginPath();
          ctx.arc(node.x - 5, node.y - 5, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        
        // Label
        ctx.fillStyle = isActive ? '#fff' : '#888';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(node.label, node.x, node.y + 40);
      });

      // Update and draw traffic packets
      const updated = packetsRef.current
        .map(p => {
          // Stop packet if destination node becomes inactive
          if (!activeNodes.has(p.to)) {
            return { ...p, progress: 1 };
          }
          return { ...p, progress: p.progress + config.traffic.speed };
        })
        .filter(p => p.progress <= 1);

      updated.forEach(packet => {
        const from = config.nodes.find(n => n.id === packet.from)!;
        const to = config.nodes.find(n => n.id === packet.to)!;
        const x = from.x + (to.x - from.x) * packet.progress;
        const y = from.y + (to.y - from.y) * packet.progress;

        // Packet glow
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, packet.volume * 2);
        gradient.addColorStop(0, 'rgba(255, 87, 34, 0.9)');
        gradient.addColorStop(1, 'rgba(255, 87, 34, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, packet.volume * 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Packet core
        ctx.fillStyle = '#FF5722';
        ctx.beginPath();
        ctx.arc(x, y, packet.volume, 0, Math.PI * 2);
        ctx.fill();
      });

      packetsRef.current = updated;
      if (updated.length !== packets.length) {
        setPackets(updated);
      }

      requestAnimationFrame(animate);
    };

    animate();
  }, [config, activeNodes]);

  return (
    <div style={{ background: '#1a1a1a', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px' }}>
      <h1 style={{ color: '#fff', marginBottom: '20px' }}>Network Traffic Visualizer</h1>
      <canvas 
        ref={canvasRef} 
        width={900} 
        height={500} 
        style={{ background: '#0a0a0a', borderRadius: '8px', cursor: draggedNode ? 'grabbing' : 'pointer' }}
        onClick={handleCanvasClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div style={{ color: '#aaa', marginTop: '20px' }}>
        Active packets: {packets.length}
      </div>
    </div>
  );
}
