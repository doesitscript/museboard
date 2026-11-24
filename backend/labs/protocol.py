"""Versioned native-process messages, independent of AppKit and Bluetooth."""

from typing import Annotated, Literal, Self

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    FiniteFloat,
    TypeAdapter,
    ValidationError,
    model_validator,
)

MAX_EVENT_BYTES = 100_000


class ProtocolError(ValueError):
    """The native process violated its declared event contract."""


class Device(BaseModel):
    """A stable device identifier and a display name from discovery."""

    model_config = ConfigDict(extra="forbid", strict=True)
    id: str = Field(min_length=1)
    name: str = Field(min_length=1)


class EventBase(BaseModel):
    """Context needed to attribute an event to its SDK and ordered stream."""

    model_config = ConfigDict(extra="forbid", strict=True)
    schema_version: Literal[1]
    sdk_version: str = Field(min_length=1)
    sequence: int = Field(ge=0)
    transport: Literal["libmuse", "openmuse"] = "libmuse"


class DevicesEvent(EventBase):
    """The current discovery snapshot; an empty list is a valid result."""

    type: Literal["devices"]
    devices: list[Device]


class ConnectionEvent(EventBase):
    """Connection progress reported by the native callback."""

    type: Literal["connection"]
    state: Literal["scanning", "connecting", "connected", "disconnected"]
    device_id: str


class EegEvent(EventBase):
    """Named values and an explicitly identified microsecond clock source."""

    type: Literal["eeg"]
    timestamp_us: int = Field(ge=0)
    timestamp_source: Literal["sdk-source", "sample-relative"] = "sdk-source"
    channels: list[str] = Field(min_length=1)
    values: list[FiniteFloat] = Field(min_length=1)

    @model_validator(mode="after")
    def matching_channels(self) -> Self:
        """Reject ambiguous channel/value mappings before the UI receives them."""
        if len(self.channels) != len(self.values):
            raise ValueError("Channel and value counts differ")
        if len(set(self.channels)) != len(self.channels) or not all(self.channels):
            raise ValueError("Channel names must be unique and nonempty")
        return self


class LogEvent(EventBase):
    """SDK diagnostics, separated from the raw EEG stream."""

    type: Literal["log"]
    message: str


class ErrorEvent(EventBase):
    """A native error must fail a session rather than resemble a disconnect."""

    type: Literal["error"]
    message: str = Field(min_length=1)


NativeEvent = DevicesEvent | ConnectionEvent | EegEvent | LogEvent | ErrorEvent
_EVENT_ADAPTER = TypeAdapter(Annotated[NativeEvent, Field(discriminator="type")])


class EventDecoder:
    """Decode only the requested SDK's strictly ordered event stream."""

    def __init__(self, sdk_version: str, transport: str = "libmuse"):
        self.sdk_version = sdk_version
        self.transport = transport
        self.last_sequence = -1

    def decode(self, line: str) -> NativeEvent:
        """Validate content before advancing the stream's last valid sequence."""
        if len(line.encode("utf-8")) > MAX_EVENT_BYTES:
            raise ProtocolError("Native event exceeds the size limit")
        try:
            event = _EVENT_ADAPTER.validate_json(line)
        except ValidationError as error:
            # Do not echo native input, which may contain private sensor values.
            raise ProtocolError("Invalid native event schema") from error
        if event.sdk_version != self.sdk_version:
            raise ProtocolError("Native SDK version differs from selected case")
        if event.transport != self.transport:
            raise ProtocolError("Worker transport differs from configured acquisition")
        if event.sequence <= self.last_sequence:
            raise ProtocolError("Native event sequence did not increase")
        self.last_sequence = event.sequence
        return event
