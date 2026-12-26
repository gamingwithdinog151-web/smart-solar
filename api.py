"""FastAPI backend for SmartSolar (LG-15) reusing the NumPy engine in solar.py."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from solar import (
    DEFAULT_DEMAND_VECTOR,
    DEFAULT_SOLAR_MATRIX,
    PERIOD_LABELS,
    simulate_energy_system,
)

app = FastAPI(
    title="SmartSolar API (LG-15)",
    description="Linear Algebra Solar Energy Optimization & Power Management Engine",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PRESET_SCENARIOS: list[dict[str, Any]] = [
    {
        "id": "default",
        "name": "Standard Sunny Day",
        "subtitle": "LG-15 reference matrix (3 panels × 3 periods)",
        "solar_matrix": DEFAULT_SOLAR_MATRIX,
        "demand_vector": DEFAULT_DEMAND_VECTOR,
        "battery_capacity": 5.0,
        "initial_charge": 2.0,
        "charge_efficiency": 0.90,
        "discharge_efficiency": 0.90,
    },
    {
        "id": "peak_deficit",
        "name": "Evening Peak Deficit",
        "subtitle": "High night load exceeding stored battery reserves",
        "solar_matrix": [
            [1.0, 2.0, 0.0],
            [0.5, 2.5, 0.0],
            [0.5, 1.5, 0.0],
        ],
        "demand_vector": [2.0, 3.0, 7.5],
        "battery_capacity": 5.0,
        "initial_charge": 1.5,
        "charge_efficiency": 0.90,
        "discharge_efficiency": 0.90,
    },
    {
        "id": "overflow",
        "name": "High-Irradiance Overflow",
        "subtitle": "Summer peak causing battery saturation & curtailment",
        "solar_matrix": [
            [2.5, 4.5, 0.5],
            [2.0, 4.0, 0.5],
            [2.0, 3.5, 0.0],
        ],
        "demand_vector": [1.5, 2.5, 2.0],
        "battery_capacity": 6.0,
        "initial_charge": 3.0,
        "charge_efficiency": 0.92,
        "discharge_efficiency": 0.92,
    },
    {
        "id": "ev_campus",
        "name": "EV & Campus Microgrid",
        "subtitle": "Expanded 5-panel array powering EV charging loads",
        "solar_matrix": [
            [1.8, 3.6, 0.2],
            [1.6, 3.4, 0.1],
            [1.5, 3.2, 0.2],
            [1.2, 2.8, 0.0],
            [1.4, 3.0, 0.1],
        ],
        "demand_vector": [4.5, 9.0, 8.5],
        "battery_capacity": 12.0,
        "initial_charge": 4.5,
        "charge_efficiency": 0.94,
        "discharge_efficiency": 0.93,
    },
    {
        "id": "cloudy",
        "name": "Overcast Monsoon",
        "subtitle": "Low irradiance requiring battery discharge support",
        "solar_matrix": [
            [0.4, 1.1, 0.0],
            [0.3, 0.9, 0.0],
            [0.3, 1.0, 0.0],
        ],
        "demand_vector": [1.2, 2.5, 3.2],
        "battery_capacity": 5.0,
        "initial_charge": 3.5,
        "charge_efficiency": 0.88,
        "discharge_efficiency": 0.88,
    },
]


class SimulationRequest(BaseModel):
    solar_matrix: list[list[float]] = Field(default_factory=lambda: DEFAULT_SOLAR_MATRIX)
    demand_vector: list[float] = Field(default_factory=lambda: DEFAULT_DEMAND_VECTOR)
    battery_capacity: float = Field(default=5.0, ge=0.5, le=200.0)
    initial_charge: float = Field(default=2.0, ge=0.0)
    charge_efficiency: float = Field(default=0.90, gt=0.0, le=1.0)
    discharge_efficiency: float = Field(default=0.90, gt=0.0, le=1.0)
    period_labels: list[str] = Field(default_factory=lambda: list(PERIOD_LABELS))
    eco_mode: bool = False


def _serialize_simulation(res: dict[str, Any], eco_mode: bool) -> dict[str, Any]:
    S: np.ndarray = res["solar_matrix"]
    G: np.ndarray = res["generation_vector"]
    D: np.ndarray = res["demand_vector"]
    N: np.ndarray = res["net_energy_vector"]
    surplus: np.ndarray = res["surplus_vector"]
    deficit: np.ndarray = res["deficit_vector"]

    panel_totals = np.sum(S, axis=1)
    rows, cols = S.shape
    matrix_rank = int(np.linalg.matrix_rank(S)) if S.size > 0 else 0
    frobenius_norm = float(np.linalg.norm(S, ord="fro"))
    total_gen = float(res["total_generation_kwh"])
    total_dem = float(res["total_demand_kwh"])
    self_sufficiency_pct = round(
        min(100.0, ((total_dem - float(res["total_shortage_kwh"])) / total_dem) * 100.0)
        if total_dem > 0
        else 100.0,
        1,
    )
    direct_solar_used = float(np.sum(np.minimum(G, D)))
    battery_delivered = sum(float(p["demand_supplied_by_battery_kwh"]) for p in res["periods"])
    co2_saved_kg = round((direct_solar_used + battery_delivered) * 0.71, 2)
    cost_saved_usd = round((direct_solar_used + battery_delivered) * 0.14 * (1.08 if eco_mode else 1.0), 2)

    final_soc_pct = round(
        (float(res["final_charge_kwh"]) / float(res["battery_capacity_kwh"])) * 100.0
        if res["battery_capacity_kwh"] > 0
        else 0.0,
        1,
    )

    cap = float(res["battery_capacity_kwh"])
    prev_charge = float(res["initial_charge_kwh"])
    enriched_periods: list[dict[str, Any]] = []
    total_charging_loss = 0.0
    total_discharging_loss = 0.0
    for p in res["periods"]:
        stored = float(p["energy_stored_kwh"])
        withdrawn = float(p["energy_withdrawn_kwh"])
        delivered = float(p["demand_supplied_by_battery_kwh"])
        surplus_j = float(p["surplus_kwh"])
        curtailed = float(p["curtailed_kwh"])
        charging_input = max(0.0, surplus_j - curtailed)
        charging_loss = max(0.0, charging_input - stored)
        discharging_loss = max(0.0, withdrawn - delivered)
        charge_after = float(p["battery_charge_after_kwh"])
        soc_after = round((charge_after / cap) * 100.0, 1) if cap > 0 else 0.0
        total_charging_loss += charging_loss
        total_discharging_loss += discharging_loss
        enriched_periods.append(
            {
                **p,
                "battery_charge_before_kwh": round(prev_charge, 4),
                "charging_input_kwh": round(charging_input, 4),
                "charging_loss_kwh": round(charging_loss, 4),
                "discharging_loss_kwh": round(discharging_loss, 4),
                "battery_soc_after_pct": soc_after,
            }
        )
        prev_charge = charge_after

    recommendations: list[dict[str, str]] = []
    if float(res["total_shortage_kwh"]) > 1e-6:
        recommendations.append(
            {
                "type": "shortage",
                "title": "Address Unmet Evening Demand",
                "detail": (
                    f"Unmet demand is {res['total_shortage_kwh']:.2f} kWh. Consider adding solar panels "
                    "during peak sunlight or increasing battery capacity / initial charge."
                ),
            }
        )
    if float(res["total_curtailed_kwh"]) > 1e-6:
        recommendations.append(
            {
                "type": "overflow",
                "title": "Reduce Unused (Curtailed) Solar Energy",
                "detail": (
                    f"{res['total_curtailed_kwh']:.2f} kWh of surplus solar energy could not fit inside the "
                    f"{cap:.1f} kWh battery. Increase battery capacity or shift flexible loads to afternoon."
                ),
            }
        )
    if float(res["total_shortage_kwh"]) <= 1e-6 and float(res["total_curtailed_kwh"]) <= 1e-6:
        recommendations.append(
            {
                "type": "optimal",
                "title": "Balanced Rule-Based Operation",
                "detail": (
                    "All electricity demand is met with zero shortage and zero wasted solar energy. "
                    f"Final reserve is {res['final_charge_kwh']:.2f} kWh ({final_soc_pct:.1f}% SOC)."
                ),
            }
        )
    if final_soc_pct < 20.0:
        recommendations.append(
            {
                "type": "low_soc",
                "title": "Low End-of-Day Battery Reserve",
                "detail": (
                    f"Ending charge is {final_soc_pct:.1f}%. Keeping a higher safety buffer improves "
                    "backup readiness for cloudy mornings or unexpected loads."
                ),
            }
        )

    return {
        "solar_matrix": S.tolist(),
        "generation_vector": [round(float(v), 4) for v in G],
        "demand_vector": [round(float(v), 4) for v in D],
        "net_energy_vector": [round(float(v), 4) for v in N],
        "surplus_vector": [round(float(v), 4) for v in surplus],
        "deficit_vector": [round(float(v), 4) for v in deficit],
        "panel_totals": [round(float(v), 4) for v in panel_totals],
        "total_generation_kwh": res["total_generation_kwh"],
        "total_demand_kwh": res["total_demand_kwh"],
        "initial_charge_kwh": res["initial_charge_kwh"],
        "final_charge_kwh": res["final_charge_kwh"],
        "total_stored_kwh": res["total_stored_kwh"],
        "total_curtailed_kwh": res["total_curtailed_kwh"],
        "total_shortage_kwh": res["total_shortage_kwh"],
        "battery_capacity_kwh": res["battery_capacity_kwh"],
        "periods": enriched_periods,
        "linear_algebra": {
            "matrix_shape": [rows, cols],
            "num_panels": rows,
            "num_periods": cols,
            "rank": matrix_rank,
            "frobenius_norm": round(frobenius_norm, 4),
            "dot_product_balance": round(float(np.dot(np.ones(cols), N)), 4),
            "mean_generation_per_period": round(float(np.mean(G)), 4),
            "peak_generation": round(float(np.max(G)), 4),
            "peak_demand": round(float(np.max(D)), 4),
        },
        "metrics": {
            "self_sufficiency_pct": self_sufficiency_pct,
            "direct_solar_used_kwh": round(direct_solar_used, 4),
            "battery_delivered_kwh": round(battery_delivered, 4),
            "total_charging_loss_kwh": round(total_charging_loss, 4),
            "total_discharging_loss_kwh": round(total_discharging_loss, 4),
            "co2_saved_kg": co2_saved_kg,
            "cost_saved_usd": cost_saved_usd,
            "final_soc_pct": final_soc_pct,
            "eco_mode": eco_mode,
        },
        "recommendations": recommendations,
    }


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "SmartSolar API (LG-15)", "engine": "NumPy"}


@app.get("/api/defaults")
def get_defaults() -> dict[str, Any]:
    res = simulate_energy_system()
    return {
        "period_labels": list(PERIOD_LABELS),
        "default_params": {
            "solar_matrix": DEFAULT_SOLAR_MATRIX,
            "demand_vector": DEFAULT_DEMAND_VECTOR,
            "battery_capacity": 5.0,
            "initial_charge": 2.0,
            "charge_efficiency": 0.90,
            "discharge_efficiency": 0.90,
        },
        "presets": PRESET_SCENARIOS,
        "simulation": _serialize_simulation(res, eco_mode=False),
    }


@app.post("/api/simulate")
def simulate(req: SimulationRequest) -> dict[str, Any]:
    try:
        initial_charge = min(req.initial_charge, req.battery_capacity)
        res = simulate_energy_system(
            solar_matrix=req.solar_matrix,
            demand_vector=req.demand_vector,
            battery_capacity=req.battery_capacity,
            initial_charge=initial_charge,
            charge_efficiency=req.charge_efficiency,
            discharge_efficiency=req.discharge_efficiency,
            period_labels=req.period_labels,
        )
        return _serialize_simulation(res, eco_mode=req.eco_mode)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# Serve the built React + Vite frontend when deployed as a single Render Web Service
FRONTEND_DIST = (Path(__file__).resolve().parent / "frontend" / "dist").resolve()

if FRONTEND_DIST.is_dir():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str) -> FileResponse:
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (FRONTEND_DIST / full_path).resolve()
        if FRONTEND_DIST in candidate.parents and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
