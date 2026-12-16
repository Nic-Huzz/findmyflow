#!/usr/bin/env python3
"""
Build career-map-data.json from BLS/Census source files.
Run: python3 scripts/build-career-map-data.py
Output: public/data/career-map-data.json
"""
import csv
import json
import os
from pathlib import Path

import openpyxl

BASE = Path.home() / "Downloads" / "Industry Research"
SRC = Path(__file__).resolve().parent.parent / "src" / "data"
OUT = Path(__file__).resolve().parent.parent / "public" / "data"

def parse_occupations_csv():
    """Parse occupations_joined.csv into list of dicts."""
    rows = []
    with open(BASE / "occupations_joined.csv", newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for r in reader:
            soc = r["soc_code"].strip()
            # Skip malformed rows (CSV has commas in titles causing parse issues)
            if not soc or not soc[0].isdigit():
                continue
            rows.append({
                "soc": soc,
                "title": r["title"].strip(),
                "family": soc[:2],  # first 2 digits of SOC = major group
                "employment": safe_float(r["employment_2025_thousands"]) * 1000,
                "growth": safe_float(r["growth_2025_35_pct"]),
                "openings": safe_float(r["annual_openings_thousands"]) * 1000,
                "selfEmployed": safe_float(r["self_employed_pct"]),
                "medianWage": safe_float(r["median_annual_wage_usd"]),
                "hourly": safe_float(r["median_hourly_wage_usd"]),
                "threeDayIncome": safe_float(r["three_day_week_income_usd"]),
                "wageP10": safe_float(r["wage_p10"]),
                "wageP25": safe_float(r["wage_p25"]),
                "wageP75": safe_float(r["wage_p75"]),
                "wageP90": safe_float(r["wage_p90"]),
                "education": r["typical_entry_education"].strip(),
                "experience": r["work_experience_needed"].strip(),
                "training": r["on_the_job_training"].strip(),
                "pctNoBachelors": safe_float(r["pct_workers_without_bachelors"]),
                "aiExposure": safe_float(r["ai_observed_exposure_0_to_1"]),
                "laptopScore": safe_float(r["laptop_score_0_to_1"]),
                "laptop": r.get("laptop", "").strip().lower() == "yes",
                "transferRate": safe_float(r["occupational_transfer_rate_pct"]),
                "exitRate": safe_float(r["labor_force_exit_rate_pct"]),
            })
    return rows


def safe_float(val):
    """Parse a string to float, return 0 if empty or non-numeric."""
    if not val or val.strip() == "":
        return 0
    try:
        return float(val.strip().replace(",", ""))
    except ValueError:
        return 0


def parse_oews_crosstab():
    """Parse OEWS natsector file into occupation-x-industry cross-tab."""
    wb = openpyxl.load_workbook(
        BASE / "oews" / "oesm25in4" / "natsector_M2025_dl.xlsx",
        read_only=True,
    )
    ws = wb.active
    rows = []
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i == 0:
            continue  # header
        o_group = row[10]
        if o_group != "detailed":
            continue
        naics = str(row[4]).strip()
        soc = str(row[8]).strip()
        emp = row[11]
        median = row[27]
        hourly = row[22]
        if emp and emp != "**":
            rows.append({
                "naics": naics,
                "soc": soc,
                "employment": int(emp) if isinstance(emp, (int, float)) else 0,
                "medianWage": int(median) if isinstance(median, (int, float)) and median != "*" else None,
                "hourly": float(hourly) if isinstance(hourly, (int, float)) and hourly != "*" else None,
            })
    wb.close()
    return rows


def parse_susb_sizes():
    """Parse SUSB detailed sizes for US-level, sector-level industries."""
    wb = openpyxl.load_workbook(
        BASE / "susb" / "us_state_naics_detailedsizes_2022.xlsx",
        read_only=True,
    )
    ws = wb[wb.sheetnames[0]]
    target_sizes = {
        "01: Total": "total",
        "02: <5 employees": "lt5",
        "06: <20 employees": "lt20",
        "19: <500 employees": "lt500",
    }
    results = {}
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i < 3:
            continue
        state = str(row[0]).strip()
        if state != "00":  # US only
            continue
        naics = str(row[2]).strip()
        size_key = str(row[4]).strip()
        if len(naics) > 2 and naics != "--":
            continue  # sector-level only (2-digit NAICS or total)
        if size_key not in target_sizes:
            continue
        band = target_sizes[size_key]
        if naics not in results:
            results[naics] = {}
        results[naics][band] = {
            "firms": row[5] or 0,
            "employment": row[7] or 0,
            "payroll": row[9] or 0,
        }
    wb.close()
    return results


def load_education_gates():
    """Load gate tiers from occupationEducation.json.
    File structure: { "metadata": {...}, "occupations": { "11-1011.00": { "gate_tier": "soft", ... }, ... } }
    Keys have .00 suffix; our SOC codes don't. Match with and without suffix.
    """
    with open(SRC / "occupationEducation.json", encoding="utf-8") as f:
        data = json.load(f)
    occs = data.get("occupations", data)  # handle both top-level dict and nested
    gates = {}
    if isinstance(occs, dict):
        for soc_key, occ_data in occs.items():
            gate = occ_data.get("gate_tier", "none")
            gates[soc_key] = gate
            # Also store without .00 suffix for matching
            bare = soc_key.rsplit(".", 1)[0] if "." in soc_key else soc_key
            gates[bare] = gate
    return gates


def compute_open_door(occ):
    """Compute Open Door Score (0-1) for an occupation."""
    pct = occ["pctNoBachelors"] / 100 if occ["pctNoBachelors"] else 0
    gate = occ.get("gate", "none")
    gate_mult = {"none": 1.0, "soft": 0.7, "hard": 0.2}.get(gate, 1.0)
    growth_mult = 1.0 if occ["growth"] > 0 else 0.5
    ai_mult = 1.0 - min(occ["aiExposure"], 1.0)
    tdi = occ["threeDayIncome"]
    income_mult = 1.0 if tdi >= 45000 else (tdi / 45000 if tdi > 0 else 0)
    return round(pct * gate_mult * growth_mult * ai_mult * income_mult, 4)


def compute_university_tax(occ, family_median_no_degree):
    """Compute university tax for degree-typical occupations."""
    degree_typical = occ["education"] in [
        "Bachelor's degree", "Master's degree",
        "Doctoral or professional degree",
    ]
    if not degree_typical:
        return None
    tuition = 4 * 28000  # $112K national average
    lost = 4 * family_median_no_degree.get(occ["family"], 35000)
    return {"tuition": tuition, "lostIncome": int(lost), "total": tuition + int(lost)}


def compute_industry_pay_spread(occ_soc, cross_tab):
    """Compute min/max/best/worst industry wages for one occupation."""
    entries = [c for c in cross_tab if c["soc"] == occ_soc and c["medianWage"]]
    if len(entries) < 2:
        return None
    entries.sort(key=lambda x: x["medianWage"])
    return {
        "lowest": {"naics": entries[0]["naics"], "wage": entries[0]["medianWage"]},
        "highest": {"naics": entries[-1]["naics"], "wage": entries[-1]["medianWage"]},
        "count": len(entries),
        "spread": entries[-1]["medianWage"] - entries[0]["medianWage"],
    }


def build():
    print("Parsing occupations CSV...")
    occupations = parse_occupations_csv()
    print(f"  {len(occupations)} occupations")

    print("Parsing OEWS cross-tab...")
    cross_tab = parse_oews_crosstab()
    print(f"  {len(cross_tab)} detailed rows")

    print("Parsing SUSB size bands...")
    size_bands = parse_susb_sizes()
    print(f"  {len(size_bands)} industry size records")

    print("Loading education gates...")
    gates = load_education_gates()
    for occ in occupations:
        occ["gate"] = gates.get(occ["soc"], "none")

    print("Computing Open Door Scores...")
    for occ in occupations:
        occ["openDoor"] = compute_open_door(occ)

    print("Computing family median wages for no-degree occupations...")
    family_wages = {}
    family_counts = {}
    for occ in occupations:
        if occ["gate"] != "hard" and occ["pctNoBachelors"] >= 50:
            fam = occ["family"]
            family_wages[fam] = family_wages.get(fam, 0) + occ["medianWage"]
            family_counts[fam] = family_counts.get(fam, 0) + 1
    family_median_no_degree = {
        f: family_wages[f] / family_counts[f]
        for f in family_wages if family_counts[f] > 0
    }

    print("Computing University Tax...")
    for occ in occupations:
        occ["uniTax"] = compute_university_tax(occ, family_median_no_degree)

    print("Computing Industry Pay Spreads...")
    for occ in occupations:
        occ["paySpread"] = compute_industry_pay_spread(occ["soc"], cross_tab)

    # Build industry summaries from cross-tab
    print("Building industry summaries...")
    industry_map = {}
    for ct in cross_tab:
        n = ct["naics"]
        if n not in industry_map:
            industry_map[n] = {"naics": n, "employment": 0, "occCount": 0}
        industry_map[n]["employment"] += ct["employment"]
        industry_map[n]["occCount"] += 1
    industries = list(industry_map.values())

    # Load manual data (branches, plain English) — these are created in Task 2
    branches_path = Path(__file__).resolve().parent.parent / "public" / "data" / "career-map-manual.json"
    manual = {}
    if branches_path.exists():
        with open(branches_path) as f:
            manual = json.load(f)

    data = {
        "industries": industries,
        "occupations": occupations,
        "crossTab": cross_tab,
        "sizeBands": size_bands,
        "branches": manual.get("branches", []),
        "families": manual.get("families", []),
        "industryMeta": manual.get("industryMeta", []),
    }

    OUT.mkdir(parents=True, exist_ok=True)
    out_path = OUT / "career-map-data.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f)
    size_mb = out_path.stat().st_size / 1024 / 1024
    print(f"Written to {out_path} ({size_mb:.1f} MB)")

    # Embed data into HTML
    html_path = Path(__file__).resolve().parent.parent / "public" / "career-systems-map.html"
    html = html_path.read_text(encoding="utf-8")

    # Replace the fetch-based loading with embedded data
    marker = "// DATA will be embedded here by the build script"
    if marker in html:
        embedded = f"const DATA = {json.dumps(data)};\n"
        # Replace the variable declaration block
        html = html.replace(
            marker + "\n    // For dev, load via fetch:\n    let DATA = null;",
            embedded.rstrip(),
        )
        # Replace the fetch block inside init()
        html = html.replace(
            "try {\n        const resp = await fetch('data/career-map-data.json');\n        DATA = await resp.json();\n      } catch(e) {\n        console.error('Failed to load data:', e);\n        return;\n      }",
            "// Data embedded above",
        )
        html_path.write_text(html, encoding="utf-8")
        html_size = html_path.stat().st_size / 1024 / 1024
        print(f"Embedded data into HTML ({html_size:.1f} MB)")
    else:
        print("WARNING: Could not find embed marker in HTML")


if __name__ == "__main__":
    build()
