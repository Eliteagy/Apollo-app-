from brain.personality import SYSTEM_PROMPT
from brain.providers.base_provider import VALID_ACTION_TYPES


def test_system_prompt_addresses_the_user_correctly():
    assert "Bilionário" in SYSTEM_PROMPT


def test_system_prompt_documents_contract_fields():
    for field in ("speech", "mood", "intensity", "actions"):
        assert f'"{field}"' in SYSTEM_PROMPT


def test_system_prompt_documents_every_action_type():
    for action_type in VALID_ACTION_TYPES:
        assert action_type in SYSTEM_PROMPT
