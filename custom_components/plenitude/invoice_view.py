"""Authenticated PDF download and private archive for Plenitude invoices."""

from __future__ import annotations

import asyncio
import re
from pathlib import Path

import aiohttp
import voluptuous as vol
from aiohttp import web
from homeassistant.auth.models import User
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.components.http import HomeAssistantView
from homeassistant.components.http.const import KEY_HASS_USER
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse, callback
from homeassistant.exceptions import HomeAssistantError, Unauthorized
from homeassistant.helpers import entity_registry as er

from .api import Bill, PlenitudeError
from .const import COMMODITY_POWER, CONF_SUPPLY, DOMAIN
from .coordinator import PlenitudeCoordinator
from .invoice_archive import InvoiceArchive, InvoiceArchiveUnavailable, load_invoice_archive

_NUMBER = re.compile(r"[0-9]{1,32}")
_ENTRY = re.compile(r"[A-Za-z0-9_]{1,64}")
_MONTHS = ("gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic")
_DOWNLOAD_FAILED = (PlenitudeError, HomeAssistantError, aiohttp.ClientError, OSError, InvoiceArchiveUnavailable)


def _coordinator(hass: HomeAssistant, entry_id: str) -> PlenitudeCoordinator | None:
    if not _ENTRY.fullmatch(entry_id):
        return None
    entry = hass.config_entries.async_get_entry(entry_id)
    if entry is None or entry.domain != DOMAIN or entry.state is not ConfigEntryState.LOADED:
        return None
    coordinator = entry.runtime_data
    if coordinator.commodity != COMMODITY_POWER:
        return None
    return coordinator


def _can_read_invoices(hass: HomeAssistant, user: User | None, coordinator: PlenitudeCoordinator) -> bool:
    """Use the HA read permission for the invoice sensor of this exact supply."""
    if user is None or not user.is_active:
        return False
    if user.is_admin:
        return True
    entry = coordinator.config_entry
    supply = entry.data.get(CONF_SUPPLY)
    if not supply:
        return False
    registry = er.async_get(hass)
    entity_id = registry.async_get_entity_id("sensor", DOMAIN, f"{supply}_ultima_bolletta")
    if entity_id is None:
        return False
    registered = registry.async_get(entity_id)
    return bool(
        registered
        and registered.config_entry_id == entry.entry_id
        and user.permissions.check_entity(entity_id, POLICY_READ)
    )


def _bills(coordinator: PlenitudeCoordinator) -> dict[str, Bill]:
    """Bills with a PDF, by number."""
    bills = coordinator.bills
    if bills is None:
        return {}
    return {bill.number: bill for bill in bills.items if bill.number and bill.pdf_id and _NUMBER.fullmatch(bill.number)}


def _numbers(coordinator: PlenitudeCoordinator) -> set[str]:
    return set(_bills(coordinator))


def nas_name(bill: Bill) -> str:
    """NAS name shared with the other utilities, with the billed bimester.

    ANNO/AAAA-MM-GG-bolletta-luce-eni-plenitude-<mese1>-<mese2>-<anno>-<numero>.pdf. The portal
    gives no period: a bill covers the two months before the month it is issued in.
    Without an issue date the legacy name fattura-<numero>.pdf is kept.
    """
    issued = bill.issued
    if issued is None or not 2000 <= issued.year <= 2100:
        return f"fattura-{bill.number}.pdf"
    index = issued.year * 12 + issued.month - 1
    first, second = index - 2, index - 1
    period = f"{_MONTHS[first % 12]}-{_MONTHS[second % 12]}-{second // 12}"
    return f"{issued.year}/{issued.isoformat()}-bolletta-luce-eni-plenitude-{period}-{bill.number}.pdf"


def _archive_path(hass: HomeAssistant, entry_id: str, number: str) -> Path:
    return Path(hass.config.path(".storage", "plenitude-invoices", entry_id, f"fattura-{number}.pdf"))


async def _nas(hass: HomeAssistant) -> InvoiceArchive | None:
    config = Path(hass.config.path("archivio_bollette.json"))
    return await hass.async_add_executor_job(load_invoice_archive, config, DOMAIN)


async def _target(hass: HomeAssistant, location: InvoiceArchive | None, entry_id: str, bill: Bill) -> Path:
    number = bill.number or ""
    if location is None:
        return _archive_path(hass, entry_id, number)
    name, legacy = nas_name(bill), f"fattura-{number}.pdf"

    def _resolve() -> Path:
        # A PDF archived under the legacy name (or mapped by the index) is never downloaded twice.
        current = location.filename(name)
        if name == legacy or _archived(current):
            return current
        old = location.filename(legacy)
        return old if _archived(old) else current

    return await hass.async_add_executor_job(_resolve)


def _archived(path: Path) -> bool:
    try:
        with path.open("rb") as file:
            if file.read(5) != b"%PDF-":
                return False
            size = file.seek(0, 2)
            file.seek(max(0, size - 2048))
            return b"%%EOF" in file.read()
    except FileNotFoundError:
        return False


def _save(path: Path, data: bytes) -> None:
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_bytes(data)
    temporary.replace(path)


class InvoicePDFView(HomeAssistantView):
    """Serve only invoices listed for the selected, loaded account."""

    url = "/api/plenitude/invoice/{entry_id}/{number}"
    name = "api:plenitude:invoice"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, entry_id: str, number: str) -> web.StreamResponse:
        coordinator = _coordinator(self.hass, entry_id)
        if coordinator is None:
            raise web.HTTPNotFound
        if not _can_read_invoices(self.hass, request[KEY_HASS_USER], coordinator):
            raise web.HTTPForbidden
        bill = _bills(coordinator).get(number)
        if bill is None:
            raise web.HTTPNotFound
        disposition = "attachment" if request.query.get("download") == "1" else "inline"
        headers = {
            "Content-Disposition": f'{disposition}; filename="fattura-{number}.pdf"',
            "Content-Type": "application/pdf",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
        }
        try:
            location = await _nas(self.hass)
            path = await _target(self.hass, location, entry_id, bill)
            if await self.hass.async_add_executor_job(_archived, path):
                return web.FileResponse(path, headers=headers)
            pdf = await coordinator.async_download_bill(number)
        except _DOWNLOAD_FAILED:
            raise web.HTTPServiceUnavailable from None
        return web.Response(body=pdf, headers=headers)


@callback
def async_register_invoices(hass: HomeAssistant) -> None:
    """Register authenticated PDF access and permission-checked bulk archive."""
    hass.http.register_view(InvoicePDFView(hass))
    lock = asyncio.Lock()

    async def _archive_entry(call: ServiceCall, entry_id: str, number: str | None, counts: dict[str, int]) -> None:
        coordinator = _coordinator(hass, entry_id)
        if coordinator is None:
            raise HomeAssistantError("Fornitura Plenitude non disponibile")
        if call.context.user_id:
            user = await hass.auth.async_get_user(call.context.user_id)
            if not _can_read_invoices(hass, user, coordinator):
                raise Unauthorized(context=call.context)
        if coordinator.bills is None:
            raise HomeAssistantError("Elenco fatture Plenitude non disponibile")
        try:
            location = await _nas(hass)
        except InvoiceArchiveUnavailable as err:
            raise HomeAssistantError(str(err)) from None
        bills = sorted(_bills(coordinator).items())
        if number:
            bills = [(n, bill) for n, bill in bills if n == number]
        for bill_number, bill in bills:
            try:
                path = await _target(hass, location, entry_id, bill)
                if await hass.async_add_executor_job(_archived, path):
                    counts["present"] += 1
                    continue
                data = await coordinator.async_download_bill(bill_number)
                await hass.async_add_executor_job(_save, path, data)
            except _DOWNLOAD_FAILED:
                counts["failed"] += 1
            else:
                counts["saved"] += 1

    async def download_missing(call: ServiceCall) -> dict[str, int]:
        """Same action as the other utility integrations: optional account and invoice, counts back."""
        entry_id = call.data.get("config_entry_id") or call.data.get("entry_id")
        number = str(call.data.get("invoice_number") or "").strip() or None
        if entry_id:
            entry_ids = [entry_id]
        else:
            # Every loaded electricity supply (bills are a feature of the electricity contract).
            entry_ids = [
                entry.entry_id
                for entry in hass.config_entries.async_loaded_entries(DOMAIN)
                if _coordinator(hass, entry.entry_id) is not None
            ]
            if not entry_ids:
                raise HomeAssistantError("Fornitura Plenitude non disponibile")
        counts = {"saved": 0, "present": 0, "failed": 0}
        async with lock:
            for one in entry_ids:
                await _archive_entry(call, one, number, counts)
        if number and not any(counts.values()):
            raise HomeAssistantError("Fattura Plenitude non trovata o senza PDF")
        return counts

    hass.services.async_register(
        DOMAIN,
        "download_invoices",
        download_missing,
        schema=vol.Schema(
            {
                vol.Optional("config_entry_id"): str,
                # Name used up to 0.6.x, still accepted.
                vol.Optional("entry_id"): str,
                vol.Optional("invoice_number"): str,
            }
        ),
        supports_response=SupportsResponse.OPTIONAL,
    )
