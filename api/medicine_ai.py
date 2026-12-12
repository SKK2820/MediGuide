
import json

from google import genai
from google.genai import types

from config import Config


# ==========================================
# MEDICINE EXTRACTION RESPONSE SCHEMA
# ==========================================

EXTRACTION_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "document_kind": {
            "type": "STRING",
            "enum": ["prescription", "pharmacy_bill"],
        },
        "medicines": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "brand": {"type": "STRING", "nullable": True},
                    "salt": {"type": "STRING", "nullable": True},
                    "strength": {"type": "STRING", "nullable": True},
                    "form": {"type": "STRING", "nullable": True},
                    "dose": {"type": "NUMBER", "nullable": True},
                    "pattern": {"type": "STRING", "nullable": True},
                    "food": {"type": "STRING", "nullable": True},
                    "days": {"type": "INTEGER", "nullable": True},
                    "quantity": {"type": "NUMBER", "nullable": True},
                    "evidence": {"type": "STRING", "nullable": True},
                    "uncertainties": {
                        "type": "ARRAY",
                        "items": {"type": "STRING"},
                    },
                },
                "required": [
                    "brand",
                    "salt",
                    "strength",
                    "form",
                    "dose",
                    "pattern",
                    "food",
                    "days",
                    "quantity",
                    "evidence",
                    "uncertainties",
                ],
            },
        },
        "document_uncertainties": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
        },
    },
    "required": [
        "document_kind",
        "medicines",
        "document_uncertainties",
    ],
}


# ==========================================
# DOCUMENT TYPE NORMALIZATION
# ==========================================

def normalize_document_kind(document_kind: str) -> str:
    """
    Normalize document type names.

    The upload/database system uses 'bill'.
    Gemini extraction schema uses 'pharmacy_bill'.
    """

    kind = str(document_kind).strip().lower()

    if kind == "prescription":
        return "prescription"

    if kind in ("bill", "pharmacy_bill"):
        return "pharmacy_bill"

    raise ValueError(
        f"Unsupported document kind: {document_kind}"
    )


# ==========================================
# GEMINI MEDICINE EXTRACTION
# ==========================================

def extract_medicines(image_bytes: bytes, document_kind: str) -> dict:

    if not Config.GEMINI_API_KEY:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured on the server."
        )

    # Normalize 'bill' into 'pharmacy_bill'.
    canonical_kind = normalize_document_kind(document_kind)

    if not image_bytes:
        raise ValueError("The document image is empty.")

    client = genai.Client(
        api_key=Config.GEMINI_API_KEY
    )

    prompt = f"""
You are performing cautious transcription of a medical document image.

The requested document type is: {canonical_kind.replace('_', ' ')}.

Return only the fields specified by the JSON response schema.

CRITICAL RULES:

1. Transcribe only information visibly present in the image.

2. Do not prescribe, infer, correct, or complete missing
   medicine instructions.

3. Never guess illegible:
   - Medicine brand names
   - Active ingredients or salts
   - Strengths
   - Dosages
   - Frequencies
   - Food instructions
   - Treatment durations
   - Quantities

4. Use null for unknown information.

5. Preserve medicine names and strengths as printed,
   including their units.

6. Include brief evidence from the image for each medicine
   when readable.

7. Put uncertain or illegible information in the
   uncertainties arrays.

8. Do not calculate quantity from dose multiplied by days.

9. For a pharmacy bill:
   - Set dose, pattern, food and days to null unless the
     bill itself explicitly prints this information.
   - Record quantity only when visibly available.

10. For a prescription:
    - Extract dose, pattern, food and duration only when
      explicitly readable.

11. If the image is not clearly the requested document type,
    return an empty medicines list and explain the issue
    in document_uncertainties.

12. This is transcription and comparison preparation only.
    It is not medical advice, prescription approval or
    permission to generate medication instructions.

13. Return document_kind as exactly:
    "{canonical_kind}"
"""

    response = client.models.generate_content(
        model=Config.GEMINI_MODEL,
        contents=[
            prompt,
            types.Part.from_bytes(
                data=image_bytes,
                mime_type="image/jpeg",
            ),
        ],
        config=types.GenerateContentConfig(
            temperature=0,
            response_mime_type="application/json",
            response_schema=EXTRACTION_SCHEMA,
        ),
    )

    response_text = response.text

    if not response_text:
        raise ValueError(
            "The extraction service returned an empty response."
        )

    try:
        parsed = json.loads(response_text)
    except json.JSONDecodeError as error:
        raise ValueError(
            "The extraction service returned invalid JSON."
        ) from error

    if not isinstance(parsed, dict):
        raise ValueError(
            "The extraction result is not a valid object."
        )

    if not isinstance(parsed.get("medicines"), list):
        raise ValueError(
            "The extraction result does not contain a valid medicine list."
        )

    returned_kind = parsed.get("document_kind")

    # Verify that Gemini identified the expected document type.
    if returned_kind != canonical_kind:

        parsed.setdefault(
            "document_uncertainties", []
        ).append(
            "The document type could not be confirmed. "
            "Manual review is required."
        )

        parsed["medicines"] = []

    # Normalize medicine entries.
    for item in parsed["medicines"]:

        if not isinstance(item, dict):
            raise ValueError(
                "A medicine entry has an invalid structure."
            )

        item.setdefault("uncertainties", [])

        for field in (
            "brand",
            "salt",
            "strength",
            "form",
            "dose",
            "pattern",
            "food",
            "days",
            "quantity",
            "evidence",
        ):
            item.setdefault(field, None)

    parsed.setdefault(
        "document_uncertainties", []
    )

    return parsed
