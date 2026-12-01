"""Energy price from sensors (fork EnrCol): one sensor per band, read from its hourly statistics."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta

import pytest
from homeassistant.components.recorder.models import StatisticData, StatisticMeanType, StatisticMetaData
from homeassistant.components.recorder.statistics import async_import_statistics
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.components.recorder.common import async_wait_recording_done

from custom_components.plenitude.api import ROME
from custom_components.plenitude.bands import (
    F1,
    F2,
    F3,
    PRICE_FACTOR,
    PRICE_MODE,
    PRICE_READING,
    PRICE_SOURCE,
    PRICE_SPREAD,
    price_signature,
)
from custom_components.plenitude.const import CONF_SUPPLY, DOMAIN, supply_key
from custom_components.plenitude.costs import CostItem, hour_price
from custom_components.plenitude.source_prices import SourcePrices

from .conftest import KWH_PER_HOUR, POD, FakePortal
from .test_sync import days, rows, sensor, setup

PUN = "sensor.pun_mono_orario"
SENSOR_OPTIONS = {
    PRICE_MODE: "single",
    PRICE_SOURCE: "sensor",
    "price_sensor": PUN,
    PRICE_READING: "monthly",
    PRICE_FACTOR: 1.1,
    PRICE_SPREAD: 0.04756,
    "price": 0.1838,
}


def local(year: int, month: int, day: int, hour: int = 0) -> datetime:
    return datetime(year, month, day, hour, tzinfo=ROME)


# --------------------------------------------------------------------------- model, no Home Assistant


def test_monthly_reading_takes_the_last_value_of_the_local_month() -> None:
    prices = SourcePrices(SENSOR_OPTIONS)
    prices.set_values(
        PUN,
        {
            local(2026, 8, 1, 0): 0.157038,  # carried over from July at the start of August
            local(2026, 8, 15, 12): 0.188679,
            local(2026, 8, 31, 23): 0.179999,  # last hour of August in Italian time (21:00 UTC)
            local(2026, 9, 1, 0): 0.179999,  # September, before the sensor moves on
            local(2026, 9, 1, 2): 0.190661,
        },
    )
    assert prices.raw(F1, local(2026, 8, 3, 10)) == 0.179999
    assert prices.raw(F3, local(2026, 8, 31, 23)) == 0.179999
    assert prices.raw(F2, local(2026, 9, 10, 9)) == 0.190661
    assert prices.energy(F1, local(2026, 8, 3, 10)) == pytest.approx(0.179999 * 1.1 + 0.04756)
    # The bill of July-August 2026: Corrispettivo Luce Index x 1.1 of August.
    assert round(0.179999 * 1.1, 6) == pytest.approx(0.197999, abs=1e-6)


def test_hours_not_covered_take_the_fallback() -> None:
    prices = SourcePrices(SENSOR_OPTIONS)
    prices.set_values(PUN, {local(2026, 8, 31, 23): 0.18})
    assert prices.raw(F1, local(2026, 7, 10, 10)) is None
    assert prices.energy(F1, local(2026, 7, 10, 10)) == 0.1838


def test_hourly_reading() -> None:
    prices = SourcePrices({**SENSOR_OPTIONS, PRICE_READING: "hourly", PRICE_FACTOR: 1.0, PRICE_SPREAD: 0.0})
    prices.set_values(PUN, {local(2026, 8, 3, 10): 0.21, local(2026, 8, 3, 11): 0.25})
    assert prices.energy(F1, local(2026, 8, 3, 10)) == 0.21
    assert prices.energy(F1, local(2026, 8, 3, 11)) == 0.25
    assert prices.energy(F1, local(2026, 8, 3, 12)) == 0.1838
    assert prices.digest() == ""  # a published hourly price does not change


def test_three_bands_use_their_own_sensor() -> None:
    options = {
        PRICE_MODE: "three",
        PRICE_SOURCE: "sensor",
        "price_sensor_f1": "sensor.f1",
        "price_sensor_f2": "sensor.f2",
        "price_sensor_f3": "sensor.f3",
        PRICE_READING: "monthly",
        "price_f1": 0.3,
        "price_f2": 0.2,
        "price_f3": 0.1,
    }
    prices = SourcePrices(options)
    assert prices.entity_ids == {"sensor.f1", "sensor.f2", "sensor.f3"}
    prices.set_values("sensor.f1", {local(2026, 8, 31, 23): 0.31})
    prices.set_values("sensor.f3", {local(2026, 8, 31, 23): 0.11})
    assert prices.energy(F1, local(2026, 8, 3, 10)) == 0.31
    assert prices.energy(F2, local(2026, 8, 3, 20)) == 0.2  # no statistics for F2: fallback
    assert prices.energy(F3, local(2026, 8, 2, 10)) == 0.11


def test_two_bands_use_the_f23_sensor_for_f2_and_f3() -> None:
    options = {
        PRICE_MODE: "two",
        PRICE_SOURCE: "sensor",
        "price_sensor_f1": "sensor.f1",
        "price_sensor_f23": "sensor.f23",
        "price_f1": 0.3,
        "price_f23": 0.2,
    }
    prices = SourcePrices(options)
    assert prices.sensors == {F1: "sensor.f1", F2: "sensor.f23", F3: "sensor.f23"}


def test_digest_follows_the_monthly_values() -> None:
    prices = SourcePrices(SENSOR_OPTIONS)
    prices.set_values(PUN, {local(2026, 11, 20, 12): 0.22})
    before = prices.digest()
    prices.set_values(PUN, {local(2026, 11, 20, 12): 0.22, local(2026, 11, 21, 12): 0.23})
    assert prices.digest() != before


def test_fixed_signature_is_unchanged() -> None:
    # Entries made before the sensor source keep their signature: their cost history is not rebuilt.
    assert price_signature({PRICE_MODE: "single", "price": 0.1838}) == "single:price=0.1838"
    assert price_signature({PRICE_MODE: "single", PRICE_SOURCE: "fixed", "price": 0.1838}) == "single:price=0.1838"
    assert "sensor:price_sensor=sensor.pun_mono_orario,monthly,x1.1+0.04756" in price_signature(SENSOR_OPTIONS)


def test_hour_price_with_energy_from_the_sensor() -> None:
    items = [CostItem(name="Oneri", kind="per_kwh", amount=0.07), CostItem(name="IVA", kind="percent", amount=10)]
    assert hour_price(F1, SENSOR_OPTIONS, items, energy=0.24556) == pytest.approx((0.24556 + 0.07) * 1.1)
    assert hour_price(F1, SENSOR_OPTIONS, items) == pytest.approx((0.1838 + 0.07) * 1.1)


# --------------------------------------------------------------------------- with Home Assistant and the recorder


async def import_pun(hass: HomeAssistant, values: dict[datetime, float]) -> None:
    metadata = StatisticMetaData(
        mean_type=StatisticMeanType.ARITHMETIC,
        has_sum=False,
        name="PUN mono-orario",
        source="recorder",
        statistic_id=PUN,
        unit_class=None,
        unit_of_measurement="€/kWh",
    )
    data = [
        StatisticData(start=moment.astimezone(UTC), mean=value, min=value, max=value)
        for moment, value in sorted(values.items())
    ]
    async_import_statistics(hass, metadata, data)
    await async_wait_recording_done(hass)


def hourly(first: datetime, last: datetime, value: float) -> dict[datetime, float]:
    out: dict[datetime, float] = {}
    moment = first.astimezone(UTC)
    while moment <= last.astimezone(UTC):
        out[moment] = value
        moment += timedelta(hours=1)
    return out


async def test_cost_from_the_pun_sensor(recorder_mock, hass: HomeAssistant, freezer, fake_client: FakePortal) -> None:
    freezer.move_to(datetime(2026, 11, 22, 12, tzinfo=ROME))
    fake_client.days = days(date(2026, 9, 28), date(2026, 11, 20))
    # October: final 0.20; November so far: 0.22. No statistics before October: September takes the fallback.
    await import_pun(
        hass,
        {
            **hourly(local(2026, 10, 1), local(2026, 10, 31, 23), 0.20),
            **hourly(local(2026, 11, 1), local(2026, 11, 22, 11), 0.22),
        },
    )
    entry = await setup(hass, SENSOR_OPTIONS)
    day_kwh = 24 * KWH_PER_HOUR
    assert float(sensor(hass, "costo_ultimo_giorno").state) == pytest.approx(day_kwh * (0.22 * 1.1 + 0.04756), abs=0.01)

    cost = {
        datetime.fromtimestamp(row["start"], UTC).astimezone(ROME): row["state"]
        for row in await rows(hass, entry.runtime_data.cost_id)
    }
    assert cost[local(2026, 9, 29, 10)] == pytest.approx(KWH_PER_HOUR * 0.1838)
    assert cost[local(2026, 10, 15, 10)] == pytest.approx(KWH_PER_HOUR * (0.20 * 1.1 + 0.04756))
    assert cost[local(2026, 11, 15, 10)] == pytest.approx(KWH_PER_HOUR * (0.22 * 1.1 + 0.04756))

    # The November value moves on: the cost history follows at the next update, also without new days.
    await import_pun(hass, hourly(local(2026, 11, 22, 12), local(2026, 11, 22, 13), 0.25))
    freezer.move_to(datetime(2026, 11, 22, 14, tzinfo=ROME))
    await entry.runtime_data.async_refresh()
    await hass.async_block_till_done(wait_background_tasks=True)
    await async_wait_recording_done(hass)
    cost = {
        datetime.fromtimestamp(row["start"], UTC).astimezone(ROME): row["state"]
        for row in await rows(hass, entry.runtime_data.cost_id)
    }
    assert cost[local(2026, 11, 15, 10)] == pytest.approx(KWH_PER_HOUR * (0.25 * 1.1 + 0.04756))
    assert cost[local(2026, 10, 15, 10)] == pytest.approx(KWH_PER_HOUR * (0.20 * 1.1 + 0.04756))
    assert float(sensor(hass, "costo_ultimo_giorno").state) == pytest.approx(day_kwh * (0.25 * 1.1 + 0.04756), abs=0.01)


async def test_sensor_options_flow(hass: HomeAssistant) -> None:
    hass.states.async_set(PUN, "0.22", {"unit_of_measurement": "€/kWh"})
    hass.states.async_set("sensor.temperatura", "21", {"unit_of_measurement": "°C"})
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=supply_key(POD),
        data={"email": "test@example.com", "password": "x", CONF_SUPPLY: supply_key(POD)},
        options={PRICE_MODE: "none"},
    )
    entry.add_to_hass(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {PRICE_MODE: "single", PRICE_SOURCE: "sensor"}
    )
    assert result["step_id"] == "sensors"
    assert set(result["data_schema"].schema) == {"price_sensor", PRICE_READING, PRICE_FACTOR, PRICE_SPREAD, "price"}
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "price_sensor": "sensor.temperatura",
            PRICE_READING: "monthly",
            PRICE_FACTOR: "x",
            PRICE_SPREAD: "0",
            "price": "0,18",
        },
    )
    assert result["errors"] == {"price_sensor": "sensor_unit", PRICE_FACTOR: "invalid_factor"}
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "price_sensor": PUN,
            PRICE_READING: "monthly",
            PRICE_FACTOR: "1,1",
            PRICE_SPREAD: "0,04756",
            "price": "0,1838",
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options == SENSOR_OPTIONS

    # Back to fixed prices: the sensor options are dropped.
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {PRICE_MODE: "single", PRICE_SOURCE: "fixed"}
    )
    assert result["step_id"] == "prices"
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"price": "0,1838"})
    assert entry.options == {PRICE_MODE: "single", "price": 0.1838}
