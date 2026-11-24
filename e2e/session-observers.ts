import * as decode from "../frontend/src/api-decode";

/** Real socket observers; fake hardware stays behind the isolated test API. */
export function observeSession(socket: WebSocket) {
  const closed = new Promise<void>((resolve) => {
    socket.addEventListener(
      "close",
      () => {
        resolve();
      },
      { once: true },
    );
  });
  const receivedEeg = new Promise<void>((resolve, reject) => {
    const message = (frame: MessageEvent) => {
      try {
        const value: unknown = JSON.parse(String(frame.data));
        if (decode.event(value).type === "eeg") {
          socket.removeEventListener("message", message);
          resolve();
        }
      } catch {
        reject(new Error("Invalid synthetic session event"));
      }
    };
    socket.addEventListener("message", message);
    socket.addEventListener(
      "error",
      () => {
        reject(new Error("Session socket failed"));
      },
      { once: true },
    );
    socket.addEventListener(
      "close",
      () => {
        reject(new Error("Session closed before EEG"));
      },
      { once: true },
    );
  });
  return { closed, receivedEeg };
}
