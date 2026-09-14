"""
WebSocket Hub for Real-Time Mandi Queue Events & Weighbridge Telemetry
"""
from typing import Dict, List
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

ws_router = APIRouter(tags=["WebSocket"])

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, mandi_id: str, websocket: WebSocket):
        await websocket.accept()
        if mandi_id not in self.active_connections:
            self.active_connections[mandi_id] = []
        self.active_connections[mandi_id].append(websocket)

    def disconnect(self, mandi_id: str, websocket: WebSocket):
        if mandi_id in self.active_connections:
            if websocket in self.active_connections[mandi_id]:
                self.active_connections[mandi_id].remove(websocket)

    async def broadcast_mandi(self, mandi_id: str, message: dict):
        if mandi_id in self.active_connections:
            for connection in list(self.active_connections[mandi_id]):
                try:
                    await connection.send_json(message)
                except Exception:
                    self.disconnect(mandi_id, connection)

    async def broadcast_all(self, message: dict):
        for mandi_id in list(self.active_connections.keys()):
            await self.broadcast_mandi(mandi_id, message)

manager = ConnectionManager()

@ws_router.websocket("/ws/queue/{mandi_id}")
async def websocket_queue_endpoint(websocket: WebSocket, mandi_id: str):
    await manager.connect(mandi_id, websocket)
    try:
        await websocket.send_json({
            "event": "CONNECTED",
            "mandi_id": mandi_id,
            "message": f"Subscribed to real-time queue & telemetry feed for {mandi_id}"
        })
        while True:
            data = await websocket.receive_text()
            # Echo ping/pong or broadcast test
            await websocket.send_json({"event": "PONG", "data": data})
    except WebSocketDisconnect:
        manager.disconnect(mandi_id, websocket)
