"""PDF and bulk archive enforce the supply invoice sensor permission."""

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from aiohttp import web
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.components.http.const import KEY_HASS_USER
from homeassistant.exceptions import Unauthorized

from custom_components.plenitude import invoice_view as iv


@pytest.fixture
def scope(monkeypatch):
    entry = SimpleNamespace(entry_id="supply-a", data={iv.CONF_SUPPLY: "hash-a"})
    coordinator = SimpleNamespace(config_entry=entry, bills=SimpleNamespace(items=[]), async_download_bill=AsyncMock())
    registry = MagicMock()
    registry.async_get_entity_id.return_value = "sensor.renamed_invoice"
    registry.async_get.return_value = SimpleNamespace(config_entry_id=entry.entry_id)
    monkeypatch.setattr(iv.er, "async_get", lambda hass: registry)
    monkeypatch.setattr(iv, "_coordinator", lambda hass, entry_id: coordinator if entry_id == entry.entry_id else None)
    user = SimpleNamespace(is_active=True, is_admin=False, permissions=MagicMock())
    user.permissions.check_entity.return_value = True
    return coordinator, registry, user


def test_scoped_read_permission(scope):
    coordinator, registry, user = scope
    assert iv._can_read_invoices(None, user, coordinator)
    registry.async_get_entity_id.assert_called_once_with("sensor", iv.DOMAIN, "hash-a_ultima_bolletta")
    user.permissions.check_entity.assert_called_once_with("sensor.renamed_invoice", POLICY_READ)
    user.permissions.check_entity.return_value = False
    assert not iv._can_read_invoices(None, user, coordinator)
    user.permissions.check_entity.return_value = True
    registry.async_get.return_value.config_entry_id = "other"
    assert not iv._can_read_invoices(None, user, coordinator)
    registry.async_get_entity_id.return_value = None
    assert not iv._can_read_invoices(None, user, coordinator)
    user.is_admin = True
    assert iv._can_read_invoices(None, user, coordinator)
    user.is_active = False
    assert not iv._can_read_invoices(None, user, coordinator)
    assert not iv._can_read_invoices(None, None, coordinator)


async def test_pdf_rejects_denied_user_and_unknown_document(scope):
    coordinator, _, user = scope
    view = iv.InvoicePDFView(None)
    request = {KEY_HASS_USER: user}
    user.permissions.check_entity.return_value = False
    with pytest.raises(web.HTTPForbidden):
        await view.get(request, "supply-a", "123")
    user.permissions.check_entity.return_value = True
    with pytest.raises(web.HTTPNotFound):
        await view.get(request, "supply-a", "123")
    with pytest.raises(web.HTTPNotFound):
        await view.get(request, "supply-b", "123")
    coordinator.async_download_bill.assert_not_awaited()


async def test_archive_rejects_denied_user_and_allows_internal_automation(scope, monkeypatch):
    coordinator, _, user = scope
    hass = SimpleNamespace(
        http=MagicMock(), services=MagicMock(), auth=SimpleNamespace(async_get_user=AsyncMock(return_value=user))
    )
    monkeypatch.setattr(iv, "_nas", AsyncMock(return_value=None))
    iv.async_register_invoices(hass)
    handler = hass.services.async_register.call_args.args[2]
    call = SimpleNamespace(data={"entry_id": "supply-a"}, context=SimpleNamespace(user_id="user"))
    user.permissions.check_entity.return_value = False
    with pytest.raises(Unauthorized):
        await handler(call)
    user.permissions.check_entity.return_value = True
    assert await handler(call) == {"saved": 0, "present": 0, "failed": 0}
    call.context.user_id = None
    assert await handler(call) == {"saved": 0, "present": 0, "failed": 0}
