"""After a failed sync (fork EnrCol): sooner retries, bills still read, stored data shown after a restart."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from unittest.mock import patch

from homeassistant.core import HomeAssistant

from custom_components.plenitude.api import ROME, PlenitudeAuthError
from custom_components.plenitude.const import RETRY_INTERVALS, UPDATE_INTERVAL

from .conftest import KWH_PER_HOUR, FakeClient, FakePortal
from .test_bills import ANSWER
from .test_sync import days, sensor, setup


async def test_sooner_retries_then_back_to_normal(
    recorder_mock, hass: HomeAssistant, freezer, fake_client: FakePortal
) -> None:
    freezer.move_to(datetime(2026, 11, 22, 12, tzinfo=ROME))
    fake_client.days = days(date(2026, 11, 10), date(2026, 11, 20))
    fake_client.bills_answer = ANSWER
    entry = await setup(hass, {"price_mode": "none"})
    coordinator = entry.runtime_data
    assert coordinator.update_interval == UPDATE_INTERVAL

    # A new day is missing and the customer area is down: the sync fails, the next attempt comes sooner.
    fake_client.down = True
    freezer.move_to(datetime(2026, 11, 23, 12, tzinfo=ROME))
    requests = fake_client.bills_requests
    for expected in RETRY_INTERVALS:
        await coordinator.async_refresh()
        await hass.async_block_till_done()
        assert not coordinator.last_update_success
        assert coordinator.update_interval == expected
    assert fake_client.bills_requests == requests + len(RETRY_INTERVALS)  # the bills are still read
    await coordinator.async_refresh()
    assert coordinator.update_interval == UPDATE_INTERVAL  # after the last retry: back to the normal pace

    fake_client.down = False
    fake_client.days |= {date(2026, 11, 21)}
    await coordinator.async_refresh()
    await hass.async_block_till_done(wait_background_tasks=True)
    assert coordinator.last_update_success
    assert coordinator.update_interval == UPDATE_INTERVAL
    assert sensor(hass, "ultimo_giorno").state == "2026-11-21"


async def test_rate_limited_sync_defers_the_invoice_request(
    recorder_mock, hass: HomeAssistant, freezer, fake_client: FakePortal
) -> None:
    freezer.move_to(datetime(2026, 11, 22, 12, tzinfo=ROME))
    fake_client.days = days(date(2026, 11, 10), date(2026, 11, 20))
    entry = await setup(hass, {"price_mode": "none"})
    coordinator = entry.runtime_data
    requests = fake_client.bills_requests

    freezer.move_to(datetime(2026, 11, 23, 12, tzinfo=ROME))
    fake_client.expire_next = 1
    with patch.object(FakeClient, "open_portal_session", side_effect=PlenitudeAuthError(403048, "Rate limited")):
        await coordinator.async_refresh()

    assert not coordinator.last_update_success
    assert coordinator.update_interval == RETRY_INTERVALS[0]
    assert fake_client.bills_requests == requests

    await coordinator.async_refresh()
    assert coordinator.last_update_success
    assert fake_client.bills_requests == requests + 1


async def test_stored_data_after_a_reload_with_the_customer_area_down(
    recorder_mock, hass: HomeAssistant, freezer, fake_client: FakePortal
) -> None:
    freezer.move_to(datetime(2026, 11, 22, 12, tzinfo=ROME))
    fake_client.days = days(date(2026, 11, 10), date(2026, 11, 20))
    entry = await setup(hass, {"price_mode": "none"})

    fake_client.down = True
    fake_client.bills_answer = ANSWER
    freezer.move_to(datetime(2026, 11, 23, 12, tzinfo=ROME))  # 21/11 missing: the first sync after the reload fails
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    coordinator = entry.runtime_data
    assert coordinator.update_interval == RETRY_INTERVALS[0]
    # Not empty sensors: the last day stored in the recorder, and the bills.
    assert sensor(hass, "ultimo_giorno").state == "2026-11-20"
    assert float(sensor(hass, "consumo_ultimo_giorno").state) == 24 * KWH_PER_HOUR
    assert sensor(hass, "ultima_bolletta").state == "192.92"
    assert timedelta(minutes=10) == RETRY_INTERVALS[0]
