from pathlib import Path
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    TypeAdapter,
    ValidationError,
    field_validator,
)

from backend.labs.models import LabCase

_VERSION = Annotated[str, Field(pattern=r"^[0-9]+\.[0-9]+\.[0-9]+$")]
_HASH = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
_MACOS_VERSION = Annotated[str, Field(pattern=r"^[0-9]+\.[0-9]+(\.[0-9]+)?$")]
_TEST_ID = Annotated[str, Field(pattern=r"^T(0[1-9]|1[01])$")]
_ARCHITECTURE = Literal["arm64", "x86_64"]


class _CatalogEntry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    sdk_version: _VERSION
    archive_path: str
    archive_sha256: _HASH
    archive_member: str
    project_relative_path: str
    framework_relative_path: str
    minimum_macos: _MACOS_VERSION
    supported_architectures: tuple[_ARCHITECTURE, ...] = Field(min_length=1)
    required_test_ids: tuple[_TEST_ID, ...] = Field(min_length=1)

    @field_validator(
        "archive_path",
        "archive_member",
        "project_relative_path",
        "framework_relative_path",
    )
    @classmethod
    def validate_relative_path(cls, value: str) -> str:
        if any(character in value for character in ("\\", ":", "\0")) or any(
            part in ("", ".", "..") for part in value.split("/")
        ):
            raise ValueError(
                "Use a relative path with forward slashes and no parent traversal."
            )
        return value

    def to_case(self, source_base: Path) -> LabCase:
        package = f"libmuse_macos_{self.sdk_version}"
        archive_path = Path(self.archive_path)
        member = Path(self.archive_member)
        project = Path(self.project_relative_path)
        framework = Path(self.framework_relative_path)
        expected_archive = (
            Path("Muse SDK _ RDK/Muse SDK")
            / f"Muse SDK {self.sdk_version}"
            / f"{package}.tar.gz"
        )

        if (
            self.id != f"macos-{self.sdk_version}"
            or member != Path(package)
            or archive_path != expected_archive
        ):
            raise ValueError(
                f"{self.id} must match the SDK release in its archive and member."
            )
        if (
            project.suffix != ".xcodeproj"
            or framework.name != "Muse.framework"
            or project.parent != framework.parent
        ):
            raise ValueError(
                f"{self.id} must place Muse.framework beside its Xcode project."
            )

        return LabCase(
            id=self.id,
            sdk_version=self.sdk_version,
            source_root=source_base / archive_path.parent / member,
            archive_path=archive_path,
            archive_sha256=self.archive_sha256,
            archive_member=member,
            project_relative_path=project,
            framework_relative_path=framework,
            minimum_macos=self.minimum_macos,
            supported_architectures=self.supported_architectures,
            required_test_ids=self.required_test_ids,
        )


# The approved acceptance matrix is an invariant, not a mutable test filter.
VENDOR_FLOORS = {
    "7.1.1": "11.3",
    "7.2.2": "12.3",
    "8.0.0": "12.3",
    "8.0.5": "12.3",
    "8.0.9": "13.5",
}
REQUIRED_TEST_IDS = tuple(f"T{number:02d}" for number in range(1, 12))
_CATALOG = TypeAdapter(list[_CatalogEntry])


def load_catalog(root: Path) -> list[LabCase]:
    """Read the local catalog without probing the host or opening SDK archives."""
    manifest = root / "config/labs.json"
    source_base = root.resolve() / "lab"
    try:
        entries = _CATALOG.validate_json(manifest.read_bytes())
        cases = [entry.to_case(source_base) for entry in entries]
        if not cases or len({case.id for case in cases}) != len(cases):
            raise ValueError(
                "The catalog must have at least one case, with unique IDs."
            )
        if {case.sdk_version for case in cases} != set(VENDOR_FLOORS):
            raise ValueError("The five reviewed releases must remain in the matrix")
        for case in cases:
            if set(case.required_test_ids) != set(REQUIRED_TEST_IDS):
                raise ValueError("All reviewed test obligations must remain required")
            if case.minimum_macos != VENDOR_FLOORS[case.sdk_version]:
                raise ValueError("The reviewed vendor deployment floor cannot change")
    except (OSError, ValidationError, ValueError) as error:
        raise ValueError(f"Invalid catalog {manifest.as_posix()}: {error}") from error
    return cases
