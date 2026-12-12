import re
from decimal import Decimal, InvalidOperation
from typing import Any


def _normalise(value: Any) -> str:
    if value is None:
        return ""
    return re.sub(r"[^a-z0-9]+", "", str(value).lower())


def _same(left: Any, right: Any) -> bool:
    if left is None or right is None:
        return False
    # Compare extracted numeric quantities as numbers so 60 and 60.0 match.
    try:
        left_number = Decimal(str(left).strip())
        right_number = Decimal(str(right).strip())
        return left_number == right_number
    except (InvalidOperation, ValueError):
        pass
    a = _normalise(left)
    b = _normalise(right)
    return bool(a and b and a == b)


def _find_bill_match(rx_item: dict, bill_items: list[dict], used: set[int]):
    rx_salt = _normalise(rx_item.get("salt"))
    rx_strength = _normalise(rx_item.get("strength"))
    rx_brand = _normalise(rx_item.get("brand"))

    # Prefer an exact salt + strength match. A brand-only match is a weaker
    # fallback and is always left for pharmacist review.
    if rx_salt and rx_strength:
        for index, item in enumerate(bill_items):
            if index in used:
                continue
            if (
                _normalise(item.get("salt")) == rx_salt
                and _normalise(item.get("strength")) == rx_strength
            ):
                return index, "salt_strength_candidate"

    if rx_brand and rx_strength:
        for index, item in enumerate(bill_items):
            if index in used:
                continue
            if (
                _normalise(item.get("brand")) == rx_brand
                and _normalise(item.get("strength")) == rx_strength
            ):
                return index, "brand_strength_candidate"

    return None, "no_candidate"


def compare_prescription_and_bill(
    prescription: dict,
    bill: dict,
) -> dict:
    """Create a preliminary comparison. This never approves a medicine."""
    rx_items = prescription.get("medicines") or []
    bill_items = bill.get("medicines") or []
    used_bill_indexes: set[int] = set()
    results = []
    discrepancy_count = 0

    for rx_item in rx_items:
        if not isinstance(rx_item, dict):
            continue

        match_index, match_method = _find_bill_match(
            rx_item, bill_items, used_bill_indexes
        )
        differences = []

        if match_index is None:
            differences.append("No corresponding medicine could be confidently matched on the bill.")
            result_status = "not_matched_for_review"
        else:
            used_bill_indexes.add(match_index)
            bill_item = bill_items[match_index]

            for field, label in (
                ("brand", "Brand/name differs"),
                ("salt", "Salt/active ingredient differs"),
                ("strength", "Strength differs"),
                ("form", "Dosage form differs"),
                ("quantity", "Quantity differs"),
            ):
                left = rx_item.get(field)
                right = bill_item.get(field)

                if left is not None and right is not None and not _same(left, right):
                    differences.append(label)
                elif field in ("salt", "strength", "quantity") and (left is None or right is None):
                    differences.append(f"{label} could not be fully checked from the images")

            result_status = "candidate_match_requires_review" if not differences else "discrepancy_or_uncertainty"

        if differences:
            discrepancy_count += 1

        # Keep internal comparison details in the database for authorized
        # pharmacist review. Do not treat a candidate match as approval.
        results.append({
            "prescription_item": rx_item,
            "bill_item": bill_items[match_index] if match_index is not None else None,
            "match_method": match_method,
            "status": result_status,
            "differences": differences,
        })

    extra_bill_items = [
        item for index, item in enumerate(bill_items)
        if index not in used_bill_indexes
    ]
    if extra_bill_items:
        discrepancy_count += len(extra_bill_items)

    no_medicines_extracted = not rx_items or not bill_items
    return {
        "preliminary_status": (
            "insufficient_extraction" if no_medicines_extracted
            else "potential_discrepancies" if discrepancy_count
            else "no_obvious_difference_detected"
        ),
        "prescription_medicine_count": len(rx_items),
        "bill_medicine_count": len(bill_items),
        "discrepancy_or_uncertainty_count": discrepancy_count,
        "items": results,
        "unmatched_bill_items": extra_bill_items,
        "pharmacist_review_required": True,
        "approved": False,
    }
