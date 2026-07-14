from __future__ import annotations

import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set

from fastapi import WebSocket, WebSocketDisconnect

from app.core.config import settings

logger = logging.getLogger(__name__)


class WebSocketConnection:
    def __init__(self, websocket: WebSocket, client_id: str):
        self.websocket = websocket
        self.client_id = client_id
        self.connected_at = datetime.now(timezone.utc)
        self.last_heartbeat = datetime.now(timezone.utc)
        self.subscribed_channels: Set[str] = set()


class WebSocketManager:
    def __init__(self):
        self.connections: Dict[str, WebSocketConnection] = {}
        self.channels: Dict[str, Set[str]] = {
            "detections": set(),
            "alerts": set(),
            "risk_scores": set(),
            "camera_status": set(),
            "system": set(),
        }

    async def connect(self, websocket: WebSocket, client_id: str) -> WebSocketConnection:
        await websocket.accept()
        conn = WebSocketConnection(websocket, client_id)

        if len(self.connections) >= settings.WS_MAX_CLIENTS:
            await self.send_message(
                conn,
                {
                    "type": "error",
                    "message": "Maximum connections reached",
                },
            )
            await websocket.close(code=1008)
            return conn

        self.connections[client_id] = conn

        for channel in self.channels:
            self.channels[channel].add(client_id)
            conn.subscribed_channels.add(channel)

        logger.info(
            "WebSocket client connected",
            extra={"client_id": client_id, "total": len(self.connections)},
        )

        await self.send_message(
            conn,
            {
                "type": "connected",
                "client_id": client_id,
                "message": "Connected to Safeguard AI WebSocket",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

        return conn

    async def disconnect(self, client_id: str) -> None:
        conn = self.connections.pop(client_id, None)
        if conn:
            for channel in self.channels:
                self.channels[channel].discard(client_id)
            logger.info(
                "WebSocket client disconnected",
                extra={"client_id": client_id, "total": len(self.connections)},
            )

    async def send_message(
        self, conn: WebSocketConnection, message: Dict[str, Any]
    ) -> bool:
        try:
            await conn.websocket.send_json(message)
            return True
        except WebSocketDisconnect:
            await self.disconnect(conn.client_id)
            return False
        except Exception as e:
            logger.error(
                "Error sending WebSocket message",
                extra={"client_id": conn.client_id, "error": str(e)},
            )
            return False

    async def broadcast(
        self, channel: str, message: Dict[str, Any]
    ) -> int:
        if channel not in self.channels:
            logger.warning(
                "Unknown WebSocket channel",
                extra={"channel": channel},
            )
            return 0

        message["timestamp"] = datetime.now(timezone.utc).isoformat()
        message["channel"] = channel

        sent_count = 0
        client_ids = list(self.channels[channel])

        for client_id in client_ids:
            conn = self.connections.get(client_id)
            if conn:
                success = await self.send_message(conn, message)
                if success:
                    sent_count += 1

        return sent_count

    async def broadcast_detection(self, data: Dict[str, Any]) -> int:
        return await self.broadcast(
            "detections",
            {
                "type": "detection",
                "data": data,
            },
        )

    async def broadcast_alert(self, alert_data: Dict[str, Any]) -> int:
        return await self.broadcast(
            "alerts",
            {
                "type": "alert",
                "data": alert_data,
            },
        )

    async def broadcast_risk_score(self, data: Dict[str, Any]) -> int:
        return await self.broadcast(
            "risk_scores",
            {
                "type": "risk_score",
                "data": data,
            },
        )

    async def broadcast_camera_status(self, data: Dict[str, Any]) -> int:
        return await self.broadcast(
            "camera_status",
            {
                "type": "camera_status",
                "data": data,
            },
        )

    async def broadcast_system_message(self, message: str) -> int:
        return await self.broadcast(
            "system",
            {
                "type": "system",
                "message": message,
            },
        )

    async def handle_client_messages(
        self, websocket: WebSocket, client_id: str
    ) -> None:
        conn = self.connections.get(client_id)
        if not conn:
            return

        try:
            while True:
                data = await websocket.receive_json()

                msg_type = data.get("type", "")

                if msg_type == "ping":
                    conn.last_heartbeat = datetime.now(timezone.utc)
                    await self.send_message(
                        conn,
                        {
                            "type": "pong",
                            "timestamp": datetime.now(timezone.utc).isoformat(),
                        },
                    )

                elif msg_type == "subscribe":
                    channels = data.get("channels", [])
                    for ch in channels:
                        if ch in self.channels:
                            self.channels[ch].add(client_id)
                            conn.subscribed_channels.add(ch)
                    await self.send_message(
                        conn,
                        {
                            "type": "subscribed",
                            "channels": list(conn.subscribed_channels),
                        },
                    )

                elif msg_type == "unsubscribe":
                    channels = data.get("channels", [])
                    for ch in channels:
                        self.channels[ch].discard(client_id)
                        conn.subscribed_channels.discard(ch)
                    await self.send_message(
                        conn,
                        {
                            "type": "unsubscribed",
                            "channels": list(conn.subscribed_channels),
                        },
                    )

        except WebSocketDisconnect:
            await self.disconnect(client_id)
        except Exception as e:
            logger.error(
                "WebSocket message handling error",
                extra={"client_id": client_id, "error": str(e)},
            )
            await self.disconnect(client_id)

    async def heartbeat_check(self) -> None:
        while True:
            await asyncio.sleep(settings.WS_HEARTBEAT_INTERVAL)
            now = datetime.now(timezone.utc)
            stale_clients = []

            for client_id, conn in self.connections.items():
                elapsed = (now - conn.last_heartbeat).total_seconds()
                if elapsed > settings.WS_HEARTBEAT_INTERVAL * 2:
                    stale_clients.append(client_id)

            for client_id in stale_clients:
                conn = self.connections.get(client_id)
                if conn:
                    try:
                        await conn.websocket.close(code=1001)
                    except Exception:
                        pass
                    await self.disconnect(client_id)

    @property
    def client_count(self) -> int:
        return len(self.connections)

    @property
    def connection_info(self) -> Dict[str, Any]:
        return {
            "total_connections": len(self.connections),
            "channels": {
                ch: len(clients) for ch, clients in self.channels.items()
            },
        }


ws_manager = WebSocketManager()
