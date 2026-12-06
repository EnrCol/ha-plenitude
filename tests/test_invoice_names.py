"""NAS names of the bills (fork EnrCol): same scheme as the other utilities, with the bimester."""

from __future__ import annotations

from datetime import date

import pytest

from custom_components.plenitude.api import Bill
from custom_components.plenitude.invoice_view import nas_name


def bill(issued: date | None, number: str = "2600000001") -> Bill:
    return Bill(number, "A1", issued, None, None, None, None, None, None, None, None, "P1", False)


@pytest.mark.parametrize(
    ("issued", "wanted"),
    [
        (date(2026, 1, 14), "2026/2026-01-14-bolletta-luce-eni-plenitude-nov-dic-2025-2600000001.pdf"),
        (date(2025, 3, 8), "2025/2025-03-08-bolletta-luce-eni-plenitude-gen-feb-2025-2600000001.pdf"),
        (date(2026, 2, 3), "2026/2026-02-03-bolletta-luce-eni-plenitude-dic-gen-2026-2600000001.pdf"),
        (date(2026, 11, 8), "2026/2026-11-08-bolletta-luce-eni-plenitude-set-ott-2026-2600000001.pdf"),
    ],
)
def test_nas_name_has_issue_date_and_bimester(issued, wanted):
    assert nas_name(bill(issued)) == wanted


def test_nas_name_without_issue_date_keeps_legacy_name():
    assert nas_name(bill(None)) == "fattura-2600000001.pdf"


class _Hass:
    async def async_add_executor_job(self, func, *args):
        return func(*args)


PDF = b"%PDF-1.7\n%%EOF\n"


def _archive(tmp_path, index=None):
    from custom_components.plenitude.invoice_archive import InvoiceArchive

    root = tmp_path.resolve()
    (root / ".ha-invoice-archive").write_text("plenitude\n")
    return InvoiceArchive(root, "plenitude", None, index or {})


async def test_target_prefers_new_name_and_finds_legacy_files(tmp_path):
    from custom_components.plenitude.invoice_view import _target

    archive = _archive(tmp_path)
    nov = bill(date(2026, 11, 8))
    # Nothing archived yet: the new name is the destination.
    assert (await _target(_Hass(), archive, "E1", nov)).relative_to(archive.root).as_posix() == nas_name(nov)
    # A PDF saved under the legacy name is found, so it is not downloaded again.
    (archive.root / "fattura-2600000001.pdf").write_bytes(PDF)
    assert (await _target(_Hass(), archive, "E1", nov)).name == "fattura-2600000001.pdf"
    # Once the file has the new name, that one wins.
    new = archive.root / nas_name(nov)
    new.parent.mkdir()
    new.write_bytes(PDF)
    assert await _target(_Hass(), archive, "E1", nov) == new
