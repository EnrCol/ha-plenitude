"""Energy price read from sensors (fork EnrCol): one sensor per band, from its hourly statistics.

``value x factor + spread`` gives the energy price of an hour. With the monthly reading every hour of a month takes
the last hourly value of that month in Italian time: for the PUN mono-orario sensor that is the monthly PUN of
the bill (checked on the bill of July-August 2026: 0.157038 and 0.179999). For the month in progress it is the last
value so far, corrected at the next update. With the hourly reading each hour takes the value of that hour. Hours
the sensor does not cover take the fixed price of the band (the fallback).

Like ``bands``, this module does not import Home Assistant.
"""

from __future__ import annotations

import hashlib
from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any
from zoneinfo import ZoneInfo

from .bands import (
    BANDS,
    PRICE_FACTOR,
    PRICE_READING,
    PRICE_SPREAD,
    READING_HOURLY,
    READING_MONTHLY,
    is_sensor_source,
    price_of,
    sensor_of,
)

ROME = ZoneInfo("Europe/Rome")


class SourcePrices:
    """Prices of the bands read from their sensors, for the hours with statistics."""

    def __init__(self, options: Mapping[str, Any]) -> None:
        self.options = dict(options)
        self.reading = self.options.get(PRICE_READING, READING_MONTHLY)
        self.factor = float(self.options.get(PRICE_FACTOR, 1.0))
        self.spread = float(self.options.get(PRICE_SPREAD, 0.0))
        self.sensors: dict[str, str] = {}
        if is_sensor_source(self.options):
            for name in BANDS:
                if sensor := sensor_of(name, self.options):
                    self.sensors[name] = sensor
        self._hourly: dict[str, dict[datetime, float]] = {}
        self._monthly: dict[str, dict[tuple[int, int], float]] = {}

    @property
    def entity_ids(self) -> set[str]:
        return set(self.sensors.values())

    def set_values(self, entity_id: str, hourly: Mapping[datetime, float]) -> None:
        """Hourly values of a sensor, keyed by the UTC start of the hour."""
        ordered = sorted((moment.astimezone(UTC), value) for moment, value in hourly.items())
        self._hourly[entity_id] = dict(ordered)
        monthly: dict[tuple[int, int], float] = {}
        for moment, value in ordered:  # the last value of each month wins
            local = moment.astimezone(ROME)
            monthly[(local.year, local.month)] = value
        self._monthly[entity_id] = monthly

    def raw(self, band_name: str, local_start: datetime) -> float | None:
        """Value of the sensor of the band for the hour, ``None`` if not covered."""
        sensor = self.sensors.get(band_name)
        if sensor is None:
            return None
        if self.reading == READING_HOURLY:
            return self._hourly.get(sensor, {}).get(local_start.astimezone(UTC))
        local = local_start.astimezone(ROME)
        return self._monthly.get(sensor, {}).get((local.year, local.month))

    def energy(self, band_name: str, local_start: datetime) -> float | None:
        """Energy price of the hour: from the sensor, or the fixed fallback of the band."""
        value = self.raw(band_name, local_start)
        if value is None:
            return price_of(band_name, self.options)
        return value * self.factor + self.spread

    def digest(self) -> str:
        """Changes when a value the costs depend on changes. Monthly: every month (the month in progress moves).
        Hourly: only the sensors, as a published hourly price does not change."""
        if self.reading == READING_HOURLY:
            return ""
        digest = hashlib.sha1(usedforsecurity=False)
        for sensor in sorted(self._monthly):
            for (year, month), value in sorted(self._monthly[sensor].items()):
                digest.update(f"{sensor}:{year}-{month}={round(value, 6)};".encode())
        return digest.hexdigest()[:16]
