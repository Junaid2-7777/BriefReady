"""Read the roadmap and optional private progress file. Print the next action as JSON."""

import argparse
import json
import math
import sys
from datetime import datetime, timedelta, timezone
from graphlib import CycleError, TopologicalSorter
from pathlib import Path


HERE = Path(__file__).resolve().parent
LANES = {"product": 0, "evaluation": 1, "release": 2}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def nonblank(value):
    return isinstance(value, str) and bool(value.strip())


def strings(value):
    return isinstance(value, list) and all(nonblank(item) for item in value)


def read_json(path):
    def unique_keys(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, f"Duplicate JSON key: {key}")
            result[key] = value
        return result

    with path.open(encoding="utf-8-sig") as stream:
        try:
            return json.load(stream, object_pairs_hook=unique_keys)
        except ValueError as error:
            raise ValueError(f"{path.name}: {error}") from error


def timestamp(value):
    require(nonblank(value), "Supply an ISO timestamp with a timezone offset.")
    result = datetime.fromisoformat(value.replace("Z", "+00:00"))
    require(result.utcoffset() is not None, f"Timestamp needs a timezone offset: {value}")
    return result


def validate_plan(plan, check_files):
    require(isinstance(plan, dict) and plan.get("version") == 1, "Expected a version 1 plan.")
    rounds = plan.get("rounds")
    require(isinstance(rounds, dict) and set(rounds) == {"R2", "R3"}, "Expected R2 and R3.")
    windows = {}
    for stage, spec in rounds.items():
        require(isinstance(spec, dict), f"{stage}: expected round details.")
        start, end = timestamp(spec.get("opens")), timestamp(spec.get("closes"))
        require(end - start == timedelta(hours=72), f"{stage}: expected a 72-hour window.")
        rubric = spec.get("rubric")
        require(isinstance(rubric, dict) and all(type(v) is int and v > 0 for v in rubric.values())
                and sum(rubric.values()) == 100, f"{stage}: rubric must total 100 points.")
        require(nonblank(spec.get("entry_evidence")), f"{stage}: missing entry evidence description.")
        if "verified_entry_ref" in spec:
            ref = spec["verified_entry_ref"]
            require(nonblank(ref), f"{stage}: missing verified entry reference.")
            if check_files:
                name, _, anchor = ref.partition("#")
                source = HERE / name
                require(source.is_file() and anchor and f'id="{anchor}"' in source.read_text(encoding="utf-8"),
                        f"{stage}: verified entry reference does not resolve.")
        windows[stage] = (start, end)
    require(windows["R2"][1] <= windows["R3"][0], "Round windows overlap or are out of order.")

    tasks = {}
    require(isinstance(plan.get("tasks"), list), "Expected a tasks array.")
    for task in plan["tasks"]:
        require(isinstance(task, dict), "Expected a task object.")
        key = task.get("id")
        require(nonblank(key), "Task identifier is missing.")
        stage, _, suffix = key.partition("-")
        require(stage in rounds and suffix.isdecimal() and key not in tasks, f"Invalid or duplicate task: {key}")
        require(nonblank(task.get("title")) and nonblank(task.get("recover")), f"{key}: missing title or recovery.")
        require(task.get("lane") in LANES, f"{key}: invalid lane.")
        for field in ("execute", "accept", "evidence", "criteria", "read", "needs"):
            require(strings(task.get(field)) and (field == "needs" or task[field]), f"{key}: invalid {field}.")
        require(set(task["criteria"]) <= rounds[stage]["rubric"].keys(), f"{key}: unknown judging criterion.")
        hours, focus = task.get("hours"), task.get("focus_hours")
        require(isinstance(hours, list) and len(hours) == 2 and all(type(h) is int for h in hours)
                and 0 <= hours[0] < hours[1] <= 72, f"{key}: invalid hour block.")
        require(type(focus) in (int, float) and math.isfinite(focus) and 0 < focus <= hours[1] - hours[0],
                f"{key}: focus hours must fit in the hour block.")
        if check_files:
            for name in task["read"]:
                require((HERE / name).is_file(), f"{key}: missing reading {name}")
        tasks[key] = task

    for key, task in tasks.items():
        for dep in task["needs"]:
            require(dep in tasks and dep.partition("-")[0] == key.partition("-")[0], f"{key}: invalid dependency {dep}")
    try:
        ordered = tuple(TopologicalSorter({key: task["needs"] for key, task in tasks.items()}).static_order())
    except CycleError as error:
        raise ValueError(f"Dependency cycle: {error.args[1]}") from error
    earliest_finish = {}
    for key in ordered:
        task = tasks[key]
        first, last = task["hours"]
        earliest_start = max([first] + [earliest_finish[dep] for dep in task["needs"]])
        earliest_finish[key] = earliest_start + task["focus_hours"]
        require(earliest_finish[key] <= last, f"{key}: prerequisites and focus time cannot fit before H{last}.")
    for stage, spec in rounds.items():
        work = [task for key, task in tasks.items() if key.startswith(stage + "-")]
        release = spec.get("release_task")
        require(any(t["id"] == release and t["lane"] == "release" and t["hours"] == [68, 72] for t in work),
                f"{stage}: release task must reserve H68–H72.")
        require(sum(t["focus_hours"] for t in work) <= 72, f"{stage}: focus allocation exceeds 72 hours.")
        criteria = {criterion for task in work for criterion in task["criteria"]}
        require(criteria == set(spec["rubric"]), f"{stage}: rubric coverage incomplete.")
    return windows, tasks


def validate_state(state, rounds, tasks):
    require(isinstance(state, dict) and set(state) <= {"entry", "completed"}, "State accepts only entry and completed.")
    supplied, completed = state.get("entry", {}), state.get("completed", {})
    require(isinstance(supplied, dict) and isinstance(completed, dict), "entry and completed must be objects.")
    for stage, proof in supplied.items():
        require(stage in rounds and nonblank(proof), f"{stage}: expected a round and nonempty entry evidence locator.")
    entry = {stage: spec["verified_entry_ref"] for stage, spec in rounds.items() if spec.get("verified_entry_ref")}
    entry.update(supplied)
    for key, proof in completed.items():
        require(key in tasks, f"Unknown completed task: {key}")
        require(proof and strings(proof), f"{key}: provide an array of nonempty proof locators.")
        stage = key.partition("-")[0]
        require(stage in entry, f"{key}: missing {stage} entry evidence.")
        missing = [dep for dep in tasks[key]["needs"] if dep not in completed]
        # A receipt can document a partial release. Keep its outstanding tasks visible.
        require(not missing or key == rounds[stage]["release_task"], f"{key}: missing completed dependencies {missing}")
    return entry, completed


def advise(plan, windows, tasks, entry, completed, now):
    local = now.astimezone(windows["R2"][0].tzinfo)
    result = {"as_of_ist": local.isoformat()}
    stage = next((key for key, (start, end) in windows.items() if start <= now < end), None)
    if stage is None:
        following = next((key for key in ("R2", "R3") if now < windows[key][0]), None)
        previous = next((key for key in ("R3", "R2") if now >= windows[key][1]), None)
        filed = previous and plan["rounds"][previous]["release_task"] in completed
        result.update(status="done" if filed else "outside_window", round=previous, next_round=following)
        if filed:
            result.update(filed_task=plan["rounds"][previous]["release_task"],
                          outstanding=[key for key in tasks if key.startswith(previous + "-") and key not in completed])
        if following:
            result.update(next_open_ist=windows[following][0].isoformat(),
                          action="Preserve any filed release, obtain the next organiser instructions, and continue permitted planning.",
                          entry_evidence=plan["rounds"][following]["entry_evidence"])
        else:
            result.update(action="Archive actual release evidence and receipts. Record the organiser's outcome when received.")
        return result

    spec = plan["rounds"][stage]
    start, end = windows[stage]
    elapsed = (now - start).total_seconds() / 3600
    result.update(round=stage, opens_ist=start.isoformat(), closes_ist=end.isoformat(),
                  elapsed_hours=round(elapsed, 3), hours_remaining=round(72 - elapsed, 3))
    if stage not in entry:
        return dict(result, status="verify_entry", entry_evidence=spec["entry_evidence"],
                    action="Record the private organiser evidence before starting judged development.")

    pending = [task for key, task in tasks.items() if key.startswith(stage + "-") and key not in completed]
    release = tasks[spec["release_task"]]
    if release["id"] in completed:
        return dict(result, status="done", filed_task=release["id"], outstanding=[t["id"] for t in pending],
                    action="Preserve the submitted revision and receipt.")

    def describe(task):
        first, last = task["hours"]
        timing = "upcoming" if elapsed < first else "overdue" if elapsed >= last else "in_window"
        return dict(task, timing=timing, outstanding_dependencies=[dep for dep in task["needs"] if dep not in completed])

    if elapsed >= release["hours"][0]:
        return dict(result, status="release_mode", tasks=[describe(release)],
                    outstanding=[t["id"] for t in pending if t != release],
                    action="Freeze the last usable build, verify the packet, and disclose unfinished work before filing.")

    eligible = [t for t in pending if all(dep in completed for dep in t["needs"])]
    ready = [t for t in eligible if t["hours"][0] <= elapsed]
    if ready:
        ready.sort(key=lambda t: (LANES[t["lane"]], t["hours"][1], t["id"]))
        return dict(result, status="ready", tasks=[describe(t) for t in ready],
                    blocked=[describe(t) for t in pending if t["hours"][0] <= elapsed and t not in ready])
    earliest = min(t["hours"][0] for t in eligible)
    return dict(result, status="ready_early", planned_start_ist=(start + timedelta(hours=earliest)).isoformat(),
                tasks=[describe(t) for t in eligible if t["hours"][0] == earliest],
                action="Prerequisites are complete. Work may start ahead of its internal target inside this round.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state", type=Path, help="Optional private JSON file with entry and completed proof references.")
    parser.add_argument("--at", help="Rehearse at an ISO datetime with an explicit timezone offset.")
    parser.add_argument("--validate", action="store_true", help="Check the plan, reading files and optional state.")
    args = parser.parse_args()
    try:
        now = timestamp(args.at) if args.at is not None else datetime.now(timezone.utc)
        plan = read_json(HERE / "execution-plan.json")
        windows, tasks = validate_plan(plan, args.validate)
        entry, completed = validate_state(read_json(args.state) if args.state else {}, plan["rounds"], tasks)
        if args.validate:
            output = {"status": "valid", "rounds": sorted(windows), "task_count": len(tasks)}
        else:
            output = advise(plan, windows, tasks, entry, completed, now)
    except (ValueError, OSError, TypeError) as error:
        print(json.dumps({"status": "invalid", "error": str(error)}), file=sys.stderr)
        return 2
    print(json.dumps(output, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
