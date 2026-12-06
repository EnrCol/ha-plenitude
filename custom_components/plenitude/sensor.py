"""Sensors: the last day with data, its consumption and its cost (energy, costs per kWh and percentages on them, no
periodic costs). Gas: the last month with a reading, its volume and its cost.

They have no ``state_class`` on purpose: the history is in the imported statistics, and a sensor with a
state class would produce a second, misplaced copy (the values refer to two days ago).
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorEntityDescription
from homeassistant.const import UnitOfEnergy, UnitOfVolume
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .api import Bill, Bills
from .const import COMMODITY_GAS, CONF_SUPPLY, DOMAIN
from .coordinator import CURRENCY, PlenitudeConfigEntry, PlenitudeCoordinator, PlenitudeData
from .texts import text


@dataclass(frozen=True, kw_only=True)
class PlenitudeSensorDescription(SensorEntityDescription):
    value: Callable[[PlenitudeData], float | date | None]
    needs_cost: bool = False


SENSORS = (
    PlenitudeSensorDescription(
        key="ultimo_giorno",
        translation_key="ultimo_giorno",
        device_class=SensorDeviceClass.DATE,
        value=lambda data: data.last_day,
    ),
    PlenitudeSensorDescription(
        key="consumo_ultimo_giorno",
        translation_key="consumo_ultimo_giorno",
        device_class=SensorDeviceClass.ENERGY,
        native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
        suggested_display_precision=2,
        value=lambda data: data.last_day_kwh,
    ),
    PlenitudeSensorDescription(
        key="costo_ultimo_giorno",
        translation_key="costo_ultimo_giorno",
        device_class=SensorDeviceClass.MONETARY,
        native_unit_of_measurement=CURRENCY,
        suggested_display_precision=2,
        value=lambda data: data.last_day_cost,
        needs_cost=True,
    ),
)


GAS_SENSORS = (
    PlenitudeSensorDescription(
        key="ultimo_mese",
        translation_key="ultimo_mese",
        device_class=SensorDeviceClass.DATE,
        value=lambda data: data.last_month,
    ),
    PlenitudeSensorDescription(
        key="consumo_ultimo_mese",
        translation_key="consumo_ultimo_mese",
        device_class=SensorDeviceClass.GAS,
        native_unit_of_measurement=UnitOfVolume.CUBIC_METERS,
        suggested_display_precision=1,
        value=lambda data: data.last_month_volume,
    ),
    PlenitudeSensorDescription(
        key="costo_ultimo_mese",
        translation_key="costo_ultimo_mese",
        device_class=SensorDeviceClass.MONETARY,
        native_unit_of_measurement=CURRENCY,
        suggested_display_precision=2,
        value=lambda data: data.last_month_cost,
        needs_cost=True,
    ),
)


# ------------------------------------------------------------------ bills (fork EnrCol)
# The state of these sensors is the current situation of the account, not history: they do have no state class
# either (the amounts are not a growing total), and the list of the last bills is kept out of the recorder.

RECENT_BILLS = 12


def _latest(data: PlenitudeData) -> Bill | None:
    return data.bills.latest if data.bills else None


def _bill_attributes(bill: Bill) -> dict[str, Any]:
    return {
        "numero": bill.number,
        "emissione": bill.issued.isoformat() if bill.issued else None,
        "scadenza": bill.due.isoformat() if bill.due else None,
        "importo": bill.amount,
        "importo_versato": bill.paid,
        "importo_da_pagare": bill.to_pay,
        "stato": bill.status,
        "stato_bolletta": bill.status_view,
        "metodo_pagamento": bill.payment_method,
        "tipo_documento": bill.document_type,
        "rateizzata": bill.installments,
    }


def _latest_attributes(data: PlenitudeData) -> dict[str, Any]:
    bills: Bills | None = data.bills
    bill = _latest(data)
    if bills is None or bill is None:
        return {}
    return {
        **_bill_attributes(bill),
        "bollette": [
            {
                "numero": item.number,
                "pdf_disponibile": bool(item.pdf_id and item.number),
                "emissione": item.issued.isoformat() if item.issued else None,
                "scadenza": item.due.isoformat() if item.due else None,
                "importo": item.amount,
                "stato": item.status,
            }
            for item in bills.items[:RECENT_BILLS]
        ],
    }


def _to_pay(data: PlenitudeData) -> float | None:
    if data.bills is None:
        return None
    if data.bills.summary.debit_total is not None:
        return data.bills.summary.debit_total
    amounts = [bill.to_pay for bill in data.bills.items if bill.to_pay is not None]
    return round(sum(amounts), 2) if amounts else None


def _unpaid(data: PlenitudeData) -> int | None:
    if data.bills is None:
        return None
    if data.bills.summary.unpaid is not None:
        return data.bills.summary.unpaid
    return sum(1 for bill in data.bills.items if (bill.to_pay or 0) > 0)


@dataclass(frozen=True, kw_only=True)
class PlenitudeBillSensorDescription(SensorEntityDescription):
    value: Callable[[PlenitudeData], Any]
    attributes: Callable[[PlenitudeData], dict[str, Any]] | None = None


BILL_SENSORS = (
    PlenitudeBillSensorDescription(
        key="ultima_bolletta",
        translation_key="ultima_bolletta",
        device_class=SensorDeviceClass.MONETARY,
        native_unit_of_measurement=CURRENCY,
        suggested_display_precision=2,
        value=lambda data: bill.amount if (bill := _latest(data)) else None,
        attributes=_latest_attributes,
    ),
    PlenitudeBillSensorDescription(
        key="emissione_ultima_bolletta",
        translation_key="emissione_ultima_bolletta",
        device_class=SensorDeviceClass.DATE,
        value=lambda data: bill.issued if (bill := _latest(data)) else None,
    ),
    PlenitudeBillSensorDescription(
        key="scadenza_ultima_bolletta",
        translation_key="scadenza_ultima_bolletta",
        device_class=SensorDeviceClass.DATE,
        value=lambda data: bill.due if (bill := _latest(data)) else None,
    ),
    PlenitudeBillSensorDescription(
        key="stato_ultima_bolletta",
        translation_key="stato_ultima_bolletta",
        value=lambda data: (bill.status or bill.status_view) if (bill := _latest(data)) else None,
    ),
    PlenitudeBillSensorDescription(
        key="importo_da_pagare",
        translation_key="importo_da_pagare",
        device_class=SensorDeviceClass.MONETARY,
        native_unit_of_measurement=CURRENCY,
        suggested_display_precision=2,
        value=_to_pay,
    ),
    PlenitudeBillSensorDescription(
        key="importo_scaduto",
        translation_key="importo_scaduto",
        device_class=SensorDeviceClass.MONETARY,
        native_unit_of_measurement=CURRENCY,
        suggested_display_precision=2,
        value=lambda data: data.bills.summary.expired_debit if data.bills else None,
    ),
    PlenitudeBillSensorDescription(
        key="bollette_non_pagate",
        translation_key="bollette_non_pagate",
        value=_unpaid,
    ),
    PlenitudeBillSensorDescription(
        key="prossima_bolletta",
        translation_key="prossima_bolletta",
        device_class=SensorDeviceClass.DATE,
        value=lambda data: data.bills.summary.next_bill if data.bills else None,
    ),
)


async def async_setup_entry(
    hass: HomeAssistant, entry: PlenitudeConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator = entry.runtime_data
    async_add_entities(
        PlenitudeSensor(coordinator, description)
        for description in (GAS_SENSORS if coordinator.commodity == COMMODITY_GAS else SENSORS)
        if coordinator.has_cost or not description.needs_cost
    )
    if coordinator.commodity != COMMODITY_GAS:
        async_add_entities(PlenitudeBillSensor(coordinator, description) for description in BILL_SENSORS)


class PlenitudeSensor(CoordinatorEntity[PlenitudeCoordinator], SensorEntity):
    _attr_has_entity_name = True
    entity_description: PlenitudeSensorDescription

    def __init__(self, coordinator: PlenitudeCoordinator, description: PlenitudeSensorDescription) -> None:
        super().__init__(coordinator)
        self.entity_description = description
        key = coordinator.config_entry.data[CONF_SUPPLY]
        self._attr_unique_id = f"{key}_{description.key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, key)},
            name=coordinator.config_entry.title,
            manufacturer="Eni Plenitude",
            model=text(coordinator.language, "gas_model" if coordinator.commodity == COMMODITY_GAS else "model"),
            entry_type=DeviceEntryType.SERVICE,
        )

    @property
    def native_value(self) -> float | date | None:
        if self.coordinator.data is None:
            return None
        return self.entity_description.value(self.coordinator.data)


class PlenitudeBillSensor(PlenitudeSensor):
    """A sensor of the bills of the account (fork EnrCol)."""

    entity_description: PlenitudeBillSensorDescription  # type: ignore[assignment]
    _unrecorded_attributes = frozenset({"bollette"})

    @property
    def native_value(self) -> Any:
        if self.coordinator.data is None:
            return None
        return self.entity_description.value(self.coordinator.data)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        if self.coordinator.data is None or self.entity_description.attributes is None:
            return None
        attributes = self.entity_description.attributes(self.coordinator.data)
        if "bollette" in attributes:
            attributes["config_entry_id"] = self.coordinator.config_entry.entry_id
        return attributes or None
