"""ASGI entry point and local, loopback-only server command."""

import uvicorn

from backend.acquisition.api import create_app

app = create_app()

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
