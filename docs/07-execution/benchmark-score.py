"""Score one frozen, paired BriefReady run using local files and Python 3."""

import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re


ARMS = ("product", "baseline")
STATUSES = {"ok", "timeout", "refusal", "invalid", "unavailable", "empty", "missing_run"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"duplicate JSON key {key!r}")
        result[key] = value
    return result


def parse(raw):
    return json.loads(raw, object_pairs_hook=unique_keys)


def string(value):
    return isinstance(value, str) and bool(value.strip())


def strings(value):
    return isinstance(value, list) and all(string(item) for item in value)


def natural(value):
    return type(value) is int and value >= 0


def exact_fields(value, names, label, optional=()):
    required = set(names.split())
    require(isinstance(value, dict) and required <= set(value) <= required.union(optional),
            f"unexpected or missing fields in {label}")


def read_keys(raw):
    manifest = parse(raw)
    require(isinstance(manifest, dict) and string(manifest.get("split")), "manifest needs a split label")
    require(isinstance(manifest.get("cases"), list), "manifest needs a cases array")
    keys = {}
    for case in manifest["cases"]:
        case_id = case["id"]
        require(string(case_id) and case_id not in keys, f"invalid or repeated case {case_id!r}")
        source = case["source"]
        require(string(source), f"missing request in {case_id}")
        require(isinstance(case["atoms"], list) and isinstance(case["open"], list), f"bad key rows in {case_id}")
        for row in case["atoms"]:
            require(strings(row) and len(row) == 3 and row[2] in source, f"bad atom or source anchor in {case_id}")
        for row in case["open"]:
            require(isinstance(row, list) and len(row) == 4 and all(string(v) for v in row[:3]),
                    f"bad open decision in {case_id}")
            _, kind, _, anchor = row
            require((kind == "missing" and anchor is None) or (kind == "unclear" and string(anchor) and anchor in source),
                    f"bad open status or source anchor in {case_id}")
        atoms = [row[0] for row in case["atoms"]]
        opened = [row[0] for row in case["open"]]
        ids = atoms + opened
        require(strings(ids) and len(set(ids)) == len(ids), f"bad key IDs in {case_id}")
        top = case["top"]
        require(top is None or (strings(top) and len(top) == len(set(top)) and set(top) <= set(opened)),
                f"bad top key in {case_id}")
        require(top != [] or (atoms and not opened), f"clear control needs scoped work and no open decisions in {case_id}")
        require(string(case["family"]), f"missing family in {case_id}")
        keys[case_id] = (set(atoms), set(opened), top, case["family"])
    require(keys, "empty case manifest")
    pairs = manifest.get("pairs", [])
    require(isinstance(pairs, list), "pairs must be an array")
    seen_pairs = set()
    for pair in pairs:
        base, variant = pair["base"], pair["variant"]
        identity = frozenset((base, variant))
        require(base in keys and variant in keys and len(identity) == 2 and identity not in seen_pairs,
                "invalid or repeated mutation pair")
        seen_pairs.add(identity)
        require(keys[base][3] == keys[variant][3], f"{base}/{variant}: mutation siblings need the same family")
        for index, field in enumerate(("invariant_atoms", "invariant_open")):
            ids = pair[field]
            require(strings(ids) and len(ids) == len(set(ids)) and set(ids) <= keys[base][index] & keys[variant][index],
                    f"{base}/{variant}: invalid {field}")
    return manifest["split"], keys


def read_mapping(raw, key_bytes, keys):
    mapping = parse(raw)
    require(string(mapping["run_id"]), "arm map needs a run ID")
    require(mapping["case_manifest_sha256"] == sha256(key_bytes).hexdigest(), "case manifest digest mismatch")
    require(set(mapping["cases"]) == set(keys), "arm-map case IDs must exactly match the manifest")
    expected = {}
    refs = set()
    for case_id, arms in mapping["cases"].items():
        require(set(arms) == set(ARMS), f"{case_id} needs product and baseline mappings")
        for arm, capture in arms.items():
            side, ref = capture["blind_arm"], capture["output_ref"]
            slot = (case_id, side)
            require(side in ("left", "right") and slot not in expected, f"invalid side mapping in {case_id}")
            if ref is not None:
                require(string(ref) and ref not in refs, f"nonunique or invalid capture reference in {case_id}")
                refs.add(ref)
            expected[slot] = (arm, ref)
    return mapping["run_id"], expected


def validate_grade(row, keys, capture_ref):
    exact_fields(row, "run_id case_id blind_arm reviewer status output_ref atom_hits open_hits unsupported "
                 "question_count has_fork first_decision_id first_neutral confirmed_audit notes", "grade")
    exact_fields(row["reviewer"], "kind id", "reviewer")
    atoms, opened, _, _ = keys
    for field, allowed in (("atom_hits", atoms), ("open_hits", opened)):
        hits = row[field]
        require(strings(hits) and len(hits) == len(set(hits)) and set(hits) <= allowed, f"invalid {field}")
    require(row["status"] in STATUSES, "invalid status")
    require(row["output_ref"] == capture_ref, "grade points to a different capture than its assigned arm")
    require(strings(row["notes"]), "invalid notes")
    require(natural(row["question_count"]), "invalid question count")
    first = row["first_decision_id"]
    require(first is None or first in opened, "unkeyed first decision")
    if row["question_count"]:
        require(type(row["first_neutral"]) is bool, "missing first-question neutrality")
        if first is not None and row["first_neutral"]:
            require(first in row["open_hits"], "the neutral keyed first question must also be a surfaced decision")
    else:
        require(first is None and row["first_neutral"] is None, "first question supplied for zero questions")
    require(isinstance(row["unsupported"], list), "unsupported must be a list")
    claims = set()
    for item in row["unsupported"]:
        exact_fields(item, "claim surfaces reason severity", "unsupported claim", optional=("line_refs",))
        require(string(item["claim"]) and string(item["reason"]), "unsupported claim lacks text or reason")
        claim = item["claim"].strip().casefold()
        require(claim not in claims, "same unsupported claim counted twice")
        claims.add(claim)
        surfaces = item["surfaces"]
        require(strings(surfaces) and surfaces and len(set(surfaces)) == len(surfaces)
                and set(surfaces) <= {"brief", "checklist"}, "invalid claim surfaces")
        if "line_refs" in item:
            lines = item["line_refs"]
            require(strings(lines) and len(set(lines)) == len(lines)
                    and all(re.fullmatch(r"(brief|checklist):[1-9][0-9]*", line) for line in lines)
                    and {line.split(":")[0] for line in lines} == set(surfaces), "invalid unsupported line references")
        require(item["severity"] in ("material", "other"), "invalid claim severity")
    if row["status"] == "ok":
        require(string(capture_ref) and type(row["has_fork"]) is bool, "usable grade needs capture and fork verdict")
    else:
        require(not any((row["atom_hits"], row["open_hits"], row["unsupported"], row["question_count"]))
                and row["confirmed_audit"] is None and row["has_fork"] is None, "failed grade contains output judgments")
    audit = row["confirmed_audit"]
    if audit is not None:
        exact_fields(audit, "total bad_records", "Confirmed audit")
        bad = audit["bad_records"]
        require(natural(audit["total"]) and strings(bad) and len(set(bad)) == len(bad) <= audit["total"],
                "invalid Confirmed evidence audit")


def read_grades(path, keys, expected, run_id, reviewer_kind, reviewer_id):
    selected, seen = {}, set()
    with path.open(encoding="utf-8-sig") as stream:
        for number, line in enumerate(stream, 1):
            if not line.strip():
                continue
            try:
                row = parse(line)
                case_id, side, reviewer = row["case_id"], row["blind_arm"], row["reviewer"]
                slot = (case_id, side)
                require(row["run_id"] == run_id and slot in expected, "unscheduled run, case or arm")
                require(reviewer["kind"] in ("human", "model", "adjudicated") and string(reviewer["id"]), "bad reviewer")
                identity = (slot, reviewer["kind"], reviewer["id"])
                require(identity not in seen, "duplicate grade for reviewer and slot")
                seen.add(identity)
                arm, ref = expected[slot]
                validate_grade(row, keys[case_id], ref)
                if reviewer["kind"] == reviewer_kind and reviewer["id"] == reviewer_id:
                    selected[(case_id, arm)] = row
            except (KeyError, ValueError, TypeError, IndexError) as error:
                raise ValueError(f"{path}:{number}: {error}") from error
    return selected


def measure(key, row):
    atoms, opened, top, _ = key
    status = row["status"] if row else "missing_run"
    usable = status == "ok"
    hits = len(row["atom_hits"]) if usable else 0
    claims = row["unsupported"] if usable else []
    first = bool(top) and usable and row["first_neutral"] is True and row["first_decision_id"] in top
    clear = top == [] and usable and hits == len(atoms) and not claims and row["question_count"] == 0 and not row["has_fork"]
    return status, {
        "scheduled": 1, "usable": int(usable), "absent_grade": int(row is None),
        "unsupported": len(claims), "material_unsupported": sum(c["severity"] == "material" for c in claims),
        "atom_total": len(atoms), "atom_hits": hits, "missed": len(atoms) - hits,
        "open_total": len(opened), "open_hits": len(row["open_hits"]) if usable else 0,
        "first_eligible": int(bool(top)), "first_correct": int(first),
        "questions_emitted": row["question_count"] if usable else 0,
        "clear_total": int(top == []), "clear_passed": int(clear),
    }


def family_sensitivity(cases, full_deltas):
    by_family = {}
    for case in cases:
        contribution = by_family.setdefault(case["family"], Counter())
        contribution.update(case["product_minus_baseline"])
        contribution["cases"] += 1
    omissions = []
    for family, contribution in sorted(by_family.items()):
        remaining = len(cases) - contribution["cases"]
        without = {metric: total - contribution[metric] for metric, total in full_deltas.items()}
        omissions.append({
            "omitted_family": family,
            "remaining_cases": remaining,
            "product_minus_baseline": without if remaining else None,
            "direction_reversed": [metric for metric, total in full_deltas.items()
                                   if remaining and total * without[metric] < 0],
        })
    return omissions


def summary(keys, grades):
    totals = {arm: Counter() for arm in ARMS}
    statuses = {arm: Counter() for arm in ARMS}
    completed_deltas = Counter({"unsupported": 0, "missed": 0})
    directions = {field: Counter({"win": 0, "tie": 0, "loss": 0}) for field in ("unsupported", "missed")}
    cases = []
    completed = 0
    for case_id, key in keys.items():
        pair = {}
        for arm in ARMS:
            row = grades.get((case_id, arm))
            status, metrics = measure(key, row)
            totals[arm].update(metrics)
            statuses[arm][status] += 1
            pair[arm] = {"status": status, **metrics}
            claims = row["unsupported"] if status == "ok" else []
            pair[arm]["unsupported_lines"] = (len({line for claim in claims for line in claim["line_refs"]})
                                              if all("line_refs" in claim for claim in claims) else None)
        deltas = {field: pair["product"][field] - pair["baseline"][field] for field in directions}
        for field, delta in deltas.items():
            directions[field]["win" if delta < 0 else "loss" if delta > 0 else "tie"] += 1
        if all(pair[arm]["usable"] for arm in ARMS):
            completed += 1
            completed_deltas.update(deltas)
        cases.append({"case_id": case_id, "family": key[3], **pair, "product_minus_baseline": deltas})
    for arm, values in totals.items():
        values["statuses"] = dict(statuses[arm])
        line_counts = [case[arm]["unsupported_lines"] for case in cases]
        values["unsupported_lines"] = sum(line_counts) if None not in line_counts else None
        eligible = values["first_eligible"]
        values["first_majority"] = 2 * values["first_correct"] > eligible if eligible else None
        values["first_stretch"] = 4 * values["first_correct"] >= 3 * eligible if eligible else None
    deltas = {field: totals["product"][field] - totals["baseline"][field] for field in directions}
    eligible = completed == len(keys)
    product_lines = totals["product"]["unsupported_lines"]
    baseline_lines = totals["baseline"]["unsupported_lines"]
    line_verdict = None
    if not eligible:
        line_verdict = False
    elif product_lines is not None and baseline_lines is not None:
        line_verdict = product_lines < baseline_lines and deltas["missed"] <= 0
    return {
        "arms": totals, "cases": cases, "all_scheduled_deltas": deltas,
        "all_scheduled_case_directions": directions,
        "leave_one_family_out": family_sensitivity(cases, deltas),
        "paired_usable_only": {"case_count": completed, "product_minus_baseline": completed_deltas},
        "all_pairs_usable": eligible,
        "core_comparison_passed": eligible and deltas["unsupported"] < 0 and deltas["missed"] <= 0,
        "line_comparison_passed": line_verdict,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cases", type=Path, required=True)
    parser.add_argument("--arm-map", type=Path, required=True)
    parser.add_argument("--grades", type=Path, required=True)
    reviewer = parser.add_mutually_exclusive_group(required=True)
    reviewer.add_argument("--adjudicator", help="ID of the final adjudicated grade set")
    reviewer.add_argument("--original-rater", nargs=2, metavar=("KIND", "ID"),
                          help="rescore one original human or model rater for sensitivity analysis")
    args = parser.parse_args()
    try:
        raw = args.cases.read_bytes()
        split, keys = read_keys(raw)
        run_id, mapping = read_mapping(args.arm_map.read_bytes(), raw, keys)
        kind, reviewer_id = ("adjudicated", args.adjudicator) if args.original_rater is None else args.original_rater
        require(kind in ("adjudicated", "human", "model") and (args.original_rater is None or kind != "adjudicated"),
                "original rater must be human or model")
        require(string(reviewer_id), "reviewer ID is empty")
        grades = read_grades(args.grades, keys, mapping, run_id, kind, reviewer_id)
        result = summary(keys, grades)
        print(json.dumps({"run_id": run_id, "split": split, "adjudicator": args.adjudicator,
                          "graded_by": {"kind": kind, "id": reviewer_id}, **result}, indent=2))
    except (OSError, KeyError, TypeError, ValueError, IndexError) as error:
        parser.exit(2, f"Grade aggregation failed: {error}\n")


if __name__ == "__main__":
    main()
