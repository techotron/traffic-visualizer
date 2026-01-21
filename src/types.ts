export interface Node {
  id: string;
  x: number;
  y: number;
  label: string;
}

export interface Connection {
  from: string;
  to: string;
}

export interface TrafficPacket {
  id: string;
  from: string;
  to: string;
  progress: number;
  volume: number;
}
