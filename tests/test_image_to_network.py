"""Targeted tests for OpenAI image-to-network conversion."""

import io
import json
from pathlib import Path
from typing import Any

import pytest

import pypsa_studio.services.image_to_network as service

FIXTURE = Path(__file__).parent / "fixtures" / "image_to_network_example.png"
ALLOWED_COMPONENTS = [
    "buses",
    "generators",
    "loads",
    "storage_units",
    "stores",
    "lines",
    "links",
]


def fixture_arguments(*, ambiguous_battery: bool = False) -> dict[str, object]:
    """Return structured extraction matching the supplied handwritten fixture."""

    def component(
        component_id: str,
        component_type: str,
        name: str,
        assignments: list[dict[str, object]],
        *,
        ambiguous: bool = False,
        candidates: list[str] | None = None,
    ) -> dict[str, object]:
        """Build one strict-schema component row for tests."""
        return {
            "id": component_id,
            "component_type": component_type,
            "name": name,
            "bbox": {"x": 0.1, "y": 0.1, "width": 0.2, "height": 0.2},
            "ambiguous": ambiguous,
            "candidates": candidates or [],
            "bus_assignments": assignments,
        }

    def assignment(attribute: str, bus_id: str) -> dict[str, object]:
        """Build one strict-schema bus assignment row for tests."""
        return {
            "attribute": attribute,
            "bus_id": bus_id,
            "ambiguous": False,
            "candidates": [],
            "bbox": {"x": 0.2, "y": 0.2, "width": 0.3, "height": 0.1},
        }

    return {
        "components": [
            component("b1", "buses", "B-1", []),
            component("b2", "buses", "B-2", []),
            component("b3", "buses", "B-3", []),
            component("g1", "generators", "", [assignment("bus", "b1")]),
            component("load", "loads", "Load", [assignment("bus", "b2")]),
            component(
                "bat",
                "stores" if ambiguous_battery else "storage_units",
                "BAT",
                [assignment("bus", "b3")],
                ambiguous=ambiguous_battery,
                candidates=["storage_units", "stores"] if ambiguous_battery else [],
            ),
            component(
                "link12",
                "links",
                "",
                [assignment("bus0", "b1"), assignment("bus1", "b2")],
            ),
            component(
                "link13",
                "links",
                "",
                [assignment("bus0", "b1"), assignment("bus1", "b3")],
            ),
        ]
    }


def response_for(arguments: dict[str, object]) -> dict[str, object]:
    """Wrap extraction arguments in a Responses API function-call result."""
    return {
        "status": "completed",
        "output": [
            {
                "type": "function_call",
                "name": service.EXTRACT_TOOL_NAME,
                "arguments": json.dumps(arguments),
            }
        ],
    }


def test_model_verification_filters_and_sorts(monkeypatch) -> None:
    """Verify a key through mocked HTTP and keep only compatible GPT models."""
    requests: list[Any] = []

    class FakeResponse:
        """Provide a context-managed JSON HTTP response."""

        def __enter__(self) -> "FakeResponse":
            """Return the fake response."""
            return self

        def __exit__(self, *_args: object) -> None:
            """Close the fake response without side effects."""

        def read(self) -> bytes:
            """Return a mixed model list."""
            return json.dumps(
                {
                    "data": [
                        {"id": "gpt-5.4-2026-03-05", "created": 30},
                        {"id": "gpt-image-2", "created": 50},
                        {"id": "text-embedding-3-large", "created": 60},
                        {"id": "gpt-5.4", "created": 20},
                        {"id": "gpt-4o", "created": 10},
                        {"id": "gpt-5.3-codex", "created": 40},
                    ]
                }
            ).encode()

    def fake_urlopen(request: Any, timeout: int) -> FakeResponse:
        """Capture the authenticated models request."""
        requests.append((request, timeout))
        return FakeResponse()

    monkeypatch.setattr(service.urllib.request, "urlopen", fake_urlopen)

    assert service.list_compatible_models("secret-key") == [
        "gpt-5.4",
        "gpt-4o",
        "gpt-5.4-2026-03-05",
    ]
    assert requests[0][0].get_header("Authorization") == "Bearer secret-key"
    assert requests[0][1] == 30


def test_api_error_redacts_key(monkeypatch) -> None:
    """Never include a rejected API key in a user-facing HTTP error."""

    def fail_urlopen(_request: Any, timeout: int) -> None:
        """Raise a mocked unauthorized response."""
        del timeout
        body = io.BytesIO(b'{"error":{"message":"bad secret-key"}}')
        raise service.urllib.error.HTTPError("url", 401, "", {}, body)

    monkeypatch.setattr(service.urllib.request, "urlopen", fail_urlopen)

    with pytest.raises(service.ImageToNetworkError) as exc_info:
        service.list_compatible_models("secret-key")

    assert "secret-key" not in str(exc_info.value)
    assert "invalid or revoked" in str(exc_info.value)


def test_analysis_sends_selected_reasoning_effort(monkeypatch) -> None:
    """Include an explicitly selected reasoning effort in the Responses request."""
    requests: list[dict[str, object]] = []

    def fake_request(
        _path: str,
        _api_key: str,
        *,
        payload: dict[str, object] | None = None,
        timeout: int,
    ) -> dict[str, object]:
        """Capture the request and return deterministic structured output."""
        del timeout
        assert payload is not None
        requests.append(payload)
        return response_for(fixture_arguments())

    monkeypatch.setattr(service, "_request_json", fake_request)
    prepared = service.prepare_image(FIXTURE.read_bytes(), FIXTURE.name)

    service.analyze_network_image(
        "secret-key",
        "gpt-5.4",
        prepared,
        ALLOWED_COMPONENTS,
        "high",
    )

    assert requests[0]["reasoning"] == {"effort": "high"}


def test_fixture_image_validation_and_crop() -> None:
    """Validate the supplied fixture and crop normalized ambiguity bounds."""
    prepared = service.prepare_image(FIXTURE.read_bytes(), FIXTURE.name)
    cropped = service.crop_image(
        prepared,
        service.BoundingBox(x=0.7, y=0.55, width=0.28, height=0.43),
    )
    fallback = service.crop_image(
        prepared,
        service.BoundingBox(x=1.2, y=0.0, width=0.2, height=0.2),
    )

    assert prepared.mime_type == "image/png"
    assert prepared.width == 867
    assert prepared.height == 468
    assert service.image_data_url(prepared).startswith("data:image/png;base64,")
    assert cropped.startswith(b"\x89PNG")
    assert fallback.startswith(b"\x89PNG")
    assert len(cropped) < len(fallback)


def test_parse_resolve_and_build_expected_fixture_network() -> None:
    """Resolve the fixture battery and build the expected defaulted PyPSA network."""
    draft = service.parse_response(
        response_for(fixture_arguments(ambiguous_battery=True))
    )
    ambiguity = service.next_ambiguity(draft, ALLOWED_COMPONENTS)

    assert ambiguity is not None
    assert ambiguity.kind == "component"
    assert ambiguity.component_id == "bat"

    service.resolve_ambiguity(draft, ambiguity, "storage_units")
    assert service.next_ambiguity(draft, ALLOWED_COMPONENTS) is None

    network = service.build_pypsa_network(draft, "Fixture Network", ALLOWED_COMPONENTS)

    assert network.name == "Fixture Network"
    assert list(network.buses.index) == ["B-1", "B-2", "B-3"]
    assert list(network.generators.index) == ["Generator 1"]
    assert network.generators.at["Generator 1", "bus"] == "B-1"
    assert network.loads.at["Load", "bus"] == "B-2"
    assert network.storage_units.at["BAT", "bus"] == "B-3"
    assert list(network.links[["bus0", "bus1"]].itertuples(index=False, name=None)) == [
        ("B-1", "B-2"),
        ("B-1", "B-3"),
    ]


def test_missing_connection_becomes_user_choice() -> None:
    """Turn a missing required bus assignment into a resolver step."""
    arguments = fixture_arguments()
    arguments["components"][3]["bus_assignments"] = []  # type: ignore[index]
    draft = service.parse_response(response_for(arguments))
    ambiguity = service.next_ambiguity(draft, ALLOWED_COMPONENTS)

    assert ambiguity is not None
    assert ambiguity.kind == "connection"
    assert ambiguity.attribute == "bus"

    service.resolve_ambiguity(draft, ambiguity, "b1")
    assert service.next_ambiguity(draft, ALLOWED_COMPONENTS) is None


def test_false_detection_can_be_removed_from_connection_choice() -> None:
    """Allow a user to discard an extracted mark that is not a component."""
    arguments = fixture_arguments()
    arguments["components"][6]["bus_assignments"] = []  # type: ignore[index]
    draft = service.parse_response(response_for(arguments))
    ambiguity = service.next_ambiguity(draft, ALLOWED_COMPONENTS)

    assert ambiguity is not None
    assert ambiguity.kind == "connection"
    assert ambiguity.choices[-1].value == service.REMOVE_COMPONENT_VALUE

    service.resolve_ambiguity(draft, ambiguity, service.REMOVE_COMPONENT_VALUE)

    assert all(component.id != "link12" for component in draft.components)
    assert service.next_ambiguity(draft, ALLOWED_COMPONENTS) is None


def test_invalid_structured_output_preserves_safe_failure() -> None:
    """Reject incomplete or malformed Responses API containers."""
    with pytest.raises(service.ImageToNetworkError):
        service.parse_response({"status": "incomplete", "output": []})
    with pytest.raises(service.ImageToNetworkError):
        service.parse_response({"status": "completed", "output": None})
    with pytest.raises(service.ImageToNetworkError):
        service.compatible_gpt_models({"data": None})
