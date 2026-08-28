import pytest

from brain.providers.base_provider import validate_contract, alert_fallback, ContractError


def test_validate_contract_accepts_valid_payload():
    payload = {"speech": "Olá.", "mood": "neutral", "intensity": 0.4, "actions": []}
    result = validate_contract(payload)
    assert result["speech"] == "Olá."
    assert result["intensity"] == 0.4


def test_validate_contract_rejects_missing_speech():
    with pytest.raises(ContractError):
        validate_contract({"mood": "neutral", "intensity": 0.4, "actions": []})


def test_validate_contract_rejects_bad_intensity():
    with pytest.raises(ContractError):
        validate_contract({"speech": "x", "mood": "neutral", "intensity": 2.0, "actions": []})


def test_validate_contract_rejects_non_list_actions():
    with pytest.raises(ContractError):
        validate_contract({"speech": "x", "mood": "neutral", "intensity": 0.1, "actions": "nope"})


def test_validate_contract_rejects_unknown_action_type():
    payload = {"speech": "x", "mood": "neutral", "intensity": 0.1, "actions": [{"type": "nuke"}]}
    with pytest.raises(ContractError):
        validate_contract(payload)


def test_alert_fallback_shape():
    result = alert_fallback("houve um problema")
    assert result["mood"] == "alert"
    assert result["actions"] == []
    assert result["speech"] == "houve um problema"
