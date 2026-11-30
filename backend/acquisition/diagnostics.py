"""Human-readable, persistable reasons without echoing arbitrary worker text."""

from backend.acquisition.protocol import ErrorEvent


def acquisition_error_message(event: ErrorEvent) -> str:
    if (
        event.transport == "openmuse"
        and event.message == "OpenMuse Bluetooth connection was lost."
    ):
        return "Bluetooth connection lost. The cause is not confirmed."
    return "The native helper reported an error."
