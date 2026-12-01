"""Bills of the account (fork EnrCol): parsers, client and sensors."""

from __future__ import annotations

from datetime import date
from types import SimpleNamespace

import pytest

from custom_components.plenitude.api import (
    Account,
    PlenitudeBadRequest,
    PlenitudeClient,
    PlenitudeError,
    parse_amount,
    parse_bills,
    parse_day,
)
from custom_components.plenitude.coordinator import PlenitudeData
from custom_components.plenitude.sensor import BILL_SENSORS, _latest_attributes

ANSWER = {
    "data": {
        "numBolletteNonPagate": 1,
        "prossimaBolletta": "2026-11-10",
        "balance": "-192,92",
        "debitTotal": "192,92",
        "expiredDebitTotal": 0,
        "notExpiredDebitTotal": 192.92,
        "creditTotal": "0,00",
        "statoConto": "ATTIVO",
        "bollette": [
            {
                "numeroBolletta": "2626597052",
                "idFattura": "A1",
                "emissione": "09/07/2026",
                "scadenza": "30/07/2026",
                "importo": "86,40",
                "importoVersato": "86,40",
                "importoPagare": "0,00",
                "statoPagamento": "PAGATA",
                "fatturaRateizzata": False,
            },
            {
                "numeroBolletta": "2633271248",
                "idFattura": "A2",
                "emissione": "2026-09-08T00:00:00.000+02:00",
                "scadenza": 1790719200000,
                "importo": 192.92,
                "importoVersato": 0,
                "importoPagare": "192,92",
                "statoPagamento": "DA_PAGARE",
                "ratePresenti": "N",
            },
        ],
    }
}


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (192.92, 192.92),
        (7, 7.0),
        ("192,92", 192.92),
        ("1.234,56", 1234.56),
        ("192,92 €", 192.92),
        ("192.92", 192.92),
        ("-0,50", -0.5),
        ("", None),
        (None, None),
        (True, None),
        ("n/d", None),
    ],
)
def test_parse_amount(value, expected) -> None:
    assert parse_amount(value) == expected


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("2026-09-08", date(2026, 9, 8)),
        ("2026-09-08T00:00:00.000+02:00", date(2026, 9, 8)),
        ("2026-09-07T22:30:00Z", date(2026, 9, 8)),  # the day in Rome
        ("08/09/2026", date(2026, 9, 8)),
        ("8-9-2026", date(2026, 9, 8)),
        (1790719200000, date(2026, 9, 30)),
        ("1790719200000", date(2026, 9, 30)),
        ("", None),
        (None, None),
        ("domani", None),
    ],
)
def test_parse_day(value, expected) -> None:
    assert parse_day(value) == expected


def test_parse_bills_newest_first_and_summary() -> None:
    bills = parse_bills(ANSWER)
    assert [bill.number for bill in bills.items] == ["2633271248", "2626597052"]
    latest = bills.latest
    assert latest is not None
    assert latest.issued == date(2026, 9, 8)
    assert latest.due == date(2026, 9, 30)
    assert latest.amount == 192.92
    assert latest.to_pay == 192.92
    assert latest.status == "DA_PAGARE"
    assert latest.installments is False
    summary = bills.summary
    assert summary.unpaid == 1
    assert summary.next_bill == date(2026, 11, 10)
    assert summary.debit_total == 192.92
    assert summary.expired_debit == 0
    assert summary.balance == -192.92
    assert summary.account_status == "ATTIVO"


def test_parse_bills_without_list() -> None:
    bills = parse_bills({"something": "else"})
    assert bills.items == []
    assert bills.latest is None
    assert bills.summary.unpaid is None


async def test_get_bills_falls_back_to_the_client_code() -> None:
    client = PlenitudeClient(SimpleNamespace())  # type: ignore[arg-type]
    paths: list[str] = []

    async def service(method: str, path: str, **_: object) -> object:
        paths.append(path)
        if "/ACC/" in path:
            raise PlenitudeBadRequest(f"{path}: HTTP 400")
        return ANSWER

    client._service = service  # type: ignore[method-assign]
    bills = await client.get_bills(Account(client_code="CLI", account_code="ACC"))
    assert paths == ["/c360/api/conti/ACC/bollette", "/c360/api/conti/CLI/bollette"]
    assert len(bills.items) == 2


async def test_get_bills_raises_other_errors() -> None:
    client = PlenitudeClient(SimpleNamespace())  # type: ignore[arg-type]

    async def service(method: str, path: str, **_: object) -> object:
        raise PlenitudeError(f"{path}: HTTP 500")

    client._service = service  # type: ignore[method-assign]
    with pytest.raises(PlenitudeError, match="HTTP 500"):
        await client.get_bills(Account(client_code="CLI", account_code="ACC"))


def _value(key: str, data: PlenitudeData):
    description = next(d for d in BILL_SENSORS if d.key == key)
    return description.value(data)


def test_bill_sensors() -> None:
    data = PlenitudeData(bills=parse_bills(ANSWER))
    assert _value("ultima_bolletta", data) == 192.92
    assert _value("emissione_ultima_bolletta", data) == date(2026, 9, 8)
    assert _value("scadenza_ultima_bolletta", data) == date(2026, 9, 30)
    assert _value("stato_ultima_bolletta", data) == "DA_PAGARE"
    assert _value("importo_da_pagare", data) == 192.92
    assert _value("importo_scaduto", data) == 0
    assert _value("bollette_non_pagate", data) == 1
    assert _value("prossima_bolletta", data) == date(2026, 11, 10)
    attributes = _latest_attributes(data)
    assert attributes["numero"] == "2633271248"
    assert [bill["numero"] for bill in attributes["bollette"]] == ["2633271248", "2626597052"]


def test_bill_sensors_without_summary_use_the_bills() -> None:
    answer = {"bollette": ANSWER["data"]["bollette"]}
    data = PlenitudeData(bills=parse_bills(answer))
    assert _value("importo_da_pagare", data) == 192.92
    assert _value("bollette_non_pagate", data) == 1


def test_bill_sensors_without_bills() -> None:
    data = PlenitudeData()
    for description in BILL_SENSORS:
        assert description.value(data) is None
    assert _latest_attributes(data) == {}


# ------------------------------------------------------------------ coordinator and entities

from datetime import datetime  # noqa: E402

from homeassistant.core import HomeAssistant  # noqa: E402
from homeassistant.helpers import entity_registry as er  # noqa: E402

from custom_components.plenitude.api import ROME  # noqa: E402
from custom_components.plenitude.const import supply_key  # noqa: E402

from .conftest import POD, FakePortal  # noqa: E402
from .test_sync import days, setup  # noqa: E402


def bill_state(hass: HomeAssistant, key: str):
    entity_id = er.async_get(hass).async_get_entity_id("sensor", "plenitude", f"{supply_key(POD)}_{key}")
    return hass.states.get(entity_id) if entity_id else None


async def test_bills_sensors_after_sync(recorder_mock, hass: HomeAssistant, freezer, fake_client: FakePortal) -> None:
    freezer.move_to(datetime(2026, 11, 22, 12, tzinfo=ROME))
    fake_client.days = days(date(2026, 11, 10), date(2026, 11, 20))
    fake_client.bills_answer = ANSWER
    entry = await setup(hass, {"price_mode": "none"})
    assert fake_client.bills_requests == 1
    assert bill_state(hass, "ultima_bolletta").state == "192.92"
    assert bill_state(hass, "scadenza_ultima_bolletta").state == "2026-09-30"
    assert bill_state(hass, "stato_ultima_bolletta").state == "DA_PAGARE"
    assert bill_state(hass, "importo_da_pagare").state == "192.92"
    assert bill_state(hass, "bollette_non_pagate").state == "1"
    assert bill_state(hass, "prossima_bolletta").state == "2026-11-10"
    assert len(bill_state(hass, "ultima_bolletta").attributes["bollette"]) == 2
    # Consumption is untouched.
    assert bill_state(hass, "consumo_ultimo_giorno").state == "12.0"
    assert entry.runtime_data.last_update_success


async def test_bills_failure_never_stops_the_consumption(
    recorder_mock, hass: HomeAssistant, freezer, fake_client: FakePortal
) -> None:
    freezer.move_to(datetime(2026, 11, 22, 12, tzinfo=ROME))
    fake_client.days = days(date(2026, 11, 10), date(2026, 11, 20))
    fake_client.bills_error = KeyError("unexpected answer")
    entry = await setup(hass, {"price_mode": "none"})
    coordinator = entry.runtime_data
    assert coordinator.last_update_success
    assert bill_state(hass, "consumo_ultimo_giorno").state == "12.0"
    assert bill_state(hass, "ultima_bolletta").state == "unknown"

    # A later read works, then fails again: the last list read is kept.
    fake_client.bills_error = None
    fake_client.bills_answer = ANSWER
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    assert bill_state(hass, "ultima_bolletta").state == "192.92"
    fake_client.bills_error = PlenitudeError("HTTP 500")
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    assert coordinator.last_update_success
    assert bill_state(hass, "ultima_bolletta").state == "192.92"


def test_next_bill_is_an_object_in_the_real_answer() -> None:
    # Structure of the answer seen on 2026-12-01.
    answer = {
        "bollette": [],
        "prossimaBolletta": {
            "emissionePrevista": "15/12/2026",
            "msgEmissioneAlternativa": False,
            "pubblicazionePrevista": "18/12/2026",
        },
    }
    assert parse_bills(answer).summary.next_bill == date(2026, 12, 15)
    answer["prossimaBolletta"] = {"emissionePrevista": None, "pubblicazionePrevista": "2026-12-18"}
    assert parse_bills(answer).summary.next_bill == date(2026, 12, 18)
    answer["prossimaBolletta"] = {"emissionePrevista": None, "pubblicazionePrevista": None}
    assert parse_bills(answer).summary.next_bill is None
