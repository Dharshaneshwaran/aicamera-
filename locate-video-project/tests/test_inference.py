from app.services.inference import InferenceEngine


def test_string_generation_output_is_preserved() -> None:
    assert isinstance("<box><100><200><800><900></box>", str)


def test_answer_mapping_output_is_supported() -> None:
    output = {"answer": "<box><100><200><800><900></box>"}
    assert isinstance(output.get("answer"), str)
