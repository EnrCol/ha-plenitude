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
    _coordinator, _, user = scope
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


async def test_native_signed_pdf_checks_actual_ha_user(
    hass, hass_client_no_auth, hass_access_token, hass_read_only_user, monkeypatch, tmp_path
):
    from datetime import timedelta

    from homeassistant.components.http.auth import async_sign_path
    from homeassistant.setup import async_setup_component

    assert await async_setup_component(hass, "http", {})
    pdf = b"%PDF-1.7 synthetic"
    entry = SimpleNamespace(entry_id="entry", data={iv.CONF_SUPPLY: "hash"})
    coordinator = SimpleNamespace(config_entry=entry, async_download_bill=AsyncMock(return_value=pdf))
    monkeypatch.setattr(iv, "_coordinator", lambda hass, entry_id: coordinator if entry_id == "entry" else None)
    monkeypatch.setattr(iv, "_bills", lambda coordinator: {"123": object()})
    monkeypatch.setattr(iv, "_nas", AsyncMock(return_value=None))
    monkeypatch.setattr(iv, "_target", AsyncMock(return_value=tmp_path / "not-present.pdf"))
    hass.http.register_view(iv.InvoicePDFView(hass))
    refresh = hass.auth.async_validate_access_token(hass_access_token)
    readonly_refresh = await hass.auth.async_create_refresh_token(hass_read_only_user, "https://example.invalid")
    path = "/api/plenitude/invoice/entry/123?download=1"
    signed = async_sign_path(hass, path, timedelta(seconds=120), refresh_token_id=refresh.id)
    expired = async_sign_path(hass, path, timedelta(seconds=-1), refresh_token_id=refresh.id)
    denied = async_sign_path(hass, path, timedelta(seconds=120), refresh_token_id=readonly_refresh.id)
    client = await hass_client_no_auth()
    assert (await client.get(path)).status == 401
    assert (await client.get(expired)).status == 401
    assert (await client.get(signed.replace("/123?", "/124?"))).status == 401
    assert (await client.get(denied)).status == 403
    coordinator.async_download_bill.assert_not_awaited()
    response = await client.get(signed)
    assert response.status == 200 and await response.read() == pdf
    assert response.headers["Content-Disposition"] == 'attachment; filename="fattura-123.pdf"'
    assert response.headers["Cache-Control"] == "private, no-store"


async def test_archive_uniform_fields(scope, monkeypatch):
    """Same fields as the other utility integrations: config_entry_id and invoice_number, both optional."""
    _coordinator, _, user = scope
    hass = SimpleNamespace(
        http=MagicMock(),
        services=MagicMock(),
        auth=SimpleNamespace(async_get_user=AsyncMock(return_value=user)),
        config_entries=SimpleNamespace(async_loaded_entries=lambda domain: [_coordinator.config_entry]),
    )
    monkeypatch.setattr(iv, "_nas", AsyncMock(return_value=None))
    iv.async_register_invoices(hass)
    handler = hass.services.async_register.call_args.args[2]
    for data in ({"config_entry_id": "supply-a"}, {}):
        call = SimpleNamespace(data=data, context=SimpleNamespace(user_id=None))
        assert await handler(call) == {"saved": 0, "present": 0, "failed": 0}
    call = SimpleNamespace(data={"invoice_number": "123"}, context=SimpleNamespace(user_id=None))
    with pytest.raises(iv.HomeAssistantError):
        await handler(call)
