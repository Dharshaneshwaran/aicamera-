from __future__ import annotations

import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.logging import get_logger
from app.websocket.manager import ws_manager

logger = get_logger(__name__)

router = APIRouter()


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    client_id = str(uuid.uuid4())

    conn = await ws_manager.connect(websocket, client_id)
    if not conn:
        return

    await ws_manager.handle_client_messages(websocket, client_id)


@router.websocket("/ws/{client_id}")
async def websocket_endpoint_with_id(websocket: WebSocket, client_id: str):
    conn = await ws_manager.connect(websocket, client_id)
    if not conn:
        return

    await ws_manager.handle_client_messages(websocket, client_id)
